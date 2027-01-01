/* Bonhomme jaune aux yeux qui suivent le curseur (façon Googly) + recherche rapide Messagerie */
(() => {
  if (window.__alloGooglyInit) return;
  window.__alloGooglyInit = true;

  const pupilles = [];

  function creerBonhomme(titre, auClic) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "allo-googly";
    btn.title = titre || "Je te regarde !";
    btn.setAttribute("aria-label", titre || "Assistant visuel");
    btn.innerHTML =
      '<span class="allo-googly-yeux" aria-hidden="true">' +
      '<span class="allo-googly-oeil"><span class="allo-googly-pupille"></span></span>' +
      '<span class="allo-googly-oeil"><span class="allo-googly-pupille"></span></span>' +
      "</span>" +
      '<span class="allo-googly-sourire" aria-hidden="true"></span>';

    btn.querySelectorAll(".allo-googly-pupille").forEach((p) => pupilles.push(p));
    btn.addEventListener("click", () => {
      btn.classList.remove("saut");
      void btn.offsetWidth;
      btn.classList.add("saut");
      if (typeof auClic === "function") auClic();
    });
    return btn;
  }

  function suivreCurseur(clientX, clientY) {
    for (const p of pupilles) {
      const oeil = p.parentElement;
      if (!oeil) continue;
      const r = oeil.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const angle = Math.atan2(clientY - cy, clientX - cx);
      const max = Math.min(r.width, r.height) * 0.24;
      const dist = Math.min(max, Math.hypot(clientX - cx, clientY - cy) / 28);
      p.style.transform =
        "translate(" + (Math.cos(angle) * dist).toFixed(2) + "px," + (Math.sin(angle) * dist).toFixed(2) + "px)";
    }
  }

  window.addEventListener("pointermove", (e) => suivreCurseur(e.clientX, e.clientY), { passive: true });

  // Clignement naturel des yeux toutes les ~4 secondes
  setInterval(() => {
    document.querySelectorAll(".allo-googly").forEach((b) => {
      b.classList.add("cligne");
      setTimeout(() => b.classList.remove("cligne"), 150);
    });
  }, 4200);

  const page = document.body?.dataset?.page || "";

  // 1. Messagerie : barre de recherche + bonhomme jaune sur la barre de recherche ET sur la barre de message
  if (page === "messagerie") {
    const col = document.querySelector(".messagerie-colonne");
    if (col && !document.getElementById("msg-recherche-wrap")) {
      const wrap = document.createElement("div");
      wrap.id = "msg-recherche-wrap";
      wrap.className = "msg-recherche-barre";

      const champ = document.createElement("input");
      champ.type = "search";
      champ.id = "msg-champ-recherche";
      champ.placeholder = "Rechercher une conversation…";
      champ.setAttribute("aria-label", "Rechercher une conversation");

      const googlySearch = creerBonhomme("Rechercher une conversation", () => champ.focus());
      wrap.appendChild(googlySearch);
      wrap.appendChild(champ);
      col.insertBefore(wrap, col.firstChild);

      champ.addEventListener("input", () => {
        const q = champ.value.trim().toLowerCase();
        document.querySelectorAll("#liste-canaux > *, #liste-conversations > *").forEach((el) => {
          const txt = (el.textContent || "").toLowerCase();
          el.style.display = !q || txt.includes(q) ? "" : "none";
        });
      });
    }

    const outils = document.querySelector("#form-envoi .messagerie-outils");
    if (outils && !outils.querySelector(".allo-googly")) {
      const champMsg = document.getElementById("champ-message");
      outils.insertBefore(creerBonhomme("Écrire un message", () => champMsg && champMsg.focus()), outils.firstChild);
    }
  }

  // 2. Courriel : bonhomme jaune sur la barre de recherche
  if (page === "courriel") {
    const barre = document.querySelector(".boite-barre-recherche");
    const champ = document.getElementById("champ-recherche");
    if (barre && champ && !barre.querySelector(".allo-googly")) {
      barre.insertBefore(creerBonhomme("Rechercher un courriel", () => champ.focus()), champ);
    }
  }
})();
