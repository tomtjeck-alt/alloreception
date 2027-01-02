// Visite guidée courte, avec l’élément éclairé — fonctionne pour TOUS les profils (Clients, Équipe/Collaborateurs, Administrateur).
(function () {
  "use strict";

  const PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const CLE_LS = "allo_guide_v2_" + PAGE;

  // Trois étapes au plus par page (sauf Tâches), une seule phrase courte par étape, et seulement ce que la page permet de faire.
  const SCENARIOS = {
    "espace-client.html": [
      { sel: "#liste-appels, #tableau", titre: "Vos appels", txt: "Lisez ici le résumé de chaque appel reçu." },
      { sel: 'a[href="installation.html"]', titre: "Vos réglages", txt: "Changez vos heures, vos services et vos consignes." },
      { sel: "#bouton-portail", titre: "Votre forfait", txt: "Voyez vos factures ou changez de forfait." },
    ],
    "installation.html": [
      { sel: "form, main h1", titre: "Votre commerce", txt: "Remplissez vos heures, vos services et vos consignes." },
      { sel: 'button[type="submit"]', titre: "Enregistrer", txt: "Cliquez ici pour garder vos changements." },
    ],
    "equipe.html": [
      { sel: '#eq-nav a[data-vers="mon-espace"]', titre: "Mon espace", txt: "Voyez vos tâches et votre progression." },
      { sel: '#eq-nav a[data-vers="clients"], #eq-nav a[data-vers="prospects"]', titre: "Clients", txt: "Suivez les clients et les prospects." },
      { sel: '#eq-nav a[data-vers="a-realiser"]', titre: "À réaliser", txt: "Voyez ce qui vient ensuite pour l’équipe." },
    ],
    // La page Tâches a beaucoup de boutons : une étape par bouton, à la demande du propriétaire.
    "taches.html": [
      { sel: "#btn-nouvelle-tache", titre: "Nouvelle tâche", txt: "Notez un travail à faire et choisissez qui le fait." },
      { sel: '[data-vue-onglet="resume"]', titre: "Résumé", txt: "L’équipe en un coup d’œil : ce qui est fait et ce qui reste." },
      { sel: '[data-vue-onglet="liste"]', titre: "Liste", txt: "Toutes les tâches, une par ligne." },
      { sel: '[data-vue-onglet="tableau"]', titre: "Tableau", txt: "Les tâches en colonnes : à faire, en cours, en revue, approuvées." },
      { sel: '[data-vue-onglet="backlog"]', titre: "Backlog", txt: "La réserve : les tâches qui attendent leur tour." },
      { sel: '[data-vue-onglet="sprints"]', titre: "Sprints", txt: "Un sprint, c’est une courte période avec des tâches à finir." },
      { sel: ".taches-onglet-more-btn", titre: "Plus", txt: "D’autres vues, comme le calendrier et les rapports." },
      { sel: ".taches-onglet-ajout-btn", titre: "Le bouton +", txt: "Ajoutez une autre vue dans cette barre." },
      { sel: "#taches-recherche", titre: "Rechercher", txt: "Tapez un nom ou un mot, par exemple « hors liste »." },
    ],
    "messagerie.html": [
      { sel: "#liste-conversations", titre: "Vos discussions", txt: "Choisissez une personne ou un groupe pour écrire." },
      { sel: "#btn-appel-audio, #btn-appel-video", titre: "Appeler", txt: "Lancez un appel, avec ou sans vidéo." },
    ],
    "courriel.html": [
      { sel: "#btn-nouveau", titre: "Écrire", txt: "Envoyez un courriel avec l’adresse de l’entreprise." },
      { sel: "#boite-dossiers, #btn-toggle-dossiers", titre: "Vos dossiers", txt: "Retrouvez vos messages reçus, envoyés et archivés." },
      { sel: "#champ-recherche", titre: "Chercher", txt: "Tapez un nom ou un mot pour trouver un courriel." },
    ],
    "outils-pdf.html": [
      { sel: '.pdf-onglet[data-onglet="convertir"]', titre: "Créer un PDF", txt: "Partez d’un fichier Word, d’images ou d’un texte." },
      { sel: '.pdf-onglet[data-onglet="modifier"]', titre: "Signer ou modifier", txt: "Ouvrez un PDF, puis cliquez sur le texte à changer." },
      { sel: '.pdf-onglet[data-onglet="fusionner"]', titre: "Fusionner", txt: "Réunissez plusieurs PDF en un seul." },
    ],
    "suite-pme.html": [
      { sel: '.pme-onglet[data-onglet="crm"]', titre: "Clients", txt: "Gardez ici les coordonnées de vos clients." },
      { sel: '.pme-onglet[data-onglet="factures"]', titre: "Factures", txt: "Créez un devis ou une facture, taxes calculées." },
      { sel: '.pme-onglet[data-onglet="signatures"]', titre: "Signatures", txt: "Envoyez un contrat à signer par courriel." },
    ],
    "admin.html": [
      { sel: '.admin-nav a[data-vers="clients"]', titre: "Clients", txt: "Voyez les entreprises inscrites." },
      { sel: '.admin-nav a[data-vers="equipe"]', titre: "Équipe", txt: "Ajoutez un membre ou gérez ses accès." },
      { sel: '.admin-nav a[data-vers="comptes"]', titre: "Dépenses", txt: "Suivez ce que l’entreprise doit payer." },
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

  function trouverElement(sel) {
    for (const s of sel.split(",")) {
      const el = document.querySelector(s.trim());
      if (estVisible(el)) return el;
    }
    return null;
  }

  function trouverEtapesVisibles() {
    return etapesPage.filter((et) => trouverElement(et.sel));
  }

  let fermerVisite = null;
  function lancerVisite(forcer) {
    try {
      if (!forcer && (localStorage.getItem(CLE_LS) === "1" || (PAGE === "suite-pme.html" && localStorage.getItem("allo_pme_guide_vu") === "1"))) return;
    } catch (_) {}
    const etapes = trouverEtapesVisibles();
    if (!etapes.length) return;
    if (fermerVisite) fermerVisite();

    const avant = document.activeElement;
    const creer = (nom, classe, parent, texte) => {
      const el = document.createElement(nom);
      el.className = classe;
      if (texte) el.textContent = texte;
      if (nom === "button") el.type = "button";
      parent.appendChild(el);
      return el;
    };
    let idx = 0;
    const fond = creer("div", "guide-fond", document.body);
    const lumiere = creer("div", "guide-lumiere", fond);
    const carte = creer("div", "guide-carte", fond);
    carte.setAttribute("role", "dialog");
    carte.setAttribute("aria-modal", "true");
    carte.setAttribute("aria-labelledby", "guide-titre");
    carte.setAttribute("aria-describedby", "guide-texte");
    const titre = creer("h2", "guide-titre", carte);
    titre.id = "guide-titre";
    const texte = creer("p", "guide-texte", carte);
    texte.id = "guide-texte";
    const pied = creer("div", "guide-pied", carte);
    const points = creer("div", "guide-points", pied);
    const passer = creer("button", "guide-passer", pied, "Fermer");
    const suivant = creer("button", "guide-suivant", pied);

    function placer() {
      // La page peut se redessiner pendant le guide : on retrouve l’élément à chaque fois.
      const el = etapes[idx] && trouverElement(etapes[idx].sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const marge = 6;
      lumiere.style.left = r.left - marge + "px";
      lumiere.style.top = r.top - marge + "px";
      lumiere.style.width = r.width + marge * 2 + "px";
      lumiere.style.height = Math.min(r.height, window.innerHeight * 0.5) + marge * 2 + "px";
      const bas = r.top + Math.min(r.height, window.innerHeight * 0.5);
      const h = carte.offsetHeight;
      const l = carte.offsetWidth;
      // Sous l'élément s'il y a la place, sinon au-dessus.
      const top = bas + 18 + h < window.innerHeight ? bas + 18 : r.top - h - 18;
      carte.style.top = Math.max(12, Math.min(window.innerHeight - h - 12, top)) + "px";
      carte.style.left = Math.max(12, Math.min(window.innerWidth - l - 12, r.left + r.width / 2 - l / 2)) + "px";
    }
    function afficher() {
      const et = etapes[idx];
      const el = et && trouverElement(et.sel);
      if (!el) return fermer();
      titre.textContent = et.titre;
      texte.textContent = et.txt;
      suivant.textContent = idx === etapes.length - 1 ? "Terminer" : "Suivant";
      passer.hidden = idx === etapes.length - 1;
      points.textContent = idx + 1 + " sur " + etapes.length;
      el.scrollIntoView({ behavior: "instant", block: "center" });
      placer();
      suivant.focus({ preventScroll: true });
    }
    function avancer(pas) {
      idx = Math.max(0, idx + pas);
      if (idx >= etapes.length) fermer();
      else afficher();
    }
    function clavier(e) {
      if (e.key === "Escape") fermer();
      else if (e.key === "ArrowRight") avancer(1);
      else if (e.key === "ArrowLeft") avancer(-1);
      else if (e.key === "Tab") {
        // Le clavier reste dans la carte tant que le guide est ouvert.
        e.preventDefault();
        (document.activeElement === suivant && !passer.hidden ? passer : suivant).focus();
      } else return;
      if (e.key === "Escape") e.stopPropagation();
    }
    function fermer() {
      document.removeEventListener("keydown", clavier, true);
      window.removeEventListener("resize", placer);
      window.removeEventListener("scroll", placer, true);
      fond.remove();
      fermerVisite = null;
      try { localStorage.setItem(CLE_LS, "1"); } catch (_) {}
      if (avant && avant.focus) avant.focus({ preventScroll: true });
    }
    fermerVisite = fermer;
    passer.addEventListener("click", fermer);
    suivant.addEventListener("click", () => avancer(1));
    fond.addEventListener("click", (e) => { if (e.target === fond) fermer(); });
    document.addEventListener("keydown", clavier, true);
    window.addEventListener("resize", placer);
    window.addEventListener("scroll", placer, true);
    afficher();
  }

  // Bouton Guide (icône point d'interrogation SVG au trait, sans emoji)
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  bouton.setAttribute("aria-label", "Ouvrir le guide");
  bouton.setAttribute("data-tip", "Guide");
  bouton.addEventListener("click", () => lancerVisite(true));
  const barre = document.getElementById("menu");
  const boutonExistant = document.getElementById("btn-guide-pme");
  if (boutonExistant) {
    boutonExistant.addEventListener("click", () => lancerVisite(true));
  } else if (barre) {
    bouton.className = "allo-tour-menu";
    barre.appendChild(bouton);
  } else {
    bouton.className = "allo-tour-fab";
    document.body.appendChild(bouton);
  }
  try { localStorage.removeItem("allo_guide_fab_pos"); } catch (_) {}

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
