// Envoie un POST vers l'URL d'un crochet d'intégration.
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

function urlWebhookValide(url: string) {
  try {
    const cible = new URL(String(url || "").trim());
    if (cible.protocol !== "https:") return false;
    if (cible.username || cible.password) return false;
    const hote = cible.hostname.toLowerCase();
    if (!hote || hote === "localhost" || hote.endsWith(".local") || hote === "127.0.0.1" || hote === "::1") {
      return false;
    }
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.)/.test(hote)) return false;
    return true;
  } catch (_) {
    return false;
  }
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
  const { data: auteur } = await admin
    .from("taches_membres")
    .select("user_id, actif")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (!auteur || !auteur.actif) return json({ erreur: "Accès réservé aux membres." }, 403);

  const corps = await req.json().catch(() => ({}));
  const integrationId = String(corps.integration_id || "").trim();
  const evenement = String(corps.evenement || "").trim();
  const tacheId = String(corps.tache_id || "").trim();
  if (!integrationId || !evenement) return json({ erreur: "Crochet et événement requis." }, 400);

  const { data: hook } = await admin
    .from("taches_integrations")
    .select("id, nom, evenement, actif, url")
    .eq("id", integrationId)
    .maybeSingle();
  if (!hook || hook.actif === false) return json({ erreur: "Crochet introuvable." }, 404);
  if (hook.evenement && hook.evenement !== "tous" && hook.evenement !== evenement) {
    return json({ erreur: "Événement non suivi par ce crochet." }, 400);
  }
  if (!urlWebhookValide(hook.url || "")) return json({ erreur: "URL du crochet invalide." }, 400);

  const charge = {
    evenement,
    tache_id: tacheId,
    integration_id: hook.id,
    nom: hook.nom,
    donnees: corps.charge && typeof corps.charge === "object" ? corps.charge : {},
    envoye_le: new Date().toISOString(),
  };

  const controleur = new AbortController();
  const minuteur = setTimeout(() => controleur.abort(), 8000);
  try {
    const reponse = await fetch(hook.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(charge),
      signal: controleur.signal,
      redirect: "manual",
    });
    return json({ ok: reponse.ok, statut: reponse.status });
  } catch (_) {
    return json({ erreur: "Envoi du crochet impossible." }, 502);
  } finally {
    clearTimeout(minuteur);
  }
});
