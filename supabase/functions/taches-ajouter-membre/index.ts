// Crée un compte de connexion et la fiche taches_membres.
// Déployer dans le projet Supabase. Ne jamais y coller de clé secrète :
// les clés viennent des variables d'environnement de la fonction.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.118.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function motDePasseTemporaire() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const octets = new Uint8Array(12);
  crypto.getRandomValues(octets);
  let mdp = "";
  for (let i = 0; i < 12; i++) mdp += alphabet[octets[i] % alphabet.length];
  return mdp;
}

function roleAutorise(role: string) {
  return ["lecteur", "membre", "plateforme", "administration", "contenu", "admin"].includes(role);
}

function peutCreerParRole(role: string, peutAssigner: boolean) {
  return ["fondateur", "admin", "responsable", "plateforme", "administration"].includes(role) || peutAssigner;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erreur: "Méthode refusée." }, 405);

  const url = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !anon || !service) return json({ erreur: "Configuration serveur incomplète." }, 500);

  const auth = req.headers.get("Authorization") || "";
  const jeton = auth.replace(/^Bearer\s+/i, "");
  if (!jeton) return json({ erreur: "Connexion requise." }, 401);

  const utilisateur = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${jeton}` } },
  });
  const { data: session, error: errSession } = await utilisateur.auth.getUser(jeton);
  if (errSession || !session?.user) return json({ erreur: "Session expirée. Reconnectez-vous." }, 401);

  const admin = createClient(url, service);
  const { data: auteur, error: errAuteur } = await admin
    .from("taches_membres")
    .select("user_id, role, peut_assigner, peut_creer_membres, actif")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (errAuteur || !auteur || !auteur.actif) {
    return json({ erreur: "Vous n’avez pas le droit de créer un compte." }, 403);
  }

  const roleAuteur = String(auteur.role || "").toLowerCase();
  const peutAccorder = peutCreerParRole(roleAuteur, !!auteur.peut_assigner);
  const peutCreer = peutAccorder || !!auteur.peut_creer_membres;
  if (!peutCreer) return json({ erreur: "Vous n’avez pas le droit de créer un compte." }, 403);

  const corps = await req.json().catch(() => ({}));
  const courriel = String(corps.courriel || "").trim().toLowerCase();
  const nom = String(corps.nom || "").trim();
  const initiale = String(corps.initiale || nom.charAt(0) || "").trim().slice(0, 3);
  const role = String(corps.role || "").trim().toLowerCase();
  const peutAssigner = !!corps.peut_assigner;
  let peutCreerMembres = !!corps.peut_creer_membres;

  if (!/^[a-z0-9._%+-]+@alloreception\.ca$/i.test(courriel)) {
    return json({ erreur: "Utilisez un identifiant @alloreception.ca." }, 400);
  }
  if (nom.length < 2) return json({ erreur: "Indiquez le nom de la personne." }, 400);
  if (initiale.length < 1) return json({ erreur: "L’initiale doit avoir entre 1 et 3 caractères." }, 400);
  if (!roleAutorise(role)) return json({ erreur: "Le rôle de base est invalide." }, 400);
  if (peutCreerMembres && !peutAccorder) {
    return json({ erreur: "Seul un collaborateur autorisé peut donner le droit de créer des comptes." }, 403);
  }
  if (!peutAccorder) peutCreerMembres = false;

  const motDePasse = motDePasseTemporaire();
  let userId = "";
  let compteExistant = false;
  const creation = await admin.auth.admin.createUser({
    email: courriel,
    password: motDePasse,
    email_confirm: true,
    user_metadata: { nom },
  });
  if (creation.data?.user?.id) {
    userId = creation.data.user.id;
  } else {
    const liste = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existant = (liste.data?.users || []).find((u) => String(u.email || "").toLowerCase() === courriel);
    if (!existant) {
      return json({ erreur: creation.error?.message || "Le compte de connexion n’a pas pu être créé." }, 400);
    }
    userId = existant.id;
    compteExistant = true;
  }

  const fiche = await admin.from("taches_membres").upsert({
    user_id: userId,
    nom_affiche: nom,
    initiale,
    role,
    peut_assigner: peutAssigner,
    peut_creer_membres: peutCreerMembres,
    actif: true,
  });
  if (fiche.error) return json({ erreur: fiche.error.message }, 400);

  const projet = await admin.from("taches_projets").select("id").ilike("nom", "Allo Réception").maybeSingle();
  if (projet.data?.id) {
    await admin.from("taches_projet_membres").upsert({ projet_id: projet.data.id, user_id: userId });
  }

  return json({
    ok: true,
    membre: {
      user_id: userId,
      courriel,
      nom,
      initiale,
      role,
      peut_assigner: peutAssigner,
      peut_creer_membres: peutCreerMembres,
    },
    compte_existant: compteExistant,
    mot_de_passe_temporaire: compteExistant ? null : motDePasse,
  });
});
