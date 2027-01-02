// Portail Collaborateurs Allo Réception (equipe.html)
// Verrou client + verrou serveur strict : identifiants @alloreception.ca uniquement.
(function () {
  "use strict";

  const cfg = window.ALLO_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseCleAnon || !window.supabase) return;

  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon);
  const URL_FN = `${cfg.supabaseUrl.replace(/\/+$/, "")}/functions/v1/collaborateurs`;

  const blocConnexion = document.getElementById("bloc-connexion");
  const blocAttente = document.getElementById("bloc-attente"); // affiché tant qu'on ne sait pas si la personne est connectée
  const blocEspace = document.getElementById("bloc-espace");
  const btnDeconnexion = document.getElementById("btn-deconnexion");
  const btnDeconnexionTop = document.getElementById("eq-deconnexion-top");
  const btnActualiser = document.getElementById("eq-actualiser");
  const msgConnexion = document.getElementById("message");
  const msgEspace = document.getElementById("eq-message");
  const msgMdp = document.getElementById("eq-mdp-message");
  const formConnexion = document.getElementById("form-equipe-connexion");
  const formMdp = document.getElementById("form-changer-mdp");
  const formJournal = document.getElementById("form-eq-journal");
  const elNom = document.getElementById("eq-nom");
  const elMeta = document.getElementById("eq-meta");
  const elTaches = document.getElementById("eq-taches");
  const elHistorique = document.getElementById("eq-historique");
  const blocParcours = document.getElementById("bloc-parcours");
  const parEtape = document.getElementById("par-etape");
  const parTitre = document.getElementById("par-titre");
  const parMsg = document.getElementById("par-message");
  const parMdp = document.getElementById("par-panneau-mdp");
  const parAccord = document.getElementById("par-panneau-accord");
  const parLettre = document.getElementById("par-panneau-lettre");
  const elLettreTexte = document.getElementById("par-lettre-texte");
  const btnLettreLue = document.getElementById("btn-lettre-lue");
  let versionLettre = "";
  const formParcoursMdp = document.getElementById("form-parcours-mdp");
  const formParcoursAccord = document.getElementById("form-parcours-accord");
  const elAccordTexte = document.getElementById("par-accord-texte");
  const btnSigner = document.getElementById("btn-signer");
  const btnOubli = document.getElementById("btn-oubli");
  const elIntro = document.getElementById("eq-intro");
  const btnIntroOk = document.getElementById("btn-intro-ok");

  let modeRecuperation = false;   // vrai quand la personne arrive par le lien « mot de passe oublié »
  let versionAccord = "";
  let accordCharge = false;
  const CLE_INTRO = "equipe_intro_vue";

  const PAGES = ["mon-espace", "systeme", "pilote", "jumeau", "clients", "prospects", "equipe", "visiteurs", "travaux", "a-realiser", "evolution"];
  const TB = { travaux: [], taches: [], historique: [] };
  const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const COLONNES = [["Réalisé", "realise"], ["En cours", "en-cours"], ["À faire", "a-faire"], ["Non réalisé", "non-realise"]];

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function jour(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? `${+m[3]} ${MOIS[+m[2] - 1]} ${m[1]}` : (iso || "");
  }
  function pastille(texte, classe) {
    return `<span class="etat-pastille ${classe}">${esc(texte)}</span>`;
  }
  function ligneVide(n, texte) {
    return `<tr><td colspan="${n}" class="vide-admin">${esc(texte)}</td></tr>`;
  }
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  }

  function estCourrielPro(mail) {
    return /^[a-z0-9._%+-]+@alloreception\.ca$/i.test(String(mail || "").trim());
  }

  function afficherMsg(el, texte, estErreur) {
    if (!el) return;
    el.textContent = texte;
    el.className = "message " + (estErreur ? "message-erreur" : "message-succes");
    el.hidden = !texte;
  }

  async function appelerServeur(corps) {
    const { data: sess } = await sb.auth.getSession();
    const jeton = sess?.session?.access_token;
    if (!jeton) throw new Error("Session expirée. Reconnectez-vous.");
    const rep = await fetch(URL_FN, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": cfg.supabaseCleAnon,
        "Authorization": `Bearer ${jeton}`,
      },
      body: JSON.stringify(corps),
    });
    const d = await rep.json().catch(() => ({}));
    if (!rep.ok) throw new Error(d.erreur || `Erreur serveur (${rep.status})`);
    return d;
  }

  // ----- Navigation par onglets (façon admin.html) -----
  function ouvrirOnglet(nom) {
    const cible = PAGES.includes(nom) ? nom : "mon-espace";
    document.querySelectorAll("#bloc-espace .admin-page").forEach((sec) => {
      sec.hidden = sec.dataset.page !== cible;
    });
    document.querySelectorAll("#eq-nav a").forEach((a) => {
      a.classList.toggle("actif", a.dataset.vers === cible);
    });
  }

  document.getElementById("eq-nav")?.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-vers]");
    if (!a) return;
    e.preventDefault();
    const cible = a.dataset.vers;
    if (location.hash !== `#${cible}`) history.replaceState(null, "", `#${cible}`);
    ouvrirOnglet(cible);
  });

  window.addEventListener("hashchange", () => {
    const h = location.hash.replace(/^#/, "");
    if (PAGES.includes(h)) ouvrirOnglet(h);
  });

  function rendreTaches(taches) {
    elTaches.textContent = "";
    const total = taches.length;
    const term = taches.filter((t) => t.statut === "termine").length;
    const cours = taches.filter((t) => t.statut === "en_cours").length;
    setText("kpi-taches-total", total);
    setText("kpi-taches-term", term);
    setText("kpi-taches-cours", cours);

    if (!taches.length) {
      const p = document.createElement("p");
      p.style.opacity = "0.8";
      p.textContent = "Aucune tâche assignée pour le moment.";
      elTaches.appendChild(p);
      return;
    }
    const libelles = { a_faire: "À faire", en_cours: "En cours", termine: "Terminé" };
    for (const t of taches) {
      const carte = document.createElement("div");
      carte.className = "eq-tache";
      const titre = document.createElement("strong");
      titre.textContent = t.titre;
      carte.appendChild(titre);
      if (t.description) {
        const desc = document.createElement("p");
        desc.textContent = t.description;
        carte.appendChild(desc);
      }
      const barre = document.createElement("div");
      barre.className = "eq-tache-barre";
      const select = document.createElement("select");
      select.setAttribute("aria-label", "Statut de la tâche");
      for (const [val, lab] of Object.entries(libelles)) {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = lab;
        if (t.statut === val) opt.selected = true;
        select.appendChild(opt);
      }
      select.addEventListener("change", async () => {
        try {
          afficherMsg(msgEspace, "", false);
          await appelerServeur({ action: "maj_tache", id: t.id, statut: select.value });
          afficherMsg(msgEspace, "Statut de la tâche mis à jour et consigné dans votre journal.", false);
          await chargerEspace();
        } catch (err) {
          afficherMsg(msgEspace, err.message, true);
        }
      });
      barre.appendChild(select);
      if (t.en_attente_approbation) {
        const att = document.createElement("span");
        att.textContent = "Terminée : en attente d'approbation du fondateur. La tâche suivante apparaîtra après. / Done: waiting for the founder's approval. The next task will appear after.";
        barre.appendChild(att);
      }
      carte.appendChild(barre);
      elTaches.appendChild(carte);
    }
  }

  function rendreHistorique(entrees) {
    const valides = entrees.filter((e) => e.valide).length;
    setText("kpi-journal", `${entrees.length} / ${valides} ✅`);
    if (!elHistorique) return;
    elHistorique.textContent = "";
    if (!entrees.length) {
      const p = document.createElement("p");
      p.style.opacity = "0.8";
      p.textContent = "Aucune avancée enregistrée pour le moment.";
      elHistorique.appendChild(p);
      return;
    }
    const libType = { journal: "Avancée", vision: "Vision / Idée", tache: "Tâche", connexion: "Connexion" };
    for (const e of entrees) {
      const bloc = document.createElement("div");
      bloc.className = "eq-entree";
      const entete = document.createElement("div");
      entete.className = "eq-entree-entete";
      const gauche = document.createElement("strong");
      gauche.textContent = `${e.jour} · ${libType[e.type] || e.type}`;
      const droite = document.createElement("span");
      droite.textContent = e.valide ? "Validé ✅" : "En attente de revue";
      entete.appendChild(gauche);
      entete.appendChild(droite);
      const corps = document.createElement("p");
      corps.textContent = e.contenu;
      bloc.appendChild(entete);
      bloc.appendChild(corps);
      elHistorique.appendChild(bloc);
    }
  }

  // ----- Rendu des onglets lecture seule -----
  // Barres horizontales : [[nom, nombre], …], comparées à « sur » ou à la plus grande valeur
  function dessinerBarres(id, lignes, sur, vide) {
    const zone = document.getElementById(id);
    if (!zone) return;
    const max = Number(sur) || Math.max(1, ...lignes.map((l) => Number(l[1]) || 0));
    zone.innerHTML = lignes.length
      ? lignes.map(([nom, n]) => `<div class="vp-barre"><span>${esc(nom)}</span><span class="vp-piste"><span style="width:${Math.min(100, Math.round(((Number(n) || 0) / max) * 100))}%"></span></span><strong>${esc(Number(n || 0).toLocaleString("fr-CA"))}</strong></div>`).join("")
      : `<p class="vp-vide">${esc(vide || "Rien à afficher pour le moment.")}</p>`;
  }
  const initiales = (nom) => String(nom || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0].toUpperCase()).join("");

  function afficherTravaux() {
    const sel = document.getElementById("tb-domaine");
    const domaine = sel ? sel.value : "";
    const t = TB.travaux;
    const compte = (s) => t.filter((r) => r.statut === s).length;
    const total = t.length || 1;
    const r = compte("Réalisé");
    setText("tb-avancement", `${Math.round((r / total) * 100)} % des travaux sont réalisés : ${r} réalisés, ${compte("En cours")} en cours, ${compte("À faire")} à faire et ${compte("Non réalisé")} non réalisés.`);
    const barre = document.getElementById("tb-barre");
    if (barre) {
      barre.innerHTML = COLONNES.map((c) => `<span class="barre-${c[1]}" style="width:${(compte(c[0]) / total) * 100}%"></span>`).join("");
    }
    COLONNES.forEach((c) => {
      const rows = t.filter((x) => x.statut === c[0] && (!domaine || x.domaine === domaine));
      if (c[0] === "Réalisé" || c[0] === "Non réalisé") rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      setText(`tb-n-${c[1]}`, compte(c[0]));
      const col = document.getElementById(`tb-col-${c[1]}`);
      if (col) {
        col.innerHTML = rows.length
          ? rows.map((x) => `<li class="admin-carte"><strong>${esc(x.travail)}</strong>${x.note ? `<em>${esc(x.note)}</em>` : ""}<div class="vp-puces">${[x.domaine, x.qui, x.date ? jour(x.date) : ""].filter(Boolean).map((v) => `<span class="vp-puce">${esc(v)}</span>`).join("")}</div></li>`).join("")
          : '<li class="vp-vide">Rien dans ce domaine.</li>';
      }
    });
  }

  function afficherTachesProjet() {
    const p = document.getElementById("tb-priorite")?.value || "";
    const q = document.getElementById("tb-qui")?.value || "";
    const rows = TB.taches.filter((r) => (!p || r.priorite === p) && (!q || String(r.qui).includes(q)));
    const zone = document.getElementById("tb-taches");
    if (!zone) return;
    const connues = ["Urgent", "Important", "Plus tard"];
    const colonnes = [["Urgent", "rouge"], ["Important", "jaune"], ["Plus tard", "gris"]].filter((c) => !p || c[0] === p);
    if (!p && rows.some((r) => !connues.includes(r.priorite))) colonnes.push(["Autres", "gris"]);
    zone.innerHTML = colonnes.map(([nom, point]) => {
      const liste = rows.filter((r) => (nom === "Autres" ? !connues.includes(r.priorite) : r.priorite === nom));
      const cartes = liste.map((r) => {
        const echeance = /^\d{4}-\d{2}-\d{2}$/.test(r.echeance || "") ? jour(r.echeance) : (r.echeance || "");
        return `<li class="admin-carte"><strong>${esc(r.tache)}</strong>${r.pourquoi ? `<em>${esc(r.pourquoi)}</em>` : ""}<div class="vp-puces">${[r.etat, r.qui, echeance && "📅 " + echeance].filter(Boolean).map((x) => `<span class="vp-puce">${esc(x)}</span>`).join("")}</div></li>`;
      }).join("") || '<li class="vp-vide">Aucune tâche.</li>';
      return `<div class="admin-colonne"><h3><span class="vp-point vp-point-${point}" aria-hidden="true"></span>${esc(nom)} <span class="admin-compte">${liste.length}</span></h3><ol class="admin-cartes">${cartes}</ol></div>`;
    }).join("");
  }

  function afficherEvolutionPersonnelle(entrees) {
    const liste = Array.isArray(entrees) ? entrees : [];
    const validesTotal = liste.filter((e) => e.valide).length;
    setText("ev-entrees", liste.length);
    setText("ev-valides", validesTotal);

    const parJour = {};
    liste.forEach((e) => {
      const d = String(e.jour || "").slice(0, 10);
      if (!d) return;
      parJour[d] = parJour[d] || { valides: 0, attente: 0 };
      if (e.valide) parJour[d].valides += 1;
      else parJour[d].attente += 1;
    });
    const jours = Object.keys(parJour).sort();
    let max = 1;
    jours.forEach((d) => { max = Math.max(max, parJour[d].valides + parJour[d].attente); });
    const g = 14, larg = 54, L = Math.max(640, jours.length * larg + g * 2), H = 236, b = 36;
    let svg = `<svg viewBox="0 0 ${L} ${H}" style="width:${L}px;min-width:100%;height:auto;display:block" role="img" aria-label="Mon activité par jour : validées et en attente">`;
    jours.forEach((d, i) => {
      const x = g + i * larg + 10, w = larg - 20, s = parJour[d].valides, v = parJour[d].attente;
      const hs = (s / max) * (H - b - 28), hv = (v / max) * (H - b - 28), y0 = H - b;
      svg += `<rect class="barre-serveur" rx="3" x="${x}" y="${y0 - hv}" width="${w}" height="${hv}"><title>${esc(jour(d))} : ${v} en attente</title></rect>`;
      svg += `<rect class="barre-site" rx="3" x="${x}" y="${y0 - hv - hs}" width="${w}" height="${hs}"><title>${esc(jour(d))} : ${s} validée(s)</title></rect>`;
      svg += `<text class="graphe-total" x="${x + w / 2}" y="${y0 - hv - hs - 7}">${s + v}</text>`;
      svg += `<text class="graphe-axe" font-size="11" x="${x + w / 2}" y="${H - 12}">${esc(jour(d).replace(/ \d{4}$/, ""))}</text>`;
    });
    const graphe = document.getElementById("tb-graphe");
    if (graphe) graphe.innerHTML = jours.length ? `<div style="overflow-x:auto;padding-bottom:6px">${svg}</svg></div>` : '<p class="vp-vide">Votre activité apparaîtra ici dès votre première entrée de journal.</p>';
    const libType = { journal: "Avancée", vision: "Vision / Idée", tache: "Tâche", connexion: "Connexion" };
    const histo = document.getElementById("tb-historique");
    if (histo) {
      histo.innerHTML = liste.length
        ? liste.map((e) => `<li><div class="vp-carte-haut"><strong>${esc(jour(e.jour))} · ${esc(libType[e.type] || e.type || "")}</strong>${e.valide ? pastille("Validé", "pastille-ok") : pastille("En attente", "pastille-attention")}</div><p>${esc(e.contenu || "")}</p></li>`).join("")
        : '<li class="vp-vide">Aucune activité enregistrée pour le moment.</li>';
    }
  }

  async function chargerVisiteurs() {
    const totalEl = document.getElementById("v-total");
    const corps = document.getElementById("liste-visiteurs");
    const info = document.getElementById("v-info");
    if (!totalEl || !corps || !cfg.goatcounterCode || cfg.goatcounterCode === "A_REMPLACER") return;
    if (info) info.hidden = true;
    const base = `https://${encodeURIComponent(cfg.goatcounterCode)}.goatcounter.com/counter/`;
    const pages = [
      { chemin: "/", nom: "Accueil (/)" },
      { chemin: "/index.html", nom: "Accueil (/index.html)" },
      { chemin: "/solution.html", nom: "Solution" },
      { chemin: "/forfaits.html", nom: "Forfaits" },
      { chemin: "/videos.html", nom: "Vidéos" },
      { chemin: "/faq.html", nom: "FAQ" },
      { chemin: "/contact.html", nom: "Contact" },
    ];
    async function lireCompteur(c) {
      const r = await fetch(`${base}${encodeURIComponent(c)}.json`);
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      return d && d.count ? String(d.count) : "0";
    }
    try {
      totalEl.textContent = await lireCompteur("TOTAL");
      const lignes = await Promise.all(pages.map(async (p) => {
        try { return { nom: p.nom, count: await lireCompteur(p.chemin) }; }
        catch (_) { return { nom: p.nom, count: "0" }; }
      }));
      // GoatCounter écrit « 1 234 » avec des espaces : on garde seulement les chiffres
      const visites = lignes.map((l) => [l.nom, Number(String(l.count).replace(/\D/g, "")) || 0]).sort((a, b) => b[1] - a[1]);
      dessinerBarres("liste-visiteurs", visites);
      setText("v-premiere", visites[0][1] ? `Page la plus vue : ${visites[0][0]}` : "Aucune visite comptée pour le moment");
    } catch (_) {
      totalEl.textContent = "—";
      dessinerBarres("liste-visiteurs", [], 0, "Statistiques GoatCounter indisponibles pour le moment.");
      setText("v-premiere", "");
    }
  }

  async function chargerVueGlobale() {
    try {
      const d = await appelerServeur({ action: "vue_globale" });

      // Système
      const services = d.systeme?.services || [];
      const ok = services.filter((s) => s.etat === "ok").length;
      const att = services.filter((s) => s.etat === "attention").length;
      const panne = services.filter((s) => s.etat === "panne").length;
      setText("sys-total", services.length);
      setText("sys-ok", ok);
      setText("sys-attention", att);
      setText("sys-panne", panne);
      if (d.systeme?.genere_le) {
        setText("sys-maj", `Vérifié le ${new Date(d.systeme.genere_le).toLocaleString("fr-CA", { dateStyle: "medium", timeStyle: "short" })}`);
      }
      const sysListe = document.getElementById("sys-liste");
      if (sysListe) {
        const cls = { ok: "pastille-ok", attention: "pastille-attention", panne: "pastille-panne" };
        const lab = { ok: "OK", attention: "À surveiller", panne: "En panne" };
        sysListe.innerHTML = services.map((s) => `<li class="vp-carte"><div class="vp-carte-haut"><strong>${esc(s.nom)}</strong>${pastille(lab[s.etat] || s.etat, cls[s.etat] || "pastille-inconnu")}</div><p>${esc(s.detail || "")}</p></li>`).join("");
      }
      setText("sys-resume", !services.length ? "Aucun service vérifié" : panne ? `${panne} service(s) en panne` : att ? `${att} service(s) à surveiller` : "Tout fonctionne");
      const voyant = document.getElementById("sys-voyant");
      if (voyant) voyant.dataset.etat = !services.length ? "" : panne ? "panne" : att ? "attention" : "ok";

      // Clients & Jumeau commercial (compteurs globaux Loi 25)
      const cl = d.clients || {};
      setText("cl-total", cl.total ?? 0);
      setText("cl-actifs", cl.actifs ?? 0);
      setText("cl-essais", cl.essais ?? 0);
      setText("cl-gratuits", cl.gratuits ?? 0);
      setText("cl-appels", cl.appels_mois ?? 0);
      setText("jm-actifs", cl.actifs ?? 0);
      setText("jm-essais", (cl.essais ?? 0) + (cl.gratuits ?? 0));
      setText("jm-appels", cl.appels_mois ?? 0);
      const nbActifs = Number(cl.actifs ?? 0);
      const prog = document.getElementById("jm-progres");
      if (prog) {
        prog.setAttribute("aria-valuenow", String(Math.min(10, nbActifs)));
        prog.firstElementChild.style.width = `${Math.min(100, nbActifs * 10)}%`;
      }
      setText("jm-progres-txt", nbActifs >= 10 ? "Premier objectif de 10 clients atteint" : `${nbActifs} sur 10, premier objectif`);
      dessinerBarres("cl-forfaits", Object.entries(cl.par_forfait || {}).map(([nom, n]) => [nom.charAt(0).toUpperCase() + nom.slice(1), n]).sort((a, b) => b[1] - a[1]), cl.total, "Aucun compte enregistré.");

      // Prospects (compteurs globaux)
      const pr = d.prospects || {};
      setText("pr-total", pr.total ?? 0);
      // Chaque prospect a un seul statut : répondu et désabonné ont aussi reçu un message
      const reponses = Number(pr.repondus ?? 0), desabonnes = Number(pr.desabonnes ?? 0);
      const envoyes = Number(pr.contactes ?? 0) + reponses + desabonnes;
      setText("pr-contactes", envoyes);
      setText("pr-contactes-d", desabonnes ? `dont ${desabonnes} désabonné(s)` : "recherche locale");
      setText("pr-repondus", reponses);
      setText("pr-taux", envoyes ? `${((reponses / envoyes) * 100).toLocaleString("fr-CA", { maximumFractionDigits: 1 })} %` : "—");
      setText("pr-agences", pr.agences_total ?? 0);
      setText("jm-contactes", envoyes);
      setText("jm-repondus", reponses);
      dessinerBarres("pr-barres", [["À contacter", pr.nouveaux], ["Messages envoyés", envoyes], ["Réponses reçues", reponses], ["Désabonnés", desabonnes]], pr.total);
      dessinerBarres("jm-barres", [["Prospects contactés", envoyes], ["Prospects qui ont répondu", reponses], ["En essai ou gratuit", Number(cl.essais ?? 0) + Number(cl.gratuits ?? 0)], ["Clients actifs", nbActifs]]);

      // Structure de l'équipe (lecture seule)
      const eqTbody = document.getElementById("eq-liste-equipe");
      if (eqTbody) {
        const eq = d.equipe || [];
        eqTbody.innerHTML = eq.length
          ? eq.map((m) => `<li class="vp-carte"><div class="vp-membre"><span class="vp-avatar" aria-hidden="true">${esc(initiales(m.nom))}</span><div><strong>${esc(m.nom)}</strong><p>${esc(m.role)}</p></div></div><div class="vp-puces">${m.actif ? pastille("Actif", "pastille-ok") : pastille("Inactif", "pastille-inconnu")}${m.entente_signee ? pastille("Accord signé", "pastille-ok") : pastille("Accord en attente", "pastille-attention")}${m.pseudo_github ? `<span class="vp-puce">GitHub : ${esc(m.pseudo_github)}</span>` : ""}</div></li>`).join("")
          : '<li class="vp-vide">Aucun collaborateur.</li>';
      }

      // Travaux, À réaliser, Évolution
      const docs = d.documents || {};
      TB.travaux = docs.travaux?.rows || [];
      TB.taches = docs.taches?.rows || [];
      TB.historique = (docs.historique?.rows || []).slice().sort((a, b) => `${b.date || ""}${b.heure || ""}`.localeCompare(`${a.date || ""}${a.heure || ""}`));
      const selDom = document.getElementById("tb-domaine");
      if (selDom) {
        const choix = selDom.value;
        const domaines = [...new Set(TB.travaux.map((x) => x.domaine).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
        selDom.innerHTML = '<option value="">Tous</option>' + domaines.map((x) => `<option>${esc(x)}</option>`).join("");
        selDom.value = domaines.includes(choix) ? choix : "";
      }
      afficherTravaux();
      afficherTachesProjet();
    } catch (_) {
      /* non bloquant : Mon espace reste toujours accessible */
    }
  }

  document.getElementById("tb-domaine")?.addEventListener("change", afficherTravaux);
  document.getElementById("tb-priorite")?.addEventListener("change", afficherTachesProjet);
  document.getElementById("tb-qui")?.addEventListener("change", afficherTachesProjet);

  function toutCacher() {
    if (blocAttente) blocAttente.hidden = true;
    blocConnexion.hidden = true;
    blocEspace.hidden = true;
    blocParcours.hidden = true;
  }

  function montrerConnexion() {
    toutCacher();
    blocConnexion.hidden = false;
    btnDeconnexion.hidden = true;
  }

  // Écran du parcours : « Étape n sur 3 » + explication en français et en anglais.
  function montrerParcours(etape) {
    toutCacher();
    blocParcours.hidden = false;
    btnDeconnexion.hidden = false;
    afficherMsg(parMsg, "", false);
    parMdp.hidden = etape !== "mot_de_passe";
    parAccord.hidden = etape !== "accord";
    if (parLettre) parLettre.hidden = etape !== "lettre";
    if (etape === "lettre") {
      parEtape.textContent = "Lettre d'intention · Letter of intent (aucune signature / no signature)";
      parTitre.textContent = "Où nous voulons aller ensemble / Where we want to go together";
      chargerLettre();
      return;
    }
    if (etape === "mot_de_passe") {
      parEtape.textContent = modeRecuperation ? "Réinitialisation · Password reset" : "Étape 1 sur 3 · Step 1 of 3";
      parTitre.textContent = "Choisissez votre mot de passe / Choose your password";
    } else {
      parEtape.textContent = "Étape 2 sur 3 · Step 2 of 3";
      parTitre.textContent = "Accord de confidentialité / Confidentiality agreement";
      chargerAccord();
    }
  }

  // Lettre d'intention (ne se signe pas) : texte du serveur, puis « J'ai lu » enregistre la version et la date.
  async function chargerLettre() {
    if (!elLettreTexte || !btnLettreLue) return;
    btnLettreLue.disabled = true;
    try {
      const rep = await appelerServeur({ action: "lire_lettre" });
      if (!rep.texte) throw new Error("vide");
      versionLettre = rep.version;
      elLettreTexte.textContent = rep.texte;
      btnLettreLue.disabled = false;
    } catch (_) {
      elLettreTexte.textContent = "La lettre n'a pas pu être chargée. Rechargez la page. / The letter could not be loaded. Please reload the page.";
    }
  }

  btnLettreLue?.addEventListener("click", async () => {
    btnLettreLue.disabled = true;
    try {
      await appelerServeur({ action: "lettre_lue", version: versionLettre });
      await chargerEspace();
    } catch (err) {
      afficherMsg(parMsg, err.message, true);
      btnLettreLue.disabled = false;
    }
  });

  async function chargerAccord() {
    if (accordCharge) return;
    btnSigner.disabled = true;
    try {
      const rep = await appelerServeur({ action: "lire_accord" });
      if (!rep.texte || rep.version !== versionAccord) throw new Error("version différente");
      elAccordTexte.textContent = rep.texte;
      accordCharge = true;
      btnSigner.disabled = false;
    } catch (_) {
      elAccordTexte.textContent = "Le texte de l'accord n'a pas pu être chargé. Rechargez la page. / The agreement could not be loaded. Please reload the page.";
      afficherMsg(parMsg, "Impossible de signer pour le moment : le texte de l'accord est indisponible. / Cannot sign right now: the agreement text is unavailable.", true);
    }
  }

  function introDejaVue() {
    try { return localStorage.getItem(CLE_INTRO) === "1"; } catch (_) { return false; }
  }

  // Travail approuvé de toute l'équipe : nom, titre, type et date. Aucun point (les points sont privés).
  async function chargerTravailEquipe() {
    const bloc = document.getElementById("eq-travail");
    const liste = document.getElementById("eq-travail-liste");
    if (!bloc || !liste) return;
    try {
      const r = await appelerServeur({ action: "travail_equipe" });
      liste.textContent = "";
      const lib = { tache: "tâche", pull_request: "pull request", journal: "journal" };
      for (const t of r.travail || []) {
        const li = document.createElement("li");
        li.textContent = `${String(t.date).slice(0, 10)} · ${t.nom} · ${lib[t.type] || t.type} · ${t.titre}`;
        liste.appendChild(li);
      }
      const vide = document.getElementById("eq-travail-vide");
      if (vide) vide.hidden = (r.travail || []).length > 0;
      bloc.hidden = false;
    } catch (_) {
      bloc.hidden = true;
    }
  }

  // « Ma progression » : des nombres seulement (aucune donnée de client). Une erreur ici ne bloque jamais le tableau de bord.
  async function chargerProgression() {
    const bloc = document.getElementById("eq-progression");
    if (!bloc) return;
    try {
      const p = await appelerServeur({ action: "ma_progression" });
      setText("prog-taches", p.taches_approuvees);
      setText("prog-pct", String(p.pourcentage).replace(".", ",") + " %");
      let detail = p.mes_points + " point(s)";
      if (p.contributions_approuvees) detail += " (dont " + p.contributions_approuvees + " contribution(s) hors tâche)";
      if (p.contributions_en_attente) detail += " · " + p.contributions_en_attente + " contribution(s) en attente d'approbation";
      setText("prog-detail", detail);
      setText("prog-clients", p.clients_payants);
      setText("prog-objectif", p.prochain_objectif ? "Prochain objectif : " + p.prochain_objectif : "Objectif de 200 atteint");
      setText("ev-taches", p.taches_approuvees);
      setText("ev-points", `${p.mes_points} pt (${String(p.pourcentage).replace(".", ",")} %)`);
      bloc.hidden = false;
    } catch (_) {
      bloc.hidden = true;
    }
  }

  async function chargerEspace() {
    const { data: sess } = await sb.auth.getSession();
    const user = sess?.session?.user;
    if (!user?.email) {
      montrerConnexion();
      return;
    }
    if (!estCourrielPro(user.email)) {
      await sb.auth.signOut();
      montrerConnexion();
      afficherMsg(msgConnexion, "Accès refusé : utilisez obligatoirement un identifiant @alloreception.ca.", true);
      return;
    }
    try {
      const st = await appelerServeur({ action: "statut" });
      versionAccord = st.version_accord || "";
      // Un autre compte du fondateur (l'administration) n'a pas de mot de passe ni d'accord à refaire ici.
      if (!modeRecuperation && (st.etape === "mot_de_passe" || st.etape === "accord")) {
        const { data: principal } = await sb.rpc("compte_principal");
        if (principal && principal !== user.id) { location.replace("admin.html#equipe"); return; }
      }
      if (modeRecuperation || st.etape === "mot_de_passe") { montrerParcours("mot_de_passe"); return; }
      if (st.etape === "accord") { montrerParcours("accord"); return; }
      if (st.lettre_a_lire) { montrerParcours("lettre"); return; }

      const res = await appelerServeur({ action: "mon_espace" });
      toutCacher();
      blocEspace.hidden = false;
      btnDeconnexion.hidden = false;
      elIntro.hidden = introDejaVue();
      elNom.textContent = `Bonjour ${res.profil.nom}`;
      const entente = res.profil.entente_signee ? "Accord signé ✅" : "Accord en attente de signature";
      elMeta.textContent = `${res.profil.courriel} · Rôle : ${res.profil.role_libelle} · ${entente}`;
      rendreTaches(res.taches || []);
      // Une seule tâche est visible à la fois ; les compteurs viennent du serveur (sans titres des tâches suivantes).
      if (res.suivi) {
        setText("kpi-taches-total", res.suivi.total);
        setText("kpi-taches-term", res.suivi.faites);
      }
      // Mêmes nombres que dans la page Tâches et l'administration, travail hors liste compris.
      if (window.AlloBilan) {
        window.AlloBilan.afficher(sb).then((b) => {
          if (!b) return;
          setText("kpi-taches-total", b.total);
          setText("kpi-taches-term", b.terminees);
          setText("kpi-taches-cours", b.en_cours);
        });
        window.AlloBilan.historiqueFondateur(sb).catch((e) => console.error("Historique des tâches :", e));
      }
      rendreHistorique(res.historique || []);
      afficherEvolutionPersonnelle(res.historique || []);
      chargerProgression();
      chargerTravailEquipe();

      const ongletInit = location.hash.replace(/^#/, "");
      ouvrirOnglet(PAGES.includes(ongletInit) ? ongletInit : "mon-espace");

      chargerVueGlobale();
      chargerVisiteurs();
    } catch (err) {
      await sb.auth.signOut();
      montrerConnexion();
      afficherMsg(msgConnexion, err.message, true);
    }
  }

  formConnexion?.addEventListener("submit", async (e) => {
    e.preventDefault();
    afficherMsg(msgConnexion, "", false);
    const mail = String(formConnexion.courriel.value || "").trim().toLowerCase();
    const mdp = String(formConnexion.motdepasse.value || "");
    if (!estCourrielPro(mail)) {
      afficherMsg(msgConnexion, "Seuls les identifiants professionnels @alloreception.ca sont acceptés.", true);
      return;
    }
    const { error } = await sb.auth.signInWithPassword({ email: mail, password: mdp });
    if (error) {
      afficherMsg(msgConnexion, "Identifiant @alloreception.ca ou mot de passe incorrect.", true);
      return;
    }
    await chargerEspace();
  });

  formJournal?.addEventListener("submit", async (e) => {
    e.preventDefault();
    afficherMsg(msgEspace, "", false);
    try {
      await appelerServeur({
        action: "ajouter_entree",
        type: formJournal.type.value,
        contenu: formJournal.contenu.value,
      });
      formJournal.reset();
      afficherMsg(msgEspace, "Avancée enregistrée dans votre journal quotidien.", false);
      await chargerEspace();
    } catch (err) {
      afficherMsg(msgEspace, err.message, true);
    }
  });

  formMdp?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const zone = msgMdp || msgEspace;
    const btn = formMdp.querySelector("button[type=submit]");
    afficherMsg(zone, "", false);
    const nouveau = String(formMdp.nouveau.value || "");
    if (nouveau.length < 10) {
      afficherMsg(zone, "Le mot de passe doit contenir au moins 10 caractères.", true);
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = "Mise à jour…"; }
    const { error } = await sb.auth.updateUser({ password: nouveau });
    if (btn) { btn.disabled = false; btn.textContent = "Mettre à jour le mot de passe"; }
    if (error) {
      const texteErr = /different from the old password/i.test(error.message || "")
        ? "Ce mot de passe est déjà le vôtre. Choisissez-en un nouveau."
        : error.message;
      afficherMsg(zone, texteErr, true);
      return;
    }
    formMdp.reset();
    afficherMsg(zone, "✅ Votre mot de passe a bien été mis à jour.", false);
  });

  // Étape 1 : choisir son propre mot de passe.
  formParcoursMdp?.addEventListener("submit", async (e) => {
    e.preventDefault();
    afficherMsg(parMsg, "", false);
    const nouveau = String(formParcoursMdp.nouveau.value || "");
    const confirmation = String(formParcoursMdp.confirmation.value || "");
    if (nouveau.length < 10) {
      afficherMsg(parMsg, "10 caractères minimum. / At least 10 characters.", true);
      return;
    }
    if (nouveau !== confirmation) {
      afficherMsg(parMsg, "Les deux mots de passe ne sont pas identiques. / The two passwords do not match.", true);
      return;
    }
    const { error } = await sb.auth.updateUser({ password: nouveau });
    if (error) {
      afficherMsg(parMsg, "Mot de passe refusé : " + error.message + " (choisissez-en un différent du temporaire / choose one different from the temporary one).", true);
      return;
    }
    try {
      await appelerServeur({ action: "mdp_change" });
    } catch (err) {
      afficherMsg(parMsg, err.message, true);
      return;
    }
    formParcoursMdp.reset();
    modeRecuperation = false;
    if (location.hash) history.replaceState(null, "", location.pathname);
    await chargerEspace();
  });

  // Étape 2 : lire et signer l'accord.
  formParcoursAccord?.addEventListener("submit", async (e) => {
    e.preventDefault();
    afficherMsg(parMsg, "", false);
    if (!accordCharge) return;
    btnSigner.disabled = true;
    try {
      await appelerServeur({
        action: "signer_accord",
        version: versionAccord,
        nom: formParcoursAccord.nom.value,
        adresse: formParcoursAccord.adresse.value,
        accepte: formParcoursAccord.accepte.checked === true,
      });
      formParcoursAccord.reset();
      try { localStorage.removeItem(CLE_INTRO); } catch (_) { /* facultatif */ }
      await chargerEspace();
    } catch (err) {
      afficherMsg(parMsg, err.message, true);
      btnSigner.disabled = false;
    }
  });

  // Étape 3 : l'introduction du tableau de bord se ferme une fois comprise (mémorisé dans ce navigateur).
  btnIntroOk?.addEventListener("click", () => {
    elIntro.hidden = true;
    try { localStorage.setItem(CLE_INTRO, "1"); } catch (_) { /* facultatif */ }
  });

  // « Mot de passe oublié » : envoie un lien de réinitialisation à l'adresse @alloreception.ca saisie.
  btnOubli?.addEventListener("click", async () => {
    afficherMsg(msgConnexion, "", false);
    const mail = String(formConnexion.courriel.value || "").trim().toLowerCase();
    if (!estCourrielPro(mail)) {
      afficherMsg(msgConnexion, "Inscrivez d'abord votre identifiant @alloreception.ca. / Enter your @alloreception.ca username first.", true);
      return;
    }
    await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.origin + location.pathname });
    afficherMsg(msgConnexion, "Si cette adresse a un compte, un lien vient d'être envoyé. / If this address has an account, a link has just been sent.", false);
  });

  sb.auth.onAuthStateChange((evt) => {
    if (evt === "PASSWORD_RECOVERY") {
      modeRecuperation = true;
      setTimeout(chargerEspace, 0);
    }
  });

  async function deconnecter() {
    modeRecuperation = false;
    await sb.auth.signOut();
    afficherMsg(msgConnexion, "Vous êtes déconnecté.", false);
    await chargerEspace();
  }

  btnDeconnexion?.addEventListener("click", deconnecter);
  btnDeconnexionTop?.addEventListener("click", deconnecter);
  btnActualiser?.addEventListener("click", () => chargerEspace());

  chargerEspace().catch(montrerConnexion);
})();
