// Suite PME Allo Réception : CRM, Devis/Factures Canada, Agenda RDV, Signatures à distance, Tickets SAV.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.ALLO_CONFIG || {};
  const sb = window.supabase && cfg.supabaseUrl && cfg.supabaseCleAnon
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon)
    : null;

  const etat = {
    entreprise: null,
    clients: [],
    factures: [],
    rdvs: [],
    signatures: [],
    tickets: [],
  };

  function statutMsg(txt, type) {
    const el = $("pme-statut");
    el.textContent = txt || "";
    el.hidden = !txt;
    el.className = "pme-statut" + (type ? " " + type : "");
  }

  function argent(cents) {
    return (Number(cents || 0) / 100).toFixed(2).replace(".", ",") + " $";
  }

  function echapperHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function tauxTaxes(prov) {
    if (prov === "QC") return { taux: 0.14975, libelle: "TPS 5 % + TVQ 9,975 %" };
    if (prov === "ON") return { taux: 0.13, libelle: "TVH 13 % (Ontario)" };
    return { taux: 0.05, libelle: "TPS 5 % (Canada)" };
  }

  function majKpis() {
    $("kpi-clients").textContent = String(etat.clients.length);
    const totalCents = etat.factures.filter((f) => f.statut !== "annule").reduce((s, f) => s + (f.total_cents || 0), 0);
    $("kpi-factures").textContent = argent(totalCents);
    const maintenant = Date.now();
    const rdvAVenir = etat.rdvs.filter((r) => r.statut === "confirme" && new Date(r.debut_le).getTime() >= maintenant - 3600000).length;
    $("kpi-rdv").textContent = String(rdvAVenir);
    const ouverts = etat.tickets.filter((t) => t.statut === "nouveau" || t.statut === "en_cours").length;
    $("kpi-tickets").textContent = String(ouverts);

    // Pipeline commercial visuel (façon Leadora)
    const tot = Math.max(1, etat.clients.length);
    const nProsp = etat.clients.filter((c) => c.statut === "prospect").length;
    const nDevis = etat.clients.filter((c) => c.statut === "devis").length;
    const nCli = etat.clients.filter((c) => c.statut === "client").length;
    if ($("pipe-prospect")) $("pipe-prospect").textContent = String(nProsp);
    if ($("pipe-devis")) $("pipe-devis").textContent = String(nDevis);
    if ($("pipe-client")) $("pipe-client").textContent = String(nCli);
    if ($("pipe-taux")) $("pipe-taux").textContent = (etat.clients.length ? Math.round((nCli / etat.clients.length) * 100) : 0) + " %";
    if ($("bar-prospect")) $("bar-prospect").style.width = Math.round((nProsp / tot) * 100) + "%";
    if ($("bar-devis")) $("bar-devis").style.width = Math.round((nDevis / tot) * 100) + "%";
    if ($("bar-client")) $("bar-client").style.width = Math.round((nCli / tot) * 100) + "%";
  }

  function activerOnglet(nom) {
    document.querySelectorAll(".pme-onglet").forEach((b) => {
      b.classList.toggle("actif", b.dataset.onglet === nom);
    });
    ["crm", "factures", "agenda", "signatures", "tickets"].forEach((v) => {
      $("vue-" + v).hidden = v !== nom;
    });
  }

  // ----- 1. CRM CLIENTS -----
  function dessinerCrm() {
    const cont = $("liste-crm");
    const q = ($("crm-recherche").value || "").trim().toLowerCase();
    const st = $("crm-filtre-statut").value || "";
    const filtres = etat.clients.filter((c) => {
      if (st && c.statut !== st) return false;
      if (!q) return true;
      return [c.nom, c.telephone, c.courriel, c.notes].join(" ").toLowerCase().includes(q);
    });
    cont.textContent = "";
    if (!filtres.length) {
      cont.innerHTML = '<div class="pme-vide">Aucun client dans le CRM. Ajoutez-en un ou cliquez sur « Importer depuis mes appels ».</div>';
      return;
    }
    filtres.forEach((c) => {
      const item = document.createElement("div");
      item.className = "pme-item";
      const corps = document.createElement("div");
      corps.className = "pme-item-corps";
      const t = document.createElement("strong");
      t.textContent = c.nom;
      const b = document.createElement("span");
      b.className = "pme-badge" + (c.statut === "client" ? " ok" : "");
      b.textContent = c.statut;
      t.appendChild(b);
      const m = document.createElement("div");
      m.className = "pme-meta";
      m.textContent = [c.telephone, c.courriel, c.source === "appel" ? "Importé d'un appel" : ""].filter(Boolean).join(" · ");
      corps.append(t, m);
      if (c.notes) {
        const n = document.createElement("div");
        n.className = "pme-meta";
        n.textContent = c.notes;
        corps.appendChild(n);
      }
      const btns = document.createElement("div");
      btns.className = "pme-btns";
      const bFac = document.createElement("button");
      bFac.type = "button";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bFac, "pdf", "Devis/Facture", "B");
      else bFac.textContent = "Devis/Facture";
      bFac.onclick = () => {
        $("fac-client-nom").value = c.nom;
        $("fac-client-courriel").value = c.courriel || "";
        activerOnglet("factures");
      };
      const bRdv = document.createElement("button");
      bRdv.type = "button";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bRdv, "agenda", "RDV", "B");
      else bRdv.textContent = "RDV";
      bRdv.onclick = () => {
        $("rdv-client").value = c.nom;
        $("rdv-tel").value = c.telephone || "";
        activerOnglet("agenda");
      };
      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.className = "allo-btn-danger";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bSup, "supprimer", "Supprimer ce client", "A");
      else bSup.textContent = "Supprimer";
      bSup.onclick = async () => {
        if (!window.confirm("Supprimer définitivement le client « " + c.nom + " » ?")) return;
        await sb.from("pme_clients").delete().eq("id", c.id);
        etat.clients = etat.clients.filter((x) => x.id !== c.id);
        majKpis(); dessinerCrm();
      };
      btns.append(bFac, bRdv, bSup);
      item.append(corps, btns);
      cont.appendChild(item);
    });
  }

  async function importerAppelsDansCrm() {
    statutMsg("Importation de vos appelants récents dans le CRM…", "");
    const { data: appels, error } = await sb
      .from("appels")
      .select("nom_appelant, telephone_appelant, resume, cree_le")
      .eq("entreprise_id", etat.entreprise.id)
      .order("cree_le", { ascending: false })
      .limit(50);
    if (error) { statutMsg("Impossible de lire vos appels.", "erreur"); return; }
    const existants = new Set(etat.clients.map((c) => (c.telephone || c.nom).toLowerCase().trim()));
    let ajoutes = 0;
    for (const a of appels || []) {
      const tel = String(a.telephone_appelant || "").trim();
      const nom = String(a.nom_appelant || "").trim();
      const nomVal = nom && !/non précisé|inconnu/i.test(nom) ? nom : (tel ? "Appelant " + tel : "");
      if (!nomVal) continue;
      const cle = (tel || nomVal).toLowerCase();
      if (existants.has(cle)) continue;
      existants.add(cle);
      const { data: ins } = await sb.from("pme_clients").insert({
        entreprise_id: etat.entreprise.id,
        nom: nomVal.slice(0, 150),
        telephone: tel.slice(0, 40),
        statut: "prospect",
        source: "appel",
        notes: String(a.resume || "").slice(0, 400),
      }).select().single();
      if (ins) { etat.clients.unshift(ins); ajoutes++; }
    }
    majKpis(); dessinerCrm();
    statutMsg(ajoutes ? ajoutes + " nouveau(x) client(s) importé(s) depuis vos appels !" : "Tous vos appelants récents sont déjà dans votre CRM.", "ok");
  }

  // ----- 2. DEVIS & FACTURES -----
  function imprimerFacturePdf(f) {
    const t = tauxTaxes(f.province);
    const lignes = Array.isArray(f.lignes) ? f.lignes : [];
    const html = `<!DOCTYPE html><html lang="fr-CA"><head><meta charset="UTF-8"><title>${echapperHtml(f.numero)}</title>
      <style>body{font-family:Calibri,Arial,sans-serif;color:#0F172A;margin:36px;font-size:13.5px}
      .tete{display:flex;justify-content:space-between;border-bottom:3px solid #F5C542;padding-bottom:14px;margin-bottom:22px}
      h1{margin:0;font-size:22px;color:#070B1A}table{width:100%;border-collapse:collapse;margin:18px 0}
      th,td{border-bottom:1px solid #CBD5E1;padding:9px 8px;text-align:left}th{background:#F8FAFC}
      .totaux{margin-left:auto;width:280px;margin-top:14px}.totaux div{display:flex;justify-content:space-between;padding:4px 0}
      .totaux .grand{font-size:16px;font-weight:700;border-top:2px solid #070B1A;padding-top:8px;margin-top:4px}</style></head>
      <body><div class="tete"><div><h1>${echapperHtml(etat.entreprise.nom)}</h1><div>${f.type === "devis" ? "DEVIS" : "FACTURE"} N° ${echapperHtml(f.numero)}</div></div>
      <div style="text-align:right"><strong>Client : ${echapperHtml(f.client_nom)}</strong><div>${echapperHtml(f.client_courriel || "")}</div><div>Date : ${new Date(f.cree_le).toLocaleDateString("fr-CA")}</div></div></div>
      <table><thead><tr><th>Description</th><th>Qté</th><th>Prix unit.</th><th>Montant</th></tr></thead><tbody>
      ${lignes.map((l) => `<tr><td>${echapperHtml(l.desc)}</td><td>${l.qte}</td><td>${argent(l.prix_cents)}</td><td>${argent(l.qte * l.prix_cents)}</td></tr>`).join("")}
      </tbody></table>
      <div class="totaux"><div><span>Sous-total</span><span>${argent(f.sous_total_cents)}</span></div>
      <div><span>${echapperHtml(t.libelle)}</span><span>${argent(f.taxes_cents)}</span></div>
      <div class="grand"><span>TOTAL</span><span>${argent(f.total_cents)}</span></div></div>
      <p style="margin-top:32px;font-size:11px;color:#64748B">Généré par Allo Gestion — Allo Réception (alloreception.ca).</p></body></html>`;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.open(); w.document.write(html); w.document.close();
    setTimeout(() => { w.focus(); w.print(); }, 250);
  }

  function dessinerFactures() {
    const cont = $("liste-factures");
    cont.textContent = "";
    if (!etat.factures.length) {
      cont.innerHTML = '<div class="pme-vide">Aucun devis ou facture pour le moment.</div>';
      return;
    }
    etat.factures.forEach((f) => {
      const item = document.createElement("div");
      item.className = "pme-item";
      const corps = document.createElement("div");
      corps.className = "pme-item-corps";
      const t = document.createElement("strong");
      t.textContent = (f.type === "devis" ? "Devis " : "Facture ") + f.numero + " — " + f.client_nom + " (" + argent(f.total_cents) + ")";
      const b = document.createElement("span");
      b.className = "pme-badge" + (f.statut === "paye" || f.statut === "accepte" ? " ok" : "");
      b.textContent = f.statut;
      t.appendChild(b);
      const m = document.createElement("div");
      m.className = "pme-meta";
      m.textContent = "Sous-total : " + argent(f.sous_total_cents) + " + Taxes (" + f.province + ") : " + argent(f.taxes_cents) + " · " + new Date(f.cree_le).toLocaleDateString("fr-CA");
      corps.append(t, m);

      const btns = document.createElement("div");
      btns.className = "pme-btns";
      const sel = document.createElement("select");
      ["brouillon", "envoye", "accepte", "paye", "annule"].forEach((s) => {
        const o = document.createElement("option");
        o.value = s; o.textContent = s; o.selected = f.statut === s;
        sel.appendChild(o);
      });
      sel.onchange = async () => {
        f.statut = sel.value;
        await sb.from("pme_factures").update({ statut: f.statut }).eq("id", f.id);
        majKpis(); dessinerFactures();
      };
      const bPdf = document.createElement("button");
      bPdf.type = "button";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bPdf, "imprimer", "Imprimer en PDF", "A");
      else bPdf.textContent = "PDF";
      bPdf.onclick = () => imprimerFacturePdf(f);
      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.className = "allo-btn-danger";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bSup, "supprimer", "Supprimer cette facture", "A");
      else bSup.textContent = "Supprimer";
      bSup.onclick = async () => {
        if (!window.confirm("Supprimer définitivement ce devis ou cette facture ?")) return;
        await sb.from("pme_factures").delete().eq("id", f.id);
        etat.factures = etat.factures.filter((x) => x.id !== f.id);
        majKpis(); dessinerFactures();
      };
      btns.append(sel, bPdf, bSup);
      item.append(corps, btns);
      cont.appendChild(item);
    });
  }

  // ----- 3. AGENDA & RDV -----
  function telechargerIcs(r) {
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const deb = new Date(r.debut_le);
    const fin = new Date(deb.getTime() + (r.duree_min || 30) * 60000);
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "DTSTART:" + fmt(deb), "DTEND:" + fmt(fin), "SUMMARY:" + r.titre + (r.client_nom ? " — " + r.client_nom : ""), "DESCRIPTION:" + (r.notes || ""), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = "rdv-" + r.id.slice(0, 8) + ".ics";
    a.click();
  }

  function dessinerAgenda() {
    const cont = $("liste-agenda");
    cont.textContent = "";
    if (!etat.rdvs.length) {
      cont.innerHTML = '<div class="pme-vide">Aucun rendez-vous planifié.</div>';
      return;
    }
    etat.rdvs.forEach((r) => {
      const item = document.createElement("div");
      item.className = "pme-item";
      const corps = document.createElement("div");
      corps.className = "pme-item-corps";
      const t = document.createElement("strong");
      t.textContent = new Date(r.debut_le).toLocaleString("fr-CA", { dateStyle: "medium", timeStyle: "short" }) + " — " + r.titre;
      const b = document.createElement("span");
      b.className = "pme-badge" + (r.statut === "termine" ? " ok" : "");
      b.textContent = r.statut;
      t.appendChild(b);
      const m = document.createElement("div");
      m.className = "pme-meta";
      m.textContent = [r.client_nom, r.client_tel, (r.duree_min || 30) + " min", r.notes].filter(Boolean).join(" · ");
      corps.append(t, m);

      const btns = document.createElement("div");
      btns.className = "pme-btns";
      const bIcs = document.createElement("button");
      bIcs.type = "button";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bIcs, "telecharger", "Exporter .ics", "B");
      else bIcs.textContent = ".ics";
      bIcs.onclick = () => telechargerIcs(r);
      const bOk = document.createElement("button");
      bOk.type = "button";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bOk, "coche", "Terminé", "B");
      else bOk.textContent = "Terminé";
      bOk.onclick = async () => {
        r.statut = "termine";
        await sb.from("pme_rendez_vous").update({ statut: "termine" }).eq("id", r.id);
        majKpis(); dessinerAgenda();
      };
      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.className = "allo-btn-danger";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bSup, "supprimer", "Supprimer ce rendez-vous", "A");
      else bSup.textContent = "Supprimer";
      bSup.onclick = async () => {
        if (!window.confirm("Supprimer définitivement ce rendez-vous ?")) return;
        await sb.from("pme_rendez_vous").delete().eq("id", r.id);
        etat.rdvs = etat.rdvs.filter((x) => x.id !== r.id);
        majKpis(); dessinerAgenda();
      };
      btns.append(bIcs, bOk, bSup);
      item.append(corps, btns);
      cont.appendChild(item);
    });
  }

  // ----- 4. SIGNATURES À DISTANCE (FAÇON DOCUSIGN) -----
  async function envoyerInvitationSignature(sigId) {
    const { data: ses } = await sb.auth.getSession();
    const jwt = ses && ses.session && ses.session.access_token;
    if (!jwt) { statutMsg("Session expirée.", "erreur"); return false; }
    const urlFn = (cfg.supabaseUrl || "").replace(/\/+$/, "") + "/functions/v1/pme-signer";
    const r = await fetch(urlFn, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + jwt },
      body: JSON.stringify({ action: "inviter", signature_id: sigId }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) {
      statutMsg(d.erreur || "Impossible d'envoyer le courriel.", "erreur");
      return false;
    }
    return true;
  }

  function dessinerSignatures() {
    const cont = $("liste-signatures");
    cont.textContent = "";
    if (!etat.signatures.length) {
      cont.innerHTML = '<div class="pme-vide">Aucune demande de signature créée. Ajoutez un contrat (texte ou PDF) et le client recevra le lien par courriel — dès qu\'il signe, une copie certifiée revient chez vous ET chez lui !</div>';
      return;
    }
    etat.signatures.forEach((s) => {
      const lien = "https://alloreception.ca/signer.html?t=" + encodeURIComponent(s.jeton_public);
      const item = document.createElement("div");
      item.className = "pme-item";
      const corps = document.createElement("div");
      corps.className = "pme-item-corps";
      const t = document.createElement("strong");
      t.textContent = s.titre + " — " + s.signataire_nom;
      const b = document.createElement("span");
      b.className = "pme-badge" + (s.statut === "signe" ? " ok" : "");
      b.textContent = s.statut === "signe" ? "✓ Signé (copie envoyée)" : "En attente";
      t.appendChild(b);
      if (s.pdf_nom) {
        const bp = document.createElement("span");
        bp.className = "pme-badge";
        bp.textContent = "📎 " + s.pdf_nom;
        t.appendChild(bp);
      }
      const m = document.createElement("div");
      m.className = "pme-meta";
      m.textContent = [
        s.signataire_courriel || "",
        s.signe_le
          ? "Signé le " + new Date(s.signe_le).toLocaleString("fr-CA") + (s.preuve_sha256 ? " · Preuve " + s.preuve_sha256.slice(0, 10) + "…" : "")
          : (s.courriel_envoye_le ? "Envoyé par courriel le " + new Date(s.courriel_envoye_le).toLocaleString("fr-CA") : "Lien prêt à envoyer"),
      ].filter(Boolean).join(" · ");
      corps.append(t, m);

      const btns = document.createElement("div");
      btns.className = "pme-btns";
      if (s.statut === "en_attente" && s.signataire_courriel) {
        const bMail = document.createElement("button");
        bMail.type = "button";
        const libMail = s.courriel_envoye_le ? "Renvoyer" : "Envoyer";
        if (window.AlloIcones) window.AlloIcones.definirBouton(bMail, "envoyer", libMail, "B");
        else bMail.textContent = libMail;
        bMail.onclick = async () => {
          bMail.disabled = true;
          if (window.AlloIcones) window.AlloIcones.definirBouton(bMail, "envoyer", "Envoi…", "B");
          else bMail.textContent = "Envoi…";
          const ok = await envoyerInvitationSignature(s.id);
          if (ok) {
            s.courriel_envoye_le = new Date().toISOString();
            statutMsg("Invitation à signer envoyée par courriel à " + s.signataire_courriel + " !", "ok");
            dessinerSignatures();
          } else {
            bMail.disabled = false;
            if (window.AlloIcones) window.AlloIcones.definirBouton(bMail, "envoyer", "Envoyer", "B");
            else bMail.textContent = "Envoyer";
          }
        };
        btns.appendChild(bMail);
      }
      const bCopy = document.createElement("button");
      bCopy.type = "button";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bCopy, "copier", "Copier le lien", "A");
      else bCopy.textContent = "Copier";
      bCopy.onclick = async () => {
        await navigator.clipboard.writeText(lien).catch(() => {});
        statutMsg("Lien de signature copié : " + lien, "ok");
      };
      const bOpen = document.createElement("button");
      bOpen.type = "button";
      const libOpen = s.statut === "signe" ? "PDF signé" : "Ouvrir";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bOpen, s.statut === "signe" ? "pdf" : "lien", libOpen, "B");
      else bOpen.textContent = libOpen;
      bOpen.onclick = () => window.open(lien, "_blank", "noopener");
      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.className = "allo-btn-danger";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bSup, "supprimer", "Supprimer cette signature", "A");
      else bSup.textContent = "Supprimer";
      bSup.onclick = async () => {
        if (!window.confirm("Supprimer définitivement cette demande de signature ?")) return;
        await sb.from("pme_signatures").delete().eq("id", s.id);
        etat.signatures = etat.signatures.filter((x) => x.id !== s.id);
        dessinerSignatures();
      };
      btns.append(bCopy, bOpen, bSup);
      item.append(corps, btns);
      cont.appendChild(item);
    });
  }

  // ----- 5. TICKETS SAV -----
  function dessinerTickets() {
    const cont = $("liste-tickets");
    cont.textContent = "";
    if (!etat.tickets.length) {
      cont.innerHTML = '<div class="pme-vide">Aucun ticket SAV ou urgence en cours.</div>';
      return;
    }
    etat.tickets.forEach((tk) => {
      const item = document.createElement("div");
      item.className = "pme-item";
      const corps = document.createElement("div");
      corps.className = "pme-item-corps";
      const t = document.createElement("strong");
      t.textContent = tk.titre;
      const bP = document.createElement("span");
      bP.className = "pme-badge" + (tk.priorite === "urgente" || tk.priorite === "haute" ? " urgent" : "");
      bP.textContent = tk.priorite;
      const bS = document.createElement("span");
      bS.className = "pme-badge" + (tk.statut === "resolu" || tk.statut === "ferme" ? " ok" : "");
      bS.textContent = tk.statut;
      t.append(bP, bS);
      const m = document.createElement("div");
      m.className = "pme-meta";
      m.textContent = [tk.client_nom, tk.client_tel, tk.assigne_a ? "Assigné : " + tk.assigne_a : "", tk.description].filter(Boolean).join(" · ");
      corps.append(t, m);

      const btns = document.createElement("div");
      btns.className = "pme-btns";
      const sel = document.createElement("select");
      ["nouveau", "en_cours", "resolu", "ferme"].forEach((s) => {
        const o = document.createElement("option");
        o.value = s; o.textContent = s; o.selected = tk.statut === s;
        sel.appendChild(o);
      });
      sel.onchange = async () => {
        tk.statut = sel.value;
        await sb.from("pme_tickets").update({ statut: tk.statut }).eq("id", tk.id);
        majKpis(); dessinerTickets();
      };
      const bSup = document.createElement("button");
      bSup.type = "button";
      bSup.className = "allo-btn-danger";
      if (window.AlloIcones) window.AlloIcones.definirBouton(bSup, "supprimer", "Supprimer ce ticket", "A");
      else bSup.textContent = "Supprimer";
      bSup.onclick = async () => {
        if (!window.confirm("Supprimer définitivement ce ticket ?")) return;
        await sb.from("pme_tickets").delete().eq("id", tk.id);
        etat.tickets = etat.tickets.filter((x) => x.id !== tk.id);
        majKpis(); dessinerTickets();
      };
      btns.append(sel, bSup);
      item.append(corps, btns);
      cont.appendChild(item);
    });
  }

  async function toutCharger() {
    const eid = etat.entreprise.id;
    const [r1, r2, r3, r4, r5] = await Promise.all([
      sb.from("pme_clients").select("*").eq("entreprise_id", eid).order("cree_le", { ascending: false }).limit(200),
      sb.from("pme_factures").select("*").eq("entreprise_id", eid).order("cree_le", { ascending: false }).limit(200),
      sb.from("pme_rendez_vous").select("*").eq("entreprise_id", eid).order("debut_le", { ascending: true }).limit(200),
      sb.from("pme_signatures").select("*").eq("entreprise_id", eid).order("cree_le", { ascending: false }).limit(100),
      sb.from("pme_tickets").select("*").eq("entreprise_id", eid).order("cree_le", { ascending: false }).limit(200),
    ]);
    etat.clients = r1.data || [];
    etat.factures = r2.data || [];
    etat.rdvs = r3.data || [];
    etat.signatures = r4.data || [];
    etat.tickets = r5.data || [];
    majKpis(); dessinerCrm(); dessinerFactures(); dessinerAgenda(); dessinerSignatures(); dessinerTickets();
  }

  function brancherFormulaires() {
    document.querySelectorAll(".pme-onglet").forEach((b) => {
      b.addEventListener("click", () => activerOnglet(b.dataset.onglet));
    });
    $("crm-recherche").addEventListener("input", dessinerCrm);
    $("crm-filtre-statut").addEventListener("change", dessinerCrm);
    document.querySelectorAll(".pme-pipe-etape").forEach((b) => {
      b.addEventListener("click", () => {
        $("crm-filtre-statut").value = b.dataset.pipe || "";
        document.querySelectorAll(".pme-pipe-etape").forEach((x) => x.classList.toggle("actif", x === b));
        dessinerCrm();
      });
    });
    $("btn-crm-importer").addEventListener("click", importerAppelsDansCrm);

    $("form-crm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const { data, error } = await sb.from("pme_clients").insert({
        entreprise_id: etat.entreprise.id,
        nom: $("crm-nom").value.trim(),
        telephone: $("crm-tel").value.trim(),
        courriel: $("crm-courriel").value.trim(),
        statut: $("crm-statut").value,
        notes: $("crm-notes").value.trim(),
      }).select().single();
      if (error) { statutMsg("Erreur CRM : " + error.message, "erreur"); return; }
      etat.clients.unshift(data); e.target.reset(); majKpis(); dessinerCrm();
      statutMsg("Client ajouté au CRM.", "ok");
    });

    $("form-facture").addEventListener("submit", async (e) => {
      e.preventDefault();
      const qte = Math.max(1, Number($("fac-qte").value) || 1);
      const prixCents = Math.round(Math.max(0, Number($("fac-prix").value) || 0) * 100);
      const sous = qte * prixCents;
      const prov = $("fac-province").value || "QC";
      const taxes = Math.round(sous * tauxTaxes(prov).taux);
      const num = ($("fac-type").value === "devis" ? "DEV-" : "FAC-") + new Date().getFullYear() + "-" + String(etat.factures.length + 1).padStart(3, "0");
      const { data, error } = await sb.from("pme_factures").insert({
        entreprise_id: etat.entreprise.id,
        type: $("fac-type").value,
        numero: num,
        client_nom: $("fac-client-nom").value.trim(),
        client_courriel: $("fac-client-courriel").value.trim(),
        province: prov,
        lignes: [{ desc: $("fac-desc").value.trim(), qte, prix_cents: prixCents }],
        sous_total_cents: sous,
        taxes_cents: taxes,
        total_cents: sous + taxes,
      }).select().single();
      if (error) { statutMsg("Erreur facturation : " + error.message, "erreur"); return; }
      etat.factures.unshift(data); e.target.reset(); majKpis(); dessinerFactures();
      statutMsg(num + " créé (" + argent(data.total_cents) + " taxes incluses).", "ok");
    });

    $("form-rdv").addEventListener("submit", async (e) => {
      e.preventDefault();
      const debut = new Date($("rdv-debut").value);
      if (isNaN(debut.getTime())) { statutMsg("Date invalide.", "erreur"); return; }
      const { data, error } = await sb.from("pme_rendez_vous").insert({
        entreprise_id: etat.entreprise.id,
        titre: $("rdv-titre").value.trim(),
        client_nom: $("rdv-client").value.trim(),
        client_tel: $("rdv-tel").value.trim(),
        debut_le: debut.toISOString(),
        duree_min: Number($("rdv-duree").value) || 30,
        notes: $("rdv-notes").value.trim(),
      }).select().single();
      if (error) { statutMsg("Erreur agenda : " + error.message, "erreur"); return; }
      etat.rdvs.push(data);
      etat.rdvs.sort((a, b) => new Date(a.debut_le) - new Date(b.debut_le));
      e.target.reset(); majKpis(); dessinerAgenda();
      statutMsg("Rendez-vous planifié.", "ok");
    });

    $("form-sig").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fichierPdf = $("sig-pdf") && $("sig-pdf").files && $("sig-pdf").files[0];
      const contenuTxt = $("sig-contenu").value.trim();
      if (!contenuTxt && !fichierPdf) {
        statutMsg("Ajoutez un texte de contrat ou joignez un fichier PDF.", "erreur");
        return;
      }
      let pdfNom = "";
      let pdfDataUrl = "";
      if (fichierPdf) {
        if (fichierPdf.size > 3 * 1024 * 1024) {
          statutMsg("Le fichier PDF dépasse 3 Mo. Compressez-le dans Outils PDF avant de l'envoyer.", "erreur");
          return;
        }
        pdfNom = fichierPdf.name.slice(0, 140);
        pdfDataUrl = await new Promise((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result || ""));
          fr.onerror = () => rej(new Error("Lecture PDF impossible"));
          fr.readAsDataURL(fichierPdf);
        });
      }
      const courrielSig = $("sig-courriel").value.trim();
      const envoyerAuto = $("sig-envoyer-auto") && $("sig-envoyer-auto").checked && courrielSig.includes("@");
      const { data, error } = await sb.from("pme_signatures").insert({
        entreprise_id: etat.entreprise.id,
        titre: $("sig-titre").value.trim(),
        signataire_nom: $("sig-nom").value.trim(),
        signataire_courriel: courrielSig,
        expediteur_courriel: etat.courrielUser || "",
        contenu: contenuTxt,
        pdf_nom: pdfNom,
        pdf_data_url: pdfDataUrl,
      }).select().single();
      if (error) { statutMsg("Erreur signature : " + error.message, "erreur"); return; }
      etat.signatures.unshift(data); e.target.reset();
      if ($("sig-envoyer-auto")) $("sig-envoyer-auto").checked = true;
      dessinerSignatures();
      if (envoyerAuto) {
        statutMsg("Document créé — envoi du lien par courriel à " + courrielSig + "…");
        const okMail = await envoyerInvitationSignature(data.id);
        if (okMail) {
          data.courriel_envoye_le = new Date().toISOString();
          dessinerSignatures();
          statutMsg("Invitation DocuSign envoyée à " + courrielSig + " ! Dès qu'il signe, une copie revient chez vous et chez lui.", "ok");
        }
      } else {
        statutMsg("Lien de signature prêt : https://alloreception.ca/signer.html?t=" + data.jeton_public, "ok");
      }
    });

    $("form-ticket").addEventListener("submit", async (e) => {
      e.preventDefault();
      const { data, error } = await sb.from("pme_tickets").insert({
        entreprise_id: etat.entreprise.id,
        titre: $("tic-titre").value.trim(),
        client_nom: $("tic-client").value.trim(),
        client_tel: $("tic-tel").value.trim(),
        priorite: $("tic-priorite").value,
        assigne_a: $("tic-assigne").value.trim(),
        description: $("tic-desc").value.trim(),
      }).select().single();
      if (error) { statutMsg("Erreur ticket : " + error.message, "erreur"); return; }
      etat.tickets.unshift(data); e.target.reset(); majKpis(); dessinerTickets();
      statutMsg("Ticket SAV créé.", "ok");
    });

    $("btn-deconnexion").addEventListener("click", async () => {
      await sb.auth.signOut();
      window.location.href = "connexion.html";
    });
    if ($("btn-guide-pme")) {
      $("btn-guide-pme").addEventListener("click", () => lancerVisiteGuidee(true));
    }
  }

  // ----- VISITE GUIDÉE AVEC FLÈCHE DORÉE (1re ouverture + bouton ❓ Guide) -----
  function lancerVisiteGuidee(forcer) {
    try {
      if (!forcer && localStorage.getItem("allo_pme_guide_vu") === "1") return;
    } catch (_) {}
    const etapes = [
      { sel: '.pme-onglet[data-onglet="crm"]', titre: "1/5 · 👥 CRM Clients", txt: "Centralisez vos clients ici et importez en 1 clic les personnes qui ont appelé votre réceptionniste IA." },
      { sel: '.pme-onglet[data-onglet="factures"]', titre: "2/5 · 🧾 Devis & Factures Canada", txt: "Créez un devis ou une facture avec calcul automatique TPS/TVQ (Québec) ou TVH (Ontario) et téléchargez le PDF en 1 clic." },
      { sel: '.pme-onglet[data-onglet="agenda"]', titre: "3/5 · 📅 Agenda & Rendez-vous", txt: "Planifiez vos rendez-vous clients et exportez-les dans Google Calendar, Outlook ou Apple Calendar (.ics)." },
      { sel: '.pme-onglet[data-onglet="signatures"]', titre: "4/5 · ✍️ Signatures (façon DocuSign)", txt: "Joignez un contrat PDF, envoyez-le par courriel : le client suit la flèche jaune pour signer sur le PDF et les copies certifiées reviennent automatiquement." },
      { sel: '.pme-onglet[data-onglet="tickets"]', titre: "5/5 · 🎫 Tickets SAV & Urgences", txt: "Suivez les urgences et demandes clients par priorité et assignez-les à votre équipe." },
    ];
    let idx = 0;
    document.querySelectorAll(".pme-tour-bulle").forEach((el) => el.remove());
    document.querySelectorAll(".pme-tour-cible").forEach((el) => el.classList.remove("pme-tour-cible"));

    const bulle = document.createElement("div");
    bulle.className = "pme-tour-bulle";
    document.body.appendChild(bulle);

    function fermer() {
      document.querySelectorAll(".pme-tour-cible").forEach((el) => el.classList.remove("pme-tour-cible"));
      bulle.remove();
      try { localStorage.setItem("allo_pme_guide_vu", "1"); } catch (_) {}
    }

    function afficherEtape() {
      document.querySelectorAll(".pme-tour-cible").forEach((el) => el.classList.remove("pme-tour-cible"));
      const et = etapes[idx];
      const cible = document.querySelector(et.sel);
      if (!cible) { fermer(); return; }
      cible.classList.add("pme-tour-cible");
      cible.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const r = cible.getBoundingClientRect();
      const left = Math.max(12, Math.min(window.innerWidth - 332, r.left));
      bulle.style.top = (r.bottom + 12) + "px";
      bulle.style.left = left + "px";
      const flecheX = Math.max(16, Math.min(280, r.left + r.width / 2 - left - 9));

      bulle.innerHTML =
        '<div class="pme-tour-fleche" style="left:' + flecheX + 'px"></div>' +
        '<div class="pme-tour-titre">' + et.titre + "</div>" +
        "<div>" + et.txt + "</div>" +
        '<div class="pme-tour-actions">' +
        '<button type="button" id="tour-passer" class="bouton bouton-contour-clair bouton-petit">Passer</button>' +
        '<button type="button" id="tour-suivant" class="bouton bouton-jaune bouton-petit">' + (idx === etapes.length - 1 ? "✓ C'est parti !" : "Suivant →") + "</button>" +
        "</div>";

      $("tour-passer").onclick = fermer;
      $("tour-suivant").onclick = () => {
        idx++;
        if (idx >= etapes.length) fermer();
        else afficherEtape();
      };
    }

    afficherEtape();
  }

  async function init() {
    if (!sb) { window.location.href = "connexion.html"; return; }
    const { data } = await sb.auth.getSession();
    const user = data && data.session && data.session.user;
    if (!user) { window.location.href = "connexion.html"; return; }
    const estEquipe = !!(user.email && user.email.toLowerCase().endsWith("@alloreception.ca"));
    if (estEquipe) {
      document.querySelectorAll(".lien-equipe").forEach((el) => { el.hidden = false; });
      document.querySelectorAll(".lien-client").forEach((el) => { el.hidden = true; });
    }
    let { data: ent } = await sb.from("entreprises").select("id, nom").eq("user_id", user.id).maybeSingle();
    if (!ent && estEquipe) {
      const rInt = await sb.from("entreprises").select("id, nom").ilike("courriel", "tjeck@alloreception.ca").maybeSingle();
      ent = rInt.data || null;
    }
    if (!ent) {
      $("bloc-attente").textContent = "Aucun espace entreprise associé à ce compte.";
      return;
    }
    etat.courrielUser = (user.email || "").toLowerCase();
    etat.entreprise = ent;
    $("pme-nom-entreprise").textContent = "Allo Gestion — " + ent.nom;
    $("bloc-attente").hidden = true;
    $("bloc-pme").hidden = false;
    $("btn-deconnexion").hidden = false;
    brancherFormulaires();
    await toutCharger();
    setTimeout(() => lancerVisiteGuidee(false), 350);
  }

  init();
})();
