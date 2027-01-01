/* Bonhomme jaune 3D façon Googly intégré À L'INTÉRIEUR de la barre de recherche (yeux qui suivent le curseur) */
(() => {
  if (window.__alloGooglyInit) return;
  window.__alloGooglyInit = true;

  const pupilles = [];

  function creerBonhomme(titre, auClic, dansChamp) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "allo-googly" + (dansChamp ? " allo-googly-interne" : "");
    btn.title = titre || "Rechercher";
    btn.setAttribute("aria-label", titre || "Assistant visuel");
    btn.innerHTML =
      '<span class="allo-googly-reflet" aria-hidden="true"></span>' +
      '<span class="allo-googly-yeux" aria-hidden="true">' +
      '<span class="allo-googly-oeil"><span class="allo-googly-pupille"></span></span>' +
      '<span class="allo-googly-oeil"><span class="allo-googly-pupille"></span></span>' +
      "</span>";

    btn.querySelectorAll(".allo-googly-pupille").forEach((p) => pupilles.push(p));
    btn.addEventListener("click", () => {
      btn.classList.remove("saut");
      void btn.offsetWidth;
      btn.classList.add("saut");
      if (typeof auClic === "function") auClic();
    });
    return btn;
  }

  function integrerDansChamp(champ, titre) {
    if (!champ || champ.parentElement?.classList.contains("allo-search-pill")) return;
    const pill = document.createElement("div");
    pill.className = "allo-search-pill";
    champ.parentNode.insertBefore(pill, champ);
    pill.appendChild(champ);
    pill.appendChild(creerBonhomme(titre, () => champ.focus(), true));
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
      const maxX = r.width * 0.24;
      const maxY = r.height * 0.24;
      const ratio = Math.min(1, Math.hypot(clientX - cx, clientY - cy) / 140);
      const tx = Math.cos(angle) * maxX * ratio;
      const ty = Math.sin(angle) * maxY * ratio;
      p.style.transform = "translate(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px)";
    }
  }

  window.addEventListener("pointermove", (e) => suivreCurseur(e.clientX, e.clientY), { passive: true });

  // Clignement naturel des yeux
  setInterval(() => {
    document.querySelectorAll(".allo-googly").forEach((b) => {
      b.classList.add("cligne");
      setTimeout(() => b.classList.remove("cligne"), 140);
    });
  }, 4200);

  const page = document.body?.dataset?.page || "";

  // 1. Messagerie : barre de recherche avec bonhomme jaune 3D À L'INTÉRIEUR du champ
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

      wrap.appendChild(champ);
      col.insertBefore(wrap, col.firstChild);
      integrerDansChamp(champ, "Rechercher une conversation");

      champ.addEventListener("input", () => {
        const q = champ.value.trim().toLowerCase();
        document.querySelectorAll("#liste-canaux > *, #liste-conversations > *").forEach((el) => {
          const txt = (el.textContent || "").toLowerCase();
          el.style.display = !q || txt.includes(q) ? "" : "none";
        });
      });
    }
  }

  // 2. Courriel : bonhomme jaune 3D À L'INTÉRIEUR du champ de recherche
  if (page === "courriel") {
    const champ = document.getElementById("champ-recherche");
    if (champ) integrerDansChamp(champ, "Rechercher un courriel");
  }
})();
