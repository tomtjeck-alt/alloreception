// Appels de groupe (16 personnes au maximum) pour la messagerie interne.
// Utilisé par messagerie.html et etudiants-messagerie.html ; messagerie.js l'appelle par window.AlloGroupe.
// Les droits sont appliqués par le serveur (fonction messagerie-sfu) et la base : cette page n'est que du confort.
// Aucun enregistrement : le son et l'image ne sont jamais conservés.
(function () {
  "use strict";

  const MAX = 16; // jamais affiché (demande du propriétaire)
  const personnes = (n) => n + (n > 1 ? " personnes" : " personne");
  const BATTEMENT_MS = 15000; // signe de vie : jamais plus d'un toutes les 15 secondes
  const VIVANT_MS = 45000;
  const SEUIL_MICRO_COUPE = 6;
  const ETATS = { invite: "sonne…", refuse: "a refusé", sans_reponse: "n'a pas répondu", parti: "a quitté l'appel" };
  const BATTEMENT_INVITE_MS = 4000; // un invité n'a pas le temps réel : il demande plus souvent

  let ctx = null; // fourni par messagerie.js
  let appel = null; // l'appel de groupe en cours
  let sonnerie = null; // { salonId, convId, video, par }
  let presences = new Map(); // user_id -> médias annoncés
  let canalInvit = null;
  let entree = false; // une entrée est en cours
  let inviteur = false; // peut inviter quelqu'un de l'extérieur (vérifié aussi par le serveur)

  // ---------- Petits outils ----------
  function creer(balise, classe, texte) {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
  }
  function bouton(classe, texte, action) {
    const b = creer("button", classe, texte);
    b.type = "button";
    b.addEventListener("click", action);
    return b;
  }
  const etudiant = () => !ctx || !ctx.moi || ctx.moi.role === "etudiant";
  // Un invité de l'extérieur n'est pas dans la liste de l'équipe : son nom vient du serveur.
  const nomDe = (id) => {
    const p = appel && appel.parts.get(id);
    return p && p.nom ? p.nom + (p.invite ? " (invité)" : "") : ctx.nom(id);
  };
  const nom = (id) => (id === ctx.moi.user_id ? "Toi" : nomDe(id));
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));

  async function api(corps) {
    const rep = await ctx.sb.functions.invoke("messagerie-sfu?forceFunctionRegion=ca-central-1", { body: corps });
    if (!rep.error) return rep.data;
    let message = "Service d'appel indisponible.";
    let statut = 0;
    const r = rep.error.context;
    if (r && typeof r.json === "function") {
      statut = r.status;
      try {
        message = (await r.json()).erreur || message;
      } catch (_) {}
    }
    throw Object.assign(new Error(message), { statut: statut });
  }

  // ---------- Éléments de la page ----------
  let ui = null;
  function construire() {
    if (ui) return;
    const bloc = document.getElementById("bloc-messagerie");
    const cadre = document.getElementById("cadre");
    const zone = creer("div", "groupe");
    zone.id = "groupe";

    const bandeau = creer("div", "groupe-bandeau");
    bandeau.id = "groupe-bandeau";
    bandeau.hidden = true;

    const invitation = creer("div", "groupe-bandeau groupe-sonne");
    invitation.id = "groupe-sonnerie";
    invitation.setAttribute("role", "alertdialog");
    invitation.hidden = true;

    const panneau = creer("section", "groupe-appel");
    panneau.id = "groupe-appel";
    panneau.setAttribute("aria-label", "Appel de groupe");
    panneau.hidden = true;
    const tete = creer("div", "groupe-tete");
    const titre = creer("strong", "");
    const duree = creer("span", "groupe-duree");
    const compteur = creer("span", "groupe-compteur");
    compteur.id = "groupe-compteur";
    tete.append(titre, duree, compteur);
    const messages = creer("p", "groupe-message");
    messages.id = "groupe-message";
    messages.setAttribute("role", "status");
    messages.hidden = true;
    const attentes = creer("div", "groupe-attentes");
    attentes.id = "groupe-attentes";
    attentes.setAttribute("role", "alert");
    const partage = creer("div", "groupe-partage");
    partage.id = "groupe-partage";
    partage.hidden = true;
    const ecran = creer("video", "groupe-ecran");
    ecran.id = "groupe-ecran";
    ecran.autoplay = true;
    ecran.playsInline = true;
    ecran.muted = true;
    ecran.hidden = true;
    const grille = creer("div", "groupe-grille");
    grille.id = "groupe-grille";
    const absents = creer("div", "groupe-absents");
    absents.id = "groupe-absents";
    const barre = creer("div", "groupe-barre");
    const bMicro = bouton("bouton bouton-contour-clair bouton-petit", "", () => basculerMicro());
    const bCam = bouton("bouton bouton-contour-clair bouton-petit", "", () => basculerImage("video"));
    const bEcran = bouton("bouton bouton-contour-clair bouton-petit", "", () => basculerImage("ecran"));
    const bMain = bouton("bouton bouton-contour-clair bouton-petit", "", () => basculerMain());
    const bPip = bouton("bouton bouton-contour-clair bouton-petit", "⧉ Bulle", async () => {
      try {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
          return;
        }
        const v = grille.querySelector(".groupe-tuile:not(.moi) video") || grille.querySelector("video");
        if (v && typeof v.requestPictureInPicture === "function") {
          v.autoPictureInPicture = true;
          await v.requestPictureInPicture();
        }
      } catch (_) {}
    });
    bPip.id = "groupe-pip";
    bPip.title = "Garder la vidéo en mini-bulle flottante sur l'écran";
    if (!document.pictureInPictureEnabled) bPip.hidden = true;
    barre.append(bMicro, bCam, bEcran, bMain, bPip);
    // Jamais créé pour un étudiant : il ne peut ajouter personne.
    if (!etudiant()) {
      const bAjout = bouton("bouton bouton-contour-clair bouton-petit", "Ajouter", () => ajouter());
      bAjout.id = "groupe-ajouter";
      barre.append(bAjout);
    }
    const bLien = bouton("bouton bouton-contour-clair bouton-petit", "🔗 Inviter", () => appel && ouvrirInvitation(appel.convId, appel.salonId));
    bLien.id = "groupe-inviter";
    bLien.hidden = true;
    barre.append(bLien);
    const bFin = bouton("bouton bouton-danger bouton-petit groupe-fin", "Raccrocher", () => quitter());
    bMicro.id = "groupe-micro";
    bCam.id = "groupe-camera";
    bEcran.id = "groupe-btn-ecran";
    bMain.id = "groupe-main";
    bFin.id = "groupe-raccrocher";
    barre.append(bFin);
    const sons = creer("div", "groupe-sons");
    panneau.append(tete, messages, attentes, partage, ecran, grille, absents, barre);

    // Le son reste dans la page, même quand la bulle est détachée ou déplacée.
    zone.append(bandeau, sons);
    bloc.insertBefore(zone, cadre);
    const alerte = creer("div", "groupe bulle-sonnerie");
    alerte.append(invitation);
    document.body.append(alerte);
    window.AlloBulle.installer(panneau, "Appel de groupe");
    bEcran.hidden = !window.AlloBulle.partagePossible();
    ui = { zone, bandeau, invitation, panneau, titre, duree, compteur, messages, attentes, bLien, partage, ecran, grille, absents, bMicro, bCam, bEcran, bMain, sons, tuiles: new Map() };

    // « ➕ Ajouter » pendant un appel à deux.
    const controles = document.querySelector("#zone-appel .appel-controles");
    if (controles && !etudiant()) {
      const b = bouton("bouton bouton-contour-clair bouton-petit", "➕ Ajouter", () => ajouterDepuisDeux());
      b.id = "btn-appel-ajouter";
      b.hidden = true;
      controles.prepend(b);
      ui.bAjoutDeux = b;
    }

    // Bouton « Inviter » (icône ronde personne +) dans l'en-tête de la conversation, réservé aux non-étudiants.
    const tete2 = document.querySelector(".messagerie-tete-droite");
    if (tete2 && !etudiant()) {
      const b = bouton("bouton appel-btn-rond msg-btn-rond", "Inviter", () => {
        const conv = ctx && ctx.conversationActive();
        if (conv) ouvrirInvitation(conv, appel && appel.convId === conv ? appel.salonId : null);
      });
      b.id = "btn-inviter-externe";
      b.hidden = true;
      tete2.append(b);
      ui.bInviter = b;
      if (window.AlloBulle && window.AlloBulle.styliserEntetes) window.AlloBulle.styliserEntetes();
    }
  }

  function dire(texte) {
    if (!ui) return;
    ui.messages.textContent = texte || "";
    ui.messages.hidden = !texte;
  }

  // ---------- Démarrage et arrêt ----------
  function demarrer(contexte) {
    ctx = contexte;
    construire();
    if (ctx.invite) return; // page d'un invité : ni temps réel, ni base
    const c0 = ctx;
    ctx.sb.from("messagerie_utilisateurs").select("peut_inviter").eq("user_id", ctx.moi.user_id).maybeSingle().then((rep) => {
      if (ctx !== c0 || !ui) return;
      inviteur = !etudiant() && !!(rep.data && rep.data.peut_inviter);
      ui.bLien.hidden = !inviteur;
      montrerInviter();
    }, () => {});
    canalInvit = ctx.sb
      .channel("messagerie-invitations")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messagerie_salon_membres", filter: "user_id=eq." + ctx.moi.user_id }, ({ new: l }) => invitationRecue(l))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messagerie_salon_membres", filter: "user_id=eq." + ctx.moi.user_id }, ({ new: l }) => invitationRecue(l))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messagerie_salon_membres", filter: "invite_par=eq." + ctx.moi.user_id }, ({ new: l }) => inviteExterneArrive(l))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messagerie_salon_membres", filter: "invite_par=eq." + ctx.moi.user_id }, ({ new: l }) => inviteExterneArrive(l))
      .on("postgres_changes", { event: "*", schema: "public", table: "messagerie_salons" }, ({ new: s }) => salonChange(s))
      .subscribe();
    // Une invitation envoyée juste avant l'ouverture de la page sonne aussi.
    ctx.sb
      .from("messagerie_salon_membres")
      .select("salon_id, user_id, invite_par, etat, maj_le")
      .eq("user_id", ctx.moi.user_id)
      .eq("etat", "invite")
      .then((rep) => (rep.data || []).filter((l) => Date.now() - Date.parse(l.maj_le) < VIVANT_MS).forEach(invitationRecue));
    // Un invité externe déjà en salle d'attente prévient aussi l'auteur de l'invitation.
    ctx.sb
      .from("messagerie_salon_membres")
      .select("salon_id, user_id, invite_par, etat, nom_invite, maj_le")
      .eq("invite_par", ctx.moi.user_id)
      .eq("etat", "attente")
      .then((rep) => (rep.data || []).filter((l) => Date.now() - Date.parse(l.maj_le) < VIVANT_MS).forEach(inviteExterneArrive));
  }

  function arreter() {
    quitter();
    arreterSonner();
    if (canalInvit && ctx) ctx.sb.removeChannel(canalInvit);
    canalInvit = null;
    if (ui) {
      ui.zone.remove();
      if (ui.bAjoutDeux) ui.bAjoutDeux.remove();
      if (ui.bInviter) ui.bInviter.remove();
      const choix = document.getElementById("groupe-choix");
      if (choix) choix.remove();
    }
    inviteur = false;
    ui = null;
    presences = new Map();
    ctx = null;
  }

  // ---------- Sonnerie ----------
  async function lireSalon(id) {
    const rep = await ctx.sb.from("messagerie_salons").select("id, conversation_id, video, termine_le").eq("id", id).maybeSingle();
    return rep.data && !rep.data.termine_le ? rep.data : null;
  }

  // Alerte ciblée : prévient UNIQUEMENT la personne qui a créé le lien d'invitation quand son invité arrive (même sans appel vidéo ouvert).
  async function inviteExterneArrive(ligne) {
    if (!ctx || !ui || !ligne || ligne.etat !== "attente") return;
    if (ligne.invite_par !== ctx.moi.user_id) return;
    if (appel && appel.salonId === ligne.salon_id) return;
    const salon = await lireSalon(ligne.salon_id);
    if (!ctx || !salon) return;
    const nomInv = ligne.nom_invite || "Un invité";
    if (typeof Notification === "function" && Notification.permission === "granted") {
      try {
        new Notification("Invité en attente — Alloreception.ca", { body: nomInv + " demande à entrer dans votre appel vidéo." });
      } catch (_) {}
    }
    arreterSonner();
    sonnerie = { salonId: salon.id, convId: salon.conversation_id, video: true, par: ligne.user_id };
    const s = sonnerie;
    ui.invitation.textContent = "";
    ui.invitation.append(
      creer("span", "", "👋 " + nomInv + " attend dans votre salle vidéo"),
      bouton("bouton bouton-jaune bouton-petit", "🎥 Ouvrir l'appel", () => {
        arreterSonner();
        if (ctx.appelDeux()) ctx.raccrocherDeux();
        rejoindre(s.salonId, s.convId, true);
      }),
      bouton("bouton bouton-contour-clair bouton-petit", "✕ Ignorer", () => arreterSonner())
    );
    ui.invitation.hidden = false;
    ctx.sonner(true);
    s.minuteur = setTimeout(arreterSonner, VIVANT_MS);
  }

  async function invitationRecue(ligne) {
    if (!ctx || !ligne || ligne.user_id !== ctx.moi.user_id) return;
    if (ligne.etat !== "invite") {
      if (sonnerie && sonnerie.salonId === ligne.salon_id) arreterSonner();
      return;
    }
    if (ligne.invite_par === ctx.moi.user_id || entree) return;
    if (appel && appel.salonId === ligne.salon_id) return;
    if (sonnerie && sonnerie.salonId === ligne.salon_id) return;
    const salon = await lireSalon(ligne.salon_id);
    if (!ctx || !salon) return;
    const deux = ctx.appelDeux();
    // L'autre personne de l'appel à deux ajoute quelqu'un : on la suit sans redemander.
    if (deux && deux.pair === ligne.invite_par && !appel) {
      ctx.raccrocherDeux();
      rejoindre(salon.id, salon.conversation_id, salon.video, { camera: deux.camera });
      return;
    }
    arreterSonner();
    sonnerie = { salonId: salon.id, convId: salon.conversation_id, video: salon.video, par: ligne.invite_par };
    const s = sonnerie;
    ui.invitation.textContent = "";
    ui.invitation.append(
      creer("span", "", (salon.video ? "🎥 " : "📞 ") + ctx.nom(ligne.invite_par) + " vous invite à un appel de groupe"),
      bouton("bouton bouton-jaune bouton-petit", appel || deux ? "Quitter l'autre appel et rejoindre" : "✓ Rejoindre", () => {
        arreterSonner();
        if (ctx.appelDeux()) ctx.raccrocherDeux();
        rejoindre(s.salonId, s.convId, s.video);
      }),
      bouton("bouton bouton-contour-clair bouton-petit", "✕ Refuser", () => {
        arreterSonner();
        api({ action: "refuser", salon_id: s.salonId }).catch(() => {});
      })
    );
    ui.invitation.hidden = false;
    ctx.sonner(true);
    s.minuteur = setTimeout(arreterSonner, VIVANT_MS);
  }

  function arreterSonner() {
    if (!sonnerie) return;
    clearTimeout(sonnerie.minuteur);
    sonnerie = null;
    if (ui) ui.invitation.hidden = true;
    if (ctx) ctx.sonner(false);
  }

  function salonChange(salon) {
    if (!ctx || !salon || !salon.id) return;
    if (salon.termine_le && sonnerie && sonnerie.salonId === salon.id) arreterSonner();
    rafraichir();
  }

  // ---------- Bandeau « Appel en cours » ----------
  let tourBandeau = 0;
  async function rafraichir() {
    if (!ctx || !ui || ctx.invite) return;
    const tour = ++tourBandeau;
    const conv = ctx.conversationActive();
    const cacher = () => (ui.bandeau.hidden = true);
    if (!conv || appel) return cacher();
    const rep = await ctx.sb.from("messagerie_salons").select("id, conversation_id, video, termine_le").eq("conversation_id", conv).is("termine_le", null).maybeSingle();
    if (tour !== tourBandeau || !ui) return;
    if (!rep.data) return cacher();
    const m = await ctx.sb.from("messagerie_salon_membres").select("user_id, etat, maj_le").eq("salon_id", rep.data.id);
    if (tour !== tourBandeau || !ui) return;
    const dedans = (m.data || []).filter((l) => l.etat === "present" && Date.now() - Date.parse(l.maj_le) < VIVANT_MS).length;
    if (!dedans) return cacher();
    const salon = rep.data;
    ui.bandeau.textContent = "";
    ui.bandeau.append(
      creer("span", "", (salon.video ? "🎥" : "📞") + " Appel en cours — " + personnes(dedans)),
      bouton("bouton bouton-jaune bouton-petit", "Rejoindre", () => {
        if (ctx.appelDeux()) ctx.raccrocherDeux();
        arreterSonner();
        rejoindre(salon.id, salon.conversation_id, salon.video);
      })
    );
    ui.bandeau.hidden = false;
  }

  function conversation(id) {
    if (!ctx) return;
    // Un étudiant ne lance pas d'appel de groupe : pas de bouton d'appel dans un canal.
    const c = ctx.conversation(id);
    if (etudiant() && c && c.type === "canal") {
      ["btn-appel-audio", "btn-appel-video"].forEach((i) => {
        const b = document.getElementById(i);
        if (b) b.hidden = true;
      });
    }
    montrerInviter();
    rafraichir();
  }

  // ---------- Choisir les personnes ----------
  function occupees() {
    if (!appel) return 1; // moi
    let n = 1;
    appel.parts.forEach((p) => {
      if (p.etat === "present" || p.etat === "invite") n++;
    });
    return n;
  }

  const ICO_MODALE = {
    fermer: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    lien: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    agenda: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    copier: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    coche: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  };

  function piegerFocus(fond, boite, declencheur, surFermer) {
    const fermer = () => {
      document.removeEventListener("keydown", surTouche, true);
      fond.remove();
      if (surFermer) surFermer();
      if (declencheur && typeof declencheur.focus === "function" && document.contains(declencheur)) {
        declencheur.focus();
      }
    };
    const surTouche = (e) => {
      if (!document.contains(fond)) {
        document.removeEventListener("keydown", surTouche, true);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        fermer();
        return;
      }
      if (e.key === "Tab") {
        const focusables = [...boite.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])')]
          .filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const premier = focusables[0];
        const dernier = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === premier || !boite.contains(document.activeElement))) {
          e.preventDefault();
          dernier.focus();
        } else if (!e.shiftKey && (document.activeElement === dernier || !boite.contains(document.activeElement))) {
          e.preventDefault();
          premier.focus();
        }
      }
    };
    document.addEventListener("keydown", surTouche, true);
    fond.addEventListener("click", (e) => { if (e.target === fond) fermer(); });
    return fermer;
  }

  function creerTeteModale(titreTexte, fermer) {
    const tete = creer("div", "groupe-modale-tete");
    const h2 = creer("h2", "", titreTexte);
    const btnX = document.createElement("button");
    btnX.type = "button";
    btnX.className = "bouton appel-btn-rond msg-btn-rond groupe-modale-fermer";
    btnX.setAttribute("aria-label", "Fermer la fenêtre");
    btnX.setAttribute("data-tip", "Fermer");
    btnX.innerHTML = ICO_MODALE.fermer;
    btnX.addEventListener("click", fermer);
    tete.append(h2, btnX);
    return tete;
  }

  function choisir(titre, exclus, prises, confirmer, exterieur) {
    const declencheur = document.activeElement;
    const ancien = document.getElementById("groupe-choix");
    if (ancien) ancien.remove();
    const places = MAX - prises;
    const fond = creer("div", "groupe-choix");
    fond.id = "groupe-choix";
    const boite = creer("div", "groupe-boite");
    boite.setAttribute("role", "dialog");
    boite.setAttribute("aria-modal", "true");
    boite.setAttribute("aria-label", titre);
    const fermer = piegerFocus(fond, boite, declencheur);
    const reste = creer("p", "groupe-reste");
    reste.id = "groupe-reste";
    const alerte = creer("p", "groupe-alerte");
    alerte.id = "groupe-alerte";
    alerte.hidden = true;
    const liste = creer("div", "groupe-liste");
    const libres = ctx.membres().filter((m) => m.actif && m.user_id !== ctx.moi.user_id && !exclus.has(m.user_id));
    const cases = libres.map((m) => {
      const ligne = creer("label", "groupe-ligne");
      const c = creer("input", "");
      c.type = "checkbox";
      c.value = m.user_id;
      c.dataset.role = m.role || "";
      ligne.append(c, creer("span", "", m.nom_affiche), creer("span", "groupe-role", m.role === "etudiant" ? "Étudiant" : "Équipe"));
      liste.append(ligne);
      return c;
    });
    if (!libres.length) liste.append(creer("p", "", "Personne d'autre à inviter."));
    const ok = bouton("bouton bouton-jaune bouton-petit", "", () => {
      const ids = cases.filter((c) => c.checked).map((c) => c.value);
      fermer();
      confirmer(ids);
    });
    ok.id = "groupe-confirmer";
    const maj = () => {
      const n = cases.filter((c) => c.checked).length;
      const libre = places - n;
      reste.textContent = libre <= 0 ? "L'appel est plein." : n ? personnes(n) + " choisie" + (n > 1 ? "s" : "") + "." : "";
      cases.forEach((c) => (c.disabled = !c.checked && libre <= 0));
      ok.disabled = !n;
      ok.textContent = n ? "Appeler (" + n + ")" : "Cochez des personnes";
    };
    cases.forEach((c) => c.addEventListener("change", maj));
    const etudiants = cases.filter((c) => c.dataset.role === "etudiant");
    const tous = bouton("bouton bouton-contour-clair bouton-petit", "Tous les étudiants", () => {
      let libre = places - cases.filter((c) => c.checked).length;
      let laisses = 0;
      etudiants.forEach((c) => {
        if (c.checked) return;
        if (libre > 0) {
          c.checked = true;
          libre--;
        } else laisses++;
      });
      const collegueDehors = cases.some((c) => c.dataset.role !== "etudiant" && !c.checked);
      const avis = [];
      if (laisses) avis.push(laisses + " étudiant(s) non coché(s) : il n'y a plus de place dans l'appel.");
      if (libre <= 0 && collegueDehors) avis.push("Attention : il ne restera plus de place pour un collaborateur.");
      alerte.textContent = avis.join(" ");
      alerte.hidden = !avis.length;
      maj();
    });
    tous.id = "groupe-tous";
    tous.hidden = !etudiants.length;
    const corps = creer("div", "groupe-modale-corps");
    corps.append(tous, reste, alerte, liste);
    const pied = creer("div", "groupe-modale-pied");
    pied.append(ok, bouton("bouton bouton-contour-clair bouton-petit", "Annuler", fermer));
    if (inviteur && exterieur && places > 0) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bouton bouton-contour-clair bouton-petit groupe-btn-ico";
      b.id = "groupe-exterieur";
      b.innerHTML = ICO_MODALE.lien + "<span>Une personne de l'extérieur</span>";
      b.addEventListener("click", () => {
        fermer();
        exterieur();
      });
      pied.append(b);
    }
    boite.append(creerTeteModale(titre, fermer), corps, pied);
    fond.append(boite);
    document.body.append(fond);
    maj();
    const premier = boite.querySelector("input, button");
    if (premier) premier.focus();
  }

  // Nouvel appel depuis un canal.
  async function lancer(video) {
    if (!ctx || etudiant()) return;
    const conv = ctx.conversationActive();
    if (!conv) return;
    if (appel) return dire("Quittez d'abord l'appel en cours.");
    const demarrerAvec = async (ids) => {
      try {
        const cree = await api({ action: "creer", conversation_id: conv, video: video });
        if (!(await rejoindre(cree.salon_id, conv, video))) return;
        if (ids) await inviter(ids);
        else ouvrirInvitation(conv, cree.salon_id);
      } catch (e) {
        ctx.signaler(e);
      }
    };
    choisir("Appeler qui ?", new Set(), 1, demarrerAvec, () => demarrerAvec(null));
  }

  async function inviter(ids) {
    if (!appel || !ids.length) return;
    try {
      await api({ action: "inviter", salon_id: appel.salonId, user_ids: ids });
      ids.forEach((id) => {
        const p = personne(id);
        if (p.etat !== "present") p.etat = "invite";
      });
      rendre();
    } catch (e) {
      dire(e.message);
    }
  }

  function ajouter() {
    if (!appel || etudiant()) return;
    const exclus = new Set();
    appel.parts.forEach((p, id) => {
      if (p.etat === "present" || p.etat === "invite") exclus.add(id);
    });
    choisir("Ajouter à l'appel", exclus, occupees(), inviter, () => appel && ouvrirInvitation(appel.convId, appel.salonId));
  }

  function ajouterDepuisDeux() {
    const deux = ctx && ctx.appelDeux();
    if (!deux || etudiant()) return;
    const passerEnGroupe = async (ids) => {
      try {
        // Le serveur invite automatiquement l'autre personne de la conversation privée.
        const cree = await api({ action: "creer", conversation_id: deux.conv, video: deux.video });
        if (await rejoindre(cree.salon_id, deux.conv, deux.video, { garderDeux: true, camera: deux.camera })) {
          if (ids) await inviter(ids);
          ctx.raccrocherDeux();
          if (!ids) ouvrirInvitation(deux.conv, cree.salon_id);
        }
      } catch (e) {
        ctx.signaler(e);
      }
    };
    choisir("Ajouter à l'appel", new Set([deux.pair]), 2, passerEnGroupe, () => passerEnGroupe(null));
  }

  // ---------- Inviter une personne de l'extérieur ----------
  function montrerInviter() {
    if (ui && ui.bInviter) ui.bInviter.hidden = !inviteur || !ctx.conversationActive();
  }

  const quand = (iso) => new Date(iso).toLocaleString("fr-CA", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

  // Pendant un appel, le lien vaut 5 heures au plus et seulement pour cet appel (règle du serveur).
  function ouvrirInvitation(convId, salonId) {
    if (!inviteur) return;
    const declencheur = document.activeElement;
    const ancien = document.getElementById("groupe-choix");
    if (ancien) ancien.remove();
    const fond = creer("div", "groupe-choix");
    fond.id = "groupe-choix";
    const boite = creer("div", "groupe-boite groupe-boite-invite");
    boite.setAttribute("role", "dialog");
    boite.setAttribute("aria-modal", "true");
    boite.setAttribute("aria-label", "Inviter quelqu'un de l'extérieur");
    const fermer = piegerFocus(fond, boite, declencheur);

    const champ = (texte, el, aide) => {
      const l = creer("label", "groupe-champ", texte);
      l.append(el);
      if (aide) l.append(creer("small", "", aide));
      return l;
    };

    const cNom = creer("input", "");
    cNom.id = "invite-nom";
    cNom.maxLength = 60;
    cNom.autocomplete = "off";
    cNom.placeholder = "Prénom et nom";

    const cCourriel = creer("input", "");
    cCourriel.id = "invite-courriel";
    cCourriel.type = "email";
    cCourriel.maxLength = 200;
    cCourriel.autocomplete = "off";
    cCourriel.placeholder = "exemple@gmail.com";

    const cTelephone = creer("input", "");
    cTelephone.id = "invite-telephone";
    cTelephone.type = "tel";
    cTelephone.maxLength = 20;
    cTelephone.autocomplete = "off";
    cTelephone.placeholder = "819 555-1234";

    const cDuree = creer("select", "");
    cDuree.id = "invite-duree";
    [[5, "5 heures"], [24, "1 jour"], [168, "7 jours"], [720, "30 jours"]].forEach(([h, t]) => {
      const o = creer("option", "", t);
      o.value = h;
      cDuree.append(o);
    });

    const cPlanifie = creer("input", "");
    cPlanifie.id = "invite-planifie";
    cPlanifie.type = "datetime-local";

    const cDureeRdv = creer("select", "");
    cDureeRdv.id = "invite-duree-rdv";
    [[15, "15 min"], [30, "30 min"], [45, "45 min"], [60, "1 heure"], [90, "1 h 30"], [120, "2 heures"]].forEach(([m, t]) => {
      const o = creer("option", "", t);
      o.value = m;
      if (m === 30) o.selected = true;
      cDureeRdv.append(o);
    });

    const cSujet = creer("input", "");
    cSujet.id = "invite-sujet";
    cSujet.maxLength = 80;
    cSujet.autocomplete = "off";
    cSujet.placeholder = "Ex. : Démo Allo Réception, Point projet…";

    const etat = creer("p", "groupe-alerte");
    etat.id = "invite-etat";
    etat.setAttribute("role", "status");
    etat.hidden = true;
    const montrer = (t) => {
      etat.textContent = t;
      etat.hidden = !t;
    };

    const resultat = creer("div", "groupe-lien");
    resultat.id = "invite-resultat";
    resultat.hidden = true;
    const actives = creer("div", "groupe-invitations");
    actives.id = "invite-actives";

    let modePlanifier = false;

    const lister = async () => {
      const r = await api({ action: "lien_liste", conversation_id: convId });
      actives.textContent = "";
      if (!r.invitations || !r.invitations.length) return;
      actives.append(creer("h3", "", "Invitations actives"));
      r.invitations.forEach((i) => {
        const l = creer("div", "groupe-invitation");
        l.append(
          creer("span", "", (i.nom || "Sans nom") + " — " + (i.appel_seulement ? "cet appel seulement, " : "") + "jusqu'au " + quand(i.expire_le) + (i.utilise ? " (lien ouvert)" : "")),
          bouton("groupe-rappeler", "Annuler", async (e) => {
            e.target.disabled = true;
            try {
              await api({ action: "lien_annuler", id: i.id });
              await lister();
            } catch (err) {
              e.target.disabled = false;
              montrer(err.message);
            }
          })
        );
        actives.append(l);
      });
    };

    const creerLien = async () => {
      montrer("");
      if (cCourriel.value && !cCourriel.checkValidity()) return montrer("Vérifiez l'adresse courriel.");
      const planifIso = (!salonId && modePlanifier && cPlanifie.value) ? new Date(cPlanifie.value).toISOString() : undefined;
      bEnvoyer.disabled = true;
      try {
        const r = await api({
          action: "lien_creer", conversation_id: convId, salon_id: salonId || undefined,
          duree_h: Number(cDuree.value), nom: cNom.value,
          courriel: cCourriel.value.trim() || undefined,
          telephone: cTelephone.value.trim() || undefined,
          planifie_le: planifIso,
          duree_min: planifIso ? Number(cDureeRdv.value) : undefined,
          sujet: planifIso ? (cSujet.value.trim() || undefined) : undefined,
        });
        resultat.textContent = "";
        const c = creer("input", "");
        c.id = "invite-lien";
        c.readOnly = true;
        c.value = r.lien;
        c.setAttribute("aria-label", "Lien de l'invitation");
        c.addEventListener("focus", () => c.select());
        const texteCopie = r.planifie_le
          ? "Invitation appel vidéo Allo Réception" + (r.sujet ? " — " + r.sujet : "") + "\nDate et heure : " + quand(r.planifie_le) + " (" + r.duree_min + " min)\nRejoindre (aucun compte requis) : " + r.lien
          : r.lien;
        const copier = document.createElement("button");
        copier.type = "button";
        copier.id = "invite-copier";
        copier.className = "bouton bouton-jaune bouton-petit groupe-btn-ico";
        copier.innerHTML = ICO_MODALE.copier + "<span>" + (r.planifie_le ? "Copier l'invitation" : "Copier le lien") + "</span>";
        copier.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(texteCopie);
            copier.innerHTML = ICO_MODALE.coche + "<span>Copié</span>";
          } catch (_) {
            c.focus();
            montrer("Copiez le lien affiché.");
          }
        });
        const envois = [];
        if (r.courriel_envoye) envois.push("courriel envoyé à " + cCourriel.value.trim());
        if (r.sms_envoye) envois.push("texto envoyé au " + cTelephone.value.trim());
        const echecs = [];
        if (r.courriel_envoye === false) echecs.push("le courriel");
        if (r.sms_envoye === false) echecs.push("le texto");
        const phrase = envois.length && !echecs.length
          ? envois.join(" et ") + "."
          : echecs.length
            ? (envois.length ? envois.join(" et ") + ", mais " : "") + echecs.join(" et ") + " n'a pas pu partir. Copiez le lien ci-dessous."
            : (r.planifie_le ? "Rendez-vous vidéo planifié pour le " + quand(r.planifie_le) + "." : "Lien prêt. Envoyez-le par courriel, texto ou WhatsApp.");
        const pRes = creer("p", "invite-res-phrase");
        if (envois.length && !echecs.length) pRes.innerHTML = ICO_MODALE.coche;
        const spanPh = document.createElement("span");
        spanPh.textContent = phrase;
        pRes.appendChild(spanPh);

        const ligneActions = creer("div", "invite-res-actions");
        ligneActions.append(copier);
        if (r.lien_agenda) {
          const ag = document.createElement("a");
          ag.className = "bouton bouton-contour-clair bouton-petit groupe-btn-ico";
          ag.href = r.lien_agenda;
          ag.target = "_blank";
          ag.rel = "noopener noreferrer";
          ag.innerHTML = ICO_MODALE.agenda + "<span>Ajouter à Google Agenda</span>";
          ligneActions.append(ag);
        }
        resultat.append(
          pRes,
          c,
          ligneActions,
          creer("small", "", "Une seule personne, jusqu'au " + quand(r.expire_le) + (salonId ? " ou jusqu'à la fin de l'appel." : "."))
        );
        resultat.hidden = false;
        cNom.value = "";
        cCourriel.value = "";
        cTelephone.value = "";
        cPlanifie.value = "";
        cSujet.value = "";
        majBouton();
        lister().catch(() => {});
      } catch (e) {
        montrer(e.message);
      } finally {
        bEnvoyer.disabled = false;
      }
    };

    const bEnvoyer = bouton("bouton bouton-jaune bouton-petit", "", creerLien);
    bEnvoyer.id = "invite-envoyer";
    const majBouton = () => (bEnvoyer.textContent = (cCourriel.value.trim() || cTelephone.value.trim()) ? "Envoyer l'invitation" : "Créer un lien à copier");
    cCourriel.addEventListener("input", majBouton);
    cTelephone.addEventListener("input", majBouton);
    majBouton();

    // Intro courte + petit « i » pour les détails de confidentialité
    const introLigne = creer("div", "invite-intro");
    const introTxt = creer("p", "", "La personne entre avec un lien, sans compte. Vous l'acceptez à l'entrée.");
    const infoEnv = creer("div", "invite-info-env");
    const btnInfo = document.createElement("button");
    btnInfo.type = "button";
    btnInfo.className = "invite-info-btn";
    btnInfo.setAttribute("aria-label", "Plus d'informations sur la confidentialité");
    btnInfo.setAttribute("aria-expanded", "false");
    btnInfo.innerHTML = ICO_MODALE.info;
    const bulleInfo = creer("div", "invite-info-bulle", "Elle ne voit ni les messages ni les fichiers.");
    bulleInfo.setAttribute("role", "tooltip");
    bulleInfo.hidden = true;
    btnInfo.addEventListener("click", (e) => {
      e.stopPropagation();
      const o = bulleInfo.hidden;
      bulleInfo.hidden = !o;
      btnInfo.setAttribute("aria-expanded", String(o));
    });
    infoEnv.append(btnInfo, bulleInfo);
    introLigne.append(introTxt, infoEnv);

    const corps = creer("div", "groupe-modale-corps");
    corps.append(introLigne);

    // Choix Maintenant / Planifier (hors appel en cours)
    let blocPlanif = null;
    if (!salonId) {
      const seg = creer("div", "invite-mode-groupe");
      seg.setAttribute("role", "group");
      seg.setAttribute("aria-label", "Moment de l'appel");
      const btnMaintenant = document.createElement("button");
      btnMaintenant.type = "button";
      btnMaintenant.id = "invite-mode-maintenant";
      btnMaintenant.className = "invite-mode-btn actif";
      btnMaintenant.setAttribute("aria-pressed", "true");
      btnMaintenant.textContent = "Maintenant";
      const btnPlanifier = document.createElement("button");
      btnPlanifier.type = "button";
      btnPlanifier.id = "invite-mode-planifier";
      btnPlanifier.className = "invite-mode-btn";
      btnPlanifier.setAttribute("aria-pressed", "false");
      btnPlanifier.textContent = "Planifier";

      const majMode = (planif) => {
        modePlanifier = planif;
        btnMaintenant.classList.toggle("actif", !planif);
        btnMaintenant.setAttribute("aria-pressed", String(!planif));
        btnPlanifier.classList.toggle("actif", planif);
        btnPlanifier.setAttribute("aria-pressed", String(planif));
        if (blocPlanif) blocPlanif.hidden = !planif;
      };
      btnMaintenant.addEventListener("click", () => majMode(false));
      btnPlanifier.addEventListener("click", () => majMode(true));
      seg.append(btnMaintenant, btnPlanifier);
      corps.append(seg);
    }

    const noteFac = creer("p", "invite-note-facultatif", "Tout est facultatif");
    const grilleContact = creer("div", "invite-grille-2");
    grilleContact.append(
      champ("Courriel", cCourriel),
      champ("Téléphone", cTelephone, "Canada et États-Unis, 10 chiffres. Jamais enregistré.")
    );
    corps.append(noteFac, champ("Nom", cNom), grilleContact);

    if (salonId) {
      corps.append(creer("p", "groupe-reste", "Le lien dure 5 heures et s'arrête à la fin de cet appel."));
    } else {
      blocPlanif = creer("div", "invite-bloc-planif");
      blocPlanif.id = "invite-bloc-planif";
      blocPlanif.hidden = true;
      const grillePlanif = creer("div", "invite-grille-2");
      grillePlanif.append(
        champ("Date et heure", cPlanifie),
        champ("Durée du rendez-vous", cDureeRdv)
      );
      blocPlanif.append(grillePlanif, champ("Objet", cSujet));
      corps.append(blocPlanif);

      const options = document.createElement("details");
      options.className = "invite-options";
      const sum = document.createElement("summary");
      sum.textContent = "Plus d'options";
      options.append(sum, champ("Durée du lien", cDuree, "Prolongée automatiquement si vous planifiez une date plus loin."));
      corps.append(options);
    }

    corps.append(etat, resultat, actives);

    const pied = creer("div", "groupe-modale-pied");
    pied.append(bEnvoyer);

    boite.append(creerTeteModale("Inviter quelqu'un de l'extérieur", fermer), corps, pied);
    fond.append(boite);
    document.body.append(fond);
    cNom.focus();
    lister().catch(() => {});
  }

  async function gererInvite(action, id, btn) {
    const a = appel;
    if (!a) return;
    if (btn) btn.disabled = true;
    try {
      const r = await api({ action: action, salon_id: a.salonId, user_id: id });
      if (appel !== a) return;
      const p = personne(id);
      p.etat = action === "accepter" ? "invite" : "refuse";
      dire(r.flux_coupes === false ? "La personne est sortie, mais la coupure n'est pas confirmée. En cas de doute, raccrochez et refaites l'appel." : "");
      abonner();
      rendre();
    } catch (e) {
      if (appel === a) dire(e.message);
      if (btn) btn.disabled = false;
    }
  }

  // ---------- Entrer dans l'appel ----------
  async function rejoindre(salonId, convId, video, options) {
    if (!ctx || entree) return false;
    if (appel && appel.salonId === salonId) return true;
    if (appel) await quitter();
    entree = true;
    const c0 = ctx; // si la messagerie se ferme pendant l'entrée (déconnexion), ctx change
    let micro = null;
    let avis = "";
    let inscrit = false; // le serveur nous compte dans l'appel
    const abandonner = () => {
      if (micro) micro.stop();
      if (inscrit) c0.quitterEnPartant({ action: "quitter", salon_id: salonId });
      return false;
    };
    try {
      try {
        micro = (await navigator.mediaDevices.getUserMedia({ audio: true })).getAudioTracks()[0];
      } catch (_) {
        avis = "Aucun micro trouvé ou autorisé : vous écoutez seulement.";
      }
      if (ctx !== c0) return abandonner();
      // Au-delà de 6 personnes, le micro reste coupé à l'arrivée : on le sait avant d'entrer.
      const lignes = await c0.sb.from("messagerie_salon_membres").select("user_id, etat, maj_le").eq("salon_id", salonId);
      if (ctx !== c0) return abandonner();
      const autres = (lignes.data || []).filter((l) => l.user_id !== c0.moi.user_id && l.etat === "present" && Date.now() - Date.parse(l.maj_le) < VIVANT_MS).length;
      const nombreux = !!lignes.error || autres + 1 > SEUIL_MICRO_COUPE;
      const ouvert = !!micro && !nombreux;
      if (micro) micro.enabled = ouvert;
      const a = {
        salonId, convId, video, pc: null, file: Promise.resolve(), parts: new Map(), recus: new Map(), mids: new Map(),
        flux: { audio: micro, video: null, ecran: null }, envois: {}, gen: { video: 0, ecran: 0 },
        micro: ouvert, main: false, arrivee: Date.now(), debut: Date.now(), reprises: [],
      };
      await api({ action: "entrer", salon_id: salonId, micro: ouvert });
      inscrit = true;
      if (ctx !== c0) return abandonner();
      appel = a;
      if (!(options && options.garderDeux) && ctx.appelDeux()) ctx.raccrocherDeux();
      ui.panneau.hidden = false;
      ui.bandeau.hidden = true;
      const c = ctx.conversation(convId);
      ui.titre.textContent = c ? ctx.titre(convId) : "Appel de groupe";
      ecouterAppel(a);
      try {
        await connecter(a);
      } catch (e) {
        if (e.statut === 403 || e.statut === 410) throw e;
        await reconnecter(a); // négociation ratée : on recommence au lieu de rester muet
      }
      if (appel !== a) return false;
      await battement(a);
      if (appel !== a) return false;
      if (micro && nombreux) avis = "Micro coupé à l'arrivée (plus de " + SEUIL_MICRO_COUPE + " personnes). Cliquez sur « Micro » pour parler.";
      dire(avis);
      annoncer();
      rendre();
      programmerBattement(a);
      // Appel vidéo : la caméra s'allume à l'arrivée. En venant d'un appel à deux, elle garde l'état choisi (allumée ou coupée).
      // Au-delà de 6 personnes, elle reste éteinte, comme le micro.
      const filmer = options && options.camera !== undefined ? options.camera : video;
      if (filmer && !nombreux) basculerImage("video");
      a.horloge = setInterval(() => {
        const s = Math.floor((Date.now() - a.debut) / 1000);
        ui.duree.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
        quiParle(a);
      }, 1000);
      return true;
    } catch (e) {
      if (ctx !== c0) return abandonner();
      if (micro) micro.stop();
      if (appel) await quitter();
      ctx.signaler(e.statut ? e : new Error("Impossible de rejoindre l'appel. Vérifiez votre connexion et réessayez."));
      rafraichir();
      return false;
    } finally {
      entree = false;
    }
  }

  // Toutes les négociations passent à la file : deux en même temps casseraient la connexion.
  function enFile(a, travail) {
    const suite = a.file.then(() => (appel === a ? travail() : null));
    a.file = suite.catch((e) => console.warn("[appel de groupe]", e && e.message));
    return suite;
  }

  async function connecter(a) {
    // Même relais que les appels à deux (messagerie-turn), avec retour à STUN s'il ne répond pas.
    const serveurs = await ctx.relais();
    if (appel !== a) return;
    const pc = new RTCPeerConnection({ iceServers: serveurs, bundlePolicy: "max-bundle" });
    a.pc = pc;
    a.envois = {};
    a.mids = new Map();
    pc.ontrack = (e) => {
      const cle = a.mids.get(e.transceiver.mid);
      if (!cle) return;
      a.recus.set(cle, e.track);
      rendre();
    };
    pc.onconnectionstatechange = () => surveiller(a, pc);
    if (a.flux.audio) await enFile(a, () => publier(a, "audio", a.flux.audio));
    for (const type of ["video", "ecran"]) {
      if (a.flux[type]) await enFile(a, () => publier(a, type, a.flux[type]));
    }
  }

  async function publier(a, type, piste) {
    const pc = a.pc;
    const options = { direction: "sendonly" };
    if (type === "video") {
      try { piste.contentHint = "motion"; } catch (_) {}
      options.sendEncodings = [
        { rid: "f", maxBitrate: 2500000, maxFramerate: 30 },
        { rid: "h", scaleResolutionDownBy: 2, maxBitrate: 900000, maxFramerate: 30 },
        { rid: "q", scaleResolutionDownBy: 4, maxBitrate: 250000, maxFramerate: 20 },
      ];
    }
    const t = pc.addTransceiver(piste, options);
    await pc.setLocalDescription(await pc.createOffer());
    const r = await api({ action: "publier", salon_id: a.salonId, sdp: pc.localDescription.sdp, pistes: [{ mid: t.mid, nom: type }] });
    await pc.setRemoteDescription(r.sessionDescription);
    if (!r.publiees.includes(type)) throw new Error("Publication refusée.");
    a.envois[type] = t;
  }

  // ---------- Recevoir les autres ----------
  function personne(id) {
    let p = appel.parts.get(id);
    if (!p) {
      p = { etat: "invite", micro: true, main: false, pistes: [], media: null, demandes: new Map() };
      appel.parts.set(id, p);
    }
    if (!p.media && presences.has(id)) {
      p.media = presences.get(id);
      depuisPresence(p);
    }
    return p;
  }

  // Micro et main levée : ce que la personne annonce en direct gagne sur la base, qui peut avoir 15 s de retard.
  function depuisPresence(p) {
    if (!p.media) return;
    p.micro = !!p.media.m;
    p.main = !!p.media.h;
  }

  function depuisBase(p, ligne) {
    p.etat = ligne.etat;
    if (ligne.nom_invite) p.nom = ligne.nom_invite;
    if (ligne.nom) p.nom = ligne.nom;
    if (ligne.invite || ligne.nom_invite) p.invite = true;
    // Pas de présence en direct pour un invité (ni pour ce qu'un invité voit) : le serveur dit qui montre quoi.
    if (p.invite || ctx.invite) {
      if (ligne.medias) p.media = ligne.medias;
      else if (ligne.etat !== "present") p.media = null;
      if (p.media) depuisPresence(p);
    }
    if (!p.media) {
      p.micro = ligne.micro;
      p.main = ligne.main_levee;
    }
  }

  function presents() {
    let n = 1;
    if (appel) appel.parts.forEach((p) => p.etat === "present" && n++);
    return n;
  }

  const qualite = () => (presents() > 9 ? "q" : presents() > 4 ? "h" : "f");

  // Ce qu'une personne envoie : le son dès qu'elle publie, l'image seulement quand elle l'annonce allumée.
  function voulues(p) {
    const v = new Map();
    const m = p.media || {};
    if (p.pistes.includes("audio") || m.a) v.set("audio", 1);
    if (m.v) v.set("video", m.v);
    if (m.e) v.set("ecran", m.e);
    return v;
  }

  function oublier(a, id, p, type) {
    p.demandes.delete(type);
    a.recus.delete(id + ":" + type);
    a.mids.forEach((cle, mid) => cle === id + ":" + type && a.mids.delete(mid));
  }

  function abonner() {
    const a = appel;
    if (!a || !a.pc) return;
    enFile(a, async () => {
      const pc = a.pc;
      if (!pc) return;
      const liste = [];
      a.parts.forEach((p, id) => {
        const veux = p.etat === "present" ? voulues(p) : new Map();
        const arrivee = p.media && p.media.j;
        // La personne s'est reconnectée ou a rallumé une image : l'ancienne réception ne vaut plus rien.
        p.demandes.forEach((d, type) => {
          if (!veux.has(type) || veux.get(type) !== d.gen || (arrivee && d.j && d.j !== arrivee)) oublier(a, id, p, type);
        });
        veux.forEach((gen, type) => {
          if (p.demandes.has(type)) return;
          p.demandes.set(type, { gen: gen, j: arrivee });
          liste.push({ user_id: id, nom: type, qualite: type === "video" ? qualite() : undefined });
        });
      });
      rendre();
      // Plus il y a de monde, plus les images reçues sont légères, y compris celles déjà ouvertes.
      const q = qualite();
      if (a.qualite !== q) {
        const images = [...a.mids].filter(([, cle]) => cle.endsWith(":video")).map(([mid]) => ({ mid: mid, qualite: q }));
        if (images.length) await api({ action: "qualite", salon_id: a.salonId, pistes: images }).catch(() => {});
        a.qualite = q;
      }
      if (!liste.length) return;
      let r;
      try {
        r = await api({ action: "abonner", salon_id: a.salonId, pistes: liste });
      } catch (e) {
        liste.forEach((d) => a.parts.get(d.user_id).demandes.delete(d.nom));
        if (e.statut !== 409) throw e;
        return;
      }
      if (a.pc !== pc) return; // la connexion a été refaite entre-temps
      const recues = new Set();
      r.pistes.forEach((t) => {
        if (t.erreur || !t.mid) return;
        recues.add(t.user_id + ":" + t.nom);
        a.mids.set(t.mid, t.user_id + ":" + t.nom);
      });
      // Pas encore disponible : on redemandera au prochain changement.
      liste.forEach((d) => !recues.has(d.user_id + ":" + d.nom) && a.parts.get(d.user_id).demandes.delete(d.nom));
      if (r.sessionDescription) {
        try {
          await pc.setRemoteDescription(r.sessionDescription);
          await pc.setLocalDescription(await pc.createAnswer());
          await api({ action: "repondre", salon_id: a.salonId, sdp: pc.localDescription.sdp });
        } catch (e) {
          console.warn("[appel de groupe] réponse refusée :", e.message);
          if (a.pc === pc) reconnecter(a); // sans cela, la personne resterait muette
          return;
        }
      }
      rendre();
    }).catch(() => {});
  }

  // ---------- Ce qui change pendant l'appel ----------
  function ecouterAppel(a) {
    const changer = ({ new: l }) => {
      if (appel !== a || !l || l.user_id === ctx.moi.user_id) return;
      const p = personne(l.user_id);
      depuisBase(p, l);
      if (p.invite && l.pistes_le !== p.pistesLe) {
        p.pistesLe = l.pistes_le;
        battementBientot(a); // sa caméra ou son écran vient de changer
      }
      abonner();
      rendre();
    };
    const filtre = "salon_id=eq." + a.salonId;
    a.canal = ctx.sb
      .channel("messagerie-salon-" + a.salonId)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messagerie_salon_membres", filter: filtre }, changer)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messagerie_salon_membres", filter: filtre }, changer)
      .subscribe();
  }

  // Le suivant n'est programmé qu'après la réponse : jamais deux à moins de 15 secondes.
  function programmerBattement(a) {
    a.battre = setTimeout(async () => {
      await battement(a);
      if (appel === a) programmerBattement(a);
    }, ctx.invite ? BATTEMENT_INVITE_MS : BATTEMENT_MS);
  }

  function battementBientot(a) {
    clearTimeout(a.bientot);
    a.bientot = setTimeout(() => battement(a), 400);
  }

  async function battement(a) {
    if (appel !== a) return;
    let r;
    try {
      r = await api({ action: "battement", salon_id: a.salonId, micro: a.micro, main_levee: a.main });
    } catch (e) {
      if (appel !== a) return;
      if (e.statut === 410) return quitter("Cet appel est terminé.");
      if (e.statut === 403) return quitter(e.message);
      if (e.statut === 409) return reconnecter(a);
      return dire("Connexion coupée, reconnexion…");
    }
    if (appel !== a) return;
    r.participants.forEach((x) => {
      if (x.user_id === ctx.moi.user_id) return;
      const p = personne(x.user_id);
      depuisBase(p, x);
      p.pistes = x.pistes;
    });
    abonner();
    rendre();
  }

  // ---------- Connexion coupée ----------
  function surveiller(a, pc) {
    if (appel !== a || a.pc !== pc) return;
    const etat = pc.connectionState;
    clearTimeout(a.coupure);
    if (etat === "connected") {
      a.essais = 0;
      if (ui.messages.textContent.startsWith("Connexion")) dire("");
    } else if (etat === "disconnected" || etat === "failed") {
      dire("Connexion coupée, reconnexion…");
      a.coupure = setTimeout(() => reconnecter(a), etat === "failed" ? 0 : 8000);
    }
  }

  async function reconnecter(a) {
    if (appel !== a) return;
    if (a.reconnexion) {
      a.aRefaire = true;
      return;
    }
    a.reprises = a.reprises.filter((t) => Date.now() - t < 60000);
    if (a.reprises.length >= 3) return quitter("La connexion échoue à répétition. Utilisez « Rejoindre » pour réessayer.");
    a.reprises.push(Date.now());
    a.reconnexion = true;
    dire("Connexion coupée, reconnexion…");
    for (let essai = 0; essai < 3 && appel === a; essai++) {
      try {
        await api({ action: "entrer", salon_id: a.salonId, micro: a.micro });
        if (a.pc) a.pc.close();
        a.pc = null;
        a.recus = new Map();
        a.parts.forEach((p) => p.demandes.clear());
        a.arrivee = Date.now();
        a.file = Promise.resolve();
        await connecter(a);
        a.reconnexion = false;
        annoncer();
        dire("");
        if (a.aRefaire) {
          a.aRefaire = false;
          return reconnecter(a);
        }
        abonner();
        return;
      } catch (e) {
        if (e.statut === 409 || e.statut === 410 || e.statut === 403) return quitter(e.message);
        await pause(3000);
      }
    }
    a.reconnexion = false;
    if (appel === a) quitter("Connexion perdue. Utilisez « Rejoindre » quand le réseau revient.");
  }

  // ---------- Micro, caméra, écran, main ----------
  function annoncer() {
    if (!ctx) return;
    const a = appel;
    if (ctx.invite) {
      if (a) battementBientot(a);
      return;
    }
    ctx.annoncer(a ? { a: a.flux.audio ? 1 : 0, v: a.flux.video ? a.gen.video : 0, e: a.flux.ecran ? a.gen.ecran : 0, m: a.micro ? 1 : 0, h: a.main ? 1 : 0, j: a.arrivee } : null);
  }

  function presence(etat) {
    const suivant = new Map();
    Object.keys(etat || {}).forEach((id) => {
      // Plusieurs onglets ouverts : on garde celui qui est dans l'appel (le plus récent).
      const dans = etat[id].filter((x) => x.appel).sort((x, y) => x.appel.j - y.appel.j);
      if (dans.length) suivant.set(id, dans[dans.length - 1].appel);
    });
    presences = suivant;
    if (!appel) return rafraichir();
    appel.parts.forEach((p, id) => {
      if (p.invite) return;
      p.media = suivant.get(id) || null;
      depuisPresence(p);
    });
    abonner();
    rendre();
  }

  function basculerMicro() {
    const a = appel;
    if (!a || !a.flux.audio) return dire("Aucun micro trouvé : vous écoutez seulement.");
    a.micro = !a.micro;
    a.flux.audio.enabled = a.micro;
    dire("");
    annoncer();
    rendre();
  }

  function basculerMain() {
    if (!appel) return;
    appel.main = !appel.main;
    annoncer();
    rendre();
  }

  // Caméra et écran : éteindre ferme la publication (et la lumière de la caméra) ; rallumer en crée une neuve.
  async function basculerImage(type) {
    const a = appel;
    if (!a || a.occupe) return;
    a.occupe = true;
    try {
      if (a.flux[type]) {
        await eteindre(a, type);
        return;
      }
      let piste;
      try {
        const flux = type === "ecran"
          ? await navigator.mediaDevices.getDisplayMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: false })
          : await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280, min: 640 }, height: { ideal: 720, min: 360 }, frameRate: { ideal: 30, max: 30 }, facingMode: "user" } });
        piste = flux.getVideoTracks()[0];
      } catch (_) {
        dire(type === "ecran" ? "Partage d'écran annulé ou non permis." : "Aucune caméra trouvée ou autorisée.");
        return;
      }
      if (appel !== a) return piste.stop();
      a.flux[type] = piste;
      piste.onended = () => eteindre(a, type); // bouton « Arrêter le partage » du navigateur, ou caméra débranchée
      try {
        await enFile(a, () => publier(a, type, piste));
      } catch (e) {
        piste.stop();
        a.flux[type] = null;
        await reconnecter(a); // la connexion est restée à moitié négociée : on la refait
        if (appel === a) dire(type === "ecran" ? "Le partage d'écran n'a pas démarré. Réessayez." : "La caméra n'a pas démarré. Réessayez.");
        return;
      }
      a.gen[type]++;
      annoncer();
    } finally {
      a.occupe = false;
      rendre();
    }
  }

  async function eteindre(a, type) {
    const piste = a.flux[type];
    if (!piste) return;
    a.flux[type] = null;
    piste.stop();
    const t = a.envois[type];
    delete a.envois[type];
    if (appel !== a) return;
    annoncer();
    rendre();
    if (!t) return;
    await enFile(a, async () => {
      await t.sender.replaceTrack(null);
      await api({ action: "fermer", salon_id: a.salonId, mids: [t.mid] });
    }).catch(() => {});
  }

  // ---------- Affichage ----------
  function tuile(id) {
    let t = ui.tuiles.get(id);
    if (!t) {
      const bloc = creer("figure", "groupe-tuile" + (ctx && ctx.moi && id === ctx.moi.user_id ? " moi" : ""));
      const video = creer("video", "");
      video.autoplay = true;
      video.playsInline = true;
      video.muted = true; // le son passe par des lecteurs séparés
      const initiale = creer("span", "groupe-initiale");
      const legende = creer("figcaption", "");
      bloc.append(video, initiale, legende);
      ui.grille.append(bloc);
      t = { bloc, video, initiale, legende };
      ui.tuiles.set(id, t);
    }
    return t;
  }

  function brancher(el, piste) {
    const actuelle = el.srcObject && el.srcObject.getTracks()[0];
    if (actuelle === (piste || undefined)) return;
    el.srcObject = piste ? new MediaStream([piste]) : null;
    if (piste) el.play().catch(() => {});
  }

  // La petite bulle montre la personne qui parle (la dernière entendue tant que personne d'autre ne parle).
  function quiParle(a) {
    if (!a.pc || !a.pc.getReceivers) return;
    const niveaux = new Map();
    a.pc.getReceivers().forEach((r) => {
      const s = r.getSynchronizationSources ? r.getSynchronizationSources()[0] : null;
      if (s && s.audioLevel) niveaux.set(r.track, s.audioLevel);
    });
    let fort = 0.02;
    let qui = null;
    a.recus.forEach((piste, cle) => {
      const n = cle.endsWith(":audio") && niveaux.get(piste);
      if (n > fort) {
        fort = n;
        qui = cle.slice(0, -6);
      }
    });
    if (!qui || qui === a.vedette) return;
    a.vedette = qui;
    montrerVedette(a);
  }

  function montrerVedette(a) {
    const moi = ctx.moi.user_id;
    const autres = [...ui.tuiles.keys()].filter((id) => id !== moi);
    const choisie = autres.includes(a.vedette)
      ? a.vedette
      : autres.find((id) => !ui.tuiles.get(id).video.hidden) || autres[0] || moi;
    ui.tuiles.forEach((t, id) => t.bloc.classList.toggle("vedette", id === choisie));
  }

  function rendre() {
    const a = appel;
    if (!a || !ui) return;
    const moi = ctx.moi.user_id;
    const gens = [[moi, { etat: "present", micro: a.micro, main: a.main }]];
    a.parts.forEach((p, id) => p.etat === "present" && gens.push([id, p]));
    ui.compteur.textContent = personnes(gens.length);
    ui.grille.dataset.n = String(Math.min(16, gens.length));
    const vus = new Set();
    const sons = new Set();
    let ecran = null;
    const partageurs = [];
    gens.forEach(([id, p]) => {
      vus.add(id);
      const t = tuile(id);
      const image = id === moi ? a.flux.video : p.media && p.media.v ? a.recus.get(id + ":video") : null;
      brancher(t.video, image);
      t.video.hidden = !image;
      t.initiale.hidden = !!image;
      t.initiale.textContent = (nomDe(id) || "?").trim().charAt(0).toUpperCase();
      t.legende.textContent = nom(id) + " " + (p.micro ? "🎙️" : "🔇") + (p.main ? " ✋" : "");
      if (p.invite && inviteur && !t.sortir) {
        t.sortir = bouton("groupe-sortir", "Faire sortir", (e) => confirm("Faire sortir " + nomDe(id) + " ?") && gererInvite("expulser", id, e.target));
        t.bloc.append(t.sortir);
      }
      t.bloc.classList.toggle("main", !!p.main);
      t.bloc.dataset.id = id;
      const partage = id === moi ? a.flux.ecran : p.media && p.media.e ? a.recus.get(id + ":ecran") || true : null;
      if (partage) {
        partageurs.push(id);
        if (partage !== true) ecran = partage;
      }
      const son = id !== moi && a.recus.get(id + ":audio");
      if (son) {
        sons.add(id);
        let el = ui.sons.querySelector('[data-id="' + id + '"]');
        if (!el) {
          el = creer("audio", "");
          el.autoplay = true;
          el.dataset.id = id;
          ui.sons.append(el);
        }
        brancher(el, son);
      }
    });
    ui.tuiles.forEach((t, id) => {
      if (!vus.has(id)) {
        t.bloc.remove();
        ui.tuiles.delete(id);
      }
    });
    ui.sons.querySelectorAll("audio").forEach((el) => !sons.has(el.dataset.id) && el.remove());

    montrerVedette(a);

    brancher(ui.ecran, ecran);
    ui.panneau.classList.toggle("avec-ecran", !!ecran);
    ui.ecran.hidden = !ecran;
    ui.partage.textContent = "";
    ui.partage.hidden = !partageurs.length;
    if (partageurs.length) {
      const jePartage = partageurs.includes(moi);
      const autres = partageurs.filter((i) => i !== moi).map((i) => nomDe(i));
      const phrases = [];
      if (jePartage) phrases.push("Vous partagez votre écran.");
      if (autres.length) phrases.push(autres.join(" et ") + (autres.length > 1 ? " partagent leur écran." : " partage son écran."));
      ui.partage.append(creer("span", "", "🖥️ " + phrases.join(" ")));
      if (ecran && ui.ecran.requestFullscreen) {
        ui.partage.append(bouton("bouton bouton-contour-clair bouton-petit", "⛶ Plein écran", () => {
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else ui.ecran.requestFullscreen().catch(() => {});
        }));
      }
      if (jePartage) ui.partage.append(bouton("bouton bouton-danger bouton-petit", "Arrêter le partage", () => basculerImage("ecran")));
    }

    // Refait seulement quand la liste change : sinon le bouton disparaîtrait sous le doigt.
    const enAttente = [...a.parts].filter(([, p]) => p.etat === "attente");
    const cleAttente = enAttente.map(([id, p]) => id + p.nom).join();
    if (ui.attentes.dataset.cle !== cleAttente) {
      ui.attentes.dataset.cle = cleAttente;
      ui.attentes.textContent = "";
      enAttente.forEach(([id, p]) => {
        const l = creer("div", "groupe-bandeau");
        l.append(creer("span", "", "👋 " + p.nom + " veut entrer"));
        if (inviteur) {
          l.append(
            bouton("bouton bouton-jaune bouton-petit", "Accepter", (e) => gererInvite("accepter", id, e.target)),
            bouton("bouton bouton-contour-clair bouton-petit", "Refuser", (e) => gererInvite("expulser", id, e.target))
          );
        }
        ui.attentes.append(l);
      });
    }

    ui.absents.textContent = "";
    a.parts.forEach((p, id) => {
      if (p.etat === "present" || p.etat === "attente") return;
      const etat = p.invite && p.etat === "refuse" ? "n'est plus dans l'appel" : p.invite && p.etat === "invite" ? "arrive…" : p.invite && p.etat === "sans_reponse" ? "n'attend plus" : ETATS[p.etat] || p.etat;
      const ligne = creer("span", "groupe-absent", nomDe(id) + " " + etat);
      if (!etudiant() && !p.invite && p.etat !== "invite") ligne.append(bouton("groupe-rappeler", "Rappeler", () => inviter([id])));
      ui.absents.append(ligne);
    });

    const icone = window.AlloBulle.icone;
    ui.bMicro.disabled = !a.flux.audio;
    icone(ui.bMicro, !a.flux.audio ? "Aucun micro" : a.micro ? "Micro" : "Micro coupé", !a.micro, { type: "micro" });
    icone(ui.bCam, a.flux.video ? "Caméra allumée" : "Caméra éteinte", !a.flux.video, { type: "camera" });
    icone(ui.bEcran, a.flux.ecran ? "Arrêter le partage" : "Partager l'écran", false, {
      type: "ecran",
      partageActif: !!a.flux.ecran,
    });
    icone(ui.bMain, a.main ? "Baisser la main" : "Lever la main", false, {
      type: "main",
      actif: !!a.main,
    });
  }

  // ---------- Quitter ----------
  function liberer(a) {
    clearTimeout(a.battre);
    clearTimeout(a.bientot);
    clearInterval(a.horloge);
    clearTimeout(a.coupure);
    ["audio", "video", "ecran"].forEach((type) => {
      if (a.flux[type]) a.flux[type].stop();
      a.flux[type] = null;
    });
    if (a.pc) a.pc.close();
    if (a.canal && ctx) ctx.sb.removeChannel(a.canal);
  }

  async function quitter(info) {
    const a = appel;
    if (!a) return;
    appel = null;
    liberer(a);
    if (ui) {
      ui.panneau.hidden = true;
      ui.tuiles.forEach((t) => t.bloc.remove());
      ui.tuiles.clear();
      ui.sons.textContent = "";
      ui.ecran.srcObject = null;
      ui.duree.textContent = "";
      dire("");
      const choix = document.getElementById("groupe-choix");
      if (choix) choix.remove();
    }
    annoncer();
    if (info && ctx) ctx.informer(info);
    if (ctx && ctx.fini) ctx.fini(info);
    try {
      await api({ action: "quitter", salon_id: a.salonId });
    } catch (_) {}
    rafraichir();
  }

  // Onglet fermé ou page quittée : on coupe tout de suite micro, caméra et écran.
  window.addEventListener("pagehide", () => {
    const a = appel;
    if (!a) return;
    appel = null;
    liberer(a);
    if (ui) ui.panneau.hidden = true;
    ctx.quitterEnPartant({ action: "quitter", salon_id: a.salonId });
  });

  window.AlloGroupe = {
    demarrer,
    arreter,
    conversation,
    lancer,
    rejoindre, // page d'un invité (appel-invite.js)
    presence,
    rafraichir,
    enAppel: () => !!appel || entree,
    appelDeux: (actif) => {
      if (ui && ui.bAjoutDeux) ui.bAjoutDeux.hidden = !actif;
    },
  };
})();
