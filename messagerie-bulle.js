// Fenêtre d'appel flottante de la messagerie (appels à deux et appels de groupe).
// Elle ne touche pas à la connexion : elle déplace seulement l'affichage de l'appel.
(function () {
  "use strict";

  const BORD = 12;
  const PAS_CLAVIER = 24;
  const PLACE_TEXTE_MIN = 280; // largeur qu'il doit rester aux messages pour qu'on les pousse de côté
  const bulles = [];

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

  // Bouton réduit à son icône dans la petite bulle ; le texte complet reste lu par les lecteurs d'écran.
  function icone(btn, texte, coupe) {
    if (!btn) return;
    btn.classList.add("bulle-icone");
    btn.classList.toggle("coupe", !!coupe);
    btn.dataset.icone = texte.split(" ")[0];
    btn.textContent = texte;
    btn.title = texte.slice(texte.indexOf(" ") + 1);
  }

  const toutPlacer = () => bulles.forEach((b) => placer(b));
  window.addEventListener("resize", toutPlacer);
  window.addEventListener("scroll", toutPlacer, { passive: true });

  window.AlloBulle = {
    installer,
    icone,
    replacer: toutPlacer,
    partagePossible: () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
  };
})();
