// Prise de notes automatique en direct, compte-rendu pro structuré (PDF / Word / Texte)
// et enregistrement vidéo HD local (MediaRecorder, Loi 25, 0 $ serveur) pour messagerie.html.
(function () {
  "use strict";

  const etat = {
    reco: null,
    enEcoute: false,
    langue: "fr-CA",
    debutNotes: null,
    lignes: [], // { heure, type: "note"|"decision"|"action", texte }
    enregistreur: null,
    fluxCapture: null,
    morceaux: [],
    debutRec: null,
    timerRec: null,
    panneau: null,
  };

  const MOTS_DECISION = /\b(décid|validé|approuvé|retenu|confirmé|accord|on part sur|c'est fixé|adopté)\b/i;
  const MOTS_ACTION = /\b(à faire|va faire|s'occupe|envoyer|préparer|contacter|d'ici|demain|lundi|mardi|mercredi|jeudi|vendredi|prochaine étape|action)\b/i;

  function heureCourte(d) {
    return (d || new Date()).toLocaleTimeString("fr-CA", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function horodatageFichier() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
  }

  function echapperHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function creerPanneauNotes() {
    if (etat.panneau) return etat.panneau;
    const div = document.createElement("aside");
    div.id = "reunion-panneau-notes";
    div.className = "reunion-panneau";
    div.hidden = true;
    div.setAttribute("aria-label", "Notes et compte-rendu de réunion");

    div.innerHTML = `
      <div class="reunion-tete">
        <h3>📝 Notes &amp; Compte-rendu en direct</h3>
        <button type="button" id="reunion-fermer" class="bouton bouton-contour-clair bouton-petit">✕</button>
      </div>
      <div class="reunion-barre">
        <input type="text" id="reunion-titre" value="Réunion d'équipe — Allo Réception" maxlength="120" placeholder="Titre de la réunion">
        <select id="reunion-langue" title="Langue de transcription">
          <option value="fr-CA" selected>Français (CA)</option>
          <option value="en-CA">English (CA)</option>
        </select>
      </div>
      <div class="reunion-barre">
        <button type="button" id="reunion-toggle-notes" class="bouton bouton-jaune bouton-petit">🎙️ Démarrer la prise de notes</button>
        <button type="button" id="reunion-marquer-decision" class="bouton bouton-contour-clair bouton-petit" title="Marquer le dernier point comme Décision">⭐ Décision</button>
        <button type="button" id="reunion-marquer-action" class="bouton bouton-contour-clair bouton-petit" title="Marquer le dernier point comme Action">✅ Action</button>
      </div>
      <p id="reunion-statut" class="reunion-statut">Prêt. Cliquez sur « Démarrer la prise de notes » pour transcrire automatiquement la réunion (100 % local, Loi 25).</p>
      <div id="reunion-flux" class="reunion-flux"></div>
      <div class="reunion-barre">
        <input type="text" id="reunion-note-manuelle" placeholder="Ajouter une note, décision ou action manuelle… (Entrée)" maxlength="300">
        <button type="button" id="reunion-ajouter-note" class="bouton bouton-contour-clair bouton-petit">+</button>
      </div>
      <div class="reunion-pied">
        <button type="button" id="reunion-export-pdf" class="bouton bouton-jaune bouton-petit">📄 Compte-rendu PDF</button>
        <button type="button" id="reunion-export-doc" class="bouton bouton-contour-clair bouton-petit">📝 Word (.doc)</button>
        <button type="button" id="reunion-export-txt" class="bouton bouton-contour-clair bouton-petit">⬇ .txt</button>
        <button type="button" id="reunion-copier" class="bouton bouton-contour-clair bouton-petit">📋 Copier</button>
      </div>
    `;
    document.body.appendChild(div);
    etat.panneau = div;

    div.querySelector("#reunion-fermer").addEventListener("click", () => {
      div.hidden = true;
      majBoutonsNotes(false);
    });
    div.querySelector("#reunion-langue").addEventListener("change", (e) => {
      etat.langue = e.target.value;
      if (etat.enEcoute) { arreterTranscription(); demarrerTranscription(); }
    });
    div.querySelector("#reunion-toggle-notes").addEventListener("click", () => {
      if (etat.enEcoute) arreterTranscription();
      else demarrerTranscription();
    });
    div.querySelector("#reunion-marquer-decision").addEventListener("click", () => marquerDerniere("decision"));
    div.querySelector("#reunion-marquer-action").addEventListener("click", () => marquerDerniere("action"));

    const ajouterManuelle = () => {
      const inp = div.querySelector("#reunion-note-manuelle");
      const t = inp.value.trim();
      if (!t) return;
      ajouterLigne(t);
      inp.value = "";
    };
    div.querySelector("#reunion-ajouter-note").addEventListener("click", ajouterManuelle);
    div.querySelector("#reunion-note-manuelle").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); ajouterManuelle(); }
    });

    div.querySelector("#reunion-export-pdf").addEventListener("click", exporterCompteRenduPdf);
    div.querySelector("#reunion-export-doc").addEventListener("click", exporterCompteRenduDoc);
    div.querySelector("#reunion-export-txt").addEventListener("click", exporterCompteRenduTxt);
    div.querySelector("#reunion-copier").addEventListener("click", copierCompteRendu);

    return div;
  }

  function majStatut(txt) {
    const p = etat.panneau && etat.panneau.querySelector("#reunion-statut");
    if (p) p.textContent = txt;
  }

  function dessinerFlux(texteIntermediaire) {
    if (!etat.panneau) return;
    const flux = etat.panneau.querySelector("#reunion-flux");
    flux.textContent = "";
    etat.lignes.forEach((l) => {
      const row = document.createElement("div");
      row.className = "reunion-ligne" + (l.type !== "note" ? " " + l.type : "");
      const h = document.createElement("span");
      h.className = "reunion-ligne-heure";
      const badge = l.type === "decision" ? "⭐ DÉCISION · " : l.type === "action" ? "✅ ACTION · " : "";
      h.textContent = l.heure + " " + badge;
      const t = document.createElement("span");
      t.textContent = l.texte;
      row.append(h, t);
      flux.appendChild(row);
    });
    if (texteIntermediaire) {
      const inter = document.createElement("div");
      inter.className = "reunion-intermediaire";
      inter.textContent = "… " + texteIntermediaire;
      flux.appendChild(inter);
    }
    flux.scrollTop = flux.scrollHeight;
  }

  function ajouterLigne(texte) {
    const propre = String(texte || "").trim();
    if (!propre) return;
    if (!etat.debutNotes) etat.debutNotes = new Date();
    let type = "note";
    if (MOTS_DECISION.test(propre)) type = "decision";
    else if (MOTS_ACTION.test(propre)) type = "action";
    etat.lignes.push({ heure: heureCourte(), type, texte: propre });
    dessinerFlux("");
  }

  function marquerDerniere(type) {
    if (!etat.lignes.length) return;
    etat.lignes[etat.lignes.length - 1].type = type;
    dessinerFlux("");
    majStatut(type === "decision" ? "Dernier point marqué comme ⭐ Décision." : "Dernier point marqué comme ✅ Action à faire.");
  }

  function demarrerTranscription() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      majStatut("La transcription vocale automatique nécessite Chrome ou Edge. Vous pouvez quand même saisir vos notes ci-dessous.");
      return;
    }
    const reco = new SR();
    reco.lang = etat.langue;
    reco.continuous = true;
    reco.interimResults = true;
    reco.onresult = (ev) => {
      let inter = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        if (res.isFinal) ajouterLigne(res[0].transcript);
        else inter += res[0].transcript;
      }
      dessinerFlux(inter);
    };
    reco.onerror = (ev) => {
      if (ev.error === "not-allowed") {
        majStatut("Accès au microphone refusé pour la transcription.");
        arreterTranscription();
      }
    };
    reco.onend = () => {
      if (etat.enEcoute) {
        try { reco.start(); } catch (_) {}
      }
    };
    try {
      reco.start();
      etat.reco = reco;
      etat.enEcoute = true;
      if (!etat.debutNotes) etat.debutNotes = new Date();
      const btn = etat.panneau.querySelector("#reunion-toggle-notes");
      btn.textContent = "⏹ Arrêter la prise de notes";
      btn.classList.add("reunion-btn-actif");
      majStatut("🔴 Transcription automatique en cours (" + etat.langue + ") — parlez normalement, les décisions et actions sont classées automatiquement.");
    } catch (_) {
      majStatut("Impossible de démarrer la reconnaissance vocale.");
    }
  }

  function arreterTranscription() {
    etat.enEcoute = false;
    if (etat.reco) {
      try { etat.reco.stop(); } catch (_) {}
      etat.reco = null;
    }
    if (etat.panneau) {
      const btn = etat.panneau.querySelector("#reunion-toggle-notes");
      btn.textContent = "🎙️ Reprendre la prise de notes";
      btn.classList.remove("reunion-btn-actif");
    }
    dessinerFlux("");
    majStatut("Prise de notes en pause (" + etat.lignes.length + " intervention(s) enregistrée(s)). Cliquez sur « Compte-rendu PDF » ou « Word (.doc) ».");
  }

  function construireCompteRenduData() {
    const titre = (etat.panneau && etat.panneau.querySelector("#reunion-titre").value.trim()) || "Réunion d'équipe — Allo Réception";
    const dateStr = (etat.debutNotes || new Date()).toLocaleDateString("fr-CA", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    const heureDeb = heureCourte(etat.debutNotes || new Date());
    const heureFin = heureCourte(new Date());
    const decisions = etat.lignes.filter((l) => l.type === "decision");
    const actions = etat.lignes.filter((l) => l.type === "action");
    return { titre, dateStr, heureDeb, heureFin, decisions, actions, lignes: etat.lignes };
  }

  function construireHtmlCompteRendu() {
    const d = construireCompteRenduData();
    const blocListe = (items, vide) => items.length
      ? "<ul>" + items.map((x) => `<li><strong>[${echapperHtml(x.heure)}]</strong> ${echapperHtml(x.texte)}</li>`).join("") + "</ul>"
      : `<p style="color:#64748B;font-style:italic">${vide}</p>`;
    return `<!DOCTYPE html><html lang="fr-CA"><head><meta charset="UTF-8"><title>${echapperHtml(d.titre)}</title>
      <style>
        body{font-family:Calibri,Arial,Helvetica,sans-serif;color:#0F172A;margin:32px;line-height:1.55;font-size:13.5px}
        .tete{border-bottom:3px solid #F5C542;padding-bottom:12px;margin-bottom:20px}
        .marque{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#1E3A8A}
        h1{margin:4px 0 6px;font-size:22px;color:#070B1A}
        .meta{color:#475569;font-size:12.5px}
        h2{margin:20px 0 8px;font-size:15px;color:#0F1F4F;border-left:4px solid #F5C542;padding-left:10px}
        ul{margin:6px 0 12px 18px;padding:0}
        li{margin-bottom:5px}
        .pied{margin-top:28px;padding-top:10px;border-top:1px solid #CBD5E1;font-size:11px;color:#64748B}
      </style></head><body>
      <div class="tete">
        <div class="marque">ALLO RÉCEPTION · COMPTE-RENDU OFFICIEL DE RÉUNION</div>
        <h1>${echapperHtml(d.titre)}</h1>
        <div class="meta">Date : ${echapperHtml(d.dateStr)} · De ${echapperHtml(d.heureDeb)} à ${echapperHtml(d.heureFin)} · ${d.lignes.length} point(s) consigné(s)</div>
      </div>
      <h2>1. Décisions retenues</h2>${blocListe(d.decisions, "Aucune décision marquée.")}
      <h2>2. Actions et prochaines étapes</h2>${blocListe(d.actions, "Aucune action spécifique détectée.")}
      <h2>3. Transcription chronologique complète</h2>${blocListe(d.lignes, "Aucune note enregistrée.")}
      <div class="pied">Document généré localement sur l'appareil (conforme Loi 25 · Alloreception.ca).</div>
      </body></html>`;
  }

  function construireTexteCompteRendu() {
    const d = construireCompteRenduData();
    const fmt = (arr, vide) => arr.length ? arr.map((x) => `- [${x.heure}] ${x.texte}`).join("\n") : vide;
    return [
      "ALLO RÉCEPTION — COMPTE-RENDU DE RÉUNION",
      "========================================",
      `Titre : ${d.titre}`,
      `Date  : ${d.dateStr} (${d.heureDeb} – ${d.heureFin})`,
      "",
      "1. DÉCISIONS RETENUES",
      fmt(d.decisions, "(Aucune)"),
      "",
      "2. ACTIONS ET PROCHAINES ÉTAPES",
      fmt(d.actions, "(Aucune)"),
      "",
      "3. TRANSCRIPTION CHRONOLOGIQUE",
      fmt(d.lignes, "(Aucune note)"),
    ].join("\n");
  }

  function exporterCompteRenduPdf() {
    const w = window.open("", "_blank");
    if (!w) { majStatut("Autorisez l'ouverture de la fenêtre d'impression pour enregistrer en PDF."); return; }
    w.document.open();
    w.document.write(construireHtmlCompteRendu());
    w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 250);
  }

  function exporterCompteRenduDoc() {
    const blob = new Blob(["\ufeff", construireHtmlCompteRendu()], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "compte-rendu-alloreception-" + horodatageFichier() + ".doc";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    majStatut("Compte-rendu Word (.doc) téléchargé.");
  }

  function exporterCompteRenduTxt() {
    const blob = new Blob([construireTexteCompteRendu()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "compte-rendu-alloreception-" + horodatageFichier() + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    majStatut("Compte-rendu texte (.txt) téléchargé.");
  }

  async function copierCompteRendu() {
    try {
      await navigator.clipboard.writeText(construireTexteCompteRendu());
      majStatut("Compte-rendu copié dans le presse-papiers !");
    } catch (_) {
      majStatut("Copie impossible sur ce navigateur — utilisez le bouton .txt ou Word.");
    }
  }

  // ----- Enregistrement vidéo HD local (MediaRecorder) -----
  function majBoutonsRec(actif, dureeTxt) {
    document.querySelectorAll(".btn-reunion-rec").forEach((b) => {
      b.classList.toggle("reunion-btn-actif", actif);
      if (window.AlloBulle && window.AlloBulle.icone) {
        window.AlloBulle.icone(b, actif ? "Arrêter" : "Enregistrer vidéo", false, {
          type: "enregistrer",
          actif: !!actif,
          duree: dureeTxt || "",
        });
      } else {
        b.textContent = actif ? "Arrêter (" + (dureeTxt || "00:00") + ")" : "Enregistrer vidéo";
      }
    });
    document.querySelectorAll(".reunion-rec-badge").forEach((badge) => {
      badge.hidden = !actif;
      const t = badge.querySelector(".reunion-rec-temps");
      if (t && dureeTxt) t.textContent = dureeTxt;
    });
  }

  function majBoutonsNotes(ouvert) {
    document.querySelectorAll(".btn-reunion-notes").forEach((b) => {
      if (window.AlloBulle && window.AlloBulle.icone) {
        window.AlloBulle.icone(b, "Notes", false, { type: "notes", actif: !!ouvert });
      }
    });
  }

  async function basculerEnregistrementVideo() {
    if (etat.enregistreur && etat.enregistreur.state !== "inactive") {
      etat.enregistreur.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || typeof MediaRecorder === "undefined") {
      window.alert("L'enregistrement vidéo nécessite Chrome ou Edge sur ordinateur.");
      return;
    }
    try {
      const ecran = await navigator.mediaDevices.getDisplayMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: true,
      });
      let micro = null;
      try { micro = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) {}

      const pistes = [...ecran.getVideoTracks()];
      if (ecran.getAudioTracks().length && micro && micro.getAudioTracks().length && window.AudioContext) {
        const ctxAudio = new AudioContext();
        const dest = ctxAudio.createMediaStreamDestination();
        ctxAudio.createMediaStreamSource(new MediaStream(ecran.getAudioTracks())).connect(dest);
        ctxAudio.createMediaStreamSource(new MediaStream(micro.getAudioTracks())).connect(dest);
        pistes.push(...dest.stream.getAudioTracks());
      } else if (ecran.getAudioTracks().length) {
        pistes.push(...ecran.getAudioTracks());
      } else if (micro && micro.getAudioTracks().length) {
        pistes.push(...micro.getAudioTracks());
      }

      const mix = new MediaStream(pistes);
      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : "video/webm";
      const rec = new MediaRecorder(mix, { mimeType: mime, videoBitsPerSecond: 2500000 });
      etat.morceaux = [];
      etat.fluxCapture = [ecran, micro].filter(Boolean);
      etat.enregistreur = rec;
      etat.debutRec = Date.now();

      rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) etat.morceaux.push(ev.data); };
      rec.onstop = () => {
        clearInterval(etat.timerRec);
        etat.fluxCapture.forEach((f) => f.getTracks().forEach((t) => t.stop()));
        etat.fluxCapture = [];
        etat.enregistreur = null;
        majBoutonsRec(false, "");
        if (etat.morceaux.length) {
          const blob = new Blob(etat.morceaux, { type: "video/webm" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "reunion-alloreception-" + horodatageFichier() + ".webm";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }
      };

      ecran.getVideoTracks()[0].onended = () => {
        if (etat.enregistreur && etat.enregistreur.state !== "inactive") etat.enregistreur.stop();
      };

      rec.start(1000);
      majBoutonsRec(true, "00:00");
      etat.timerRec = setInterval(() => {
        const s = Math.floor((Date.now() - etat.debutRec) / 1000);
        const mm = String(Math.floor(s / 60)).padStart(2, "0");
        const ss = String(s % 60).padStart(2, "0");
        majBoutonsRec(true, mm + ":" + ss);
      }, 1000);
    } catch (_) {
      // Annulé par l'utilisateur
    }
  }

  function injecterBoutonsBarre(conteneur) {
    if (!conteneur || conteneur.dataset.reunionInstalle) return;
    conteneur.dataset.reunionInstalle = "1";

    const badge = document.createElement("span");
    badge.className = "reunion-rec-badge";
    badge.hidden = true;
    badge.innerHTML = '<span class="reunion-rec-point"></span>REC <span class="reunion-rec-temps">00:00</span>';

    const bNotes = document.createElement("button");
    bNotes.type = "button";
    bNotes.className = "bouton bouton-contour-clair bouton-petit btn-reunion-notes";
    bNotes.textContent = "Notes";
    bNotes.addEventListener("click", () => {
      const p = creerPanneauNotes();
      p.hidden = !p.hidden;
      majBoutonsNotes(!p.hidden);
    });

    const bRec = document.createElement("button");
    bRec.type = "button";
    bRec.className = "bouton bouton-contour-clair bouton-petit btn-reunion-rec";
    bRec.textContent = "Enregistrer la vidéo";
    bRec.addEventListener("click", basculerEnregistrementVideo);

    conteneur.append(badge, bNotes, bRec);
    if (window.AlloBulle && window.AlloBulle.icone) {
      window.AlloBulle.icone(bNotes, "Notes", false, { type: "notes", actif: !!(etat.panneau && !etat.panneau.hidden) });
      window.AlloBulle.icone(bRec, "Enregistrer la vidéo", false, { type: "enregistrer", actif: false });
      if (window.AlloBulle.styliserBarre) window.AlloBulle.styliserBarre(conteneur);
    }
  }

  function scannerBarres() {
    document.querySelectorAll(".appel-controles, .groupe-appel > .groupe-barre").forEach(injecterBoutonsBarre);
  }

  new MutationObserver(scannerBarres).observe(document.body, { childList: true, subtree: true });
  scannerBarres();
})();
