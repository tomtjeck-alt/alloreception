// Call Center Inbox Dashboard (3 colonnes façon Dribbble) pour espace-client.html
(function () {
  "use strict";

  const racine = document.getElementById("bloc-inbox-appels");
  const cfg = window.ALLO_CONFIG || {};
  if (!racine || !window.supabase || !cfg.supabaseUrl || !cfg.supabaseCleAnon) return;

  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon);
  const $ = (id) => document.getElementById(id);

  let appels = [];
  let filtre = "tous";
  let selId = null;

  function initiales(nom, tel) {
    const s = String(nom || "").trim();
    if (s) return s.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    return String(tel || "?").slice(-2);
  }

  function telCourt(t) {
    const m = String(t || "").match(/^\+?1?(\d{3})(\d{3})(\d{4})$/);
    return m ? `(${m[1]}) ${m[2]}-${m[3]}` : (t || "Numéro masqué");
  }

  function dateCourte(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("fr-CA", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit" });
  }

  function dessinerGraphique7J() {
    const cont = $("ec-chart-bars");
    if (!cont) return;
    const jours = [];
    const auj = new Date();
    auj.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(auj.getTime() - i * 86400000);
      const cle = d.toISOString().slice(0, 10);
      const lbl = d.toLocaleDateString("fr-CA", { weekday: "short" }).replace(".", "");
      jours.push({ cle, lbl, n: 0 });
    }
    let total7 = 0, nbRdv = 0, nbUrg = 0;
    for (const a of appels) {
      if (a.rendez_vous) nbRdv++;
      if (a.urgence) nbUrg++;
      const cle = String(a.debut || a.cree_le || "").slice(0, 10);
      const j = jours.find((x) => x.cle === cle);
      if (j) { j.n++; total7++; }
    }
    const maxN = Math.max(1, ...jours.map((j) => j.n));
    cont.textContent = "";
    jours.forEach((j) => {
      const col = document.createElement("div");
      col.className = "ec-bar-col";
      const val = document.createElement("span");
      val.className = "ec-bar-val";
      val.textContent = j.n ? String(j.n) : "";
      const bar = document.createElement("div");
      bar.className = "ec-bar";
      bar.style.height = Math.max(6, Math.round((j.n / maxN) * 52)) + "px";
      bar.title = j.lbl + " : " + j.n + " appel(s)";
      const lbl = document.createElement("span");
      lbl.className = "ec-bar-lbl";
      lbl.textContent = j.lbl;
      col.append(val, bar, lbl);
      cont.appendChild(col);
    });
    if ($("ec-kpi-7j")) $("ec-kpi-7j").textContent = String(total7);
    if ($("ec-kpi-rdv")) $("ec-kpi-rdv").textContent = String(nbRdv);
    if ($("ec-kpi-urg")) $("ec-kpi-urg").textContent = String(nbUrg);
  }

  // Bloc vide commun aux trois colonnes : une icône, un titre, une phrase
  const ICONES_VIDES = {
    appel: '<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02z"/>',
    resume: '<path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    client: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  };
  function blocVide(type, titre, texte) {
    const bloc = document.createElement("div");
    bloc.className = "ec-etat-vide";
    bloc.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONES_VIDES[type] + "</svg>";
    const t = document.createElement("strong");
    t.textContent = titre;
    const p = document.createElement("p");
    p.textContent = texte;
    bloc.append(t, p);
    return bloc;
  }

  function dessinerListe() {
    const cont = $("ec-items");
    const q = ($("ec-recherche") ? $("ec-recherche").value : "").trim().toLowerCase();
    const filtres = appels.filter((a) => {
      if (filtre === "urg" && !a.urgence) return false;
      if (filtre === "rdv" && !a.rendez_vous) return false;
      if (!q) return true;
      return [a.nom_appelant, a.appelant, a.raison, a.resume].join(" ").toLowerCase().includes(q);
    });
    cont.textContent = "";
    if (!filtres.length) {
      const cherche = Boolean(q) || filtre !== "tous";
      cont.appendChild(blocVide("appel", cherche && appels.length ? "Aucun résultat" : "Aucun appel", cherche && appels.length ? "Essayez un autre mot ou un autre filtre." : "Vos appels apparaîtront ici."));
      dessinerDetail(null);
      return;
    }
    if (!selId || !filtres.some((x) => x.id === selId)) selId = filtres[0].id;

    filtres.forEach((a) => {
      const div = document.createElement("div");
      div.className = "ec-item" + (a.id === selId ? " actif" : "");
      const av = document.createElement("div");
      av.className = "ec-av";
      av.textContent = initiales(a.nom_appelant, a.appelant);

      const info = document.createElement("div");
      info.className = "ec-item-info";
      const top = document.createElement("div");
      top.className = "ec-item-top";
      const fort = document.createElement("strong");
      fort.textContent = a.nom_appelant || telCourt(a.appelant);
      const dt = document.createElement("span");
      dt.textContent = dateCourte(a.debut || a.cree_le);
      top.append(fort, dt);

      const sub = document.createElement("div");
      sub.className = "ec-item-sub";
      sub.textContent = a.raison || a.resume || "Appel reçu par votre réceptionniste";

      info.append(top, sub);
      if (a.urgence) {
        const b = document.createElement("span");
        b.className = "ec-badge urg"; b.textContent = "🔴 Urgence";
        info.appendChild(b);
      } else if (a.rendez_vous) {
        const b = document.createElement("span");
        b.className = "ec-badge rdv"; b.textContent = "📅 RDV pris";
        info.appendChild(b);
      }

      div.append(av, info);
      div.onclick = () => { selId = a.id; dessinerListe(); };
      cont.appendChild(div);
    });
    dessinerDetail(filtres.find((x) => x.id === selId) || filtres[0]);
  }

  function dessinerDetail(a) {
    const det = $("ec-col-detail");
    const prof = $("ec-col-profil");
    det.textContent = "";
    prof.textContent = "";
    if (!a) {
      det.appendChild(blocVide("resume", "Résumé de l'appel", "Choisissez un appel pour lire son résumé et sa transcription."));
      prof.appendChild(blocVide("client", "Fiche client", "Le nom, le numéro et l'historique s'affichent ici."));
      return;
    }

    const nom = a.nom_appelant || telCourt(a.appelant);
    const tel = a.numero_rappel || a.appelant || "";

    // Entête centre
    const ent = document.createElement("div");
    ent.className = "ec-detail-entete";
    const titreWrap = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.style.cssText = "margin:0;font-size:1rem;color:#FFF";
    h3.textContent = nom;
    const meta = document.createElement("div");
    meta.style.cssText = "font-size:.76rem;color:#94A3B8;margin-top:2px";
    meta.textContent = telCourt(tel) + " · " + dateCourte(a.debut || a.cree_le) + (a.duree_secondes ? " · " + a.duree_secondes + " s" : "");
    titreWrap.append(h3, meta);

    const acts = document.createElement("div");
    acts.className = "ec-detail-actions";
    if (tel) {
      const bTel = document.createElement("a");
      bTel.href = "tel:" + tel; bTel.className = "principal"; if (window.AlloIcones) window.AlloIcones.definirBouton(bTel, "telephone", "Rappeler", "B"); else bTel.textContent = "Rappeler";
      const bSms = document.createElement("a");
      bSms.href = "sms:" + tel; if (window.AlloIcones) window.AlloIcones.definirBouton(bSms, "messagerie", "SMS", "B"); else bSms.textContent = "SMS";
      acts.append(bTel, bSms);
    }
    const bPme = document.createElement("a");
    bPme.href = "suite-pme.html";
    bPme.innerHTML = '<svg class="ico-inline-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>Gestion';
    acts.appendChild(bPme);
    ent.append(titreWrap, acts);
    det.appendChild(ent);

    // Résumé
    if (a.resume || a.raison) {
      const res = document.createElement("div");
      res.className = "ec-resume";
      const t = document.createElement("strong");
      t.style.cssText = "display:block;color:#F5C542;font-size:.74rem;margin-bottom:3px;text-transform:uppercase";
      t.textContent = "Résumé de l'appel";
      const p = document.createElement("div");
      p.textContent = a.resume || a.raison;
      res.append(t, p);
      det.appendChild(res);
    }

    // Transcription en bulles
    if (a.transcription) {
      const bulles = document.createElement("div");
      bulles.className = "ec-bulles";
      const lignes = String(a.transcription).split(/\r?\n/).filter((l) => l.trim());
      lignes.slice(0, 30).forEach((l) => {
        const b = document.createElement("div");
        const estIa = /^(ia|assistant|r[ée]ceptionniste|allo)/i.test(l.trim());
        b.className = "ec-bulle " + (estIa ? "ia" : "client");
        b.textContent = l.trim();
        bulles.appendChild(b);
      });
      det.appendChild(bulles);
    } else {
      const vide = document.createElement("div");
      vide.className = "ec-vide";
      vide.textContent = "Aucune transcription détaillée pour cet appel.";
      det.appendChild(vide);
    }

    // Colonne droite : Fiche client + historique du même numéro
    const carte = document.createElement("div");
    carte.className = "ec-profil-carte";
    const av = document.createElement("div");
    av.className = "ec-av"; av.textContent = initiales(a.nom_appelant, tel);
    const fn = document.createElement("strong");
    fn.style.cssText = "display:block;color:#FFF;font-size:.9rem";
    fn.textContent = nom;
    const ft = document.createElement("div");
    ft.style.cssText = "color:#94A3B8;font-size:.76rem;margin-top:2px";
    ft.textContent = telCourt(tel);
    carte.append(av, fn, ft);
    prof.appendChild(carte);

    const memes = tel ? appels.filter((x) => (x.numero_rappel || x.appelant) === tel) : [a];
    const lblH = document.createElement("strong");
    lblH.style.cssText = "color:#F5C542;font-size:.74rem;text-transform:uppercase";
    lblH.textContent = "Historique (" + memes.length + " appel" + (memes.length > 1 ? "s" : "") + ")";
    prof.appendChild(lblH);
    memes.slice(0, 5).forEach((h) => {
      const hi = document.createElement("div");
      hi.className = "ec-hist-item";
      hi.textContent = dateCourte(h.debut || h.cree_le) + " — " + (h.raison || h.resume || "Appel").slice(0, 65);
      prof.appendChild(hi);
    });
  }

  async function init() {
    const { data } = await sb.auth.getSession();
    const user = data && data.session && data.session.user;
    if (!user) return;
    const { data: ent } = await sb.from("entreprises").select("id").eq("user_id", user.id).maybeSingle();
    if (!ent) return;
    const { data: rows } = await sb
      .from("appels")
      .select("id, debut, cree_le, appelant, numero_rappel, nom_appelant, raison, resume, transcription, urgence, rendez_vous, duree_secondes")
      .eq("entreprise_id", ent.id)
      .order("debut", { ascending: false })
      .limit(80);
    appels = rows || [];
    racine.hidden = false;
    dessinerGraphique7J();
    dessinerListe();

    if ($("ec-recherche")) $("ec-recherche").addEventListener("input", dessinerListe);
    racine.querySelectorAll(".ec-pill").forEach((b) => {
      b.addEventListener("click", () => {
        filtre = b.dataset.filtre || "tous";
        racine.querySelectorAll(".ec-pill").forEach((x) => x.classList.toggle("actif", x === b));
        dessinerListe();
      });
    });
  }

  init();
})();
