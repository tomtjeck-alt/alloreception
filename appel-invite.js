// Page d'une personne invitée à un appel vidéo, sans compte (appel.html#jeton).
// Elle ne parle qu'à la fonction messagerie-invite : aucun accès aux messages, aux fichiers ni à la base.
(function () {
  "use strict";
  const cfg = window.ALLO_CONFIG || {};
  const URL_API = cfg.supabaseUrl + "/functions/v1/messagerie-invite";
  const $ = (id) => document.getElementById(id);
  const titre = $("appel-titre"), texte = $("appel-texte"), form = $("appel-form"), revenir = $("appel-revenir"), carte = $("cadre");
  const jeton = location.hash.slice(1);
  let appareil = "";
  let nom = "";
  let presents = 0;
  let minuteur = null;
  let demarre = false;
  let monId = "invite";

  // Le lien reste attaché à ce navigateur : l'invité peut recharger la page ou revenir après une coupure.
  function monAppareil() {
    try {
      const garde = localStorage.getItem("allo-appel-appareil");
      if (/^[\w-]{43}$/.test(garde || "")) return garde;
    } catch (_) {}
    const o = crypto.getRandomValues(new Uint8Array(32));
    const v = btoa(String.fromCharCode(...o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    try {
      localStorage.setItem("allo-appel-appareil", v);
    } catch (_) {}
    return v;
  }

  const corpsComplet = (corps) => JSON.stringify(Object.assign({}, corps, { jeton: jeton, appareil: appareil }));
  const envoi = (corps, plus) =>
    fetch(URL_API + "?forceFunctionRegion=ca-central-1", Object.assign({ method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.supabaseCleAnon }, body: corpsComplet(corps) }, plus));

  async function api(corps) {
    const r = await envoi(corps);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.erreur || "Service d'appel indisponible."), { statut: r.status, code: d.code });
    return d;
  }

  function ecran(t, x, options) {
    const o = options || {};
    titre.textContent = t;
    texte.textContent = x || "";
    form.hidden = !o.form;
    revenir.hidden = !o.revenir;
    carte.hidden = false;
  }

  function echec(e) {
    if (e.statut && e.statut < 500 && e.statut !== 429) {
      const t = { expire: "Ce lien a expiré", termine: "L'appel est terminé", annule: "Invitation annulée", autre: "Lien déjà utilisé" };
      return ecran(t[e.code] || "Impossible d'entrer", e.message);
    }
    texte.textContent = e.statut ? e.message : "Connexion Internet coupée. Nouvel essai…";
    plusTard(suivre, 5000);
  }
  function plusTard(f, ms) {
    clearTimeout(minuteur);
    minuteur = setTimeout(f, ms);
  }

  // ---------- Avant l'appel ----------
  function montrer(s) {
    monId = s.moi || monId;
    if (s.etat === "refuse") return ecran("Vous n'êtes pas dans l'appel", "L'équipe n'a pas accepté votre entrée, ou vous a fait sortir. Contactez la personne qui vous a invité.");
    if (s.etat === "admis") return entrer(s);
    if (s.etat === "a_demander") return demander();
    if (s.etat === "pas_commence") {
      ecran("L'appel n'a pas encore commencé", "Gardez cette page ouverte : la demande d'entrée partira toute seule au début de l'appel.");
      return plusTard(suivre, 6000);
    }
    ecran("Un instant, " + nom, "On a prévenu l'équipe. Vous entrerez dès que quelqu'un vous accepte.");
    plusTard(suivre, 2500);
  }

  async function suivre() {
    try {
      montrer(await api({ action: "attendre" }));
    } catch (e) {
      echec(e);
    }
  }

  async function demander() {
    try {
      montrer(await api({ action: "demander", nom: nom }));
    } catch (e) {
      echec(e);
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    nom = $("appel-nom").value.trim();
    if (!nom) return;
    ecran("Un instant, " + nom, "Envoi de votre demande…");
    demander();
  });
  revenir.addEventListener("click", () => {
    ecran("Un instant", "Retour dans l'appel…");
    suivre();
  });

  // ---------- Dans l'appel ----------
  // messagerie-groupe.js attend une base et un temps réel : ici, ils sont vides.
  const rien = { on: () => rien, subscribe: () => rien };
  const requete = (table) => {
    const q = {};
    ["select", "eq", "is", "maybeSingle"].forEach((m) => (q[m] = () => q));
    // Seule lecture utile : combien de personnes sont déjà là (micro coupé au-delà de 6).
    q.then = (ok, ko) => Promise.resolve({
      data: table === "messagerie_salon_membres" ? Array.from({ length: presents }, (_, i) => ({ user_id: "p" + i, etat: "present", maj_le: new Date().toISOString() })) : null,
      error: null,
    }).then(ok, ko);
    return q;
  };

  function installer() {
    if (demarre) return;
    demarre = true;
    const icone = window.AlloBulle.icone;
    // Pas de bulle flottante ici : l'appel est plein écran façon WhatsApp avec inversion au clic.
    window.AlloBulle = {
      installer: (panneau) => {
        $("bloc-messagerie").prepend(panneau);
        panneau.addEventListener("click", (e) => {
          if (e.target.closest && e.target.closest("button")) return;
          const tuile = e.target.closest && e.target.closest(".groupe-tuile");
          if (!tuile || !tuile.parentElement) return;
          const grille = tuile.parentElement;
          const deja = tuile.classList.contains("epinglee");
          grille.querySelectorAll(".groupe-tuile.epinglee").forEach((t) => t.classList.remove("epinglee"));
          if (!deja) {
            tuile.classList.add("epinglee");
            grille.classList.add("avec-epingle");
          } else {
            grille.classList.remove("avec-epingle");
          }
        });
      },
      icone: icone,
      replacer: () => {},
      partagePossible: () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
    };
    window.AlloGroupe.demarrer({
      invite: true,
      sb: {
        functions: {
          invoke: async (_, { body }) => {
            const r = await envoi(body);
            return r.ok ? { data: await r.json(), error: null } : { data: null, error: { context: r } };
          },
        },
        from: requete,
        channel: () => rien,
        removeChannel: () => {},
      },
      moi: { user_id: monId, role: "etudiant", nom_affiche: nom },
      membres: () => [],
      nom: (id) => (id === monId ? nom : "Équipe"),
      conversation: () => null,
      conversationActive: () => null,
      titre: () => "Appel vidéo",
      signaler: (e) => ecran("Impossible d'entrer", e.message, { revenir: true }),
      informer: () => {},
      annoncer: () => {},
      sonner: () => {},
      appelDeux: () => null,
      raccrocherDeux: () => {},
      relais: async () => (await api({ action: "relais" })).iceServers || [{ urls: "stun:stun.cloudflare.com:3478" }],
      quitterEnPartant: (corps) => envoi(corps, { keepalive: true }).catch(() => {}),
      fini: (info) => {
        if (/terminé/.test(info || "")) return ecran("L'appel est terminé", "Merci de votre visite. Vous pouvez fermer cette page.");
        ecran("Vous avez quitté l'appel", info || "Vous pouvez revenir tant que l'appel est en cours.", { revenir: true });
      },
    });
  }

  async function entrer(s) {
    clearTimeout(minuteur);
    presents = s.presents || 0;
    ecran("Entrée dans l'appel…", "Autorisez la caméra et le micro si votre navigateur le demande.");
    installer();
    if (await window.AlloGroupe.rejoindre(s.salon_id, null, s.video)) carte.hidden = true;
  }

  // ---------- Départ ----------
  (async () => {
    if (!/^[\w-]{43}$/.test(jeton)) return ecran("Lien incomplet", "Ouvrez de nouveau le lien reçu dans votre invitation, en entier.");
    if (!window.RTCPeerConnection || !navigator.mediaDevices) return ecran("Navigateur non compatible", "Ouvrez ce lien dans une version récente de Chrome, Edge, Safari ou Firefox.");
    appareil = monAppareil();
    try {
      const s = await api({ action: "info" });
      monId = s.moi;
      if (s.nom) $("appel-nom").value = s.nom;
      if (s.etat === "refuse") return montrer(s);
      ecran(s.par + " vous invite à un appel vidéo", "Écrivez votre nom, puis attendez qu'on vous fasse entrer. Aucun compte n'est nécessaire.", { form: true });
      $("appel-nom").focus();
    } catch (e) {
      if (e.statut) echec(e);
      else ecran("Connexion impossible", "Vérifiez votre connexion Internet, puis rechargez la page.");
    }
  })();
})();
