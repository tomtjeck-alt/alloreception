// Envoie un courriel de notification de tâche.
// Déployer dans le projet Supabase. Ne jamais y coller de clé secrète :
// les clés viennent des variables d'environnement de la fonction.
// Envoi réel : RESEND_API_KEY, et TACHES_COURRIEL_EXPEDITEUR si besoin.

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

function courrielPro(mail: string) {
  return /^[a-z0-9._%+-]+@alloreception\.ca$/i.test(String(mail || "").trim());
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ erreur: "Méthode refusée." }, 405);

  const url = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const resend = Deno.env.get("RESEND_API_KEY") || "";
  const expediteur = Deno.env.get("TACHES_COURRIEL_EXPEDITEUR") || "Allo Réception <taches@alloreception.ca>";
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
  const { data: auteur } = await admin
    .from("taches_membres")
    .select("user_id, actif")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (!auteur || !auteur.actif) return json({ erreur: "Accès réservé aux membres." }, 403);

  const corps = await req.json().catch(() => ({}));
  const destinataireId = String(corps.destinataire_id || "").trim();
  const sujet = String(corps.sujet || "").trim().slice(0, 180);
  const texte = String(corps.texte || "").trim().slice(0, 4000);
  const tacheId = String(corps.tache_id || "").trim() || null;
  if (!destinataireId || !sujet || !texte) {
    return json({ erreur: "Destinataire, sujet et texte sont requis." }, 400);
  }

  const { data: membre } = await admin
    .from("taches_membres")
    .select("user_id, nom_affiche, actif")
    .eq("user_id", destinataireId)
    .maybeSingle();
  if (!membre || !membre.actif) return json({ erreur: "Destinataire introuvable." }, 404);

  const compte = await admin.auth.admin.getUserById(destinataireId);
  const courriel = String(compte.data?.user?.email || "").trim().toLowerCase();
  if (!courrielPro(courriel)) return json({ erreur: "Courriel du destinataire invalide." }, 400);

  const file = await admin.from("taches_courriels").insert({
    tache_id: tacheId,
    destinataire_id: destinataireId,
    destinataire_nom: membre.nom_affiche || "Membre",
    destinataire_courriel: courriel,
    sujet,
    texte,
    envoye: false,
  }).select("id").maybeSingle();

  if (!resend) {
    return json({
      ok: false,
      envoye: false,
      file: file.data?.id || null,
      erreur: "L’envoi réel demande la clé Resend côté serveur.",
    }, 503);
  }

  const envoi = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resend}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: expediteur,
      to: [courriel],
      subject: sujet,
      text: texte,
    }),
  });
  if (!envoi.ok) {
    return json({ ok: false, envoye: false, file: file.data?.id || null, erreur: "Le courriel n’a pas pu partir." }, 502);
  }

  if (file.data?.id) {
    await admin.from("taches_courriels").update({ envoye: true }).eq("id", file.data.id);
  }
  return json({ ok: true, envoye: true });
});
