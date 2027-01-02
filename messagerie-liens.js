// Panneau « Liens et fichiers » pour la messagerie interne et étudiante d'Allo Réception.
// Recherche paginée sur toute la conversation, onglets Liens / Fichiers / Photos, sécurité stricte (http/https uniquement, texte simple).
(function () {
  "use strict";

  const SVG_ATTR = 'viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  const ICO = {
    lien: `<svg ${SVG_ATTR}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    fichier: `<svg ${SVG_ATTR}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
    photo: `<svg ${SVG_ATTR}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    fermer: `<svg ${SVG_ATTR}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    ouvrir: `<svg ${SVG_ATTR}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
    copier: `<svg ${SVG_ATTR}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    message: `<svg ${SVG_ATTR}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    plus: `<svg ${SVG_ATTR}><circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  };

  const EXT_IMAGE = /\.(png|jpe?g|webp|gif)$/i;
  const EXT_AUDIO = /\.(webm|ogg|mp4|m4a|mp3|wav)$/i;
  const LOT = 50;

  // Extraction sécurisée de tous les liens http:// et https:// dans un texte.
  function extraireLiens(texte) {
    if (!texte || typeof texte !== "string") return [];
    const brut = texte.match(/https?:\/\/[^\s<>"'`]+/gi) || [];
    const resultats = [];
    for (let raw of brut) {
      // Retirer la ponctuation finale courante (point, virgule, parenthèse fermante non appariée, etc.)
      while (raw.length > 8) {
        const fin = raw.slice(-1);
        if (/[.,;:!?»"'’]/.test(fin)) {
          raw = raw.slice(0, -1);
          continue;
        }
        if (fin === ")" || fin === "]" || fin === "}") {
          const ouvrant = fin === ")" ? "(" : fin === "]" ? "[" : "{";
          const nbOuv = (raw.split(ouvrant).length - 1);
          const nbFerm = (raw.split(fin).length - 1);
          if (nbFerm > nbOuv) {
            raw = raw.slice(0, -1);
            continue;
          }
        }
        break;
      }
      try {
        const u = new URL(raw);
        if (u.protocol !== "http:" && u.protocol !== "https:") continue;
        if (!u.hostname) continue;
        resultats.push({
          url: u.href,
          hote: u.hostname.replace(/^www\./i, ""),
        });
      } catch (_) {}
    }
    return resultats;
  }

  // Déduplique une liste d'entrées de liens en gardant la date la plus récente.
  function dedupliquerLiens(entrees) {
    const map = new Map();
    for (const e of entrees) {
      const cle = e.url;
      const existant = map.get(cle);
      if (!existant || String(e.cree_le || "") > String(existant.cree_le || "")) {
        map.set(cle, e);
      }
    }
    return [...map.values()].sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
  }

  function libelleMois(iso) {
    if (!iso) return "Autres";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "Autres";
    const s = d.toLocaleDateString("fr-CA", { month: "long", year: "numeric" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function dateCourte(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("fr-CA", { day: "numeric", month: "short", year: "numeric" });
  }

  let ctx = { sb: null, nomDe: (id) => id || "", messages: () => [], convId: null };
  let panneau = null;
  let btnOuvrir = null;
  let btnPlusMobile = null;
  let menuPlusMobile = null;
  let champRecherche = null;
  let listeConteneur = null;
  let btnVoirPlus = null;
  let ongletActif = "liens";
  let ouvert = false;
  let messagesCharges = [];
  let decalage = 0;
  let aPlus = false;
  let chargementEnCours = false;
  let cacheUrlsPhotos = new Map();

  function construireInterface() {
    if (panneau) return;
    btnOuvrir = document.getElementById("btn-liens-fichiers");
    if (btnOuvrir) {
      btnOuvrir.innerHTML = ICO.lien;
      btnOuvrir.addEventListener("click", () => basculerPanneau());
    }

    // Bouton « trois points » sur téléphone étroit pour garder l'en-tête sur une seule ligne
    const teteDroite = document.querySelector(".messagerie-tete-droite");
    if (teteDroite && !document.getElementById("btn-fil-plus")) {
      const env = document.createElement("div");
      env.className = "msg-fil-plus-env";
      btnPlusMobile = document.createElement("button");
      btnPlusMobile.type = "button";
      btnPlusMobile.id = "btn-fil-plus";
      btnPlusMobile.className = "bouton appel-btn-rond msg-btn-rond msg-btn-fil-plus";
      btnPlusMobile.setAttribute("aria-label", "Plus d'options");
      btnPlusMobile.setAttribute("data-tip", "Plus d'options");
      btnPlusMobile.setAttribute("aria-haspopup", "menu");
      btnPlusMobile.setAttribute("aria-expanded", "false");
      btnPlusMobile.hidden = true;
      btnPlusMobile.innerHTML = ICO.plus;

      menuPlusMobile = document.createElement("div");
      menuPlusMobile.className = "msg-fil-plus-menu";
      menuPlusMobile.setAttribute("role", "menu");
      menuPlusMobile.hidden = true;

      const itemLiens = document.createElement("button");
      itemLiens.type = "button";
      itemLiens.className = "msg-fil-plus-item";
      itemLiens.setAttribute("role", "menuitem");
      itemLiens.innerHTML = ICO.lien + "<span>Liens et fichiers</span>";
      itemLiens.addEventListener("click", () => {
        menuPlusMobile.hidden = true;
        btnPlusMobile.setAttribute("aria-expanded", "false");
        basculerPanneau(true);
      });
      menuPlusMobile.appendChild(itemLiens);

      btnPlusMobile.addEventListener("click", (e) => {
        e.stopPropagation();
        const o = menuPlusMobile.hidden;
        menuPlusMobile.hidden = !o;
        btnPlusMobile.setAttribute("aria-expanded", String(o));
      });
      env.append(btnPlusMobile, menuPlusMobile);
      teteDroite.appendChild(env);
    }

    // Panneau latéral (à droite sur ordinateur, plein écran sur téléphone)
    panneau = document.createElement("aside");
    panneau.id = "panneau-liens-fichiers";
    panneau.className = "panneau-liens";
    panneau.setAttribute("role", "dialog");
    panneau.setAttribute("aria-label", "Liens et fichiers partagés");
    panneau.hidden = true;

    const entete = document.createElement("div");
    entete.className = "panneau-liens-entete";
    const titre = document.createElement("h3");
    titre.textContent = "Liens et fichiers";
    const btnFermer = document.createElement("button");
    btnFermer.type = "button";
    btnFermer.id = "btn-fermer-liens";
    btnFermer.className = "bouton appel-btn-rond msg-btn-rond panneau-liens-fermer";
    btnFermer.setAttribute("aria-label", "Fermer le panneau Liens et fichiers");
    btnFermer.setAttribute("data-tip", "Fermer");
    btnFermer.innerHTML = ICO.fermer;
    btnFermer.addEventListener("click", () => fermerPanneau());
    entete.append(titre, btnFermer);

    const onglets = document.createElement("div");
    onglets.className = "panneau-liens-onglets";
    onglets.setAttribute("role", "tablist");
    [
      { id: "liens", label: "Liens" },
      { id: "fichiers", label: "Fichiers" },
      { id: "photos", label: "Photos" },
    ].forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "panneau-liens-onglet" + (t.id === ongletActif ? " actif" : "");
      b.dataset.onglet = t.id;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(t.id === ongletActif));
      b.textContent = t.label;
      b.addEventListener("click", () => {
        ongletActif = t.id;
        onglets.querySelectorAll(".panneau-liens-onglet").forEach((x) => {
          const act = x.dataset.onglet === ongletActif;
          x.classList.toggle("actif", act);
          x.setAttribute("aria-selected", String(act));
        });
        dessiner();
      });
      onglets.appendChild(b);
    });

    const blocRech = document.createElement("div");
    blocRech.className = "panneau-liens-recherche";
    champRecherche = document.createElement("input");
    champRecherche.type = "search";
    champRecherche.id = "recherche-liens-fichiers";
    champRecherche.placeholder = "Rechercher dans la conversation…";
    champRecherche.setAttribute("aria-label", "Rechercher un lien ou un fichier");
    champRecherche.addEventListener("input", () => dessiner());
    blocRech.appendChild(champRecherche);

    listeConteneur = document.createElement("div");
    listeConteneur.className = "panneau-liens-corps";
    listeConteneur.id = "liste-liens-fichiers";

    btnVoirPlus = document.createElement("button");
    btnVoirPlus.type = "button";
    btnVoirPlus.id = "btn-liens-voir-plus";
    btnVoirPlus.className = "bouton bouton-contour-clair bouton-petit panneau-liens-plus";
    btnVoirPlus.textContent = "Voir plus";
    btnVoirPlus.hidden = true;
    btnVoirPlus.addEventListener("click", () => chargerLot(false));

    const pied = document.createElement("div");
    pied.className = "panneau-liens-pied";
    pied.appendChild(btnVoirPlus);

    panneau.append(entete, onglets, blocRech, listeConteneur, pied);
    document.body.appendChild(panneau);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (menuPlusMobile) {
          menuPlusMobile.hidden = true;
          if (btnPlusMobile) btnPlusMobile.setAttribute("aria-expanded", "false");
        }
        if (ouvert) fermerPanneau();
      }
    });
    document.addEventListener("click", (e) => {
      if (menuPlusMobile && !menuPlusMobile.hidden && (!e.target.closest || !e.target.closest(".msg-fil-plus-env"))) {
        menuPlusMobile.hidden = true;
        if (btnPlusMobile) btnPlusMobile.setAttribute("aria-expanded", "false");
      }
    });
  }

  function basculerPanneau(forcerOuvert) {
    construireInterface();
    if (!ctx.convId) return;
    const cible = typeof forcerOuvert === "boolean" ? forcerOuvert : !ouvert;
    if (cible) {
      ouvert = true;
      panneau.hidden = false;
      document.body.classList.add("panneau-liens-ouvert");
      if (btnOuvrir) btnOuvrir.classList.add("actif");
      if (!messagesCharges.length) chargerLot(true);
      else dessiner();
      setTimeout(() => { if (champRecherche) champRecherche.focus(); }, 50);
    } else {
      fermerPanneau();
    }
  }

  function fermerPanneau() {
    ouvert = false;
    if (panneau) panneau.hidden = true;
    document.body.classList.remove("panneau-liens-ouvert");
    if (btnOuvrir) {
      btnOuvrir.classList.remove("actif");
      btnOuvrir.focus();
    }
  }

  async function chargerLot(reset) {
    if (!ctx.convId || chargementEnCours) return;
    chargementEnCours = true;
    if (reset) {
      decalage = 0;
      messagesCharges = [];
      aPlus = false;
      if (listeConteneur) {
        listeConteneur.textContent = "";
        const p = document.createElement("p");
        p.className = "panneau-liens-vide";
        p.textContent = "Chargement…";
        listeConteneur.appendChild(p);
      }
    }
    const convCible = ctx.convId;
    try {
      let lot = [];
      if (ctx.sb) {
        const req = ctx.sb
          .from("messagerie_messages")
          .select("id, auteur_id, contenu, cree_le, fichier_chemin, fichier_nom, supprime_le")
          .eq("conversation_id", convCible)
          .is("supprime_le", null)
          .order("cree_le", { ascending: false });
        const rep = typeof req.range === "function"
          ? await req.range(decalage, decalage + LOT - 1)
          : await req.limit(LOT);
        if (convCible !== ctx.convId) return;
        if (!rep.error && Array.isArray(rep.data)) {
          lot = rep.data;
          aPlus = lot.length === LOT && typeof req.range === "function";
          decalage += lot.length;
        }
      }
      // Fusionner avec les messages déjà en mémoire sans doublons d'id
      const parId = new Map();
      messagesCharges.forEach((m) => { if (m && !m.supprime_le) parId.set(m.id, m); });
      lot.forEach((m) => { if (m && !m.supprime_le) parId.set(m.id, m); });
      if (reset && typeof ctx.messages === "function") {
        (ctx.messages() || []).forEach((m) => {
          if (m && !m.supprime_le && !parId.has(m.id)) parId.set(m.id, m);
        });
      }
      messagesCharges = [...parId.values()].sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
    } catch (_) {
      // Secours : messages déjà chargés en mémoire
      if (reset && typeof ctx.messages === "function") {
        messagesCharges = (ctx.messages() || []).filter((m) => m && !m.supprime_le);
      }
    } finally {
      chargementEnCours = false;
      if (btnVoirPlus) btnVoirPlus.hidden = !aPlus;
      dessiner();
    }
  }

  function allerAuMessage(msgId) {
    const el = document.querySelector('#liste-messages .messagerie-bulle[data-msg-id="' + CSS.escape(String(msgId)) + '"]');
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("msg-surligne");
      void el.offsetWidth;
      el.classList.add("msg-surligne");
      setTimeout(() => el.classList.remove("msg-surligne"), 2200);
      if (window.innerWidth <= 768) fermerPanneau();
    } else if (typeof ctx.recharger === "function") {
      ctx.recharger().then(() => {
        const el2 = document.querySelector('#liste-messages .messagerie-bulle[data-msg-id="' + CSS.escape(String(msgId)) + '"]');
        if (el2) {
          el2.scrollIntoView({ behavior: "smooth", block: "center" });
          el2.classList.add("msg-surligne");
          setTimeout(() => el2.classList.remove("msg-surligne"), 2200);
          if (window.innerWidth <= 768) fermerPanneau();
        }
      }).catch(() => {});
    }
  }

  function collecterItems() {
    const q = (champRecherche ? champRecherche.value : "").trim().toLowerCase();
    const actifs = messagesCharges.filter((m) => m && !m.supprime_le);

    if (ongletActif === "liens") {
      const brut = [];
      for (const m of actifs) {
        const liens = extraireLiens(m.contenu || "");
        for (const l of liens) {
          brut.push({
            id: m.id,
            url: l.url,
            hote: l.hote,
            auteur: ctx.nomDe(m.auteur_id),
            cree_le: m.cree_le,
          });
        }
      }
      const dedup = dedupliquerLiens(brut);
      if (!q) return dedup;
      return dedup.filter((x) =>
        x.url.toLowerCase().includes(q) ||
        x.hote.toLowerCase().includes(q) ||
        x.auteur.toLowerCase().includes(q)
      );
    }

    if (ongletActif === "photos") {
      const photos = actifs
        .filter((m) => m.fichier_chemin && EXT_IMAGE.test(m.fichier_nom || m.fichier_chemin))
        .map((m) => ({
          id: m.id,
          chemin: m.fichier_chemin,
          nom: m.fichier_nom || "Photo",
          auteur: ctx.nomDe(m.auteur_id),
          cree_le: m.cree_le,
        }));
      if (!q) return photos;
      return photos.filter((x) => x.nom.toLowerCase().includes(q) || x.auteur.toLowerCase().includes(q));
    }

    // Fichiers (tout ce qui n'est pas image)
    const fichiers = actifs
      .filter((m) => m.fichier_chemin && !EXT_IMAGE.test(m.fichier_nom || m.fichier_chemin))
      .map((m) => ({
        id: m.id,
        chemin: m.fichier_chemin,
        nom: m.fichier_nom || (EXT_AUDIO.test(m.fichier_chemin) ? "Message vocal" : "Fichier"),
        auteur: ctx.nomDe(m.auteur_id),
        cree_le: m.cree_le,
      }));
    if (!q) return fichiers;
    return fichiers.filter((x) => x.nom.toLowerCase().includes(q) || x.auteur.toLowerCase().includes(q));
  }

  async function telechargerFichier(chemin, nom) {
    if (!ctx.sb || !chemin) return;
    try {
      const rep = await ctx.sb.storage.from("messagerie").download(chemin);
      if (rep.error || !rep.data) return;
      const url = URL.createObjectURL(rep.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = nom || "fichier";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (_) {}
  }

  function dessiner() {
    if (!listeConteneur) return;
    listeConteneur.textContent = "";
    const items = collecterItems();

    if (!items.length) {
      const p = document.createElement("p");
      p.className = "panneau-liens-vide";
      p.textContent =
        ongletActif === "liens"
          ? "Aucun lien partagé pour le moment"
          : ongletActif === "photos"
          ? "Aucune photo partagée pour le moment"
          : "Aucun fichier partagé pour le moment";
      listeConteneur.appendChild(p);
      return;
    }

    // Regrouper par mois (Janvier 2027, Décembre 2026…)
    const groupes = new Map();
    for (const item of items) {
      const m = libelleMois(item.cree_le);
      if (!groupes.has(m)) groupes.set(m, []);
      groupes.get(m).push(item);
    }

    for (const [mois, liste] of groupes.entries()) {
      const titreMois = document.createElement("h4");
      titreMois.className = "panneau-liens-mois";
      titreMois.textContent = mois;
      listeConteneur.appendChild(titreMois);

      const cont = document.createElement("div");
      cont.className = ongletActif === "photos" ? "panneau-photos-grille" : "panneau-liens-groupe";

      for (const item of liste) {
        if (ongletActif === "liens") {
          const carte = document.createElement("div");
          carte.className = "panneau-lien-carte";

          const infos = document.createElement("div");
          infos.className = "panneau-lien-infos";

          const site = document.createElement("strong");
          site.className = "panneau-lien-hote";
          site.textContent = item.hote;

          const addr = document.createElement("span");
          addr.className = "panneau-lien-url";
          addr.textContent = item.url;
          addr.title = item.url;

          const meta = document.createElement("small");
          meta.className = "panneau-lien-meta";
          meta.textContent = item.auteur + " · " + dateCourte(item.cree_le);

          infos.append(site, addr, meta);

          const actions = document.createElement("div");
          actions.className = "panneau-lien-actions";

          const aOuvrir = document.createElement("a");
          aOuvrir.href = item.url;
          aOuvrir.target = "_blank";
          aOuvrir.rel = "noopener noreferrer";
          aOuvrir.className = "panneau-lien-btn";
          aOuvrir.setAttribute("aria-label", "Ouvrir " + item.hote);
          aOuvrir.setAttribute("data-tip", "Ouvrir");
          aOuvrir.innerHTML = ICO.ouvrir;

          const btnCopier = document.createElement("button");
          btnCopier.type = "button";
          btnCopier.className = "panneau-lien-btn";
          btnCopier.setAttribute("aria-label", "Copier le lien");
          btnCopier.setAttribute("data-tip", "Copier le lien");
          btnCopier.innerHTML = ICO.copier;
          btnCopier.addEventListener("click", () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(item.url).catch(() => {});
            }
            btnCopier.setAttribute("data-tip", "Copié !");
            setTimeout(() => btnCopier.setAttribute("data-tip", "Copier le lien"), 1600);
          });

          const btnMsg = document.createElement("button");
          btnMsg.type = "button";
          btnMsg.className = "panneau-lien-btn";
          btnMsg.setAttribute("aria-label", "Voir le message dans la conversation");
          btnMsg.setAttribute("data-tip", "Voir le message");
          btnMsg.innerHTML = ICO.message;
          btnMsg.addEventListener("click", () => allerAuMessage(item.id));

          actions.append(aOuvrir, btnCopier, btnMsg);
          carte.append(infos, actions);
          cont.appendChild(carte);
        } else if (ongletActif === "fichiers") {
          const carte = document.createElement("div");
          carte.className = "panneau-lien-carte";

          const infos = document.createElement("div");
          infos.className = "panneau-lien-infos";

          const nom = document.createElement("strong");
          nom.className = "panneau-lien-hote";
          nom.textContent = item.nom;

          const meta = document.createElement("small");
          meta.className = "panneau-lien-meta";
          meta.textContent = item.auteur + " · " + dateCourte(item.cree_le);

          infos.append(nom, meta);

          const actions = document.createElement("div");
          actions.className = "panneau-lien-actions";

          const btnDl = document.createElement("button");
          btnDl.type = "button";
          btnDl.className = "panneau-lien-btn";
          btnDl.setAttribute("aria-label", "Ouvrir le fichier " + item.nom);
          btnDl.setAttribute("data-tip", "Ouvrir");
          btnDl.innerHTML = ICO.ouvrir;
          btnDl.addEventListener("click", () => telechargerFichier(item.chemin, item.nom));

          const btnMsg = document.createElement("button");
          btnMsg.type = "button";
          btnMsg.className = "panneau-lien-btn";
          btnMsg.setAttribute("aria-label", "Voir le message dans la conversation");
          btnMsg.setAttribute("data-tip", "Voir le message");
          btnMsg.innerHTML = ICO.message;
          btnMsg.addEventListener("click", () => allerAuMessage(item.id));

          actions.append(btnDl, btnMsg);
          carte.append(infos, actions);
          cont.appendChild(carte);
        } else {
          // Photos
          const carte = document.createElement("div");
          carte.className = "panneau-photo-carte";

          const apercu = document.createElement("div");
          apercu.className = "panneau-photo-apercu";
          apercu.innerHTML = ICO.photo;

          if (cacheUrlsPhotos.has(item.chemin)) {
            const img = document.createElement("img");
            img.src = cacheUrlsPhotos.get(item.chemin);
            img.alt = item.nom;
            apercu.textContent = "";
            apercu.appendChild(img);
          } else if (ctx.sb) {
            ctx.sb.storage.from("messagerie").download(item.chemin).then((rep) => {
              if (!rep.error && rep.data) {
                const u = URL.createObjectURL(rep.data);
                cacheUrlsPhotos.set(item.chemin, u);
                const img = document.createElement("img");
                img.src = u;
                img.alt = item.nom;
                apercu.textContent = "";
                apercu.appendChild(img);
              }
            }).catch(() => {});
          }

          const legende = document.createElement("small");
          legende.className = "panneau-photo-meta";
          legende.textContent = item.auteur + " · " + dateCourte(item.cree_le);

          const actions = document.createElement("div");
          actions.className = "panneau-photo-actions";
          const btnOuv = document.createElement("button");
          btnOuv.type = "button";
          btnOuv.className = "panneau-lien-btn";
          btnOuv.setAttribute("aria-label", "Ouvrir la photo");
          btnOuv.setAttribute("data-tip", "Ouvrir");
          btnOuv.innerHTML = ICO.ouvrir;
          btnOuv.addEventListener("click", () => telechargerFichier(item.chemin, item.nom));

          const btnMsg = document.createElement("button");
          btnMsg.type = "button";
          btnMsg.className = "panneau-lien-btn";
          btnMsg.setAttribute("aria-label", "Voir le message");
          btnMsg.setAttribute("data-tip", "Voir le message");
          btnMsg.innerHTML = ICO.message;
          btnMsg.addEventListener("click", () => allerAuMessage(item.id));

          actions.append(btnOuv, btnMsg);
          carte.append(apercu, legende, actions);
          cont.appendChild(carte);
        }
      }
      listeConteneur.appendChild(cont);
    }
  }

  function surConversation(convId, options) {
    construireInterface();
    ctx = Object.assign({}, ctx, options || {}, { convId });
    messagesCharges = [];
    decalage = 0;
    aPlus = false;
    if (champRecherche) champRecherche.value = "";
    if (btnOuvrir) btnOuvrir.hidden = !convId;
    if (btnPlusMobile) btnPlusMobile.hidden = !convId;
    if (ouvert && convId) chargerLot(true);
    else if (!convId && ouvert) fermerPanneau();
  }

  function majMessage(m) {
    if (!m || !ctx.convId || m.conversation_id !== ctx.convId) return;
    if (m.supprime_le) {
      messagesCharges = messagesCharges.filter((x) => x.id !== m.id);
    } else {
      const idx = messagesCharges.findIndex((x) => x.id === m.id);
      if (idx >= 0) messagesCharges[idx] = m;
      else messagesCharges.unshift(m);
    }
    if (ouvert) dessiner();
  }

  window.AlloLiens = {
    conversation: surConversation,
    majMessage,
    ouvrir: () => basculerPanneau(true),
    fermer: fermerPanneau,
    extraireLiens,
    dedupliquerLiens,
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", construireInterface);
  else construireInterface();
})();
