// Barre du haut unifiée pour les pages équipe d'Allo Réception
// (Messagerie, Courriel, Tâches, PDF, Gestion, Équipe + 3 boutons ronds : Guide, Thème, Compte).
(function () {
  "use strict";

  const PAGE = (location.pathname.split("/").pop() || "").toLowerCase();
  const PAGES_EQUIPE = new Set([
    "messagerie.html",
    "courriel.html",
    "taches.html",
    "taches-a-approuver.html",
    "taches-approuvees.html",
    "outils-pdf.html",
    "suite-pme.html",
    "equipe.html",
  ]);
  if (!PAGES_EQUIPE.has(PAGE)) return;

  const SVG_ATTR = 'viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  const ICONES = {
    messagerie: `<svg ${SVG_ATTR}><path d="M17 11a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5c0 1.4.6 2.7 1.5 3.6L3 18l3.5-.9c.5.1 1 .2 1.5.2"/><path d="M14 19h3l3 1-.6-2.5A4.5 4.5 0 0 0 21 14a4.5 4.5 0 0 0-4.5-4.5H14A4.5 4.5 0 0 0 9.5 14a4.5 4.5 0 0 0 4.5 5z"/></svg>`,
    courriel: `<svg ${SVG_ATTR}><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22 6 12 13 2 6"/></svg>`,
    taches: `<svg ${SVG_ATTR}><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    pdf: `<svg ${SVG_ATTR}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    gestion: `<svg ${SVG_ATTR}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>`,
    equipe: `<svg ${SVG_ATTR}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    aide: `<svg ${SVG_ATTR}><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    menu: `<svg ${SVG_ATTR}><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    fermer: `<svg ${SVG_ATTR}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    sortir: `<svg ${SVG_ATTR}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  };

  const LIENS = [
    { href: "messagerie.html", label: "Messagerie", ico: "messagerie", pages: ["messagerie.html"] },
    { href: "courriel.html", label: "Courriel", ico: "courriel", pages: ["courriel.html"] },
    { href: "taches.html", label: "Tâches", ico: "taches", pages: ["taches.html", "taches-a-approuver.html", "taches-approuvees.html"] },
    { href: "outils-pdf.html", label: "PDF", ico: "pdf", pages: ["outils-pdf.html"] },
    { href: "suite-pme.html", label: "Gestion", ico: "gestion", pages: ["suite-pme.html"] },
    { href: "equipe.html", label: "Équipe", ico: "equipe", pages: ["equipe.html"] },
  ];

  function lireIdentite() {
    let nom = "";
    let courriel = "";
    let poste = "";
    let role = "";
    const msgNom = document.getElementById("msg-nom");
    if (msgNom && msgNom.textContent) {
      const t = msgNom.textContent.replace(/^Bonjour\s+/i, "").trim();
      if (t && t.toLowerCase() !== "conversations") nom = t;
    }
    const msgMeta = document.getElementById("msg-meta");
    if (msgMeta && msgMeta.textContent) {
      const m = msgMeta.textContent.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
      if (m) courriel = m[0];
    }
    const eqMeta = document.getElementById("eq-meta") || document.getElementById("taches-meta");
    if (eqMeta && eqMeta.textContent) {
      const parts = eqMeta.textContent.split("·").map((s) => s.trim()).filter(Boolean);
      const pMail = parts.find((s) => s.includes("@"));
      if (!courriel && pMail) courriel = pMail;
      const pPoste = parts.find((s) => !s.includes("@") && !/connecté|en ligne|tâche/i.test(s));
      if (pPoste) poste = pPoste;
    }
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.includes("auth-token")) {
          const raw = JSON.parse(localStorage.getItem(k) || "{}");
          const u = raw && (raw.user || (raw.currentSession && raw.currentSession.user));
          if (!courriel && u && u.email) courriel = u.email;
          const md = (u && u.user_metadata) || {};
          if (!nom && md.nom_affiche) nom = md.nom_affiche;
          if (!poste && (md.poste || md.titre || md.fonction)) poste = md.poste || md.titre || md.fonction;
          if (!role && md.role) role = String(md.role).toLowerCase();
        }
      }
    } catch (_) {}
    if (!nom && courriel) {
      const base = courriel.split("@")[0].replace(/[._-]+/g, " ");
      nom = base.charAt(0).toUpperCase() + base.slice(1);
    }
    const estEquipe = /@alloreception\.ca$/i.test(courriel) && role !== "etudiant" && role !== "invite";
    const statut = estEquipe ? "Allo Réception" : "Invité";
    if (!poste) {
      if (role === "admin" || role === "fondateur") poste = "Administration";
      else if (role === "etudiant") poste = "Étudiant invité";
      else poste = estEquipe ? "Membre de l'équipe" : "Compte invité";
    }
    return {
      nom: nom || "Mon compte",
      courriel: courriel || "",
      poste,
      statut,
      estEquipe,
      initiale: (nom || courriel || "C").trim().charAt(0).toUpperCase() || "C",
    };
  }

  function initialiser() {
    const entete = document.querySelector("header.entete .entete-contenu");
    const menu = document.getElementById("menu");
    if (!entete || !menu || menu.dataset.barreEquipe) return;
    menu.dataset.barreEquipe = "1";
    document.body.classList.add("barre-equipe-active");

    const estSuitePme = PAGE === "suite-pme.html";
    // suite-pme.js peut avoir déjà affiché les liens de l'équipe avant nous : on garde son choix.
    const equipeDejaAffichee = !!menu.querySelector("a.lien-equipe:not([hidden])");
    const liensClients = estSuitePme ? [...menu.querySelectorAll("a.lien-client")] : [];
    const btnDeconnexion = document.getElementById("btn-deconnexion");
    const btnGuideExistant = document.getElementById("btn-guide-pme") || menu.querySelector(".allo-tour-menu");
    const btnThemeExistant = document.getElementById("btn-theme-toggle");

    // 1. Conteneur des liens unifiés
    const blocLiens = document.createElement("div");
    blocLiens.className = "barre-equipe-liens";
    blocLiens.id = "barre-equipe-liens";

    LIENS.forEach((item) => {
      const a = document.createElement("a");
      a.href = item.href;
      a.className = "barre-equipe-lien" + (estSuitePme ? " lien-equipe" : "");
      if (estSuitePme) a.hidden = !equipeDejaAffichee;
      if (item.pages.includes(PAGE)) {
        a.classList.add("actif");
        a.setAttribute("aria-current", "page");
      }
      a.innerHTML = `<span class="barre-equipe-ico">${ICONES[item.ico]}</span><span class="barre-equipe-txt">${item.label}</span>`;
      blocLiens.appendChild(a);
    });

    liensClients.forEach((a) => {
      a.classList.add("barre-equipe-lien");
      blocLiens.appendChild(a);
    });

    // 2. Conteneur des 3 boutons ronds à droite (Guide, Thème, Compte) + Menu mobile
    const blocOutils = document.createElement("div");
    blocOutils.className = "barre-equipe-outils";

    // Bouton Guide rond (point d'interrogation dessiné, sans emoji)
    const styliserGuide = (btn) => {
      if (!btn || btn.dataset.guideRond) return;
      btn.dataset.guideRond = "1";
      btn.className = "barre-btn-rond barre-btn-guide";
      btn.innerHTML = ICONES.aide;
      btn.setAttribute("aria-label", "Ouvrir le guide");
      btn.setAttribute("data-tip", "Guide");
      btn.removeAttribute("title");
      blocOutils.prepend(btn);
    };
    if (btnGuideExistant) styliserGuide(btnGuideExistant);

    // Bouton Thème rond
    const styliserTheme = (btn) => {
      if (!btn || btn.dataset.themeRond) return;
      btn.dataset.themeRond = "1";
      btn.classList.add("barre-btn-rond", "barre-btn-theme");
      const syncTip = () => {
        const lib = btn.getAttribute("aria-label") || btn.title || "Changer le thème";
        btn.setAttribute("data-tip", lib);
        btn.removeAttribute("title");
      };
      syncTip();
      new MutationObserver(syncTip).observe(btn, { attributes: true, attributeFilter: ["aria-label", "title"] });
      blocOutils.appendChild(btn);
    };
    if (btnThemeExistant) styliserTheme(btnThemeExistant);

    // Bouton Compte rond (initiale + menu nom / courriel / Déconnexion)
    const enveloppeCompte = document.createElement("div");
    enveloppeCompte.className = "barre-compte-enveloppe";
    const btnCompte = document.createElement("button");
    btnCompte.type = "button";
    btnCompte.id = "btn-compte-entete";
    btnCompte.className = "barre-btn-rond barre-btn-compte";
    btnCompte.setAttribute("aria-haspopup", "menu");
    btnCompte.setAttribute("aria-expanded", "false");
    btnCompte.setAttribute("aria-label", "Mon compte");
    btnCompte.setAttribute("data-tip", "Mon compte");

    const menuCompte = document.createElement("div");
    menuCompte.id = "menu-compte-entete";
    menuCompte.className = "barre-compte-menu";
    menuCompte.setAttribute("role", "menu");
    menuCompte.hidden = true;

    const infoNom = document.createElement("strong");
    infoNom.className = "barre-compte-nom";
    const infoBadges = document.createElement("div");
    infoBadges.className = "barre-compte-badges";
    const infoStatut = document.createElement("span");
    infoStatut.className = "barre-compte-statut";
    const infoPoste = document.createElement("span");
    infoPoste.className = "barre-compte-poste";
    infoBadges.append(infoStatut, infoPoste);
    const infoMail = document.createElement("span");
    infoMail.className = "barre-compte-mail";
    const sep = document.createElement("hr");
    sep.className = "barre-compte-sep";
    const btnSortir = document.createElement("button");
    btnSortir.type = "button";
    btnSortir.className = "barre-compte-sortir";
    btnSortir.setAttribute("role", "menuitem");
    btnSortir.innerHTML = `${ICONES.sortir}<span>Déconnexion</span>`;
    btnSortir.addEventListener("click", () => {
      menuCompte.hidden = true;
      btnCompte.setAttribute("aria-expanded", "false");
      if (btnDeconnexion) btnDeconnexion.click();
    });

    menuCompte.append(infoNom, infoBadges, infoMail, sep, btnSortir);
    enveloppeCompte.append(btnCompte, menuCompte);
    blocOutils.appendChild(enveloppeCompte);

    // Bouton menu mobile (hamburger rond)
    const btnMobile = document.createElement("button");
    btnMobile.type = "button";
    btnMobile.id = "btn-menu-mobile";
    btnMobile.className = "barre-btn-rond barre-btn-mobile";
    btnMobile.setAttribute("aria-label", "Ouvrir le menu");
    btnMobile.setAttribute("aria-expanded", "false");
    btnMobile.setAttribute("aria-controls", "barre-equipe-liens");
    btnMobile.innerHTML = ICONES.menu;
    blocOutils.appendChild(btnMobile);

    // Remplacer le contenu du <nav id="menu"> tout en gardant #btn-deconnexion dans le DOM (caché visuellement)
    menu.textContent = "";
    menu.classList.add("barre-equipe-nav");
    menu.append(blocLiens, blocOutils);
    if (btnDeconnexion) {
      btnDeconnexion.classList.add("barre-deconnexion-natif");
      menu.appendChild(btnDeconnexion);
    }

    // Synchroniser visibilité et identité du bouton Compte avec #btn-deconnexion
    function majCompte() {
      const connecte = btnDeconnexion ? !btnDeconnexion.hidden : false;
      enveloppeCompte.hidden = !connecte;
      if (!connecte) {
        menuCompte.hidden = true;
        btnCompte.setAttribute("aria-expanded", "false");
        return;
      }
      const id = lireIdentite();
      btnCompte.textContent = id.initiale;
      infoNom.textContent = id.nom;
      infoStatut.textContent = id.statut;
      infoStatut.className = "barre-compte-statut " + (id.estEquipe ? "est-equipe" : "est-invite");
      infoPoste.textContent = id.poste;
      infoMail.textContent = id.courriel;
      infoMail.hidden = !id.courriel;
      btnCompte.setAttribute("aria-label", "Compte : " + id.nom + " — " + id.poste + " (" + id.statut + ")");
    }
    majCompte();
    if (btnDeconnexion) {
      new MutationObserver(majCompte).observe(btnDeconnexion, { attributes: true, attributeFilter: ["hidden"] });
    }
    const msgNom = document.getElementById("msg-nom");
    if (msgNom) new MutationObserver(majCompte).observe(msgNom, { childList: true, subtree: true, characterData: true });
    const msgMeta = document.getElementById("msg-meta");
    if (msgMeta) new MutationObserver(majCompte).observe(msgMeta, { childList: true, subtree: true, characterData: true });
    setTimeout(majCompte, 800);

    // Observer si guide-visite.js ou theme-clair.js injectent leur bouton après nous
    new MutationObserver(() => {
      const g = menu.querySelector(".allo-tour-menu:not([data-guide-rond]), #btn-guide-pme:not([data-guide-rond])");
      if (g) styliserGuide(g);
      const t = document.getElementById("btn-theme-toggle");
      if (t && !t.dataset.themeRond) styliserTheme(t);
      // Ordre fixe à droite : Guide → Thème → Compte → Menu mobile
      if (g || t) {
        const gEl = blocOutils.querySelector(".barre-btn-guide");
        const tEl = blocOutils.querySelector(".barre-btn-theme");
        if (gEl) blocOutils.insertBefore(gEl, blocOutils.firstChild);
        if (tEl) blocOutils.insertBefore(tEl, enveloppeCompte);
      }
    }).observe(menu, { childList: true });

    // Interactions menus Compte & Mobile
    btnCompte.addEventListener("click", (e) => {
      e.stopPropagation();
      const ouvrir = menuCompte.hidden;
      blocLiens.classList.remove("ouvert");
      btnMobile.setAttribute("aria-expanded", "false");
      btnMobile.innerHTML = ICONES.menu;
      menuCompte.hidden = !ouvrir;
      btnCompte.setAttribute("aria-expanded", String(ouvrir));
      if (ouvrir) majCompte();
    });

    btnMobile.addEventListener("click", (e) => {
      e.stopPropagation();
      const ouvrir = !blocLiens.classList.contains("ouvert");
      menuCompte.hidden = true;
      btnCompte.setAttribute("aria-expanded", "false");
      blocLiens.classList.toggle("ouvert", ouvrir);
      btnMobile.setAttribute("aria-expanded", String(ouvrir));
      btnMobile.setAttribute("aria-label", ouvrir ? "Fermer le menu" : "Ouvrir le menu");
      btnMobile.innerHTML = ouvrir ? ICONES.fermer : ICONES.menu;
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest || !e.target.closest(".barre-compte-enveloppe")) {
        menuCompte.hidden = true;
        btnCompte.setAttribute("aria-expanded", "false");
      }
      if (!e.target.closest || !e.target.closest("#menu")) {
        blocLiens.classList.remove("ouvert");
        btnMobile.setAttribute("aria-expanded", "false");
        btnMobile.setAttribute("aria-label", "Ouvrir le menu");
        btnMobile.innerHTML = ICONES.menu;
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        menuCompte.hidden = true;
        btnCompte.setAttribute("aria-expanded", "false");
        blocLiens.classList.remove("ouvert");
        btnMobile.setAttribute("aria-expanded", "false");
        btnMobile.setAttribute("aria-label", "Ouvrir le menu");
        btnMobile.innerHTML = ICONES.menu;
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialiser);
  else initialiser();
})();
