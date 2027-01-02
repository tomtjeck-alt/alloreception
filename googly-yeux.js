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
      "</span>" +
      '<span class="allo-googly-fleche" aria-hidden="true">→</span>';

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
    const btn = creerBonhomme(
      titre,
      () => {
        champ.focus();
        champ.dispatchEvent(new Event("input", { bubbles: true }));
        champ.dispatchEvent(new Event("search", { bubbles: true }));
        if (champ.id === "msg-champ-recherche" && champ.value.trim()) {
          const premier = document.querySelector(
            '#liste-canaux > *:not([style*="display: none"]), #liste-conversations > *:not([style*="display: none"])'
          );
          if (premier && typeof premier.click === "function") premier.click();
        }
      },
      true
    );
    pill.appendChild(btn);
    const majMorph = () => btn.classList.toggle("est-actif", champ.value.trim().length > 0);
    champ.addEventListener("input", majMorph);
    champ.addEventListener("change", majMorph);
    majMorph();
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
      champ.placeholder = "Nom ou mot dans un message…";
      champ.setAttribute("aria-label", "Rechercher une conversation ou un message");

      wrap.appendChild(champ);
      const boxGlob = document.createElement("div");
      boxGlob.id = "msg-resultats-globaux";
      boxGlob.className = "msg-resultats-globaux";
      boxGlob.hidden = true;
      wrap.appendChild(boxGlob);

      col.insertBefore(wrap, col.firstChild);
      integrerDansChamp(champ, "Rechercher une conversation ou un message");

      let timerRech = null;
      let jetonRech = 0;

      champ.addEventListener("input", () => {
        const q = champ.value.trim().toLowerCase();
        // 1. Filtrer les canaux et conversations par nom
        document.querySelectorAll("#liste-canaux > *, #liste-conversations > *").forEach((el) => {
          const txt = (el.textContent || "").toLowerCase();
          el.style.display = !q || txt.includes(q) ? "" : "none";
        });
        // 2. Chercher aussi un mot dans les messages de la discussion ouverte
        let premierMsg = null;
        document.querySelectorAll("#liste-messages .messagerie-bulle").forEach((m) => {
          const match = q && (m.textContent || "").toLowerCase().includes(q);
          m.style.outline = match ? "2px solid #F5C542" : "";
          m.style.outlineOffset = match ? "2px" : "";
          if (match && !premierMsg) premierMsg = m;
        });
        if (premierMsg) premierMsg.scrollIntoView({ behavior: "smooth", block: "center" });

        // 3. Recherche d'un mot dans TOUTES les conversations autorisées
        clearTimeout(timerRech);
        if (q.length < 2 || !window.AlloMessagerieRecherche) {
          boxGlob.hidden = true;
          boxGlob.textContent = "";
          return;
        }
        const monJeton = ++jetonRech;
        timerRech = setTimeout(async () => {
          try {
            const res = await window.AlloMessagerieRecherche.chercherPartout(q);
            if (monJeton !== jetonRech) return;
            boxGlob.textContent = "";
            if (!res.length) {
              const vide = document.createElement("p");
              vide.className = "msg-res-glob-vide";
              vide.textContent = "Aucun message trouvé dans vos conversations.";
              boxGlob.appendChild(vide);
              boxGlob.hidden = false;
              return;
            }
            const titre = document.createElement("p");
            titre.className = "msg-res-glob-titre";
            titre.textContent = "Messages trouvés (" + res.length + ")";
            boxGlob.appendChild(titre);

            res.forEach((r) => {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "msg-res-glob-item";

              const haut = document.createElement("div");
              haut.className = "msg-res-glob-haut";
              const conv = document.createElement("strong");
              conv.textContent = r.titre;
              const dt = document.createElement("span");
              const d = r.cree_le ? new Date(r.cree_le) : null;
              dt.textContent = d && !isNaN(d.getTime()) ? d.toLocaleDateString("fr-CA", { day: "numeric", month: "short" }) : "";
              haut.append(conv, dt);

              const ext = document.createElement("p");
              ext.className = "msg-res-glob-extrait";
              ext.textContent = r.auteur + " : " + r.contenu;

              btn.append(haut, ext);
              btn.addEventListener("click", () => {
                window.AlloMessagerieRecherche.allerAuMessage(r.conversation_id, r.id);
              });
              boxGlob.appendChild(btn);
            });
            boxGlob.hidden = false;
          } catch (_) {
            if (monJeton === jetonRech) boxGlob.hidden = true;
          }
        }, 260);
      });
    }

    // Bouton « + » en haut de Conversations (remplace le gros formulaire Nouvelle conversation en bas)
    const btnPlus = document.getElementById("btn-plus-conv");
    const menuPlus = document.getElementById("menu-plus-conv");
    const selectMembre = document.getElementById("choix-membre");
    const formNouvelle = document.getElementById("form-nouvelle");
    if (btnPlus && menuPlus && selectMembre && formNouvelle) {
      function remplirMenu() {
        menuPlus.innerHTML = "";
        const opts = Array.from(selectMembre.options).filter((o) => o.value);
        if (!opts.length) {
          const vide = document.createElement("p");
          vide.className = "msg-menu-plus-vide";
          vide.textContent = "Aucun membre disponible";
          menuPlus.appendChild(vide);
          return;
        }
        opts.forEach((o) => {
          const item = document.createElement("button");
          item.type = "button";
          item.className = "msg-menu-plus-item";
          item.textContent = o.textContent;
          item.addEventListener("click", () => {
            selectMembre.value = o.value;
            menuPlus.hidden = true;
            btnPlus.setAttribute("aria-expanded", "false");
            formNouvelle.requestSubmit();
          });
          menuPlus.appendChild(item);
        });
      }

      btnPlus.addEventListener("click", (e) => {
        e.stopPropagation();
        const ouvrir = menuPlus.hidden;
        if (ouvrir) remplirMenu();
        menuPlus.hidden = !ouvrir;
        btnPlus.setAttribute("aria-expanded", String(ouvrir));
      });

      document.addEventListener("click", (e) => {
        if (!menuPlus.hidden && !menuPlus.contains(e.target) && e.target !== btnPlus) {
          menuPlus.hidden = true;
          btnPlus.setAttribute("aria-expanded", "false");
        }
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !menuPlus.hidden) {
          menuPlus.hidden = true;
          btnPlus.setAttribute("aria-expanded", "false");
        }
      });
    }
  }

  // 2. Courriel : bonhomme jaune 3D À L'INTÉRIEUR du champ de recherche
  if (page === "courriel") {
    const champ = document.getElementById("champ-recherche");
    if (champ) integrerDansChamp(champ, "Rechercher un courriel");
  }
})();
