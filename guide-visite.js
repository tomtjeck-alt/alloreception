// Visite guidée interactive avec flèche dorée — fonctionne pour TOUS les profils (Clients, Équipe/Collaborateurs, Administrateur).
(function () {
  "use strict";

  const PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const CLE_LS = "allo_guide_v2_" + PAGE;

  const SCENARIOS = {
    "espace-client.html": [
      { sel: 'a[href="suite-pme.html"]', titre: "🧰 Suite PME", txt: "Ouvrez votre espace de gestion privé : CRM clients, devis & factures Canada (TPS/TVQ/TVH), agenda, signatures façon DocuSign et tickets SAV." },
      { sel: 'a[href="installation.html"]', titre: "⚙️ Mes réglages", txt: "Modifiez les horaires, services, consignes de votre réceptionniste IA, votre agenda Google et vos transferts d'appels." },
      { sel: "#bouton-portail", titre: "💳 Abonnement et factures", txt: "Consultez votre forfait actif, vos factures Stripe ou changez de forfait à tout moment." },
      { sel: "#liste-appels, #tableau", titre: "📞 Vos appels reçus", txt: "Retrouvez ici chaque appel répondu par votre réceptionniste, avec résumé, motif, coordonnées du client et suivi." },
    ],
    "installation.html": [
      { sel: "form, main h1", titre: "⚙️ Configuration de votre réceptionniste", txt: "Renseignez le nom de votre entreprise, votre métier, vos horaires et vos consignes : votre réceptionniste IA s'adapte immédiatement." },
      { sel: 'button[type="submit"]', titre: "💾 Enregistrer", txt: "Cliquez ici après vos modifications pour mettre à jour votre réceptionniste en temps réel." },
    ],
    "equipe.html": [
      { sel: 'a[href="suite-pme.html"]', titre: "🧰 Suite PME", txt: "Accédez au CRM, aux devis/factures, à l'agenda, aux signatures façon DocuSign et aux tickets SAV d'Allo Réception." },
      { sel: 'a[href="outils-pdf.html"]', titre: "📄 Outils PDF", txt: "Convertissez Word/images en PDF, modifiez un PDF façon Adobe, ajoutez des filigranes avancés ou fusionnez des fichiers." },
      { sel: '#eq-nav a[data-vers="mon-espace"]', titre: "👤 Mon espace", txt: "Consultez vos tâches assignées, votre progression et enregistrez votre avancée du jour." },
      { sel: '#eq-nav a[data-vers="clients"], #eq-nav a[data-vers="prospects"]', titre: "🏢 Clients & Prospects", txt: "Suivez les entreprises clientes et les prospects B2B en cours." },
      { sel: '#eq-nav a[data-vers="a-realiser"]', titre: "✅ À réaliser", txt: "Consultez la feuille de route et les prochaines priorités de l'équipe." },
    ],
    "taches.html": [
      { sel: 'a[href="messagerie.html"]', titre: "💬 Messagerie", txt: "Discutez avec l'équipe et lancez des appels audio/vidéo avec prise de notes automatique." },
      { sel: 'a[href="courriel.html"]', titre: "✉️ Courriel", txt: "Ouvrez votre boîte professionnelle @alloreception.ca pour écrire aux clients et collègues avec pièces jointes." },
      { sel: 'a[href="suite-pme.html"]', titre: "🧰 Suite PME", txt: "Gérez les clients, factures, rendez-vous et signatures électroniques façon DocuSign." },
      { sel: "#form-tache, #liste-taches, main h1", titre: "📋 Comment fonctionnent les Tâches ?", txt: "Chaque tâche représente une action précise à accomplir. Ouvrez-la pour lire les instructions, marquer votre avancement et soumettre votre travail pour validation." },
    ],
    "messagerie.html": [
      { sel: 'a[href="courriel.html"]', titre: "✉️ Courriel", txt: "Passez directement à votre boîte courriel @alloreception.ca." },
      { sel: 'a[href="suite-pme.html"]', titre: "🧰 Suite PME", txt: "Ouvrez le CRM, la facturation, l'agenda, les signatures DocuSign et les tickets SAV." },
      { sel: "#btn-appel-audio, #btn-appel-video, .msg-entete-actions", titre: "📞 Appels, Notes auto & Vidéo HD", txt: "Lancez un appel audio ou vidéo : pendant l'appel, cliquez sur « Notes » pour transcrire automatiquement et générer un compte-rendu PDF/Word, ou « Enregistrer » pour filmer en HD." },
      { sel: "#msg-liste-canaux, #liste-conversations", titre: "👥 Canaux & Discussions privées", txt: "Choisissez un canal d'équipe ou cliquez sur un collègue pour démarrer une discussion directe." },
    ],
    "courriel.html": [
      { sel: "#btn-nouveau", titre: "✏️ Nouveau message + Pièces jointes", txt: "Cliquez ici pour écrire un courriel depuis votre adresse @alloreception.ca avec votre signature officielle et le bouton 📎 Joindre un fichier / PDF." },
      { sel: ".boite-dossiers, #liste-dossiers", titre: "📂 Dossiers", txt: "Naviguez entre Boîte de réception, Envoyés, Brouillons, Favoris, Archives et Corbeille." },
      { sel: "#btn-repondre", titre: "↩ Répondre & Transférer", txt: "Répondez directement à un client (les réponses reviennent automatiquement dans ce fil) ou transférez le message." },
      { sel: 'a[href="suite-pme.html"]', titre: "🧰 Suite PME", txt: "Ouvrez vos 5 modules métiers (CRM, factures, agenda, signatures DocuSign, SAV)." },
    ],
    "outils-pdf.html": [
      { sel: '.pdf-onglet[data-mode="word"], .pdf-onglets', titre: "📄 Convertir & Fusionner", txt: "Transformez vos fichiers Word (.docx), images ou textes en PDF, ou fusionnez plusieurs PDF en 100 % privé (dans votre navigateur)." },
      { sel: '.pdf-onglet[data-mode="editer"]', titre: "✍️ Éditeur PDF façon Adobe", txt: "Cliquez sur n'importe quel texte d'un PDF pour le modifier, surligner, masquer, signer ou ajouter un texte avec la police de votre choix." },
      { sel: '.pdf-onglet[data-mode="filigrane"]', titre: "💧 Filigranes avancés", txt: "Ajoutez des filigranes répétés (1 à 200 fois), à tous les angles et dans toutes les zones de la page." },
      { sel: 'a[href="suite-pme.html"]', titre: "🧰 Suite PME", txt: "Accédez aux signatures à distance façon DocuSign et aux autres modules PME." },
    ],
    "suite-pme.html": [
      { sel: '.pme-onglet[data-onglet="crm"]', titre: "1/5 · 👥 CRM Clients", txt: "Centralisez vos clients et importez en 1 clic les appelants de votre réceptionniste IA." },
      { sel: '.pme-onglet[data-onglet="factures"]', titre: "2/5 · 🧾 Devis & Factures Canada", txt: "Créez devis et factures avec calcul automatique TPS/TVQ (QC) ou TVH (ON) et export PDF en 1 clic." },
      { sel: '.pme-onglet[data-onglet="agenda"]', titre: "3/5 · 📅 Agenda & RDV", txt: "Planifiez vos rendez-vous et exportez-les vers Google Calendar, Outlook ou Apple (.ics)." },
      { sel: '.pme-onglet[data-onglet="signatures"]', titre: "4/5 · ✍️ Signatures (façon DocuSign)", txt: "Joignez un contrat PDF : la flèche jaune guide votre client pour signer directement sur le PDF, et les copies certifiées reviennent par courriel." },
      { sel: '.pme-onglet[data-onglet="tickets"]', titre: "5/5 · 🎫 Tickets SAV & Urgences", txt: "Suivez les urgences clients par priorité et assignez-les à votre équipe." },
    ],
    "admin.html": [
      { sel: '.admin-nav a[data-vers="pilote"]', titre: "⚡ Agent Pilote", txt: "Votre assistant de direction connecté en temps réel aux chiffres d'Allo Réception." },
      { sel: '.admin-nav a[data-vers="clients"]', titre: "🏢 Clients", txt: "Gérez les entreprises inscrites, les numéros de téléphone et les campagnes bonus." },
      { sel: '.admin-nav a[data-vers="equipe"]', titre: "👥 Équipe", txt: "Ajoutez de nouveaux collaborateurs @alloreception.ca, suivez leurs accès et leurs tâches." },
      { sel: '.admin-nav a[data-vers="comptes"]', titre: "💵 Comptes à payer", txt: "Suivez vos fournisseurs, dépenses et obligations administratives." },
    ],
  };

  const etapesPage = SCENARIOS[PAGE];
  if (!etapesPage) return;

  function estVisible(el) {
    if (!el) return false;
    const st = getComputedStyle(el);
    if (st.display === "none" || st.visibility === "hidden" || el.hidden) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function trouverEtapesVisibles() {
    const out = [];
    for (const et of etapesPage) {
      const candidats = et.sel.split(",").map((s) => s.trim());
      let el = null;
      for (const s of candidats) {
        const found = document.querySelector(s);
        if (estVisible(found)) { el = found; break; }
      }
      if (el) out.push({ el, titre: et.titre, txt: et.txt });
    }
    return out;
  }

  function lancerVisite(forcer) {
    try {
      if (!forcer && localStorage.getItem(CLE_LS) === "1") return;
    } catch (_) {}

    const etapes = trouverEtapesVisibles();
    if (!etapes.length) return;

    document.querySelectorAll(".allo-tour-bulle").forEach((x) => x.remove());
    document.querySelectorAll(".allo-tour-cible").forEach((x) => x.classList.remove("allo-tour-cible"));

    let idx = 0;
    const bulle = document.createElement("div");
    bulle.className = "allo-tour-bulle";
    bulle.setAttribute("role", "dialog");
    document.body.appendChild(bulle);

    function fermer() {
      document.querySelectorAll(".allo-tour-cible").forEach((x) => x.classList.remove("allo-tour-cible"));
      bulle.remove();
      try { localStorage.setItem(CLE_LS, "1"); } catch (_) {}
    }

    function afficher() {
      document.querySelectorAll(".allo-tour-cible").forEach((x) => x.classList.remove("allo-tour-cible"));
      const et = etapes[idx];
      if (!et || !estVisible(et.el)) { fermer(); return; }
      et.el.classList.add("allo-tour-cible");
      et.el.scrollIntoView({ behavior: "smooth", block: "center" });

      setTimeout(() => {
        const r = et.el.getBoundingClientRect();
        const w = 325;
        const left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left));
        const espaceBas = window.innerHeight - r.bottom;
        const enHaut = espaceBas < 170 && r.top > 170;
        const top = enHaut ? Math.max(12, r.top - 155) : Math.min(window.innerHeight - 160, r.bottom + 12);
        const fx = Math.max(18, Math.min(w - 30, r.left + r.width / 2 - left - 9));

        bulle.style.left = left + "px";
        bulle.style.top = top + "px";
        bulle.innerHTML =
          '<div class="allo-tour-fleche ' + (enHaut ? "bas" : "haut") + '" style="left:' + fx + 'px"></div>' +
          '<div class="allo-tour-titre">' + et.titre + " (" + (idx + 1) + "/" + etapes.length + ")</div>" +
          "<div>" + et.txt + "</div>" +
          '<div class="allo-tour-actions">' +
          '<button type="button" class="allo-tour-btn-passer">Passer</button>' +
          '<button type="button" class="allo-tour-btn-suivant">' + (idx === etapes.length - 1 ? "✓ C'est parti !" : "Suivant →") + "</button>" +
          "</div>";

        bulle.querySelector(".allo-tour-btn-passer").onclick = fermer;
        bulle.querySelector(".allo-tour-btn-suivant").onclick = () => {
          idx++;
          if (idx >= etapes.length) fermer();
          else afficher();
        };
      }, 120);
    }

    afficher();
  }

  // Bouton flottant discret et déplaçable « ❓ Guide » pour relancer la visite à tout moment
  const CLE_POS = "allo_guide_fab_pos";
  const fab = document.createElement("button");
  fab.type = "button";
  fab.className = "allo-tour-fab";
  fab.textContent = "❓ Guide";
  fab.title = "Cliquer pour la visite guidée — Glisser pour déplacer";

  function appliquerPositionFab(x, y) {
    const w = fab.offsetWidth || 96;
    const h = fab.offsetHeight || 36;
    const cx = Math.max(8, Math.min(window.innerWidth - w - 8, x));
    const cy = Math.max(8, Math.min(window.innerHeight - h - 8, y));
    fab.style.left = cx + "px";
    fab.style.top = cy + "px";
    fab.style.right = "auto";
    fab.style.bottom = "auto";
    return { x: cx, y: cy };
  }

  document.body.appendChild(fab);

  try {
    const sauve = JSON.parse(localStorage.getItem(CLE_POS) || "null");
    if (sauve && typeof sauve.x === "number" && typeof sauve.y === "number") {
      appliquerPositionFab(sauve.x, sauve.y);
    }
  } catch (_) {}

  let dragActif = false;
  let aDeplace = false;
  let departX = 0;
  let departY = 0;
  let decX = 0;
  let decY = 0;

  fab.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const rect = fab.getBoundingClientRect();
    dragActif = true;
    aDeplace = false;
    departX = e.clientX;
    departY = e.clientY;
    decX = e.clientX - rect.left;
    decY = e.clientY - rect.top;
    try { fab.setPointerCapture(e.pointerId); } catch (_) {}
  });

  fab.addEventListener("pointermove", (e) => {
    if (!dragActif) return;
    const dist = Math.hypot(e.clientX - departX, e.clientY - departY);
    if (!aDeplace && dist < 6) return;
    aDeplace = true;
    fab.classList.add("en-deplacement");
    appliquerPositionFab(e.clientX - decX, e.clientY - decY);
  });

  function terminerDrag(e) {
    if (!dragActif) return;
    dragActif = false;
    fab.classList.remove("en-deplacement");
    try { fab.releasePointerCapture(e.pointerId); } catch (_) {}
    if (aDeplace) {
      const pos = appliquerPositionFab(e.clientX - decX, e.clientY - decY);
      try { localStorage.setItem(CLE_POS, JSON.stringify(pos)); } catch (_) {}
    }
  }

  fab.addEventListener("pointerup", terminerDrag);
  fab.addEventListener("pointercancel", terminerDrag);

  fab.addEventListener("click", (e) => {
    if (aDeplace) {
      e.preventDefault();
      aDeplace = false;
      return;
    }
    lancerVisite(true);
  });

  window.addEventListener("resize", () => {
    if (fab.style.top && fab.style.top !== "auto") {
      const r = fab.getBoundingClientRect();
      appliquerPositionFab(r.left, r.top);
    }
  });

  // Attendre que la page authentifiée soit visible (après disparition du bloc-attente)
  let essais = 0;
  const timer = setInterval(() => {
    essais++;
    const attente = document.getElementById("bloc-attente");
    const pret = (!attente || attente.hidden) && trouverEtapesVisibles().length > 0;
    if (pret) {
      clearInterval(timer);
      setTimeout(() => lancerVisite(false), 450);
    } else if (essais > 40) {
      clearInterval(timer);
    }
  }, 400);
})();
