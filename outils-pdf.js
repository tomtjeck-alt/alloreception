// Convertisseur et fusionneur PDF 100 % local (navigateur seulement, Loi 25).
// Accès réservé aux membres connectés avec un compte @alloreception.ca.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.ALLO_CONFIG || {};
  const sb = window.supabase && cfg.supabaseUrl && cfg.supabaseCleAnon
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon)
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
    modifBytes: null,
    modifNom: "document-signe.pdf",
    modifDoc: null,
    modifPage: 1,
    modifTotal: 1,
    modifAjouts: [], // { type: "signature"|"texte", page, xRatio, yRatio, dataUrl?, texte?, taille? }
    sigTracee: false,
  };

  function estEquipe(email) {
    return typeof email === "string" && email.trim().toLowerCase().endsWith("@alloreception.ca");
  }

  function estFondateurCoffre(email) {
    return typeof email === "string" && email.trim().toLowerCase() === "tjeck@alloreception.ca";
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
    $("panneau-modifier").hidden = nom !== "modifier";
    $("panneau-organiser").hidden = nom !== "organiser";
    $("panneau-fusionner").hidden = nom !== "fusionner";
    $("panneau-coffre").hidden = nom !== "coffre";
    if (nom === "coffre") chargerCoffre();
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

    // ----- Studio PDF façon Adobe Acrobat -----
    let outilActif = "editer"; // "editer" | "texte" | "surligner" | "effacer" | "signature"
    let zoomModif = 1.25;
    let cibleInline = null; // { xRatio, yRatio, wRatio, hRatio, fontSizePt }
    let glisserDebut = null;

    const COULEURS_TXT = {
      noir: { css: "#0F172A", rgb: [0.06, 0.09, 0.16] },
      bleu: { css: "#1E3A8A", rgb: [0.12, 0.23, 0.54] },
      rouge: { css: "#B91C1C", rgb: [0.73, 0.11, 0.11] },
    };

    const POLICES_CSS = {
      Helvetica: { fam: "Calibri, Arial, Helvetica, sans-serif", style: "" },
      HelveticaBold: { fam: "Calibri, Arial, Helvetica, sans-serif", style: "bold " },
      HelveticaOblique: { fam: "Calibri, Arial, Helvetica, sans-serif", style: "italic " },
      TimesRoman: { fam: "'Times New Roman', Times, serif", style: "" },
      TimesRomanBold: { fam: "'Times New Roman', Times, serif", style: "bold " },
      TimesRomanItalic: { fam: "'Times New Roman', Times, serif", style: "italic " },
      TimesRomanBoldItalic: { fam: "'Times New Roman', Times, serif", style: "italic bold " },
      Courier: { fam: "'Courier New', Courier, monospace", style: "" },
      CourierBold: { fam: "'Courier New', Courier, monospace", style: "bold " },
    };
    const policeCss = (cle, px) => {
      const p = POLICES_CSS[cle] || POLICES_CSS.Helvetica;
      return p.style + px + "px " + p.fam;
    };

    const fermerInline = () => {
      cibleInline = null;
      $("adobe-editeur-inline").hidden = true;
    };

    function choisirOutil(nom) {
      outilActif = nom;
      fermerInline();
      document.querySelectorAll(".adobe-outil[data-outil]").forEach((b) => {
        b.classList.toggle("actif", b.dataset.outil === nom);
      });
      $("adobe-barre-texte").hidden = nom !== "texte";
      $("adobe-barre-sig").hidden = nom !== "signature";
      $("adobe-couche-texte").classList.toggle("actif", nom === "editer");
      $("canvas-pdf-page").style.cursor = nom === "editer" ? "default" : "crosshair";
      const aides = {
        editer: "Cliquez directement sur n'importe quel texte du PDF pour le modifier ou l'effacer.",
        texte: "Écrivez votre texte ci-dessus, puis cliquez à l'endroit voulu sur la page.",
        surligner: "Cliquez et glissez sur la page pour surligner une zone en jaune.",
        effacer: "Cliquez et glissez sur la page pour masquer / effacer une zone en blanc.",
        signature: "Dessinez votre signature ci-dessus, puis cliquez sur la page pour la poser.",
      };
      if (etat.modifDoc) afficherStatut($("modif-statut"), aides[nom] || "", "");
    }

    document.querySelectorAll(".adobe-outil[data-outil]").forEach((b) => {
      b.addEventListener("click", () => choisirOutil(b.dataset.outil));
    });

    const sigCanvas = $("canvas-signature");
    const sigCtx = sigCanvas.getContext("2d");
    sigCtx.lineWidth = 2.4;
    sigCtx.lineCap = "round";
    sigCtx.strokeStyle = "#0F172A";
    let enTrainDeSigner = false;

    const posCanvas = (canvas, ev) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - r.left) * canvas.width) / r.width,
        y: ((ev.clientY - r.top) * canvas.height) / r.height,
      };
    };
    sigCanvas.addEventListener("pointerdown", (e) => {
      enTrainDeSigner = true;
      sigCanvas.setPointerCapture(e.pointerId);
      const p = posCanvas(sigCanvas, e);
      sigCtx.beginPath();
      sigCtx.moveTo(p.x, p.y);
      etat.sigTracee = true;
    });
    sigCanvas.addEventListener("pointermove", (e) => {
      if (!enTrainDeSigner) return;
      const p = posCanvas(sigCanvas, e);
      sigCtx.lineTo(p.x, p.y);
      sigCtx.stroke();
    });
    const finSig = () => { enTrainDeSigner = false; };
    sigCanvas.addEventListener("pointerup", finSig);
    sigCanvas.addEventListener("pointercancel", finSig);

    $("btn-effacer-sig").addEventListener("click", () => {
      sigCtx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      etat.sigTracee = false;
    });

    async function dessinerMiniatures() {
      const cont = $("adobe-miniatures");
      cont.textContent = "";
      if (!etat.modifDoc) return;
      const maxMini = Math.min(etat.modifTotal, 24);
      for (let i = 1; i <= maxMini; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "adobe-mini" + (i === etat.modifPage ? " actif" : "");
        btn.dataset.page = String(i);
        const c = document.createElement("canvas");
        const num = document.createElement("span");
        num.textContent = "Page " + i;
        btn.append(c, num);
        btn.addEventListener("click", () => {
          etat.modifPage = i;
          fermerInline();
          dessinerPageModif();
        });
        cont.appendChild(btn);
        const p = await etat.modifDoc.getPage(i);
        const vp = p.getViewport({ scale: 0.22 });
        c.width = vp.width;
        c.height = vp.height;
        await p.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
      }
    }

    async function dessinerPageModif() {
      if (!etat.modifDoc) return;
      const page = await etat.modifDoc.getPage(etat.modifPage);
      const viewport = page.getViewport({ scale: zoomModif });
      const canvas = $("canvas-pdf-page");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport }).promise;

      // Superposer toutes les modifications de cette page
      for (const a of etat.modifAjouts) {
        if (a.page !== etat.modifPage) continue;
        if (a.type === "rect_blanc") {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(a.xRatio * canvas.width, a.yRatio * canvas.height, a.wRatio * canvas.width, a.hRatio * canvas.height);
        } else if (a.type === "surligner") {
          ctx.fillStyle = "rgba(250, 204, 21, 0.38)";
          ctx.fillRect(a.xRatio * canvas.width, a.yRatio * canvas.height, a.wRatio * canvas.width, a.hRatio * canvas.height);
        } else if (a.type === "remplacer") {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(a.xRatio * canvas.width - 2, a.yRatio * canvas.height - 2, a.wRatio * canvas.width + 4, a.hRatio * canvas.height + 4);
          if (a.texte) {
            const col = COULEURS_TXT[a.couleur] || COULEURS_TXT.noir;
            ctx.font = policeCss(a.police, Math.max(9, Math.round(a.taille * zoomModif)));
            ctx.fillStyle = col.css;
            ctx.fillText(a.texte, a.xRatio * canvas.width, (a.yRatio + a.hRatio * 0.82) * canvas.height);
          }
        } else if (a.type === "texte") {
          const col = COULEURS_TXT[a.couleur] || COULEURS_TXT.noir;
          ctx.font = policeCss(a.police, Math.round(a.taille * zoomModif));
          ctx.fillStyle = col.css;
          ctx.fillText(a.texte, a.xRatio * canvas.width, a.yRatio * canvas.height);
        } else if (a.type === "signature" && a.imgObj) {
          const x = a.xRatio * canvas.width;
          const y = a.yRatio * canvas.height;
          const w = canvas.width * 0.24;
          const h = (w * a.imgObj.height) / a.imgObj.width;
          ctx.drawImage(a.imgObj, x - w / 2, y - h / 2, w, h);
        }
      }

      // Couche cliquable sur chaque bloc de texte du PDF (mode « Modifier texte » façon Adobe)
      const couche = $("adobe-couche-texte");
      couche.textContent = "";
      couche.classList.toggle("actif", outilActif === "editer");
      const tc = await page.getTextContent();
      for (const item of tc.items) {
        const str = String(item.str || "").trim();
        if (!str || !item.transform) continue;
        const tx = window.pdfjsLib.Util.transform(viewport.transform, item.transform);
        const fontH = Math.max(10, Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 12);
        const wPx = Math.max(16, (item.width || 0) * viewport.scale);
        const left = tx[4];
        const top = tx[5] - fontH;
        const box = document.createElement("div");
        box.className = "adobe-boite-texte";
        box.style.left = (left / canvas.width) * 100 + "%";
        box.style.top = (top / canvas.height) * 100 + "%";
        box.style.width = (wPx / canvas.width) * 100 + "%";
        box.style.height = ((fontH * 1.25) / canvas.height) * 100 + "%";
        box.title = "Cliquer pour modifier ou effacer : " + str.slice(0, 60);
        box.addEventListener("click", (ev) => {
          ev.stopPropagation();
          cibleInline = {
            xRatio: left / canvas.width,
            yRatio: top / canvas.height,
            wRatio: wPx / canvas.width,
            hRatio: (fontH * 1.25) / canvas.height,
            fontSizePt: Math.max(8, Math.min(24, Math.round(fontH / zoomModif))),
          };
          const ed = $("adobe-editeur-inline");
          const inp = $("adobe-inline-input");
          inp.value = str;
          ed.style.left = Math.min(Math.max(8, left), Math.max(8, canvas.width - 360)) + "px";
          ed.style.top = Math.max(8, top - 42) + "px";
          ed.hidden = false;
          inp.focus();
          inp.select();
        });
        couche.appendChild(box);
      }

      $("modif-page-info").textContent = etat.modifPage + " / " + etat.modifTotal;
      $("modif-zoom-info").textContent = Math.round((zoomModif / 1.25) * 100) + " %";
      $("btn-page-prec").disabled = etat.modifPage <= 1;
      $("btn-page-suiv").disabled = etat.modifPage >= etat.modifTotal;
      $("btn-annuler-ajout").disabled = etat.modifAjouts.length === 0;
      document.querySelectorAll(".adobe-mini").forEach((m) => {
        m.classList.toggle("actif", Number(m.dataset.page) === etat.modifPage);
      });
    }

    function validerInline(effacerTout) {
      if (!cibleInline) return;
      const texte = effacerTout ? "" : $("adobe-inline-input").value;
      etat.modifAjouts.push({
        type: "remplacer",
        page: etat.modifPage,
        xRatio: cibleInline.xRatio,
        yRatio: cibleInline.yRatio,
        wRatio: cibleInline.wRatio,
        hRatio: cibleInline.hRatio,
        taille: cibleInline.fontSizePt,
        couleur: $("modif-couleur").value || "noir",
        police: $("modif-police").value || "Helvetica",
        texte,
      });
      fermerInline();
      dessinerPageModif();
      afficherStatut($("modif-statut"), effacerTout ? "Texte effacé sur la page " + etat.modifPage + "." : "Texte modifié sur la page " + etat.modifPage + ".", "ok");
    }

    $("adobe-inline-ok").addEventListener("click", () => validerInline(false));
    $("adobe-inline-effacer").addEventListener("click", () => validerInline(true));
    $("adobe-inline-annuler").addEventListener("click", fermerInline);
    $("adobe-inline-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); validerInline(false); }
      if (e.key === "Escape") fermerInline();
    });

    async function chargerPdfModif(files) {
      const f = files && files[0];
      if (!f) return;
      const statut = $("modif-statut");
      try {
        if (!window.pdfjsLib) throw new Error("Lecteur PDF indisponible.");
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
        afficherStatut(statut, "Ouverture du PDF sur votre appareil…", "");
        const buf = await f.arrayBuffer();
        etat.modifBytes = new Uint8Array(buf.slice(0));
        etat.modifNom = nomSansExt(f.name) + "-modifie.pdf";
        etat.modifAjouts = [];
        etat.modifPage = 1;
        fermerInline();
        etat.modifDoc = await window.pdfjsLib.getDocument({ data: buf }).promise;
        etat.modifTotal = etat.modifDoc.numPages;
        $("modif-atelier").hidden = false;
        choisirOutil("editer");
        await dessinerPageModif();
        dessinerMiniatures();
        afficherStatut(statut, f.name + " ouvert (" + etat.modifTotal + " page(s)). Cliquez directement sur n'importe quel texte pour le modifier ou l'effacer !", "ok");
      } catch (err) {
        afficherStatut(statut, "Impossible d'ouvrir ce PDF : " + (err && err.message ? err.message : "erreur inconnue"), "erreur");
      }
    }

    $("champ-pdf-modif").addEventListener("change", (e) => { chargerPdfModif(e.target.files); e.target.value = ""; });
    brancherZoneDepot($("zone-depot-modif"), chargerPdfModif);

    const pageCanvas = $("canvas-pdf-page");
    const selBox = $("adobe-selection");

    pageCanvas.addEventListener("pointerdown", (e) => {
      if (!etat.modifDoc || (outilActif !== "effacer" && outilActif !== "surligner")) return;
      const r = pageCanvas.getBoundingClientRect();
      glisserDebut = { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
      pageCanvas.setPointerCapture(e.pointerId);
      selBox.style.left = glisserDebut.x + "px";
      selBox.style.top = glisserDebut.y + "px";
      selBox.style.width = "0px";
      selBox.style.height = "0px";
      selBox.hidden = false;
    });

    pageCanvas.addEventListener("pointermove", (e) => {
      if (!glisserDebut) return;
      const r = pageCanvas.getBoundingClientRect();
      const cx = Math.max(0, Math.min(r.width, e.clientX - r.left));
      const cy = Math.max(0, Math.min(r.height, e.clientY - r.top));
      selBox.style.left = Math.min(glisserDebut.x, cx) + "px";
      selBox.style.top = Math.min(glisserDebut.y, cy) + "px";
      selBox.style.width = Math.abs(cx - glisserDebut.x) + "px";
      selBox.style.height = Math.abs(cy - glisserDebut.y) + "px";
    });

    pageCanvas.addEventListener("pointerup", (e) => {
      if (!glisserDebut) return;
      const r = pageCanvas.getBoundingClientRect();
      const cx = Math.max(0, Math.min(r.width, e.clientX - r.left));
      const cy = Math.max(0, Math.min(r.height, e.clientY - r.top));
      const x = Math.min(glisserDebut.x, cx);
      const y = Math.min(glisserDebut.y, cy);
      const w = Math.abs(cx - glisserDebut.x);
      const h = Math.abs(cy - glisserDebut.y);
      glisserDebut = null;
      selBox.hidden = true;
      if (w < 6 || h < 6) return;
      etat.modifAjouts.push({
        type: outilActif === "surligner" ? "surligner" : "rect_blanc",
        page: etat.modifPage,
        xRatio: x / r.width,
        yRatio: y / r.height,
        wRatio: w / r.width,
        hRatio: h / r.height,
      });
      dessinerPageModif();
      afficherStatut($("modif-statut"), outilActif === "surligner" ? "Zone surlignée en jaune." : "Zone effacée en blanc.", "ok");
    });

    pageCanvas.addEventListener("click", (e) => {
      if (!etat.modifDoc || outilActif === "editer" || outilActif === "effacer" || outilActif === "surligner") return;
      const r = pageCanvas.getBoundingClientRect();
      const xRatio = (e.clientX - r.left) / r.width;
      const yRatio = (e.clientY - r.top) / r.height;
      const statut = $("modif-statut");

      if (outilActif === "texte") {
        const texte = $("modif-texte").value.trim();
        if (!texte) {
          afficherStatut(statut, "Écrivez d'abord le texte dans le champ ci-dessus.", "erreur");
          return;
        }
        const taille = Number($("modif-taille").value) || 11;
        const couleur = $("modif-couleur").value || "noir";
        const police = $("modif-police").value || "Helvetica";
        etat.modifAjouts.push({ type: "texte", page: etat.modifPage, xRatio, yRatio, texte, taille, couleur, police });
        dessinerPageModif();
        afficherStatut(statut, "Texte ajouté sur la page " + etat.modifPage + ".", "ok");
      } else if (outilActif === "signature") {
        if (!etat.sigTracee) {
          afficherStatut(statut, "Dessinez d'abord votre signature dans le cadre blanc ci-dessus.", "erreur");
          return;
        }
        const dataUrl = sigCanvas.toDataURL("image/png");
        const imgObj = new Image();
        imgObj.onload = () => {
          etat.modifAjouts.push({ type: "signature", page: etat.modifPage, xRatio, yRatio, dataUrl, imgObj });
          dessinerPageModif();
          afficherStatut(statut, "Signature posée sur la page " + etat.modifPage + ".", "ok");
        };
        imgObj.src = dataUrl;
      }
    });

    $("btn-zoom-moins").addEventListener("click", () => {
      zoomModif = Math.max(0.75, +(zoomModif - 0.2).toFixed(2));
      fermerInline();
      dessinerPageModif();
    });
    $("btn-zoom-plus").addEventListener("click", () => {
      zoomModif = Math.min(2.25, +(zoomModif + 0.2).toFixed(2));
      fermerInline();
      dessinerPageModif();
    });
    $("btn-page-prec").addEventListener("click", () => {
      if (etat.modifPage > 1) { etat.modifPage--; fermerInline(); dessinerPageModif(); }
    });
    $("btn-page-suiv").addEventListener("click", () => {
      if (etat.modifPage < etat.modifTotal) { etat.modifPage++; fermerInline(); dessinerPageModif(); }
    });
    $("btn-annuler-ajout").addEventListener("click", () => {
      etat.modifAjouts.pop();
      dessinerPageModif();
    });

    $("btn-sauver-modif").addEventListener("click", async () => {
      const statut = $("modif-statut");
      if (!etat.modifBytes || !window.PDFLib) return;
      try {
        afficherStatut(statut, "Enregistrement du PDF modifié…", "");
        const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
        const pdfDoc = await PDFDocument.load(etat.modifBytes);
        const cachePolices = {};
        const obtenirPolice = async (cle) => {
          const nom = StandardFonts[cle] ? cle : "Helvetica";
          if (!cachePolices[nom]) cachePolices[nom] = await pdfDoc.embedFont(StandardFonts[nom]);
          return cachePolices[nom];
        };
        const pages = pdfDoc.getPages();

        for (const a of etat.modifAjouts) {
          const p = pages[a.page - 1];
          if (!p) continue;
          const { width, height } = p.getSize();
          if (a.type === "rect_blanc") {
            const x = a.xRatio * width;
            const w = a.wRatio * width;
            const h = a.hRatio * height;
            const y = height - (a.yRatio + a.hRatio) * height;
            p.drawRectangle({ x, y, width: w, height: h, color: rgb(1, 1, 1) });
          } else if (a.type === "surligner") {
            const x = a.xRatio * width;
            const w = a.wRatio * width;
            const h = a.hRatio * height;
            const y = height - (a.yRatio + a.hRatio) * height;
            p.drawRectangle({ x, y, width: w, height: h, color: rgb(0.98, 0.8, 0.08), opacity: 0.35 });
          } else if (a.type === "remplacer") {
            const x = a.xRatio * width;
            const w = a.wRatio * width;
            const h = a.hRatio * height;
            const y = height - (a.yRatio + a.hRatio) * height;
            p.drawRectangle({ x: x - 2, y: y - 1, width: w + 4, height: h + 3, color: rgb(1, 1, 1) });
            if (a.texte) {
              const c = (COULEURS_TXT[a.couleur] || COULEURS_TXT.noir).rgb;
              const fnt = await obtenirPolice(a.police);
              p.drawText(a.texte, { x, y: y + h * 0.2, size: a.taille, font: fnt, color: rgb(c[0], c[1], c[2]) });
            }
          } else if (a.type === "texte") {
            const c = (COULEURS_TXT[a.couleur] || COULEURS_TXT.noir).rgb;
            const fnt = await obtenirPolice(a.police);
            p.drawText(a.texte, { x: a.xRatio * width, y: height * (1 - a.yRatio), size: a.taille, font: fnt, color: rgb(c[0], c[1], c[2]) });
          } else if (a.type === "signature" && a.dataUrl) {
            const pngBytes = await fetch(a.dataUrl).then((res) => res.arrayBuffer());
            const img = await pdfDoc.embedPng(pngBytes);
            const w = width * 0.24;
            const h = (w * img.height) / img.width;
            p.drawImage(img, { x: a.xRatio * width - w / 2, y: height * (1 - a.yRatio) - h / 2, width: w, height: h });
          }
        }
        const out = await pdfDoc.save();
        const blob = new Blob([out], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        const lien = document.createElement("a");
        lien.href = url;
        lien.download = assurerExtPdf(etat.modifNom);
        lien.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        afficherStatut(statut, "PDF enregistré : " + assurerExtPdf(etat.modifNom), "ok");
      } catch (err) {
        afficherStatut(statut, "Erreur lors de l'enregistrement : " + (err && err.message ? err.message : "erreur inconnue"), "erreur");
      }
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
      const accesCoffre = estFondateurCoffre(user.email);
      $("onglet-coffre").hidden = !accesCoffre;
      if (!accesCoffre) $("panneau-coffre").hidden = true;
    } else {
      blocOutils.hidden = true;
      blocConnexion.hidden = false;
      btnDeco.hidden = true;
      $("onglet-coffre").hidden = true;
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

  // ----- Coffre-fort privé (strictement tjeck@alloreception.ca, verrouillé par RLS Supabase) -----
  async function chargerCoffre() {
    if (!sb) return;
    const statut = $("coffre-statut");
    const ul = $("coffre-liste");
    afficherStatut(statut, "Chargement du coffre-fort privé…", "");
    const { data, error } = await sb
      .from("coffre_documents")
      .select("id, nom_fichier, categorie, chemin_stockage, taille_octets, cree_le")
      .order("cree_le", { ascending: false });
    if (error) {
      afficherStatut(statut, "Coffre-fort non activé ou accès refusé.", "erreur");
      return;
    }
    ul.textContent = "";
    if (!data || !data.length) {
      afficherStatut(statut, "Votre coffre-fort privé est vide. Déposez votre premier document ci-dessus.", "");
      return;
    }
    afficherStatut(statut, data.length + " document(s) archivé(s) à Montréal (accès exclusif tjeck@alloreception.ca).", "ok");
    data.forEach((doc) => {
      const li = document.createElement("li");
      li.className = "pdf-item";
      const gauche = document.createElement("div");
      const titre = document.createElement("strong");
      titre.textContent = doc.nom_fichier + " ";
      const meta = document.createElement("span");
      meta.className = "pdf-item-meta";
      meta.textContent = "[" + doc.categorie + "] · " + formaterTaille(doc.taille_octets || 0) + " · " + new Date(doc.cree_le).toLocaleDateString("fr-CA");
      gauche.append(titre, meta);

      const btns = document.createElement("div");
      btns.className = "pdf-item-btns";
      const bDl = document.createElement("button");
      bDl.type = "button";
      bDl.textContent = "Télécharger";
      bDl.onclick = async () => {
        const { data: blob, error: errDl } = await sb.storage.from("coffre-fondateur").download(doc.chemin_stockage);
        if (errDl || !blob) {
          afficherStatut(statut, "Impossible de télécharger ce document.", "erreur");
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = doc.nom_fichier;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      };
      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.textContent = "Supprimer";
      bSup.onclick = async () => {
        if (!window.confirm("Supprimer définitivement « " + doc.nom_fichier + " » du coffre-fort ?")) return;
        await sb.storage.from("coffre-fondateur").remove([doc.chemin_stockage]);
        await sb.from("coffre_documents").delete().eq("id", doc.id);
        chargerCoffre();
      };
      btns.append(bDl, bSup);
      li.append(gauche, btns);
      ul.appendChild(li);
    });
  }

  $("btn-coffre-deposer").addEventListener("click", async () => {
    if (!sb) return;
    const inp = $("coffre-fichier");
    const f = inp.files && inp.files[0];
    const statut = $("coffre-statut");
    if (!f) {
      afficherStatut(statut, "Choisissez d'abord un fichier à archiver.", "erreur");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      afficherStatut(statut, "Taille maximale : 20 Mo par fichier.", "erreur");
      return;
    }
    const cat = $("coffre-categorie").value || "autres";
    const nomSafe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    const chemin = cat + "/" + Date.now() + "-" + nomSafe;
    afficherStatut(statut, "Archivage sécurisé en cours…", "");
    const { error: errUp } = await sb.storage.from("coffre-fondateur").upload(chemin, f, { upsert: false });
    if (errUp) {
      afficherStatut(statut, "Échec de l'archivage : " + errUp.message, "erreur");
      return;
    }
    const { error: errDb } = await sb.from("coffre_documents").insert({
      nom_fichier: f.name.slice(0, 180),
      categorie: cat,
      chemin_stockage: chemin,
      taille_octets: f.size,
      type_mime: f.type || "application/octet-stream",
    });
    if (errDb) {
      await sb.storage.from("coffre-fondateur").remove([chemin]);
      afficherStatut(statut, "Échec de l'enregistrement en base.", "erreur");
      return;
    }
    inp.value = "";
    chargerCoffre();
  });

  $("btn-coffre-actualiser").addEventListener("click", chargerCoffre);

  // ----- Onglet Organiser / Extraire / Pivoter / Filigrane / PDF→PNG / PDF→Texte -----
  let orgBytes = null;
  let orgNom = "document-modifie.pdf";
  let orgTotal = 0;

  function parserPlagesPages(texte, total) {
    const t = String(texte || "").trim();
    if (!t) return Array.from({ length: total }, (_, i) => i);
    const indices = [];
    for (const part of t.split(/[,;]+/)) {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) continue;
      const a = Math.max(1, Math.min(total, Number(m[1])));
      const b = m[2] ? Math.max(1, Math.min(total, Number(m[2]))) : a;
      const debut = Math.min(a, b);
      const fin = Math.max(a, b);
      for (let p = debut; p <= fin; p++) {
        if (!indices.includes(p - 1)) indices.push(p - 1);
      }
    }
    return indices;
  }

  async function chargerPdfOrg(files) {
    const f = files && files[0];
    if (!f) return;
    const statut = $("org-statut");
    try {
      if (!window.PDFLib) throw new Error("Module PDF indisponible.");
      const buf = await f.arrayBuffer();
      orgBytes = new Uint8Array(buf.slice(0));
      orgNom = nomSansExt(f.name) + "-modifie.pdf";
      const doc = await window.PDFLib.PDFDocument.load(orgBytes);
      orgTotal = doc.getPageCount();
      $("org-atelier").hidden = false;
      $("org-texte-sortie").hidden = true;
      afficherStatut(statut, f.name + " chargé (" + orgTotal + " page" + (orgTotal > 1 ? "s" : "") + "). Choisissez vos options ci-dessus.", "ok");
    } catch (err) {
      afficherStatut(statut, "Impossible d'ouvrir ce PDF : " + (err && err.message ? err.message : "erreur inconnue"), "erreur");
    }
  }

  $("champ-pdf-org").addEventListener("change", (e) => { chargerPdfOrg(e.target.files); e.target.value = ""; });
  brancherZoneDepot($("zone-depot-org"), chargerPdfOrg);

  $("org-filigrane-angle").addEventListener("change", () => {
    $("wrap-angle-libre").hidden = $("org-filigrane-angle").value !== "libre";
  });

  function dessinerFiligranePage(p, width, height, font, rgb, degrees, opts) {
    const { texte, style, nb, angle, couleur, opacite, tailleMode } = opts;
    const PALETTE = {
      gris: rgb(0.45, 0.48, 0.54),
      rouge: rgb(0.76, 0.14, 0.14),
      bleu: rgb(0.08, 0.18, 0.42),
      or: rgb(0.78, 0.58, 0.06),
      noir: rgb(0.08, 0.09, 0.12),
    };
    const col = PALETTE[couleur] || PALETTE.gris;
    const poser = (x, y, size, ang) => {
      p.drawText(texte, { x, y, size, font, color: col, opacity: opacite, rotate: degrees(ang) });
    };

    if (style === "unique_centre") {
      const size = tailleMode === "auto" ? Math.max(24, Math.min(54, width / Math.max(9, texte.length * 0.65))) : Number(tailleMode);
      const tw = font.widthOfTextAtSize(texte, size);
      const rad = (angle * Math.PI) / 180;
      poser(width / 2 - (tw / 2) * Math.cos(rad), height / 2 - (tw / 2) * Math.sin(rad), size, angle);
      return;
    }

    if (style === "bandeau_haut" || style === "bandeau_bas") {
      const size = tailleMode === "auto" ? 14 : Number(tailleMode);
      const tw = font.widthOfTextAtSize(texte, size);
      const y = style === "bandeau_haut" ? height - 28 : 22;
      poser(Math.max(24, (width - tw) / 2), y, size, 0);
      return;
    }

    if (style === "cadre") {
      const size = tailleMode === "auto" ? 14 : Number(tailleMode);
      const pts = [
        [width * 0.12, height * 0.85],
        [width * 0.62, height * 0.85],
        [width * 0.36, height * 0.48],
        [width * 0.12, height * 0.15],
        [width * 0.62, height * 0.15],
      ];
      pts.forEach(([x, y]) => poser(x, y, size, angle));
      return;
    }

    // Modes répétés (mosaïque toute la page, centre seulement, haut ou bas de page)
    const total = Math.max(1, Math.min(200, Number(nb) || 15));
    let xMin = width * 0.04;
    let xMax = width * 0.96;
    let yMin = height * 0.04;
    let yMax = height * 0.96;
    if (style === "zone_centre") {
      xMin = width * 0.16; xMax = width * 0.84;
      yMin = height * 0.25; yMax = height * 0.75;
    } else if (style === "zone_haut") {
      yMin = height * 0.58; yMax = height * 0.94;
    } else if (style === "zone_bas") {
      yMin = height * 0.06; yMax = height * 0.42;
    }

    const zoneW = Math.max(40, xMax - xMin);
    const zoneH = Math.max(40, yMax - yMin);
    const ratio = zoneW / zoneH;
    const cols = Math.max(1, Math.round(Math.sqrt(total * ratio)));
    const rows = Math.max(1, Math.ceil(total / cols));
    const pasX = zoneW / cols;
    const pasY = zoneH / rows;
    const sizeAuto = Math.max(8, Math.min(22, Math.floor(Math.min(pasX / Math.max(4, texte.length * 0.55), pasY * 0.42))));
    const size = tailleMode === "auto" ? sizeAuto : Number(tailleMode);

    let dessines = 0;
    for (let r = 0; r < rows && dessines < total; r++) {
      for (let c = 0; c < cols && dessines < total; c++) {
        const decal = (r % 2) * (pasX * 0.25);
        const x = xMin + c * pasX + pasX * 0.15 + decal;
        const y = yMin + r * pasY + pasY * 0.35;
        poser(Math.min(xMax - 12, x), y, size, angle);
        dessines++;
      }
    }
  }

  $("btn-org-pdf").addEventListener("click", async () => {
    const statut = $("org-statut");
    if (!orgBytes || !window.PDFLib) return;
    try {
      const { PDFDocument, StandardFonts, rgb, degrees } = window.PDFLib;
      const src = await PDFDocument.load(orgBytes);
      const indices = parserPlagesPages($("org-pages").value, src.getPageCount());
      if (!indices.length) {
        afficherStatut(statut, "Aucune page valide sélectionnée (ex. : 1-3, 5).", "erreur");
        return;
      }
      afficherStatut(statut, "Traitement du PDF sur votre appareil…", "");
      const dest = await PDFDocument.create();
      const pages = await dest.copyPages(src, indices);
      const rot = Number($("org-rotation").value) || 0;
      const filigrane = $("org-filigrane").value.trim();
      const numeroter = $("org-numeros").value === "oui";
      const clePoliceFil = $("org-filigrane-police").value || "HelveticaBold";
      const stdPoliceFil = StandardFonts[clePoliceFil] || StandardFonts.HelveticaBold;
      const font = (filigrane || numeroter) ? await dest.embedFont(stdPoliceFil) : null;
      const angleSel = $("org-filigrane-angle").value;
      const angleVal = angleSel === "libre"
        ? Math.max(-180, Math.min(180, Number($("org-filigrane-angle-libre").value) || 0))
        : Number(angleSel) || 0;
      const filOpts = {
        texte: filigrane,
        style: $("org-filigrane-style").value || "mosaique",
        nb: Math.max(1, Math.min(200, Number($("org-filigrane-nb").value) || 15)),
        angle: angleVal,
        couleur: $("org-filigrane-couleur").value || "gris",
        opacite: Math.max(0.05, Math.min(0.8, Number($("org-filigrane-opacite").value) || 0.18)),
        tailleMode: $("org-filigrane-taille").value || "auto",
      };

      pages.forEach((p, idx) => {
        if (rot) p.setRotation(degrees((p.getRotation().angle + rot) % 360));
        const { width, height } = p.getSize();
        if (filigrane && font) {
          dessinerFiligranePage(p, width, height, font, rgb, degrees, filOpts);
        }
        if (numeroter && font) {
          const etiquette = (idx + 1) + " / " + pages.length;
          p.drawText(etiquette, { x: width / 2 - 14, y: 18, size: 10, font, color: rgb(0.35, 0.4, 0.48) });
        }
        dest.addPage(p);
      });

      const out = await dest.save();
      const blob = new Blob([out], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = assurerExtPdf(orgNom);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      afficherStatut(statut, "PDF généré (" + pages.length + " page(s)) : " + assurerExtPdf(orgNom), "ok");
    } catch (err) {
      afficherStatut(statut, "Erreur : " + (err && err.message ? err.message : "impossible de traiter ce PDF"), "erreur");
    }
  });

  $("btn-org-png").addEventListener("click", async () => {
    const statut = $("org-statut");
    if (!orgBytes || !window.pdfjsLib) return;
    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
      const pdf = await window.pdfjsLib.getDocument({ data: orgBytes.slice(0) }).promise;
      const indices = parserPlagesPages($("org-pages").value, pdf.numPages);
      afficherStatut(statut, "Export de " + indices.length + " page(s) en images PNG…", "");
      for (const idx of indices) {
        const page = await pdf.getPage(idx + 1);
        const vp = page.getViewport({ scale: 2 });
        const c = document.createElement("canvas");
        c.width = vp.width;
        c.height = vp.height;
        await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
        const a = document.createElement("a");
        a.href = c.toDataURL("image/png");
        a.download = nomSansExt(orgNom) + "-page-" + (idx + 1) + ".png";
        a.click();
      }
      afficherStatut(statut, indices.length + " image(s) PNG téléchargée(s).", "ok");
    } catch (err) {
      afficherStatut(statut, "Erreur export PNG : " + (err && err.message ? err.message : "erreur inconnue"), "erreur");
    }
  });

  $("btn-org-texte").addEventListener("click", async () => {
    const statut = $("org-statut");
    if (!orgBytes || !window.pdfjsLib) return;
    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
      const pdf = await window.pdfjsLib.getDocument({ data: orgBytes.slice(0) }).promise;
      const indices = parserPlagesPages($("org-pages").value, pdf.numPages);
      afficherStatut(statut, "Extraction du texte en cours…", "");
      const morceaux = [];
      for (const idx of indices) {
        const page = await pdf.getPage(idx + 1);
        const contenu = await page.getTextContent();
        morceaux.push("=== Page " + (idx + 1) + " ===\n" + contenu.items.map((it) => it.str).join(" "));
      }
      const txt = morceaux.join("\n\n");
      const zone = $("org-texte-sortie");
      zone.value = txt;
      zone.hidden = false;
      const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nomSansExt(orgNom) + ".txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      afficherStatut(statut, "Texte extrait et téléchargé en .txt.", "ok");
    } catch (err) {
      afficherStatut(statut, "Erreur extraction texte : " + (err && err.message ? err.message : "erreur inconnue"), "erreur");
    }
  });

  brancherInterface();
  verifierAcces();
})();
