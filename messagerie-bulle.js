// Fenêtre d'appel flottante de la messagerie (appels à deux et appels de groupe).
// Elle ne touche pas à la connexion : elle déplace seulement l'affichage de l'appel.
(function () {
  "use strict";

  const BORD = 12;
  const PAS_CLAVIER = 24;
  const PLACE_TEXTE_MIN = 280; // largeur qu'il doit rester aux messages pour qu'on les pousse de côté
  const bulles = [];

  // Icônes SVG au trait (même style 24x24, stroke-width=2), sans emoji.
  const SVG_ATTR = 'viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  const ICONES = {
    micro: `<svg ${SVG_ATTR}><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8" y1="21" x2="16" y2="21"/></svg>`,
    "micro-coupe": `<svg ${SVG_ATTR}><path d="M9 5a3 3 0 0 1 6 0v5"/><path d="M15 14a3 3 0 0 1-5.12 2.12"/><path d="M5 10a7 7 0 0 0 10.6 6"/><path d="M19 10a7 7 0 0 1-.4 2.3"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="3" y1="3" x2="21" y2="21"/></svg>`,
    camera: `<svg ${SVG_ATTR}><rect x="2" y="6" width="14" height="12" rx="2.5"/><path d="M16 10l5-3v10l-5-3z"/></svg>`,
    "camera-coupee": `<svg ${SVG_ATTR}><path d="M10.5 6H14a2 2 0 0 1 2 2v2.5"/><path d="M16 15.5V16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h1.5"/><path d="M16 10l5-3v10l-3.5-2.1"/><line x1="3" y1="3" x2="21" y2="21"/></svg>`,
    ecran: `<svg ${SVG_ATTR}><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><path d="M9 10l3-3 3 3"/><line x1="12" y1="7" x2="12" y2="14"/></svg>`,
    "ecran-actif": `<svg ${SVG_ATTR}><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><path d="M9 11l3 3 3-3"/><line x1="12" y1="7" x2="12" y2="14"/></svg>`,
    ajouter: `<svg ${SVG_ATTR}><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>`,
    notes: `<svg ${SVG_ATTR}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    enregistrer: `<svg ${SVG_ATTR}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/></svg>`,
    "enregistrer-stop": `<svg ${SVG_ATTR}><circle cx="12" cy="12" r="9"/><rect x="8.5" y="8.5" width="7" height="7" rx="1.2" fill="currentColor" stroke="none"/></svg>`,
    main: `<svg ${SVG_ATTR}><path d="M18 11V6a1.5 1.5 0 0 0-3 0v4"/><path d="M15 10V4.5a1.5 1.5 0 0 0-3 0V10"/><path d="M12 10V5.5a1.5 1.5 0 0 0-3 0V12"/><path d="M9 12v-1.5a1.5 1.5 0 0 0-3 0V15a6 6 0 0 0 12 0v-4a1.5 1.5 0 0 0-3 0"/></svg>`,
    pip: `<svg ${SVG_ATTR}><rect x="2" y="4" width="20" height="16" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor" stroke="none"/></svg>`,
    inviter: `<svg ${SVG_ATTR}><path d="M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L10.7 5.2"/><path d="M14 11a5 5 0 0 0-7.07 0L4.8 13.12a5 5 0 0 0 7.07 7.07l1.4-1.4"/></svg>`,
    raccrocher: `<svg ${SVG_ATTR}><path d="M3.5 14.5c4.8-3.8 12.2-3.8 17 0l1.2 1.2a1.6 1.6 0 0 1 0 2.3l-1.9 1.6a1.6 1.6 0 0 1-2.2-.1l-2.1-2.1a1.5 1.5 0 0 0-1.1-.4H9.6a1.5 1.5 0 0 0-1.1.4l-2.1 2.1a1.6 1.6 0 0 1-2.2.1L2.3 18a1.6 1.6 0 0 1 0-2.3z" fill="currentColor" stroke="none"/></svg>`,
    accepter: `<svg ${SVG_ATTR}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    plus: `<svg ${SVG_ATTR}><circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/></svg>`,
    "cloche-active": `<svg ${SVG_ATTR}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" fill="currentColor"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    "cloche-barree": `<svg ${SVG_ATTR}><path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M18 8a6 6 0 0 0-9.33-5"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
    panneau: `<svg ${SVG_ATTR}><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>`,
    retour: `<svg ${SVG_ATTR}><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    trombone: `<svg ${SVG_ATTR}><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
    photo: `<svg ${SVG_ATTR}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    image: `<svg ${SVG_ATTR}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    "equipe-general": `<svg ${SVG_ATTR}><path d="M17 11a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5c0 1.4.6 2.7 1.5 3.6L3 18l3.5-.9c.5.1 1 .2 1.5.2"/><path d="M14 19h3l3 1-.6-2.5A4.5 4.5 0 0 0 21 14a4.5 4.5 0 0 0-4.5-4.5H14A4.5 4.5 0 0 0 9.5 14a4.5 4.5 0 0 0 4.5 5z"/></svg>`,
    "equipe-ventes": `<svg ${SVG_ATTR}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
    "equipe-technique": `<svg ${SVG_ATTR}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
    "equipe-etudiants": `<svg ${SVG_ATTR}><path d="M22 10l-10-5-10 5 10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><line x1="22" y1="10" x2="22" y2="16"/></svg>`,
    "ajout-plus": `<svg ${SVG_ATTR}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    envoyer: `<svg ${SVG_ATTR}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
    valider: `<svg ${SVG_ATTR}><polyline points="20 6 9 17 4 12"/></svg>`,
    fermer: `<svg ${SVG_ATTR}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  };

  // Identifiants des boutons toujours visibles dans la barre principale (jamais cachés dans « trois points »).
  const IDS_PRINCIPAUX = new Set([
    "btn-appel-accepter",
    "btn-appel-refuser",
    "btn-appel-micro",
    "btn-appel-camera",
    "btn-appel-raccrocher",
    "groupe-micro",
    "groupe-camera",
    "groupe-raccrocher",
  ]);
  const IDS_RACCROCHER = new Set(["btn-appel-raccrocher", "groupe-raccrocher", "btn-appel-refuser"]);

  function detecterType(btn, texte) {
    if (!btn) return null;
    const id = btn.id || "";
    const cls = btn.className || "";
    if (id === "btn-appel-micro" || id === "groupe-micro") return "micro";
    if (id === "btn-appel-camera" || id === "groupe-camera") return "camera";
    if (id === "btn-appel-ecran" || id === "groupe-btn-ecran") return "ecran";
    if (id === "btn-appel-ajouter" || id === "groupe-ajouter") return "ajouter";
    if (id === "btn-appel-raccrocher" || id === "groupe-raccrocher") return "raccrocher";
    if (id === "btn-appel-accepter") return "accepter";
    if (id === "btn-appel-refuser") return "refuser";
    if (id === "groupe-main") return "main";
    if (id === "groupe-pip") return "pip";
    if (id === "groupe-inviter") return "inviter";
    if (cls.includes("btn-reunion-notes")) return "notes";
    if (cls.includes("btn-reunion-rec")) return "enregistrer";
    const t = String(texte || btn.textContent || "").toLowerCase();
    if (t.includes("micro")) return "micro";
    if (t.includes("caméra") || t.includes("camera")) return "camera";
    if (t.includes("écran") || t.includes("partag")) return "ecran";
    if (t.includes("raccroch")) return "raccrocher";
    if (t.includes("ajout")) return "ajouter";
    if (t.includes("note")) return "notes";
    if (t.includes("enregistr")) return "enregistrer";
    return null;
  }

  function appliquerIcone(btn, nomSvg, libelle, opts) {
    if (!btn) return;
    const o = opts || {};
    const svg = ICONES[nomSvg] || ICONES.plus;
    btn.classList.add("appel-btn-rond", "bulle-icone");
    btn.classList.toggle("coupe", !!o.coupe);
    btn.classList.toggle("partage-actif", !!o.partageActif);
    btn.classList.toggle("actif", !!o.actif);
    if (o.raccrocher) btn.classList.add("appel-btn-raccrocher");
    if (o.accepter) btn.classList.add("appel-btn-accepter");
    btn.innerHTML = svg + '<span class="appel-btn-libelle"></span>';
    const span = btn.querySelector(".appel-btn-libelle");
    if (span) span.textContent = libelle;
    btn.setAttribute("aria-label", libelle);
    btn.setAttribute("data-tip", libelle);
    btn.removeAttribute("title");
    if (typeof o.pressed === "boolean") btn.setAttribute("aria-pressed", String(o.pressed));
  }

  function creer(balise, classe, texte) {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte) el.textContent = texte;
    return el;
  }

  // Déplacer une vidéo d'une fenêtre à l'autre la met en pause : on la relance.
  function relancer(el) {
    el.querySelectorAll("video, audio").forEach((m) => m.srcObject && m.play().catch(() => {}));
  }

  function installer(panneau, nomBulle) {
    const boite = creer("div", "bulle groupe");
    boite.hidden = true;
    boite.setAttribute("role", "region");
    boite.setAttribute("aria-label", nomBulle);
    const tete = creer("div", "bulle-tete");
    const poignee = creer("button", "bulle-poignee", "⠿ ");
    poignee.append(creer("span", "", "Déplacer"));
    poignee.type = "button";
    poignee.title = "Glissez pour déplacer (ou utilisez les flèches du clavier)";
    const bDetacher = creer("button", "bulle-outil", "Détacher");
    bDetacher.type = "button";
    bDetacher.title = "Garder l'appel visible au-dessus des autres logiciels";
    bDetacher.hidden = !("documentPictureInPicture" in window);
    const bTaille = creer("button", "bulle-outil", "Agrandir");
    bTaille.type = "button";
    const corps = creer("div", "bulle-corps");
    tete.append(poignee, bDetacher, bTaille);
    corps.append(panneau);
    boite.append(tete, corps);
    document.body.append(boite);

    // Envelopper le titre et la durée dans .appel-infos si besoin (compatibilité messagerie & étudiants).
    const enteteAppel = panneau.querySelector(".appel-entete");
    if (enteteAppel && !enteteAppel.querySelector(".appel-infos")) {
      const statut = enteteAppel.querySelector("#appel-statut");
      const duree = enteteAppel.querySelector("#appel-duree");
      if (statut) {
        const infos = creer("div", "appel-infos");
        enteteAppel.prepend(infos);
        infos.append(statut);
        if (duree) infos.append(duree);
      }
    }
    const barreInit = panneau.querySelector(".appel-controles, .groupe-barre");
    if (barreInit) styliserBarre(barreInit);

    const b = { boite, x: null, y: null, fenetre: null };
    bulles.push(b);

    function agrandir(oui) {
      boite.classList.toggle("grande", oui);
      bTaille.textContent = oui ? "Réduire" : "Agrandir";
      placer(b);
    }
    bTaille.addEventListener("click", () => agrandir(!boite.classList.contains("grande")));

    // Clic (ou double-clic) sur une vidéo : la personne cliquée passe en grand, les autres en petit.
    boite.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest("button")) return;
      const tuile = e.target.closest && e.target.closest(".groupe-tuile");
      if (tuile && tuile.parentElement && boite.classList.contains("grande")) {
        const grille = tuile.parentElement;
        const deja = tuile.classList.contains("epinglee");
        grille.querySelectorAll(".groupe-tuile.epinglee").forEach((t) => t.classList.remove("epinglee"));
        if (!deja) {
          tuile.classList.add("epinglee");
          grille.classList.add("avec-epingle");
        } else {
          grille.classList.remove("avec-epingle");
        }
        return;
      }
      if (e.target && (e.target.id === "video-locale" || e.target.id === "video-distante") && e.target.parentElement) {
        const box = e.target.parentElement;
        if (e.target.id === "video-locale" && !box.classList.contains("local-grand")) box.classList.add("local-grand");
        else if (e.target.id === "video-distante" && box.classList.contains("local-grand")) box.classList.remove("local-grand");
      }
    });
    boite.addEventListener("dblclick", (e) => {
      if (e.target && (e.target.id === "groupe-ecran" || e.target.id === "video-distante" || e.target.id === "video-locale")) {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (e.target.requestFullscreen) e.target.requestFullscreen().catch(() => {});
      }
    });

    // ---------- Déplacement ----------
    let prise = null;
    const libre = () => !b.fenetre && !boite.classList.contains("grande");
    poignee.addEventListener("pointerdown", (e) => {
      if (!libre() || e.button) return;
      const r = boite.getBoundingClientRect();
      prise = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      poignee.setPointerCapture(e.pointerId);
    });
    // Glisser la bulle ne doit pas sélectionner le texte de la page.
    poignee.addEventListener("mousedown", (e) => {
      e.preventDefault();
      poignee.focus({ preventScroll: true });
    });
    poignee.addEventListener("pointermove", (e) => {
      if (!prise) return;
      b.x = e.clientX - prise.dx;
      b.y = e.clientY - prise.dy;
      placer(b, true);
    });
    const lacher = () => {
      if (!prise) return;
      prise = null;
      placer(b);
    };
    poignee.addEventListener("pointerup", lacher);
    poignee.addEventListener("pointercancel", lacher);
    poignee.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d || !libre()) return;
      e.preventDefault();
      const r = boite.getBoundingClientRect();
      b.x = r.left + d[0] * PAS_CLAVIER;
      b.y = r.top + d[1] * PAS_CLAVIER;
      placer(b);
    });

    // ---------- Fenêtre détachée (Chrome et Edge sur ordinateur) ----------
    function rattacher() {
      if (!b.fenetre) return;
      const f = b.fenetre;
      b.fenetre = null;
      b.seule = false;
      boite.classList.remove("detachee");
      document.body.append(boite);
      bDetacher.textContent = "Détacher";
      bTaille.hidden = poignee.hidden = false;
      relancer(boite);
      placer(b);
      f.close();
    }
    let ouverture = false;
    async function detacher() {
      if (b.fenetre || ouverture || panneau.hidden) return;
      ouverture = true;
      let f;
      const partageActif = !!boite.querySelector(".avec-ecran, .ecran-distant");
      try {
        f = await window.documentPictureInPicture.requestWindow(
          partageActif ? { width: 960, height: 620 } : { width: 460, height: 360 }
        );
      } catch (_) {
        return; // refusé par le navigateur : la bulle reste dans la page
      } finally {
        ouverture = false;
      }
      if (panneau.hidden) return f.close(); // raccroché entre-temps
      // Styles recopiés dans la fenêtre : prêts tout de suite, sans nouveau téléchargement.
      const style = f.document.createElement("style");
      style.textContent = [...document.styleSheets]
        .map((feuille) => {
          try {
            return [...feuille.cssRules].map((r) => r.cssText).join("\n");
          } catch (_) {
            return "";
          }
        })
        .join("\n");
      f.document.head.append(style);
      f.document.title = nomBulle;
      f.document.documentElement.lang = "fr";
      b.fenetre = f;
      agrandir(false);
      boite.classList.add("detachee");
      bDetacher.textContent = "Remettre dans la page";
      bTaille.hidden = poignee.hidden = true;
      f.document.body.append(boite);
      f.addEventListener("pagehide", rattacher);
      relancer(boite);
      placer(b);
    }
    bDetacher.addEventListener("click", () => (b.fenetre ? rattacher() : detacher()));
    b.detacher = detacher;
    b.rattacher = rattacher;
    b.agrandir = agrandir;

    // Dès qu'un partage d'écran commence, on passe en plein écran automatiquement pour qu'il soit bien lisible.
    new MutationObserver(() => {
      if (!boite.hidden && !b.fenetre && boite.querySelector(".avec-ecran, .ecran-distant")) {
        agrandir(true);
      }
    }).observe(panneau, { attributes: true, subtree: true, attributeFilter: ["class"] });

    // La bulle suit l'appel : elle s'ouvre et se ferme avec lui.
    const suivre = () => {
      if (boite.hidden === panneau.hidden) return;
      boite.hidden = panneau.hidden;
      if (panneau.hidden) {
        rattacher();
        agrandir(false);
      } else {
        agrandir(true);
      }
      suivreOnglets();
      placer(b);
    };
    new MutationObserver(suivre).observe(panneau, { attributes: true, attributeFilter: ["hidden"] });
    new ResizeObserver(() => !prise && placer(b)).observe(boite);
    suivre();
    return b;
  }

  // Pendant un appel, Chrome et Edge ouvrent d'eux-mêmes la fenêtre flottante quand on change d'onglet,
  // et la referment au retour. Ailleurs, rien ne change : le bouton « Détacher » reste là.
  const enAppel = () => bulles.find((b) => !b.boite.hidden);
  function suivreOnglets() {
    if (!("mediaSession" in navigator) || !("documentPictureInPicture" in window)) return;
    try {
      navigator.mediaSession.setActionHandler("enterpictureinpicture", enAppel() ? () => {
        const b = enAppel();
        if (b && !b.fenetre) b.detacher().then(() => (b.seule = !!b.fenetre));
      } : null);
    } catch (_) { /* action inconnue de ce navigateur */ }
  }

  // Une fenêtre ouverte toute seule se referme au retour ; celle ouverte avec « Détacher » reste.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) bulles.forEach((b) => b.seule && b.rattacher());
  });

  // Un lien suivi pendant un appel s'ouvre dans un nouvel onglet : sinon la page se ferme et l'appel aussi.
  document.addEventListener("click", (e) => {
    const lien = e.target.closest && e.target.closest("a[href]");
    if (!lien || !enAppel() || lien.target || lien.hasAttribute("download")) return;
    const ici = lien.getAttribute("href").startsWith("#");
    if (ici || !/^https?:$/.test(lien.protocol)) return;
    lien.target = "_blank";
    lien.rel = "noopener";
    setTimeout(() => {
      lien.removeAttribute("target");
      lien.removeAttribute("rel");
    }, 0);
  }, true);

  // Garde la bulle dans la page, au-dessus de la zone où l'on écrit.
  function placer(b, enMouvement) {
    const { boite } = b;
    if (!boite.hidden && !b.fenetre && !boite.classList.contains("grande")) {
      const l = boite.offsetWidth;
      const h = boite.offsetHeight;
      const vl = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      let x = b.x === null ? vl - l - BORD : b.x;
      let y = b.y === null ? vh - h - BORD : b.y;
      x = Math.max(BORD, Math.min(x, vl - l - BORD));
      y = Math.max(BORD, Math.min(y, vh - h - BORD));
      const saisie = document.getElementById("form-envoi");
      const s = !enMouvement && saisie && !saisie.hidden && saisie.getBoundingClientRect();
      if (s && s.height && x < s.right && x + l > s.left && y < s.bottom && y + h > s.top) {
        if (s.top - h - BORD >= BORD) y = s.top - h - BORD;
        else if (s.bottom + h + BORD * 2 <= vh) y = s.bottom + BORD;
      }
      boite.style.left = x + "px";
      boite.style.top = y + "px";
      boite.style.right = boite.style.bottom = "auto";
    }
    if (!enMouvement) pousserTexte();
  }

  // Les messages se tassent à côté de la bulle au lieu de passer dessous.
  function pousserTexte() {
    const liste = document.getElementById("liste-messages");
    if (!liste) return;
    let gauche = 0;
    let droite = 0;
    const m = liste.getBoundingClientRect();
    bulles.forEach(({ boite, fenetre }) => {
      if (boite.hidden || fenetre || boite.classList.contains("grande")) return;
      const r = boite.getBoundingClientRect();
      if (r.left >= m.right || r.right <= m.left || r.top >= m.bottom || r.bottom <= m.top) return;
      const aGauche = r.left - m.left;
      const aDroite = m.right - r.right;
      if (Math.max(aGauche, aDroite) < PLACE_TEXTE_MIN) return; // petit écran : on déplace la bulle à la main
      if (aGauche >= aDroite) droite = Math.max(droite, m.right - r.left + BORD);
      else gauche = Math.max(gauche, r.right - m.left + BORD);
    });
    const enBas = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 40;
    liste.style.paddingRight = droite ? droite + "px" : "";
    liste.style.paddingLeft = gauche ? gauche + "px" : "";
    if (enBas) liste.scrollTop = liste.scrollHeight;
  }

  // Bouton rond avec icône SVG, infobulle et aria-label dynamique selon l'état.
  function icone(btn, texte, coupe, opts) {
    if (!btn) return;
    const o = opts || {};
    const type = o.type || detecterType(btn, texte);
    const t = String(texte || "").toLowerCase();

    if (type === "micro") {
      const aucun = t.includes("aucun") || btn.disabled;
      const lib = aucun ? "Aucun micro détecté" : coupe ? "Activer le micro" : "Couper le micro";
      appliquerIcone(btn, coupe || aucun ? "micro-coupe" : "micro", lib, {
        coupe: !!coupe || aucun,
        pressed: !coupe && !aucun,
      });
    } else if (type === "camera") {
      const lib = coupe ? "Activer la caméra" : "Couper la caméra";
      appliquerIcone(btn, coupe ? "camera-coupee" : "camera", lib, {
        coupe: !!coupe,
        pressed: !coupe,
      });
    } else if (type === "ecran") {
      const actif = typeof o.partageActif === "boolean" ? o.partageActif : t.includes("arrêter");
      const lib = actif ? "Arrêter le partage d'écran" : "Partager l'écran";
      appliquerIcone(btn, actif ? "ecran-actif" : "ecran", lib, {
        partageActif: actif,
        pressed: actif,
      });
    } else if (type === "main") {
      const levee = typeof o.actif === "boolean" ? o.actif : t.includes("baisser");
      const lib = levee ? "Baisser la main" : "Lever la main";
      appliquerIcone(btn, "main", lib, { actif: levee, pressed: levee });
    } else if (type === "ajouter") {
      appliquerIcone(btn, "ajouter", "Ajouter une personne");
    } else if (type === "inviter") {
      appliquerIcone(btn, "inviter", "Inviter une personne externe");
    } else if (type === "pip") {
      appliquerIcone(btn, "pip", "Afficher en mini-bulle");
    } else if (type === "notes") {
      const ouvert = !!o.actif;
      appliquerIcone(btn, "notes", ouvert ? "Fermer les notes" : "Ouvrir les notes", {
        actif: ouvert,
        pressed: ouvert,
      });
    } else if (type === "enregistrer") {
      const actif = typeof o.actif === "boolean" ? o.actif : btn.classList.contains("reunion-btn-actif") || t.includes("arrêter");
      const lib = actif
        ? (o.duree ? "Arrêter l'enregistrement (" + o.duree + ")" : "Arrêter l'enregistrement")
        : "Enregistrer la vidéo";
      appliquerIcone(btn, actif ? "enregistrer-stop" : "enregistrer", lib, {
        pressed: actif,
      });
    } else if (type === "raccrocher") {
      appliquerIcone(btn, "raccrocher", "Raccrocher", { raccrocher: true });
    } else if (type === "accepter") {
      appliquerIcone(btn, "accepter", "Accepter l'appel", { accepter: true });
    } else if (type === "refuser") {
      appliquerIcone(btn, "raccrocher", "Refuser l'appel", { raccrocher: true });
    } else {
      const propre = String(texte || btn.getAttribute("aria-label") || "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
      appliquerIcone(btn, "plus", propre || "Option");
    }

    const barre = btn.closest && btn.closest(".appel-controles, .groupe-barre");
    if (barre) majVisibilitePlus(barre);
  }

  function fermerMenusPlus(saufBarre) {
    document.querySelectorAll(".appel-barre-icones.menu-ouvert").forEach((b) => {
      if (b === saufBarre) return;
      b.classList.remove("menu-ouvert");
      const btnPlus = b.querySelector(".appel-btn-plus");
      if (btnPlus) btnPlus.setAttribute("aria-expanded", "false");
    });
  }

  function majVisibilitePlus(barre) {
    if (!barre) return;
    const secondaires = barre.querySelector(".appel-secondaires");
    const btnPlus = barre.querySelector(".appel-btn-plus");
    if (!secondaires || !btnPlus) return;
    const visibles = [...secondaires.querySelectorAll("button")].some((b) => !b.hidden);
    btnPlus.hidden = !visibles;
    if (!visibles) {
      barre.classList.remove("menu-ouvert");
      btnPlus.setAttribute("aria-expanded", "false");
    }
  }

  function styliserBarre(barre) {
    if (!barre) return;
    barre.classList.add("appel-barre-icones");

    let secondaires = barre.querySelector(":scope > .appel-secondaires");
    if (!secondaires) {
      secondaires = creer("div", "appel-secondaires");
      secondaires.setAttribute("role", "group");
      secondaires.setAttribute("aria-label", "Options supplémentaires de l'appel");
      barre.append(secondaires);
    }

    let btnPlus = barre.querySelector(":scope > .appel-btn-plus");
    if (!btnPlus) {
      btnPlus = creer("button", "bouton appel-btn-rond appel-btn-plus");
      btnPlus.type = "button";
      btnPlus.setAttribute("aria-haspopup", "true");
      btnPlus.setAttribute("aria-expanded", "false");
      appliquerIcone(btnPlus, "plus", "Plus d'options");
      btnPlus.addEventListener("click", (e) => {
        e.stopPropagation();
        const ouvert = !barre.classList.contains("menu-ouvert");
        fermerMenusPlus(barre);
        barre.classList.toggle("menu-ouvert", ouvert);
        btnPlus.setAttribute("aria-expanded", String(ouvert));
      });
      barre.append(btnPlus);
    }

    let obs = null;
    const organiser = () => {
      const boutons = [...barre.querySelectorAll("button")].filter((b) => !b.classList.contains("appel-btn-plus"));
      const raccrocherBtns = [];
      boutons.forEach((btn) => {
        if (!btn.classList.contains("appel-btn-rond")) {
          icone(btn, btn.textContent, btn.classList.contains("coupe"));
        }
        if (IDS_RACCROCHER.has(btn.id)) {
          raccrocherBtns.push(btn);
        } else if (!IDS_PRINCIPAUX.has(btn.id)) {
          if (btn.parentElement !== secondaires) secondaires.append(btn);
          if (!btn.dataset.fermePlus) {
            btn.dataset.fermePlus = "1";
            btn.addEventListener("click", () => {
              barre.classList.remove("menu-ouvert");
              btnPlus.setAttribute("aria-expanded", "false");
            });
          }
        }
      });
      // Ordre clair : principaux → secondaires (inline sur PC, popover sur mobile) → bouton ⋯ → Raccrocher à droite.
      const finAttendue = [secondaires, btnPlus, ...raccrocherBtns];
      const enfants = [...barre.children];
      const dejaEnPlace =
        enfants.length >= finAttendue.length &&
        finAttendue.every((el, idx) => enfants[enfants.length - finAttendue.length + idx] === el);
      if (!dejaEnPlace) {
        finAttendue.forEach((el) => barre.append(el));
      }
      majVisibilitePlus(barre);
      if (obs) obs.takeRecords();
    };

    organiser();

    if (!barre.dataset.obsBarre) {
      barre.dataset.obsBarre = "1";
      obs = new MutationObserver(() => organiser());
      obs.observe(barre, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    }
  }

  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest(".appel-barre-icones")) fermerMenusPlus();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fermerMenusPlus();
  });

  // Boutons ronds des barres d'en-tête de la messagerie (mêmes SVG au trait et mêmes classes).
  function majClocheNotif(btn, permission, coupees) {
    if (!btn) return;
    const etat = permission || ("Notification" in window ? Notification.permission : "unsupported");
    if (etat === "unsupported") {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    btn.disabled = false;
    const active = etat === "granted" && !coupees;
    const bloquee = etat === "denied";
    const lib = active
      ? "Couper les notifications"
      : bloquee
        ? "Notifications bloquées par le navigateur"
        : etat === "granted"
          ? "Remettre les notifications"
          : "Activer les notifications";
    const tip = bloquee ? "Notifications bloquées — cliquez pour l'aide" : lib;
    btn.classList.add("appel-btn-rond", "msg-btn-rond", "msg-btn-notif");
    btn.classList.toggle("notif-active", active);
    btn.classList.toggle("notif-bloquee", bloquee);
    btn.innerHTML = (active ? ICONES["cloche-active"] : ICONES["cloche-barree"]) +
      (active ? '<span class="msg-notif-point" aria-hidden="true"></span>' : "");
    btn.setAttribute("aria-label", lib);
    btn.setAttribute("data-tip", tip);
    // Le nom du bouton dit déjà l'action : pas d'état « enfoncé » en plus.
    btn.removeAttribute("aria-pressed");
    btn.removeAttribute("title");
  }

  function styliserVocal(btn, actif, dureeTxt) {
    if (!btn) return;
    btn.classList.add("appel-btn-rond", "msg-btn-rond");
    btn.classList.toggle("enregistrement", !!actif);
    if (actif) {
      const lib = "Arrêter l'enregistrement" + (dureeTxt ? " (" + dureeTxt + ")" : "");
      btn.innerHTML = ICONES["enregistrer-stop"] + '<span class="vocal-duree">' + (dureeTxt || "0:00") + "</span>";
      btn.setAttribute("aria-label", lib);
      btn.setAttribute("data-tip", "Arrêter l'enregistrement");
    } else {
      btn.innerHTML = ICONES.micro;
      btn.setAttribute("aria-label", "Enregistrer un message vocal");
      btn.setAttribute("data-tip", "Message vocal");
    }
    btn.removeAttribute("title");
  }

  function styliserBoutonEnvoyer(btn, enEdition) {
    if (!btn) return;
    btn.classList.add("appel-btn-rond", "msg-btn-rond", "saisie-btn-envoyer");
    btn.innerHTML = enEdition ? ICONES.valider : ICONES.envoyer;
    btn.setAttribute("aria-label", enEdition ? "Enregistrer la modification" : "Envoyer le message");
    btn.setAttribute("data-tip", enEdition ? "Enregistrer" : "Envoyer");
    btn.removeAttribute("title");
  }

  function styliserEntetes() {
    const appliquerEntete = (id, nomSvg, libelle, tip) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.classList.add("appel-btn-rond", "msg-btn-rond");
      btn.innerHTML = ICONES[nomSvg] || "";
      btn.setAttribute("aria-label", libelle);
      btn.setAttribute("data-tip", tip || libelle);
      btn.removeAttribute("title");
    };
    appliquerEntete("btn-retour", "retour", "Retour aux conversations", "Retour");
    appliquerEntete("btn-sidebar-toggle", "panneau", "Masquer la liste des conversations", "Masquer la liste");
    appliquerEntete("btn-appel-audio", "accepter", "Appel audio");
    appliquerEntete("btn-appel-video", "camera", "Appel vidéo");
    appliquerEntete("btn-inviter-externe", "ajouter", "Inviter");
    appliquerEntete("btn-saisie-plus", "ajout-plus", "Joindre un fichier ou une photo", "Joindre");
    const btnEnv = document.getElementById("btn-envoyer");
    if (btnEnv) styliserBoutonEnvoyer(btnEnv, false);
    const btnVoc = document.getElementById("btn-vocal");
    if (btnVoc) styliserVocal(btnVoc, btnVoc.classList.contains("enregistrement"));
    document.querySelectorAll(".saisie-menu-plus [data-icone-svg], .messagerie-outils [data-icone-svg]").forEach((el) => {
      const nom = el.dataset.iconeSvg;
      if (el.id === "btn-vocal") return;
      const cible = el.querySelector(".msg-outil-svg");
      if (cible && ICONES[nom]) cible.innerHTML = ICONES[nom];
      el.removeAttribute("title");
    });
  }

  const toutPlacer = () => bulles.forEach((b) => placer(b));
  window.addEventListener("resize", toutPlacer);
  window.addEventListener("scroll", toutPlacer, { passive: true });

  window.AlloBulle = {
    installer,
    icone,
    iconeSvg: (nom) => ICONES[nom] || "",
    styliserBarre,
    majClocheNotif,
    styliserEntetes,
    styliserVocal,
    styliserBoutonEnvoyer,
    replacer: toutPlacer,
    partagePossible: () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
  };
})();
