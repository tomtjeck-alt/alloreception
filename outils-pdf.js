// Convertisseur et fusionneur PDF 100 % local (navigateur seulement, Loi 25).
// Accès réservé aux membres connectés avec un compte @alloreception.ca.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.ALLORECEPTION_CONFIG || {};
  const sb = window.supabase && cfg.supabaseUrl && cfg.supabaseAnon
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnon)
    : null;

  const blocAttente = $("bloc-attente");
  const blocConnexion = $("bloc-connexion");
  const blocOutils = $("bloc-outils");
  const msgConnexion = $("message-connexion");
  const btnDeco = $("btn-deconnexion");

  const etat = {
    mode: null, // "images" | "html" | "texte"
    fichiers: [],
    htmlPropre: "",
    texteBrut: "",
    pdfsFusion: [],
  };

  function estEquipe(email) {
    return typeof email === "string" && email.trim().toLowerCase().endsWith("@alloreception.ca");
  }

  function afficherStatut(el, texte, type) {
    el.textContent = texte || "";
    el.hidden = !texte;
    el.className = "pdf-statut" + (type ? " " + type : "");
  }

  function formaterTaille(octets) {
    if (octets < 1024) return octets + " o";
    if (octets < 1024 * 1024) return (octets / 1024).toFixed(1) + " Ko";
    return (octets / (1024 * 1024)).toFixed(2) + " Mo";
  }

  function nomSansExt(nom) {
    return String(nom || "document").replace(/\.[^.]+$/, "").trim() || "document";
  }

  function assurerExtPdf(nom) {
    const propre = String(nom || "document.pdf").replace(/[\\/:*?"<>|]/g, "-").trim() || "document";
    return propre.toLowerCase().endsWith(".pdf") ? propre : propre + ".pdf";
  }

  function nettoyerHtml(htmlBrut) {
    const doc = new DOMParser().parseFromString(htmlBrut || "", "text/html");
    doc.querySelectorAll("script, iframe, object, embed, link, meta, style, form").forEach((n) => n.remove());
    doc.querySelectorAll("*").forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const nom = attr.name.toLowerCase();
        const val = String(attr.value || "").trim().toLowerCase();
        if (nom.startsWith("on") || ((nom === "href" || nom === "src") && val.startsWith("javascript:"))) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return doc.body ? doc.body.innerHTML : "";
  }

  function activerOnglet(nom) {
    document.querySelectorAll(".pdf-onglet").forEach((b) => {
      const actif = b.dataset.onglet === nom;
      b.classList.toggle("actif", actif);
      b.setAttribute("aria-selected", actif ? "true" : "false");
    });
    $("panneau-convertir").hidden = nom !== "convertir";
    $("panneau-fusionner").hidden = nom !== "fusionner";
  }

  function viderConversion() {
    etat.mode = null;
    etat.fichiers = [];
    etat.htmlPropre = "";
    etat.texteBrut = "";
    $("champ-fichiers").value = "";
    $("opt-nom").value = "";
    $("btn-telecharger").disabled = true;
    $("btn-imprimer").hidden = true;
    $("btn-vider").hidden = true;
    $("pdf-liste-fichiers").hidden = true;
    $("pdf-liste-fichiers").textContent = "";
    $("pdf-apercu-cadre").hidden = true;
    $("pdf-apercu").textContent = "";
    afficherStatut($("pdf-statut"), "", "");
  }

  async function chargerFichiersConversion(liste) {
    const fichiers = [...(liste || [])];
    if (!fichiers.length) return;
    viderConversion();
    const statut = $("pdf-statut");
    const ext = (f) => (f.name.split(".").pop() || "").toLowerCase();

    const toutesImages = fichiers.every((f) => ["png", "jpg", "jpeg", "webp", "gif"].includes(ext(f)));
    if (toutesImages) {
      etat.mode = "images";
      etat.fichiers = fichiers;
      $("opt-nom").value = nomSansExt(fichiers[0].name) + ".pdf";
      const cont = $("pdf-liste-fichiers");
      fichiers.forEach((f, i) => {
        const div = document.createElement("div");
        div.className = "pdf-item";
        div.textContent = (i + 1) + ". " + f.name + " (" + formaterTaille(f.size) + ")";
        cont.appendChild(div);
      });
      cont.hidden = false;
      $("btn-telecharger").disabled = false;
      $("btn-vider").hidden = false;
      afficherStatut(statut, fichiers.length + " image(s) prête(s) à convertir en PDF.", "ok");
      return;
    }

    const fichier = fichiers[0];
    const e = ext(fichier);
    $("opt-nom").value = nomSansExt(fichier.name) + ".pdf";

    try {
      if (e === "docx") {
        if (!window.mammoth) throw new Error("Module Word indisponible.");
        afficherStatut(statut, "Lecture du fichier Word en cours…", "");
        const buf = await fichier.arrayBuffer();
        const res = await window.mammoth.convertToHtml({ arrayBuffer: buf });
        etat.mode = "html";
        etat.fichiers = [fichier];
        etat.htmlPropre = nettoyerHtml(res.value);
        $("pdf-apercu").innerHTML = etat.htmlPropre || "<p>(Document vide)</p>";
        $("pdf-apercu-cadre").hidden = false;
        $("btn-telecharger").disabled = false;
        $("btn-imprimer").hidden = false;
        $("btn-vider").hidden = false;
        afficherStatut(statut, "Fichier Word prêt (" + fichier.name + "). Cliquez sur « Télécharger en PDF ».", "ok");
      } else if (e === "html" || e === "htm") {
        const txt = await fichier.text();
        etat.mode = "html";
        etat.fichiers = [fichier];
        etat.htmlPropre = nettoyerHtml(txt);
        $("pdf-apercu").innerHTML = etat.htmlPropre;
        $("pdf-apercu-cadre").hidden = false;
        $("btn-telecharger").disabled = false;
        $("btn-imprimer").hidden = false;
        $("btn-vider").hidden = false;
        afficherStatut(statut, "Page HTML prête (" + fichier.name + ").", "ok");
      } else if (e === "txt" || e === "md" || e === "csv") {
        const txt = await fichier.text();
        etat.mode = "texte";
        etat.fichiers = [fichier];
        etat.texteBrut = txt;
        const pre = document.createElement("pre");
        pre.style.whiteSpace = "pre-wrap";
        pre.style.margin = "0";
        pre.style.fontFamily = "inherit";
        pre.textContent = txt;
        $("pdf-apercu").textContent = "";
        $("pdf-apercu").appendChild(pre);
        $("pdf-apercu-cadre").hidden = false;
        $("btn-telecharger").disabled = false;
        $("btn-imprimer").hidden = false;
        $("btn-vider").hidden = false;
        afficherStatut(statut, "Fichier texte prêt (" + fichier.name + ").", "ok");
      } else {
        afficherStatut(statut, "Format non pris en charge directement. Utilisez .docx, JPG/PNG/WebP, .txt, .md, .csv ou .html (ou l'onglet Fusionner pour des PDF).", "erreur");
      }
    } catch (err) {
      afficherStatut(statut, "Impossible de lire ce fichier : " + (err && err.message ? err.message : "erreur inconnue"), "erreur");
    }
  }

  function lireImageEnDataUrl(fichier) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          resolve({ dataUrl: canvas.toDataURL("image/jpeg", 0.92), w: canvas.width, h: canvas.height });
        };
        img.onerror = () => reject(new Error("Image illisible : " + fichier.name));
        img.src = r.result;
      };
      r.onerror = () => reject(new Error("Erreur de lecture : " + fichier.name));
      r.readAsDataURL(fichier);
    });
  }

  async function telechargerPdf() {
    const statut = $("pdf-statut");
    const nomSortie = assurerExtPdf($("opt-nom").value || "document.pdf");
    const format = $("opt-format").value === "a4" ? "a4" : "letter";
    $("btn-telecharger").disabled = true;

    try {
      afficherStatut(statut, "Création du PDF en cours sur votre appareil…", "");
      if (etat.mode === "images") {
        const { jsPDF } = window.jspdf || {};
        if (!jsPDF) throw new Error("Module PDF indisponible.");
        let doc = null;
        for (let i = 0; i < etat.fichiers.length; i++) {
          const img = await lireImageEnDataUrl(etat.fichiers[i]);
          const orientation = img.w > img.h ? "landscape" : "portrait";
          if (!doc) doc = new jsPDF({ orientation, unit: "mm", format });
          else doc.addPage(format, orientation);
          const pw = doc.internal.pageSize.getWidth();
          const ph = doc.internal.pageSize.getHeight();
          const marge = 10;
          const ratio = Math.min((pw - marge * 2) / img.w, (ph - marge * 2) / img.h);
          const dw = img.w * ratio;
          const dh = img.h * ratio;
          doc.addImage(img.dataUrl, "JPEG", (pw - dw) / 2, (ph - dh) / 2, dw, dh);
        }
        doc.save(nomSortie);
      } else if (etat.mode === "texte") {
        const { jsPDF } = window.jspdf || {};
        if (!jsPDF) throw new Error("Module PDF indisponible.");
        const doc = new jsPDF({ orientation: "portrait", unit: "mm", format });
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();
        const marge = 16;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        const lignes = doc.splitTextToSize(etat.texteBrut || "", pw - marge * 2);
        let y = marge;
        for (const ligne of lignes) {
          if (y > ph - marge) {
            doc.addPage(format, "portrait");
            y = marge;
          }
          doc.text(ligne, marge, y);
          y += 5.5;
        }
        doc.save(nomSortie);
      } else if (etat.mode === "html") {
        if (!window.html2pdf) throw new Error("Module de rendu Word→PDF indisponible.");
        const clone = document.createElement("div");
        clone.style.padding = "8mm";
        clone.style.background = "#FFFFFF";
        clone.style.color = "#111827";
        clone.style.fontFamily = "Arial, Helvetica, sans-serif";
        clone.style.fontSize = "12px";
        clone.style.lineHeight = "1.5";
        clone.innerHTML = etat.htmlPropre;
        await window.html2pdf().set({
          margin: 10,
          filename: nomSortie,
          image: { type: "jpeg", quality: 0.95 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: "mm", format, orientation: "portrait" },
        }).from(clone).save();
      }
      afficherStatut(statut, "PDF téléchargé : " + nomSortie, "ok");
    } catch (err) {
      afficherStatut(statut, "Erreur lors de la création du PDF : " + (err && err.message ? err.message : "erreur inconnue"), "erreur");
    } finally {
      $("btn-telecharger").disabled = false;
    }
  }

  function dessinerListeFusion() {
    const ul = $("fusion-liste");
    ul.textContent = "";
    etat.pdfsFusion.forEach((f, idx) => {
      const li = document.createElement("li");
      li.className = "pdf-item";
      const gauche = document.createElement("div");
      const titre = document.createElement("strong");
      titre.textContent = (idx + 1) + ". " + f.name + " ";
      const meta = document.createElement("span");
      meta.className = "pdf-item-meta";
      meta.textContent = "(" + formaterTaille(f.size) + ")";
      gauche.append(titre, meta);

      const btns = document.createElement("div");
      btns.className = "pdf-item-btns";
      const bHaut = document.createElement("button");
      bHaut.type = "button";
      bHaut.textContent = "↑";
      bHaut.disabled = idx === 0;
      bHaut.onclick = () => {
        const tmp = etat.pdfsFusion[idx - 1];
        etat.pdfsFusion[idx - 1] = etat.pdfsFusion[idx];
        etat.pdfsFusion[idx] = tmp;
        dessinerListeFusion();
      };
      const bBas = document.createElement("button");
      bBas.type = "button";
      bBas.textContent = "↓";
      bBas.disabled = idx === etat.pdfsFusion.length - 1;
      bBas.onclick = () => {
        const tmp = etat.pdfsFusion[idx + 1];
        etat.pdfsFusion[idx + 1] = etat.pdfsFusion[idx];
        etat.pdfsFusion[idx] = tmp;
        dessinerListeFusion();
      };
      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.textContent = "✕";
      bSup.onclick = () => {
        etat.pdfsFusion.splice(idx, 1);
        dessinerListeFusion();
      };
      btns.append(bHaut, bBas, bSup);
      li.append(gauche, btns);
      ul.appendChild(li);
    });
    $("btn-fusionner").disabled = etat.pdfsFusion.length < 2;
    $("btn-vider-fusion").hidden = etat.pdfsFusion.length === 0;
  }

  async function fusionnerPdfs() {
    const statut = $("fusion-statut");
    if (etat.pdfsFusion.length < 2) return;
    $("btn-fusionner").disabled = true;
    try {
      if (!window.PDFLib) throw new Error("Module de fusion PDF indisponible.");
      afficherStatut(statut, "Fusion des " + etat.pdfsFusion.length + " PDF en cours…", "");
      const { PDFDocument } = window.PDFLib;
      const finalDoc = await PDFDocument.create();
      for (const f of etat.pdfsFusion) {
        const bytes = await f.arrayBuffer();
        const src = await PDFDocument.load(bytes);
        const pages = await finalDoc.copyPages(src, src.getPageIndices());
        pages.forEach((p) => finalDoc.addPage(p));
      }
      const out = await finalDoc.save();
      const nomSortie = assurerExtPdf($("opt-nom-fusion").value || "dossier-fusionne.pdf");
      const blob = new Blob([out], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nomSortie;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      afficherStatut(statut, "PDF fusionné téléchargé : " + nomSortie, "ok");
    } catch (err) {
      afficherStatut(statut, "Impossible de fusionner : " + (err && err.message ? err.message : "vérifiez que les PDF ne sont pas protégés par mot de passe."), "erreur");
    } finally {
      $("btn-fusionner").disabled = etat.pdfsFusion.length < 2;
    }
  }

  function brancherZoneDepot(zone, onFichiers) {
    zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("survol"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("survol"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("survol");
      if (e.dataTransfer && e.dataTransfer.files) onFichiers(e.dataTransfer.files);
    });
  }

  function brancherInterface() {
    document.querySelectorAll(".pdf-onglet").forEach((b) => {
      b.addEventListener("click", () => activerOnglet(b.dataset.onglet));
    });
    $("champ-fichiers").addEventListener("change", (e) => chargerFichiersConversion(e.target.files));
    brancherZoneDepot($("zone-depot"), chargerFichiersConversion);
    $("btn-telecharger").addEventListener("click", telechargerPdf);
    $("btn-imprimer").addEventListener("click", () => window.print());
    $("btn-vider").addEventListener("click", viderConversion);

    const ajouterPdfs = (files) => {
      const ajouts = [...(files || [])].filter((f) => f.name.toLowerCase().endsWith(".pdf") || f.type === "application/pdf");
      if (!ajouts.length) return;
      etat.pdfsFusion.push(...ajouts);
      dessinerListeFusion();
      afficherStatut($("fusion-statut"), etat.pdfsFusion.length + " PDF prêt(s) à fusionner.", "ok");
    };
    $("champ-pdfs").addEventListener("change", (e) => { ajouterPdfs(e.target.files); e.target.value = ""; });
    brancherZoneDepot($("zone-depot-fusion"), ajouterPdfs);
    $("btn-fusionner").addEventListener("click", fusionnerPdfs);
    $("btn-vider-fusion").addEventListener("click", () => {
      etat.pdfsFusion = [];
      dessinerListeFusion();
      afficherStatut($("fusion-statut"), "", "");
    });
  }

  async function verifierAcces() {
    if (!sb) {
      blocAttente.hidden = true;
      blocConnexion.hidden = false;
      msgConnexion.textContent = "Configuration Supabase introuvable.";
      msgConnexion.hidden = false;
      return;
    }
    const { data } = await sb.auth.getSession();
    const user = data && data.session && data.session.user;
    blocAttente.hidden = true;
    if (user && estEquipe(user.email)) {
      blocConnexion.hidden = true;
      blocOutils.hidden = false;
      btnDeco.hidden = false;
    } else {
      blocOutils.hidden = true;
      blocConnexion.hidden = false;
      btnDeco.hidden = true;
    }
  }

  $("form-connexion").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!sb) return;
    const fd = new FormData(e.target);
    const email = String(fd.get("courriel") || "").trim().toLowerCase();
    const password = String(fd.get("motdepasse") || "");
    msgConnexion.hidden = true;
    if (!estEquipe(email)) {
      msgConnexion.textContent = "Accès réservé aux adresses @alloreception.ca.";
      msgConnexion.hidden = false;
      return;
    }
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      msgConnexion.textContent = "Identifiants invalides.";
      msgConnexion.hidden = false;
      return;
    }
    verifierAcces();
  });

  btnDeco.addEventListener("click", async () => {
    if (sb) await sb.auth.signOut();
    verifierAcces();
  });

  brancherInterface();
  verifierAcces();
})();
