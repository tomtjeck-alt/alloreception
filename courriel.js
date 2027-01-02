/* Boîte courriel interne façon Gmail — Allo Réception (@alloreception.ca) */
(function () {
  "use strict";

  const cfg = window.ALLO_CONFIG || {};
  const $ = (id) => document.getElementById(id);

  const blocAttente = $("bloc-attente");
  const blocConnexion = $("bloc-connexion");
  const blocBoite = $("bloc-boite");
  const btnDeconnexion = $("btn-deconnexion");
  const msgConnexion = $("message-connexion");
  const formConnexion = $("form-connexion");
  const boiteAdresse = $("boite-adresse");
  const boiteListe = $("boite-liste");
  const boiteAlerte = $("boite-alerte");
  const champRecherche = $("champ-recherche");
  const boiteVide = $("boite-vide");
  const boiteFilConteneur = $("boite-fil-conteneur");
  const lectureSujet = $("lecture-sujet");
  const lectureMessages = $("lecture-messages");
  const dialogueComposer = $("dialogue-composer");
  const formComposer = $("form-composer");
  const composerTitre = $("composer-titre");
  const composerStatut = $("composer-statut");
  const raccourcisEquipe = $("composer-equipe-raccourcis");

  if (!cfg.supabaseUrl || !cfg.supabaseCleAnon || !window.supabase) {
    if (blocAttente) blocAttente.textContent = "Configuration indisponible.";
    return;
  }

  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon);
  const URL_FN = cfg.supabaseUrl.replace(/\/+$/, "") + "/functions/v1/boite-courriel?forceFunctionRegion=ca-central-1";

  const etat = {
    session: null,
    courriel: "",
    dossier: "reception",
    recherche: "",
    tous: [],
    selectionId: null,
    selectionFilId: null,
    brouillonId: null,
    filReponseId: null,
    equipe: [],
    canal: null,
  };

  function afficherAlerte(texte) {
    if (!texte) {
      boiteAlerte.hidden = true;
      boiteAlerte.textContent = "";
      return;
    }
    boiteAlerte.textContent = texte;
    boiteAlerte.hidden = false;
  }

  function formatDateCourte(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const auj = new Date();
    const memeJour = d.toDateString() === auj.toDateString();
    return memeJour
      ? d.toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString("fr-CA", { day: "numeric", month: "short" });
  }

  function formatDateLongue(iso) {
    if (!iso) return "";
    return new Date(iso).toLocaleString("fr-CA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  async function appelerServeur(corps) {
    const jeton = etat.session && etat.session.access_token;
    const rep = await fetch(URL_FN, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: cfg.supabaseCleAnon,
        Authorization: "Bearer " + jeton,
      },
      body: JSON.stringify(corps),
    });
    const donnees = await rep.json().catch(() => ({}));
    if (!rep.ok) throw new Error(donnees.erreur || "Erreur serveur (" + rep.status + ").");
    return donnees;
  }

  async function chargerEquipe() {
    try {
      const res = await appelerServeur({ action: "equipe" });
      etat.equipe = Array.isArray(res.membres) ? res.membres : [];
      const sigBox = $("composer-signature-apercu");
      if (sigBox && res.signature) {
        sigBox.textContent = "";
        const img = document.createElement("img");
        img.src = "images/logo-signature.png";
        img.alt = "Alloreception.ca";
        const infos = document.createElement("div");
        infos.className = "boite-sig-infos";
        const st = document.createElement("strong");
        st.textContent = res.signature.nom || "";
        infos.appendChild(st);
        [
          (res.signature.titre || "") + " | Allo Réception",
          res.signature.slogan || "",
          (res.signature.telephone || "") + " | alloreception.ca · " + (res.signature.courriel || ""),
        ].forEach((ligne) => {
          const d = document.createElement("div");
          d.textContent = ligne;
          infos.appendChild(d);
        });
        sigBox.appendChild(img);
        sigBox.appendChild(infos);
        sigBox.hidden = false;
      }
      raccourcisEquipe.textContent = "";
      etat.equipe.forEach((m) => {
        if (!m.courriel || m.courriel.toLowerCase() === etat.courriel) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "boite-puce-equipe";
        b.textContent = "+ " + (m.nom_affiche || m.courriel);
        b.addEventListener("click", () => {
          const champ = $("comp-a");
          const cur = champ.value.trim();
          if (!cur.toLowerCase().includes(m.courriel.toLowerCase())) {
            champ.value = cur ? cur + ", " + m.courriel : m.courriel;
          }
        });
        raccourcisEquipe.appendChild(b);
      });
    } catch (_) {
      /* facultatif */
    }
  }

  function filtrerCourriels() {
    const q = etat.recherche.trim().toLowerCase();
    return etat.tous.filter((m) => {
      if (etat.dossier === "favoris") {
        if (!m.favori || m.dossier === "corbeille") return false;
      } else if (m.dossier !== etat.dossier) {
        return false;
      }
      if (!q) return true;
      const cible = [
        m.de_nom,
        m.de_adresse,
        (m.a_adresses || []).join(" "),
        m.sujet,
        m.texte,
      ].join(" ").toLowerCase();
      return cible.includes(q);
    });
  }

  function majCompteurs() {
    const nonLus = etat.tous.filter((m) => m.dossier === "reception" && !m.lu).length;
    const favoris = etat.tous.filter((m) => m.favori && m.dossier !== "corbeille").length;
    const brouillons = etat.tous.filter((m) => m.dossier === "brouillons").length;
    const map = {
      reception: nonLus || "",
      favoris: favoris || "",
      envoyes: "",
      brouillons: brouillons || "",
      archives: "",
      corbeille: "",
    };
    document.querySelectorAll("[data-compteur]").forEach((el) => {
      el.textContent = map[el.getAttribute("data-compteur")] || "";
    });
  }

  const COULEURS_AVATAR = ["#2563EB", "#7C3AED", "#0D9488", "#D97706", "#DB2777", "#0284C7"];
  function creerAvatar(nom, adresse) {
    const base = String(nom || adresse || "?").trim();
    const parts = base.replace(/<[^>]+>/g, "").split(/[\s._-]+/).filter(Boolean);
    const ini = parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : base.slice(0, 2).toUpperCase();
    let h = 0;
    const cle = String(adresse || base);
    for (let i = 0; i < cle.length; i++) h = (h * 31 + cle.charCodeAt(i)) >>> 0;
    const av = document.createElement("span");
    av.className = "boite-avatar";
    av.style.background = COULEURS_AVATAR[h % COULEURS_AVATAR.length];
    av.textContent = ini;
    return av;
  }

  // Écrit le texte d'un courriel et rend cliquables les adresses http(s). Rien n'est interprété comme du HTML.
  function ecrireAvecLiens(el, texte) {
    el.textContent = "";
    String(texte || "").split(/(https?:\/\/[^\s<>"']+)/i).forEach((bout, i) => {
      if (i % 2 === 0) { if (bout) el.appendChild(document.createTextNode(bout)); return; }
      const fin = (bout.match(/[.,;:!?»)\]]+$/) || [""])[0];
      let adresse = fin ? bout.slice(0, -fin.length) : bout;
      let reste = fin;
      if (reste.startsWith(")") && adresse.includes("(")) { adresse += ")"; reste = reste.slice(1); }
      const a = document.createElement("a");
      a.className = "boite-lien";
      a.href = adresse;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.title = adresse;
      a.textContent = adresse.length > 70 ? adresse.slice(0, 67) + "…" : adresse;
      el.appendChild(a);
      if (reste) el.appendChild(document.createTextNode(reste));
    });
  }

  function separerSignature(texte) {
    const t = String(texte || "");
    const idx = t.search(/\n--\s*\n/);
    if (idx > 0) {
      return { corps: t.slice(0, idx).trim(), signature: t.slice(idx + 1).trim() };
    }
    return { corps: t, signature: "" };
  }

  function dessinerListe() {
    majCompteurs();
    const liste = filtrerCourriels();
    boiteListe.textContent = "";
    if (!liste.length) {
      const vide = document.createElement("p");
      vide.className = "boite-vide";
      vide.textContent = etat.recherche ? "Aucun courriel trouvé." : "Aucun message dans ce dossier.";
      boiteListe.appendChild(vide);
      return;
    }
    liste.forEach((m) => {
      const ligne = document.createElement("div");
      ligne.className = "boite-item" + (m.lu ? "" : " non-lu") + (m.id === etat.selectionId ? " selectionne" : "");
      ligne.setAttribute("role", "listitem");

      const estSortant = m.direction === "sortant" || m.direction === "brouillon";
      const labelExp = estSortant
        ? "À : " + ((m.a_adresses || []).join(", ") || "(aucun)")
        : (m.de_nom || m.de_adresse);
      const avatar = creerAvatar(estSortant ? (m.a_adresses && m.a_adresses[0]) : m.de_nom, estSortant ? (m.a_adresses && m.a_adresses[0]) : m.de_adresse);

      const corps = document.createElement("div");
      corps.className = "boite-item-corps";

      const exp = document.createElement("div");
      exp.className = "boite-item-expediteur";
      exp.textContent = labelExp;

      const suj = document.createElement("div");
      suj.className = "boite-item-sujet";
      suj.textContent = m.sujet || "(Sans objet)";

      const apercu = document.createElement("div");
      apercu.className = "boite-item-apercu";
      apercu.textContent = separerSignature(m.texte).corps.replace(/\s+/g, " ").slice(0, 90);

      corps.appendChild(exp);
      corps.appendChild(suj);
      corps.appendChild(apercu);

      const droite = document.createElement("div");
      droite.className = "boite-item-droite";

      const date = document.createElement("div");
      date.className = "boite-item-date";
      date.textContent = formatDateCourte(m.cree_le);

      const actionsLigne = document.createElement("div");
      actionsLigne.className = "boite-item-actions";

      const etoile = document.createElement("button");
      etoile.type = "button";
      etoile.className = "boite-item-etoile" + (m.favori ? " actif" : "");
      etoile.innerHTML = window.AlloIcones ? window.AlloIcones.svg("favori", 15) : (m.favori ? "★" : "☆");
      etoile.setAttribute("aria-label", m.favori ? "Retirer des favoris" : "Ajouter aux favoris");
      etoile.addEventListener("click", (ev) => {
        ev.stopPropagation();
        basculerFavori(m);
      });

      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.className = "boite-item-suppr";
      bSup.innerHTML = window.AlloIcones ? window.AlloIcones.svg("supprimer", 15) : "×";
      const libSup = m.dossier === "corbeille" ? "Supprimer définitivement" : "Mettre à la corbeille";
      bSup.setAttribute("aria-label", libSup);
      bSup.setAttribute("data-tip", libSup);
      bSup.addEventListener("click", (ev) => {
        ev.stopPropagation();
        supprimerCourriel(m);
      });

      actionsLigne.appendChild(etoile);
      actionsLigne.appendChild(bSup);
      droite.appendChild(date);
      droite.appendChild(actionsLigne);

      ligne.appendChild(avatar);
      ligne.appendChild(corps);
      ligne.appendChild(droite);
      ligne.addEventListener("click", () => ouvrirCourriel(m));
      boiteListe.appendChild(ligne);
    });
  }

  async function ouvrirCourriel(m) {
    if (m.dossier === "brouillons") {
      ouvrirComposeur({
        titre: "Modifier le brouillon",
        brouillonId: m.id,
        filId: m.fil_id,
        a: (m.a_adresses || []).join(", "),
        cc: (m.cc_adresses || []).join(", "),
        sujet: m.sujet || "",
        texte: m.texte || "",
      });
      return;
    }

    etat.selectionId = m.id;
    etat.selectionFilId = m.fil_id;
    blocBoite.classList.add("lecture-mobile");

    if (!m.lu) {
      m.lu = true;
      await sb.from("boite_courriels").update({ lu: true }).eq("id", m.id);
    }
    dessinerListe();
    dessinerLecture();
  }

  function courrielSelectionne() {
    return etat.tous.find((x) => x.id === etat.selectionId) || null;
  }

  function dessinerLecture() {
    const sel = courrielSelectionne();
    if (!sel) {
      boiteVide.hidden = false;
      boiteFilConteneur.hidden = true;
      return;
    }
    boiteVide.hidden = true;
    boiteFilConteneur.hidden = false;
    lectureSujet.textContent = sel.sujet || "(Sans objet)";
    const bFav = $("btn-favori");
    const libFav = sel.favori ? "Retirer des favoris" : "Ajouter aux favoris";
    bFav.classList.toggle("actif", !!sel.favori);
    if (window.AlloIcones) window.AlloIcones.definirBouton(bFav, "favori", libFav, "A");
    else bFav.textContent = libFav;
    const bSup = $("btn-supprimer");
    const libSup = sel.dossier === "corbeille" ? "Supprimer définitivement" : "Mettre à la corbeille";
    if (window.AlloIcones) window.AlloIcones.definirBouton(bSup, "supprimer", libSup, "A");
    else bSup.textContent = libSup;

    const fil = etat.tous
      .filter((x) => x.fil_id === sel.fil_id && x.dossier !== "brouillons")
      .sort((a, b) => new Date(a.cree_le) - new Date(b.cree_le));

    lectureMessages.textContent = "";
    fil.forEach((msg, idx) => {
      const carte = document.createElement("article");
      carte.className = "boite-carte-msg" + (idx === fil.length - 1 ? " dernier" : "");

      const meta = document.createElement("div");
      meta.className = "boite-carte-meta";

      const blocQui = document.createElement("div");
      blocQui.className = "boite-carte-qui";
      blocQui.appendChild(creerAvatar(msg.de_nom, msg.de_adresse));

      const qui = document.createElement("div");
      const fort = document.createElement("strong");
      fort.textContent = msg.de_nom ? msg.de_nom + " <" + msg.de_adresse + ">" : msg.de_adresse;
      qui.appendChild(fort);
      const dest = document.createElement("div");
      dest.textContent = "À : " + (msg.a_adresses || []).join(", ") +
        (msg.cc_adresses && msg.cc_adresses.length ? " · Cc : " + msg.cc_adresses.join(", ") : "");
      qui.appendChild(dest);
      blocQui.appendChild(qui);

      const quand = document.createElement("span");
      quand.textContent = formatDateLongue(msg.cree_le);

      meta.appendChild(blocQui);
      meta.appendChild(quand);

      const { corps, signature } = separerSignature(msg.texte);
      const p = document.createElement("p");
      p.className = "boite-carte-texte";
      ecrireAvecLiens(p, corps || msg.texte || "");

      carte.appendChild(meta);
      carte.appendChild(p);
      if (signature) {
        const sigDiv = document.createElement("div");
        sigDiv.className = "boite-carte-sig";
        ecrireAvecLiens(sigDiv, signature);
        carte.appendChild(sigDiv);
      }
      lectureMessages.appendChild(carte);
    });

    const barreRapide = document.createElement("div");
    barreRapide.className = "boite-reponse-rapide";
    const bRep = document.createElement("button");
    bRep.type = "button";
    bRep.className = "boite-btn-action boite-btn-principal";
    bRep.textContent = "↩ Répondre";
    bRep.addEventListener("click", () => $("btn-repondre").click());
    const bTrans = document.createElement("button");
    bTrans.type = "button";
    bTrans.className = "boite-btn-action";
    bTrans.textContent = "↪ Transférer";
    bTrans.addEventListener("click", () => $("btn-transferer").click());
    barreRapide.append(bRep, bTrans);
    lectureMessages.appendChild(barreRapide);
  }

  async function basculerFavori(m) {
    m.favori = !m.favori;
    dessinerListe();
    if (m.id === etat.selectionId) dessinerLecture();
    await sb.from("boite_courriels").update({ favori: m.favori }).eq("id", m.id);
  }

  async function chargerCourriels() {
    afficherAlerte("");
    const { data, error } = await sb
      .from("boite_courriels")
      .select("id, fil_id, dossier, direction, de_adresse, de_nom, a_adresses, cc_adresses, sujet, texte, lu, favori, cree_le")
      .order("cree_le", { ascending: false })
      .limit(300);
    if (error) {
      afficherAlerte("Impossible de charger la boîte courriel pour l'instant.");
      return;
    }
    etat.tous = data || [];
    dessinerListe();
    if (etat.selectionId) dessinerLecture();
  }

  function ouvrirComposeur(opts) {
    const o = opts || {};
    etat.brouillonId = o.brouillonId || null;
    etat.filReponseId = o.filId || null;
    composerTitre.textContent = o.titre || "Nouveau message";
    $("comp-a").value = o.a || "";
    $("comp-cc").value = o.cc || "";
    $("comp-cci").value = o.cci || "";
    $("comp-sujet").value = o.sujet || "";
    $("comp-texte").value = o.texte || "";
    composerStatut.hidden = true;
    composerStatut.textContent = "";
    dialogueComposer.showModal();
  }

  function abonnerTempsReel() {
    if (etat.canal) sb.removeChannel(etat.canal);
    etat.canal = sb
      .channel("boite-courriels-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "boite_courriels" }, () => {
        chargerCourriels();
      })
      .subscribe();
  }

  async function demarrerSession(session) {
    etat.session = session;
    const mail = String((session && session.user && session.user.email) || "").trim().toLowerCase();
    if (!mail.endsWith("@alloreception.ca")) {
      await sb.auth.signOut();
      afficherConnexion("Accès réservé aux adresses @alloreception.ca.");
      return;
    }
    etat.courriel = mail;
    boiteAdresse.textContent = mail;
    blocAttente.hidden = true;
    blocConnexion.hidden = true;
    blocBoite.hidden = false;
    btnDeconnexion.hidden = false;
    await Promise.all([chargerCourriels(), chargerEquipe()]);
    abonnerTempsReel();
  }

  function afficherConnexion(err) {
    blocAttente.hidden = true;
    blocBoite.hidden = true;
    blocConnexion.hidden = false;
    btnDeconnexion.hidden = true;
    if (err) {
      msgConnexion.textContent = err;
      msgConnexion.hidden = false;
    } else {
      msgConnexion.hidden = true;
    }
  }

  // Événements dossiers
  document.querySelectorAll(".boite-dossier").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".boite-dossier").forEach((b) => b.classList.remove("actif"));
      btn.classList.add("actif");
      etat.dossier = btn.getAttribute("data-dossier") || "reception";
      etat.selectionId = null;
      blocBoite.classList.remove("lecture-mobile", "dossiers-mobiles");
      dessinerListe();
      dessinerLecture();
    });
  });

  champRecherche.addEventListener("input", () => {
    etat.recherche = champRecherche.value;
    dessinerListe();
  });

  $("btn-actualiser").addEventListener("click", chargerCourriels);
  $("btn-toggle-dossiers").addEventListener("click", () => {
    if (window.innerWidth <= 900) blocBoite.classList.toggle("dossiers-mobiles");
    else {
      const masque = blocBoite.classList.toggle("dossiers-masques");
      try { localStorage.setItem("allo_courriel_dossiers_masques", masque ? "1" : "0"); } catch (_) {}
    }
  });
  try {
    if (localStorage.getItem("allo_courriel_dossiers_masques") === "1") {
      blocBoite.classList.add("dossiers-masques");
    }
  } catch (_) {}
  $("btn-toggle-liste").addEventListener("click", () => {
    const masque = blocBoite.classList.toggle("liste-masquee");
    const lib = masque ? "Afficher la liste" : "Pleine largeur";
    if (window.AlloIcones) window.AlloIcones.definirBouton($("btn-toggle-liste"), "menu", lib, "A");
    else $("btn-toggle-liste").textContent = lib;
  });
  $("btn-retour-liste").addEventListener("click", () => blocBoite.classList.remove("lecture-mobile"));
  $("btn-nouveau").addEventListener("click", () => ouvrirComposeur());
  $("btn-fermer-composer").addEventListener("click", () => dialogueComposer.close());

  $("btn-repondre").addEventListener("click", () => {
    const sel = courrielSelectionne();
    if (!sel) return;
    const cible = sel.de_adresse === etat.courriel ? (sel.a_adresses || []).join(", ") : sel.de_adresse;
    ouvrirComposeur({
      titre: "Répondre",
      filId: sel.fil_id,
      a: cible,
      sujet: /^re\s*:/i.test(sel.sujet || "") ? sel.sujet : "Re : " + (sel.sujet || ""),
      texte: "\n\n—\nLe " + formatDateLongue(sel.cree_le) + ", " + (sel.de_nom || sel.de_adresse) + " a écrit :\n" + (sel.texte || ""),
    });
  });

  $("btn-repondre-tous").addEventListener("click", () => {
    const sel = courrielSelectionne();
    if (!sel) return;
    const tous = [sel.de_adresse, ...(sel.a_adresses || []), ...(sel.cc_adresses || [])]
      .filter((x, i, arr) => x && x !== etat.courriel && arr.indexOf(x) === i);
    ouvrirComposeur({
      titre: "Répondre à tous",
      filId: sel.fil_id,
      a: tous.join(", "),
      sujet: /^re\s*:/i.test(sel.sujet || "") ? sel.sujet : "Re : " + (sel.sujet || ""),
      texte: "\n\n—\nLe " + formatDateLongue(sel.cree_le) + ", " + (sel.de_nom || sel.de_adresse) + " a écrit :\n" + (sel.texte || ""),
    });
  });

  $("btn-transferer").addEventListener("click", () => {
    const sel = courrielSelectionne();
    if (!sel) return;
    ouvrirComposeur({
      titre: "Transférer",
      sujet: /^tr\s*:/i.test(sel.sujet || "") ? sel.sujet : "Tr : " + (sel.sujet || ""),
      texte: "\n\n— Message transféré —\nDe : " + (sel.de_nom || sel.de_adresse) + "\nDate : " + formatDateLongue(sel.cree_le) + "\n\n" + (sel.texte || ""),
    });
  });

  $("btn-favori").addEventListener("click", () => {
    const sel = courrielSelectionne();
    if (sel) basculerFavori(sel);
  });

  $("btn-non-lu").addEventListener("click", async () => {
    const sel = courrielSelectionne();
    if (!sel) return;
    sel.lu = false;
    await sb.from("boite_courriels").update({ lu: false }).eq("id", sel.id);
    dessinerListe();
  });

  $("btn-archiver").addEventListener("click", async () => {
    const sel = courrielSelectionne();
    if (!sel) return;
    sel.dossier = "archives";
    await sb.from("boite_courriels").update({ dossier: "archives" }).eq("id", sel.id);
    etat.selectionId = null;
    dessinerListe();
    dessinerLecture();
  });

  async function supprimerCourriel(cible) {
    if (!cible) return;
    const msgConf = cible.dossier === "corbeille"
      ? "Supprimer définitivement ce courriel ? Cette action est irréversible."
      : "Déplacer ce courriel dans la corbeille ?";
    if (!window.confirm(msgConf)) return;
    if (cible.dossier === "corbeille") {
      await sb.from("boite_courriels").delete().eq("id", cible.id);
      etat.tous = etat.tous.filter((x) => x.id !== cible.id);
    } else {
      cible.dossier = "corbeille";
      await sb.from("boite_courriels").update({ dossier: "corbeille" }).eq("id", cible.id);
    }
    if (etat.selectionId === cible.id) etat.selectionId = null;
    dessinerListe();
    dessinerLecture();
  }

  $("btn-supprimer").addEventListener("click", async () => {
    await supprimerCourriel(courrielSelectionne());
  });

  $("btn-brouillon").addEventListener("click", async () => {
    composerStatut.hidden = false;
    composerStatut.textContent = "Enregistrement du brouillon…";
    try {
      const res = await appelerServeur({
        action: "sauver_brouillon",
        id: etat.brouillonId,
        fil_id: etat.filReponseId,
        a: $("comp-a").value,
        cc: $("comp-cc").value,
        cci: $("comp-cci").value,
        sujet: $("comp-sujet").value,
        texte: $("comp-texte").value,
      });
      etat.brouillonId = res.id || etat.brouillonId;
      composerStatut.textContent = "Brouillon enregistré.";
      chargerCourriels();
    } catch (err) {
      composerStatut.textContent = err.message;
    }
  });

  let piecesJointes = [];

  function dessinerPiecesJointes() {
    const cont = $("comp-pj-liste");
    if (!cont) return;
    cont.textContent = "";
    piecesJointes.forEach((pj, idx) => {
      const pill = document.createElement("span");
      pill.style.cssText = "display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;background:rgba(245,197,66,.16);border:1px solid rgba(245,197,66,.35);color:#FDE68A";
      const lbl = document.createElement("span");
      lbl.textContent = "📎 " + pj.nom + " (" + Math.max(1, Math.round(pj.taille / 1024)) + " Ko)";
      const x = document.createElement("button");
      x.type = "button";
      x.textContent = "✕";
      x.style.cssText = "background:none;border:0;color:#FCA5A5;cursor:pointer;font-size:.78rem;padding:0 2px";
      x.onclick = () => { piecesJointes.splice(idx, 1); dessinerPiecesJointes(); };
      pill.append(lbl, x);
      cont.appendChild(pill);
    });
  }

  if ($("comp-fichiers")) {
    $("comp-fichiers").addEventListener("change", async (ev) => {
      const fichiers = Array.from(ev.target.files || []);
      for (const f of fichiers) {
        if (piecesJointes.length >= 5) {
          composerStatut.hidden = false;
          composerStatut.textContent = "Maximum 5 pièces jointes par courriel.";
          break;
        }
        const totalActuel = piecesJointes.reduce((s, p) => s + p.taille, 0);
        if (totalActuel + f.size > 5 * 1024 * 1024) {
          composerStatut.hidden = false;
          composerStatut.textContent = "Limite de 5 Mo au total dépassée (compressez le PDF dans Outils PDF).";
          break;
        }
        const b64 = await new Promise((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result || "").split(",")[1] || "");
          fr.onerror = () => rej(new Error("Lecture impossible"));
          fr.readAsDataURL(f);
        });
        piecesJointes.push({ nom: f.name, type: f.type || "application/octet-stream", taille: f.size, base64: b64 });
      }
      ev.target.value = "";
      dessinerPiecesJointes();
    });
  }

  formComposer.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const btn = $("btn-envoyer");
    btn.disabled = true;
    composerStatut.hidden = false;
    composerStatut.textContent = piecesJointes.length ? "Envoi avec pièces jointes en cours…" : "Envoi en cours…";
    try {
      await appelerServeur({
        action: "envoyer",
        brouillon_id: etat.brouillonId,
        fil_id: etat.filReponseId,
        a: $("comp-a").value,
        cc: $("comp-cc").value,
        cci: $("comp-cci").value,
        sujet: $("comp-sujet").value,
        texte: $("comp-texte").value,
        pieces_jointes: piecesJointes.map((p) => ({ nom: p.nom, type: p.type, base64: p.base64 })),
      });
      piecesJointes = [];
      dessinerPiecesJointes();
      dialogueComposer.close();
      await chargerCourriels();
    } catch (err) {
      composerStatut.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  formConnexion.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    msgConnexion.hidden = true;
    const f = new FormData(formConnexion);
    const email = String(f.get("courriel") || "").trim().toLowerCase();
    const password = String(f.get("motdepasse") || "");
    if (!email.endsWith("@alloreception.ca")) {
      afficherConnexion("Utilisez votre identifiant @alloreception.ca.");
      return;
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      afficherConnexion("Identifiant ou mot de passe incorrect.");
      return;
    }
    demarrerSession(data.session);
  });

  btnDeconnexion.addEventListener("click", async () => {
    await sb.auth.signOut();
    etat.session = null;
    etat.tous = [];
    afficherConnexion();
  });

  sb.auth.getSession().then(({ data }) => {
    if (data && data.session) demarrerSession(data.session);
    else afficherConnexion();
  });
})();
