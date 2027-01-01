// ===== Capture des paramètres UTM et du fbclid (attribution publicitaire) =====
// Gardés seulement dans cet onglet (sessionStorage) ; rien n'est envoyé tant que le visiteur
// n'a pas rempli le formulaire. Le fbclid n'est joint à la demande que s'il a accepté les témoins.
(function () {
  try {
    var p = new URLSearchParams(window.location.search);
    var cles = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    var deja = JSON.parse(sessionStorage.getItem("allo_utm") || "{}") || {};
    var nouveaux = {};
    cles.forEach(function (k) {
      var v = (p.get(k) || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 160);
      if (v) nouveaux[k] = v;
    });
    if (Object.keys(nouveaux).length) {
      // Nouvelle campagne : on remplace tout, pour ne pas mélanger deux provenances.
      nouveaux.page_depart = (window.location.pathname || "/").slice(0, 300);
      deja = nouveaux;
    } else if (!deja.page_depart) {
      deja.page_depart = (window.location.pathname || "/").slice(0, 300);
    }
    sessionStorage.setItem("allo_utm", JSON.stringify(deja));

    var fbclid = (p.get("fbclid") || "").trim();
    if (/^[A-Za-z0-9_-]{1,500}$/.test(fbclid)) {
      sessionStorage.setItem("allo_fbclid", JSON.stringify({ v: fbclid, le: new Date().toISOString() }));
    }
  } catch (_) {}
})();

// ===== Menu sur téléphone =====
var boutonMenu = document.querySelector(".menu-bouton");
var menu = document.getElementById("menu");
if (boutonMenu && menu) {
  var svgMenu = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/></svg>';
  var svgFermer = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
  boutonMenu.addEventListener("click", function () {
    var ouvert = menu.classList.toggle("ouvert");
    boutonMenu.setAttribute("aria-expanded", ouvert);
    boutonMenu.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    boutonMenu.innerHTML = ouvert ? svgFermer : svgMenu;
  });
}

// ===== Bascule Mensuel / Annuel (page Forfaits) =====
function choisirPeriode(periode) {
  document.querySelectorAll(".bascule button").forEach(function (b) {
    b.setAttribute("aria-pressed", b.dataset.periode === periode);
  });
  document.querySelectorAll(".montant").forEach(function (el) {
    el.textContent = el.dataset[periode] + " $";
  });
  document.querySelectorAll(".prix-detail").forEach(function (el) {
    el.textContent = el.dataset[periode];
  });
  document.querySelectorAll(".par[data-mensuel]").forEach(function (el) {
    el.textContent = el.dataset[periode];
  });
  // La fenêtre de paiement (paiement.js) s'ouvre sur la même période
  window.periodeChoisie = periode;
}
var boutonsPeriode = document.querySelectorAll(".bascule button");
if (boutonsPeriode.length) {
  boutonsPeriode.forEach(function (b) {
    b.addEventListener("click", function () { choisirPeriode(b.dataset.periode); });
  });
  choisirPeriode("annuel");
}

// ===== Calculateur des appels manqués =====
var calcAppels = document.getElementById("calc-appels");
var calcValeur = document.getElementById("calc-valeur");
function nombre(n) { return Math.round(n).toLocaleString("fr-CA"); }
function calculer() {
  var appels = +calcAppels.value;
  var valeur = +calcValeur.value;
  var perdu = appels * 4.3 * (1 / 3) * valeur;
  document.getElementById("calc-appels-val").textContent = appels;
  document.getElementById("calc-valeur-val").textContent = nombre(valeur) + " $";
  document.getElementById("calc-perdu").textContent = nombre(perdu) + " $";
  var ratio = perdu / 199;   // forfait Pro : 199 $/mois
  document.getElementById("calc-ratio").textContent =
    ratio >= 1.5 ? nombre(ratio) + " fois moins" : "moins que vos pertes";
}
if (calcAppels && calcValeur) {
  calcAppels.addEventListener("input", calculer);
  calcValeur.addEventListener("input", calculer);
  calculer();
}

// ===== Page Contact : afficher le forfait choisi =====
var noms = {
  "demarrage": "Solo (mensuel)", "essentiel": "Essentiel (mensuel)", "pro": "Pro (mensuel)", "premium": "Premium (mensuel)",
  "demarrage-annuel": "Solo (annuel)",
  "essentiel-annuel": "Essentiel (annuel)", "pro-annuel": "Pro (annuel)", "premium-annuel": "Premium (annuel)"
};
var forfait = new URLSearchParams(location.search).get("forfait");
var etiquette = document.getElementById("forfait-choisi");
if (etiquette && noms[forfait]) {
  etiquette.textContent = "Forfait choisi : " + noms[forfait];
  etiquette.hidden = false;
  var courriel = document.getElementById("lien-courriel");
  if (courriel) {
    courriel.href = "mailto:contact@alloreception.ca?subject=" +
      encodeURIComponent("Allo Réception — forfait " + noms[forfait]);
  }
}

// ===== Réglages publics (config.js) =====
var CONFIG = window.ALLO_CONFIG || {};
function regle(nom) {
  var v = CONFIG[nom];
  return v && v !== "A_REMPLACER" ? v : "";
}

// ===== Page Contact : bouton « Réserver un appel » (Cal.com) =====
var carteRdv = document.getElementById("carte-rdv");
if (carteRdv && regle("calLien")) {
  document.getElementById("lien-rdv").href = regle("calLien");
  carteRdv.hidden = false;
}

// ===== Page Contact : formulaire de devis =====
// Envoyé par Web3Forms vers contact@alloreception.ca.
// Sans clé Web3Forms : ouvre le logiciel de courriel du visiteur avec le message prérempli.
var formDevis = document.getElementById("form-devis");
if (formDevis) {
  var champForfait = document.getElementById("champ-forfait");
  if (champForfait && noms[forfait]) champForfait.value = forfait;

  var msgDevis = document.getElementById("devis-message");
  var turnstileContactCle = CONFIG.turnstileCleSite && CONFIG.turnstileCleSite !== "CLÉ_DU_SITE" && CONFIG.turnstileCleSite !== "A_REMPLACER" ? CONFIG.turnstileCleSite : "";
  var turnstileContactZone = document.getElementById("turnstile-contact");
  var turnstileContactWidgetId = null;
  function monterTurnstileContact() {
    if (!turnstileContactCle || !turnstileContactZone || turnstileContactWidgetId !== null) return;
    if (window.turnstile && typeof window.turnstile.render === "function") {
      turnstileContactWidgetId = window.turnstile.render(turnstileContactZone, {
        sitekey: turnstileContactCle,
        theme: "dark",
      });
    } else {
      setTimeout(monterTurnstileContact, 400);
    }
  }
  monterTurnstileContact();

  function afficherDevis(texte, type) {
    msgDevis.textContent = texte;
    msgDevis.className = "message message-" + type;
    msgDevis.hidden = false;
  }

  // Identifiant unique de la demande, choisi dans le navigateur : si la même demande est
  // renvoyée (double clic, nouvel essai après une panne), la base ne l'enregistre qu'une fois.
  function nouvelIdDemande() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var o = new Uint8Array(16);
    crypto.getRandomValues(o);
    o[6] = (o[6] & 0x0f) | 0x40; o[8] = (o[8] & 0x3f) | 0x80;
    var h = Array.prototype.map.call(o, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }

  // Enregistre la demande par la fonction « contact » du serveur.
  // Résultat : "ok", "limite", "refus" (captcha ou champ invalide), "echec" (panne) ou "absent".
  // Les erreurs ne sont jamais avalées : elles sont renvoyées et notées (sans données personnelles).
  function enregistrerDemande(d, nomForfait, id) {
    var cfg = window.ALLO_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseCleAnon || cfg.supabaseCleAnon === "A_REMPLACER") {
      return Promise.resolve({ etat: "absent" });
    }
    var utm = {};
    try { utm = JSON.parse(sessionStorage.getItem("allo_utm") || "{}") || {}; } catch (_) {}
    // fbclid : joint SEULEMENT si le visiteur a accepté les témoins publicitaires (Meta).
    var clic = {};
    if (accordPub()) {
      try { clic = JSON.parse(sessionStorage.getItem("allo_fbclid") || "{}") || {}; } catch (_) {}
    }
    var fbclid = /^[A-Za-z0-9_-]{1,500}$/.test(String(clic.v || "")) ? String(clic.v) : "";
    var texte = function (k, max) { return String(d.get(k) || "").trim().slice(0, max); };
    var jetonTurnstile = (turnstileContactCle && window.turnstile && turnstileContactWidgetId !== null)
      ? (window.turnstile.getResponse(turnstileContactWidgetId) || "")
      : "";
    return fetch(cfg.supabaseUrl + "/functions/v1/contact?forceFunctionRegion=ca-central-1", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": cfg.supabaseCleAnon,
        "Authorization": "Bearer " + cfg.supabaseCleAnon
      },
      body: JSON.stringify({
        id: id,
        nom: texte("nom", 160),
        entreprise: texte("entreprise", 160),
        courriel: texte("courriel", 200),
        telephone: texte("telephone", 40),
        forfait: String(nomForfait || "").slice(0, 80),
        infolettre: Boolean(d.get("consentement_infolettre")),
        message: texte("message", 3000),
        utm_source: String(utm.utm_source || "").slice(0, 120),
        utm_medium: String(utm.utm_medium || "").slice(0, 120),
        utm_campaign: String(utm.utm_campaign || "").slice(0, 160),
        utm_content: String(utm.utm_content || "").slice(0, 160),
        utm_term: String(utm.utm_term || "").slice(0, 160),
        page_depart: String(utm.page_depart || "").slice(0, 300),
        fbclid: fbclid,
        fbclid_le: fbclid && clic.le ? String(clic.le).slice(0, 40) : null,
        turnstile: jetonTurnstile
      })
    }).then(function (r) {
      // 201 = enregistrée ; 409 = déjà enregistrée (même identifiant, renvoi de la même demande)
      if (r.status === 201 || r.status === 409) return { etat: "ok" };
      if (window.turnstile && turnstileContactWidgetId !== null) window.turnstile.reset(turnstileContactWidgetId);
      return r.json().catch(function () { return {}; }).then(function (j) {
        var limite = r.status === 429 || (j && j.message === "trop_de_demandes");
        if (!limite && r.status === 400) {
          console.warn("[Allo] Demande refusée par le serveur (code 400).");
          return { etat: "refus", code: 400, erreur: (j && j.erreur) || "" };
        }
        console.warn("[Allo] Demande non enregistrée dans la base (code " + r.status + (limite ? ", limite atteinte" : "") + ").");
        return { etat: limite ? "limite" : "echec", code: r.status };
      });
    }, function () {
      console.warn("[Allo] Demande non enregistrée dans la base (réseau).");
      return { etat: "echec", code: "reseau" };
    });
  }

  // Avis par courriel au propriétaire (Web3Forms). Résultat : true si le courriel est parti.
  function envoyerCourrielDevis(cle, d, sujet, nomForfait, base) {
    return fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        access_key: cle,
        subject: sujet,
        from_name: "Site Allo Réception",
        replyto: d.get("courriel"),
        nom: d.get("nom"),
        entreprise: d.get("entreprise"),
        courriel: d.get("courriel"),
        telephone: d.get("telephone") || "—",
        forfait: nomForfait,
        infolettre: d.get("consentement_infolettre") ? "Oui (consentement explicite)" : "Non",
        message: d.get("message") || "—",
        enregistrement_base: base.etat === "ok" ? "Oui" : "NON — demande absente de la base (code " + (base.code || base.etat) + ")"
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (rep) {
        if (!rep || !rep.success) { console.warn("[Allo] Courriel de la demande refusé par Web3Forms."); return false; }
        return true;
      }, function () { console.warn("[Allo] Courriel de la demande impossible (réseau)."); return false; });
  }

  var envoiEnCours = false;
  formDevis.addEventListener("submit", function (e) {
    e.preventDefault();
    if (envoiEnCours) return; // double clic : un seul envoi
    if (!formDevis.checkValidity()) {
      formDevis.reportValidity();
      return;
    }
    var d = new FormData(formDevis);
    if (d.get("botcheck")) return; // robot
    // Captcha pas encore réussi : le serveur refuserait la demande, on l'explique tout de suite
    if (turnstileContactCle && !(window.turnstile && turnstileContactWidgetId !== null && window.turnstile.getResponse(turnstileContactWidgetId))) {
      afficherDevis(window.turnstile
        ? "Complétez la vérification anti-robot (case au-dessus du bouton), puis réessayez."
        : "La vérification anti-robot ne s'est pas chargée. Rechargez la page, ou écrivez-nous directement à contact@alloreception.ca.", "erreur");
      return;
    }
    var nomForfait = noms[d.get("forfait")] || d.get("forfait");
    var sujet = "Demande de devis — " + d.get("entreprise") + " (" + nomForfait + ")";
    var corps =
      "Nom : " + d.get("nom") + "\n" +
      "Entreprise : " + d.get("entreprise") + "\n" +
      "Courriel : " + d.get("courriel") + "\n" +
      "Téléphone : " + (d.get("telephone") || "—") + "\n" +
      "Forfait : " + nomForfait + "\n" +
      "Offres par courriel : " + (d.get("consentement_infolettre") ? "Oui" : "Non") + "\n\n" +
      (d.get("message") || "");

    envoiEnCours = true;
    var bouton = formDevis.querySelector("button[type=submit]");
    bouton.disabled = true;
    bouton.textContent = "Envoi en cours…";
    if (!formDevis.dataset.idDemande) formDevis.dataset.idDemande = nouvelIdDemande();
    var cle = regle("web3formsCle");

    enregistrerDemande(d, nomForfait, formDevis.dataset.idDemande)
      .then(function (base) {
        if (base.etat === "limite" || base.etat === "refus") return { base: base, courriel: "non" };
        if (!cle) return { base: base, courriel: "absent" };
        return envoyerCourrielDevis(cle, d, sujet, nomForfait, base)
          .then(function (parti) { return { base: base, courriel: parti ? "ok" : "echec" }; });
      })
      .then(function (res) {
        if (res.base.etat === "limite") {
          afficherDevis("Vous avez déjà envoyé plusieurs demandes. Merci de patienter quelques minutes, ou écrivez-nous à contact@alloreception.ca.", "erreur");
          return;
        }
        if (res.base.etat === "refus") {
          afficherDevis(res.base.erreur || "Votre demande n'a pas été acceptée. Vérifiez les champs, puis réessayez.", "erreur");
          return;
        }
        // Succès seulement si la demande a VRAIMENT été reçue : enregistrée dans la base ou partie par courriel.
        if (res.base.etat === "ok" || res.courriel === "ok") {
          if (typeof window.fbq === "function") window.fbq("track", "Lead", { content_name: nomForfait });
          delete formDevis.dataset.idDemande;
          formDevis.hidden = true;
          afficherDevis("Merci ! Votre demande est bien envoyée. On vous répond en moins de 24 h (jours ouvrables).", "succes");
          return;
        }
        if (res.courriel === "absent") {
          // Ni base ni courriel automatique : on ouvre le logiciel de courriel du visiteur.
          location.href = "mailto:contact@alloreception.ca?subject=" +
            encodeURIComponent(sujet) + "&body=" + encodeURIComponent(corps);
          afficherDevis("Votre logiciel de courriel devrait s'ouvrir avec votre demande. S'il ne s'ouvre pas, écrivez-nous directement à contact@alloreception.ca.", "info");
          return;
        }
        afficherDevis("Oups, votre demande n'a pas pu être envoyée. Réessayez dans un instant, ou écrivez-nous directement à contact@alloreception.ca.", "erreur");
      })
      .catch(function () {
        afficherDevis("Oups, votre demande n'a pas pu être envoyée. Réessayez dans un instant, ou écrivez-nous directement à contact@alloreception.ca.", "erreur");
      })
      .finally(function () {
        envoiEnCours = false;
        bouton.disabled = false;
        bouton.textContent = "Envoyer ma demande";
      });
  });
}

// ===== Témoins (cookies) : consentement des visiteurs, deux choix séparés =====
// Choix gardé dans le navigateur : {"stats": true|false, "pub": true|false}
//   stats = GoatCounter (statistiques de visite) ; pub = pixel Meta (et Google Ads s'il est configuré).
// L'ancien choix unique ("allo-temoins") n'informait pas du pixel Meta : il n'est plus pris en compte,
// la bannière est donc montrée à nouveau aux visiteurs qui avaient répondu avant.
var CLE_TEMOINS = "allo-temoins-v2";
function lireConsentement() {
  try {
    var c = JSON.parse(localStorage.getItem(CLE_TEMOINS) || "null");
    return c && typeof c === "object" ? { stats: c.stats === true, pub: c.pub === true } : null;
  } catch (e) { return null; }
}
function garderConsentement(c) { try { localStorage.setItem(CLE_TEMOINS, JSON.stringify(c)); } catch (e) {} }
function accordPub() { var c = lireConsentement(); return !!(c && c.pub); }

// GoatCounter : lancé SEULEMENT si le visiteur a coché « Statistiques ».
function chargerStatistiques() {
  var code = regle("goatcounterCode");
  if (code && !document.getElementById("goatcounter")) {
    var s = document.createElement("script");
    s.id = "goatcounter";
    s.async = true;
    s.src = "https://gc.zgo.at/count.js";
    s.dataset.goatcounter = "https://" + code + ".goatcounter.com/count";
    document.head.appendChild(s);
  }
}

// Pixel Meta (et Google Ads s'il est configuré) : lancés SEULEMENT si le visiteur a coché « Publicité ».
function chargerPublicite() {
  var pixel = regle("metaPixelId");
  if (pixel && !document.getElementById("allo-meta-pixel")) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.id = "allo-meta-pixel"; t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", pixel);
    window.fbq("track", "PageView");
  }
  var gads = regle("googleAdsId");
  if (gads && !document.getElementById("allo-gads")) {
    var sg = document.createElement("script");
    sg.id = "allo-gads";
    sg.async = true;
    sg.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gads);
    document.head.appendChild(sg);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", gads);
  }
}

function appliquerConsentement(c) {
  if (c && c.stats) chargerStatistiques();
  if (c && c.pub) chargerPublicite();
}

var bandeau = document.getElementById("temoins");
if (bandeau) {
  var caseStats = bandeau.querySelector('[data-temoin="stats"]');
  var casePub = bandeau.querySelector('[data-temoin="pub"]');
  var avant = lireConsentement();
  appliquerConsentement(avant);
  if (!avant) bandeau.hidden = false;
  // « Choisir » ouvre les deux cases ; le bandeau reste court tant qu'on ne le demande pas.
  var details = document.getElementById("temoins-details");
  var btnChoisir = document.getElementById("temoins-choisir");
  var ouvrirDetails = function () {
    if (!details || !btnChoisir) return;
    details.hidden = false;
    btnChoisir.hidden = true;
    btnChoisir.setAttribute("aria-expanded", "true");
    bandeau.querySelector('[data-choix="selection"]').hidden = false;
  };
  if (btnChoisir) btnChoisir.addEventListener("click", function () { ouvrirDetails(); if (caseStats) caseStats.focus(); });
  var montrerBandeau = function () {
    ouvrirDetails();
    var c = lireConsentement() || { stats: false, pub: false };
    if (caseStats) caseStats.checked = c.stats;
    if (casePub) casePub.checked = c.pub;
    bandeau.hidden = false;
  };
  bandeau.querySelectorAll("[data-choix]").forEach(function (b) {
    b.addEventListener("click", function () {
      var nouveau;
      if (b.dataset.choix === "accepte") nouveau = { stats: true, pub: true };
      else if (b.dataset.choix === "refuse") nouveau = { stats: false, pub: false };
      else nouveau = { stats: !!(caseStats && caseStats.checked), pub: !!(casePub && casePub.checked) };
      var precedent = lireConsentement() || { stats: false, pub: false };
      garderConsentement(nouveau);
      bandeau.hidden = true;
      // Un outil déjà chargé ne peut pas être « déchargé » : on recharge la page pour le retirer.
      if ((precedent.stats && !nouveau.stats) || (precedent.pub && !nouveau.pub)) { location.reload(); return; }
      appliquerConsentement(nouveau);
    });
  });
  document.querySelectorAll(".gerer-temoins").forEach(function (lien) {
    lien.addEventListener("click", function (e) { e.preventDefault(); montrerBandeau(); });
  });
}

// ===== Simulateur vocal instantané (index.html#simulateur-accueil) =====
(function () {
  var btnFr = document.getElementById("sim-ecouter-fr");
  var btnEn = document.getElementById("sim-ecouter-en");
  if (!btnFr && !btnEn) return;
  var DETAILS_FR = {
    garage: "que ce soit pour un changement de pneus, un entretien ou une urgence mécanique",
    salon: "pour réserver votre prochaine coupe, coloration ou soin",
    clinique: "pour prendre rendez-vous ou joindre notre équipe rapidement",
    plomberie: "pour une soumission ou une intervention rapide",
    pme: "pour répondre à vos questions ou planifier un rendez-vous",
    autre: "pour répondre à vos questions, noter votre demande ou planifier un rendez-vous",
  };
  var DETAILS_EN = {
    garage: "whether it is for tires, maintenance, or an urgent repair",
    salon: "to book your next haircut, color, or spa appointment",
    clinique: "to book an appointment or reach our care team",
    plomberie: "for a quote or fast emergency dispatch",
    pme: "to answer your questions or schedule an appointment",
    autre: "to answer your questions, take your request, or schedule an appointment",
  };
  function lancer(langue) {
    var nomInp = document.getElementById("sim-nom");
    var secSel = document.getElementById("sim-secteur");
    var box = document.getElementById("sim-resultat");
    var pTxt = document.getElementById("sim-texte");
    var nom = (nomInp && nomInp.value.trim()) || "votre entreprise";
    var sec = (secSel && secSel.value) || "pme";
    var phrase = langue === "en"
      ? "Hello! Thank you for calling " + nom + ", virtual receptionist speaking. I can help you right away " + (DETAILS_EN[sec] || DETAILS_EN.pme) + ". How may I help you today?"
      : "Bonjour ! Merci d'appeler " + nom + ", ici votre réceptionniste virtuelle. Je suis là 24 heures sur 24 pour vous aider " + (DETAILS_FR[sec] || DETAILS_FR.pme) + ". Comment puis-je vous aider aujourd'hui ?";
    if (pTxt) pTxt.textContent = "« " + phrase + " »";
    if (box) box.hidden = false;
  }
  if (btnFr) btnFr.addEventListener("click", function () { lancer("fr"); });
  if (btnEn) btnEn.addEventListener("click", function () { lancer("en"); });
})();

// ===== Sélecteur interactif « Votre métier » dans le Hero (index.html) =====
(function () {
  var puces = document.querySelectorAll("[data-metier-hero]");
  if (!puces.length) return;
  var TEXTES = {
    garage: {
      sous: "Pendant que vous êtes sous une voiture, vos rendez-vous de pneus et d'entretien se réservent seuls 24/7.",
      nom: "Accueil téléphonique · Garage",
      detail: "Pneus, vidange, urgence mécanique · FR & EN",
    },
    salon: {
      sous: "Pendant que vous coiffez ou soignez une cliente, vos coupes et colorations se réservent avec acompte par SMS.",
      nom: "Accueil téléphonique · Salon & Spa",
      detail: "Coupes, colorations, rappels SMS · FR & EN",
    },
    clinique: {
      sous: "Vos patients réservent leurs consultations sans attente, avec rappel la veille et confidentialité Loi 25.",
      nom: "Accueil téléphonique · Clinique",
      detail: "Consultations, suivis, multi-praticiens · FR & EN",
    },
    plomberie: {
      sous: "Sur le chantier ou la nuit : chaque urgence de fuite vous alerte immédiatement par SMS prioritaire.",
      nom: "Accueil téléphonique · Plomberie",
      detail: "Urgences SMS, soumissions, agenda · FR & EN",
    },
    autre: {
      sous: "Quel que soit votre métier, vos appels sont accueillis 24/7 avec prise de rendez-vous et résumé clair après chaque appel.",
      nom: "Accueil téléphonique · Votre entreprise",
      detail: "Accueil sur mesure, rendez-vous, résumés · FR & EN",
    },
  };
  puces.forEach(function (b) {
    b.addEventListener("click", function () {
      var cle = b.getAttribute("data-metier-hero");
      var t = TEXTES[cle];
      if (!t) return;
      puces.forEach(function (x) { x.classList.toggle("actif", x === b); });
      var st = document.getElementById("hero-sous-titre");
      var an = document.querySelector(".agent-nom");
      var as = document.querySelector(".agent-sous-titre");
      var simSel = document.getElementById("sim-secteur");
      if (st) st.textContent = t.sous;
      if (an) an.textContent = t.nom;
      if (as) as.textContent = t.detail;
      if (simSel) simSel.value = cle;
    });
  });
})();

// ===== Application mobile PWA (Android & iPhone) =====
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  });
}
(function () {
  var inviteApp = null;
  var btnApp = document.getElementById("bouton-installer-app");
  window.addEventListener("beforeinstallprompt", function (ev) {
    ev.preventDefault();
    inviteApp = ev;
    if (btnApp) btnApp.hidden = false;
  });
  if (btnApp) {
    btnApp.addEventListener("click", function () {
      if (!inviteApp) return;
      inviteApp.prompt();
      inviteApp.userChoice.then(function () {
        inviteApp = null;
        btnApp.hidden = true;
      });
    });
  }
})();

// ===== Extraits audio 1 clic par métier (index.html) =====
(function () {
  var lecteur = document.getElementById("lecteur-demo-metier");
  var boutons = document.querySelectorAll(".btn-demo-audio");
  if (!lecteur || !boutons.length) return;
  boutons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = btn.getAttribute("data-src");
      if (!src) return;
      boutons.forEach(function (b) { b.classList.remove("bouton-jaune"); b.classList.add("bouton-contour-clair"); });
      btn.classList.remove("bouton-contour-clair");
      btn.classList.add("bouton-jaune");
      lecteur.src = src;
      lecteur.hidden = false;
      lecteur.play().catch(function () {});
    });
  });
})();

// ===== Extinction automatique de l'offre « 6 appels bonus » après le 28 février 2027 =====
(function () {
  var FIN_OFFRE_BONUS = Date.parse("2027-02-28T23:59:59-05:00");
  if (Date.now() > FIN_OFFRE_BONUS) {
    document.querySelectorAll(".promo-campagne-25j").forEach(function (el) {
      el.hidden = true;
      el.style.display = "none";
    });
  }
})();

// ===== Motif discret du drapeau du Canada sur le logo =====
(function () {
  var svgDrapeau = '<svg class="drapeau-ca" viewBox="0 0 28 16" width="22" height="13" aria-label="Canada" role="img" style="display:inline-block;vertical-align:middle;margin-left:7px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,0.22);flex-shrink:0;">' +
    '<rect width="28" height="16" fill="#FFFFFF"/>' +
    '<rect width="7" height="16" fill="#D80621"/>' +
    '<rect x="21" width="7" height="16" fill="#D80621"/>' +
    '<path d="M14 2.6l1 2.7 1.9-.7-.6 2.1 2.2.4-1.4 1.5.6 1.3-2.3-.2.2 2.4h-1.2l-.4 1.3-.4-1.3h-1.2l.2-2.4-2.3.2.6-1.3-1.4-1.5 2.2-.4-.6-2.1 1.9.7z" fill="#D80621"/>' +
    '</svg>';
  document.querySelectorAll("a.logo").forEach(function (el) {
    if (!el.querySelector(".drapeau-ca")) el.insertAdjacentHTML("beforeend", svgDrapeau);
  });
})();

// ===== Sélecteur de langue (FR / EN / toutes les langues) =====
if (!document.getElementById("allo-langues-script")) {
  var sLang = document.createElement("script");
  sLang.id = "allo-langues-script";
  sLang.src = "langues.js?v=17";
  document.body.appendChild(sLang);
}

// 6 menus déroulants dans l'en-tête avec sous-titres (style TradeZero) + vues courtes par rubrique
(function () {
  var nav = document.querySelector("header.entete nav.menu#menu");
  if (!nav) return;

  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (page === "") page = "index.html";

  var groupes = [
    {
      label: "Accueil",
      actifs: ["index.html"],
      items: [
        { titre: "Présentation", sous: "Votre réceptionniste virtuelle 24/7", href: "index.html?vue=presentation" },
        { titre: "Démo en direct", sous: "Voyez Allo répondre et gérer vos suivis", href: "index.html?vue=demo" },
        { titre: "Comparatif des coûts", sous: "Une fraction du coût d'un poste", href: "index.html?vue=couts" },
        { titre: "Prête en 3 étapes", sous: "Mise en route en 5 minutes sans technicien", href: "index.html?vue=etapes" },
        { titre: "Calculateur d'appels manqués", sous: "Estimer ce que vous coûtent vos absences", href: "index.html?vue=calculateur" },
        { titre: "Simulateur d'accueil", sous: "Écouter votre propre message d'accueil", href: "index.html?vue=simulateur" },
        { titre: "Ottawa-Gatineau & Loi 25", sous: "Notre mission et protection de vos données", href: "index.html?vue=mission" },
      ],
    },
    {
      label: "Solution",
      actifs: ["solution.html", "videos.html"],
      items: [
        { titre: "Comment ça marche", sous: "Ce qui se passe quand votre téléphone sonne", href: "solution.html?vue=comment" },
        { titre: "Avant / Après", sous: "Boîte vocale vs réponse immédiate 24/7", href: "solution.html?vue=probleme" },
        { titre: "Vidéo de présentation", sous: "Tout comprendre en 1 minute", href: "solution.html?vue=video" },
        { titre: "Ce qui est inclus", sous: "Agenda, rappels SMS, avis Google & Loi 25", href: "solution.html?vue=inclus" },
        { titre: "Démarrer en 3 étapes", sous: "Activation rapide sans matériel", href: "solution.html?vue=etapes" },
        { titre: "Fonctionnement en images", sous: "Le parcours d'un appel en 4 étapes", href: "videos.html" },
      ],
    },
    {
      label: "Métiers",
      actifs: ["garage.html", "clinique.html", "plombier.html", "agence.html"],
      items: [
        { titre: "Garages mécaniques", sous: "Rendez-vous, devis et urgences auto", href: "garage.html" },
        { titre: "Cliniques & santé", sous: "Accueil patients et rappels anti-absence", href: "clinique.html" },
        { titre: "Plombiers & chantiers", sous: "Triage d'urgences et prise de messages", href: "plombier.html" },
        { titre: "Portail Agences", sous: "Partenaires & marque blanche dès 0 $", href: "agence.html" },
        { titre: "Autre métier", sous: "Tout secteur : commerces, bureaux, services, OSBL", href: "solution.html?vue=metiers" },
      ],
    },
    {
      label: "Forfaits",
      actifs: ["forfaits.html", "renvoi-appels.html"],
      items: [
        { titre: "Les 5 forfaits", sous: "Gratuit 0 $, Solo 33 $, Essentiel 89 $, Pro 199 $, Premium 399 $", href: "forfaits.html?vue=grille" },
        { titre: "Forfait Gratuit (0 $)", sous: "3 appels gratuits de 3 min 20 s, sans carte", href: "forfaits.html?commencer=1#gratuit" },
        { titre: "Options & minutes", sous: "Dépassement, packs de minutes et partenaires", href: "forfaits.html?vue=options" },
        { titre: "Tableau comparatif", sous: "Comparer toutes les fonctions en détail", href: "forfaits.html?vue=comparatif" },
        { titre: "Installation par forfait", sous: "Guides pas à pas et vidéos", href: "forfaits.html?vue=installation" },
        { titre: "Questions facturation", sous: "Annulation, changement et dépassement", href: "forfaits.html?vue=questions" },
        { titre: "Renvoi d'appel", sous: "Gardez votre numéro actuel en 2 minutes", href: "renvoi-appels.html" },
      ],
    },
    {
      label: "Ressources",
      actifs: ["faq.html", "securite.html", "contact.html"],
      items: [
        { titre: "Questions fréquentes (FAQ)", sous: "Réponses claires sur nos forfaits et le service", href: "faq.html" },
        { titre: "Sécurité & Loi 25", sous: "Données hébergées à Montréal, zéro audio par défaut", href: "securite.html" },
        { titre: "Contact & équipe Ottawa", sous: "Parler directement à notre équipe", href: "contact.html" },
      ],
    },
    {
      label: "Espace client",
      actifs: ["espace-client.html", "installation.html", "connexion.html"],
      items: [
        { titre: "Mon espace client", sous: "Appels, agenda, carnet clients et factures", href: "espace-client.html", acces: "connecte" },
        { titre: "Mes réglages & installation", sous: "Horaires, consignes, Google Agenda et numéro", href: "installation.html", acces: "connecte" },
        { titre: "Se connecter", sous: "Accès sécurisé par lien ou mot de passe", href: "connexion.html", acces: "visiteur" },
      ],
    },
  ];

  var frag = document.createDocumentFragment();
  var drops = [];

  var vueUrl = (new URLSearchParams(location.search).get("vue") || "").toLowerCase();
  var estVueMetiers = page === "solution.html" && vueUrl === "metiers";

  groupes.forEach(function (g) {
    var wrap = document.createElement("div");
    wrap.className = "nav-drop";

    var estActif = estVueMetiers
      ? g.label === "Métiers"
      : g.actifs.indexOf(page) >= 0;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nav-drop-btn" + (estActif ? " actif" : "");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-haspopup", "menu");
    btn.appendChild(document.createTextNode(g.label));
    var chev = document.createElement("span");
    chev.className = "nav-drop-chevron";
    chev.setAttribute("aria-hidden", "true");
    chev.textContent = "▾";
    btn.appendChild(chev);

    var panneau = document.createElement("div");
    panneau.className = "nav-panneau";
    panneau.setAttribute("role", "menu");
    g.items.forEach(function (it) {
      var a = document.createElement("a");
      a.className = "nav-item";
      a.setAttribute("role", "menuitem");
      a.href = it.href;
      if (it.acces) a.setAttribute("data-acces", it.acces);
      if (it.href === page || (page === "index.html" && it.href === "/")) {
        a.setAttribute("aria-current", "page");
      }
      var t = document.createElement("span");
      t.className = "nav-item-titre";
      t.textContent = it.titre;
      var s = document.createElement("span");
      s.className = "nav-item-sous";
      s.textContent = it.sous;
      a.appendChild(t);
      a.appendChild(s);
      panneau.appendChild(a);
    });

    function fermerTousMenus() {
      drops.forEach(function (d) {
        d.classList.remove("ouvert");
        d.querySelector(".nav-drop-btn").setAttribute("aria-expanded", "false");
      });
      document.querySelectorAll(".msg-menu-plus, .tache-menu, .taches-onglet-menu").forEach(function (m) {
        m.hidden = true;
        m.classList.remove("ouvert");
      });
    }

    function cadrerPanneau() {
      panneau.style.left = "";
      panneau.style.right = "";
      var rect = panneau.getBoundingClientRect();
      if (rect.right > window.innerWidth - 12) {
        panneau.style.left = "auto";
        panneau.style.right = "0";
      } else if (rect.left < 12) {
        panneau.style.left = "0";
        panneau.style.right = "auto";
      }
    }

    function ouvrirMenu(focusPremier) {
      fermerTousMenus();
      wrap.classList.add("ouvert");
      btn.setAttribute("aria-expanded", "true");
      cadrerPanneau();
      if (focusPremier) {
        var premier = panneau.querySelector(".nav-item");
        if (premier) premier.focus();
      }
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var etaitOuvert = wrap.classList.contains("ouvert");
      fermerTousMenus();
      if (!etaitOuvert) ouvrirMenu(false);
    });

    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        ouvrirMenu(true);
      } else if (e.key === "Escape") {
        fermerTousMenus();
        btn.focus();
      }
    });

    panneau.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(panneau.querySelectorAll(".nav-item"));
      var idx = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        items[(idx + 1) % items.length].focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        items[0] && items[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        items[items.length - 1] && items[items.length - 1].focus();
      } else if (e.key === "Escape") {
        e.preventDefault();
        fermerTousMenus();
        btn.focus();
      }
    });

    wrap.appendChild(btn);
    wrap.appendChild(panneau);
    drops.push(wrap);
    frag.appendChild(wrap);
  });

  nav.textContent = "";
  nav.appendChild(frag);

  // Espace client : « Se connecter » pour un visiteur, les pages du compte pour une personne connectée.
  // Sert seulement à l'affichage du menu : chaque page du compte vérifie elle-même la connexion.
  function estConnecte() {
    try {
      var ref = ((window.ALLO_CONFIG || {}).supabaseUrl || "").replace(/^https?:\/\//, "").split(".")[0];
      for (var i = 0; i < localStorage.length; i++) {
        var nom = localStorage.key(i) || "";
        if (!/^sb-.+-auth-token$/.test(nom) || (ref && nom.indexOf("sb-" + ref + "-") !== 0)) continue;
        var s = JSON.parse(localStorage.getItem(nom) || "null");
        if (s && s.refresh_token) return true;
      }
    } catch (e) { /* stockage bloqué : on affiche le menu visiteur */ }
    return false;
  }
  function majMenuCompte() {
    var connecte = estConnecte();
    nav.querySelectorAll("[data-acces]").forEach(function (lien) {
      lien.hidden = (lien.getAttribute("data-acces") === "connecte") !== connecte;
    });
  }
  majMenuCompte();
  window.addEventListener("storage", majMenuCompte);
  window.addEventListener("pageshow", majMenuCompte);
  nav.addEventListener("pointerenter", majMenuCompte);
  nav.addEventListener("focusin", majMenuCompte);
  nav.addEventListener("click", majMenuCompte);

  document.addEventListener("click", function (e) {
    if (!nav.contains(e.target)) {
      drops.forEach(function (d) {
        d.classList.remove("ouvert");
        d.querySelector(".nav-drop-btn").setAttribute("aria-expanded", "false");
      });
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      drops.forEach(function (d) {
        d.classList.remove("ouvert");
        d.querySelector(".nav-drop-btn").setAttribute("aria-expanded", "false");
      });
    }
  });

  // Vues courtes ciblées : chaque choix de menu affiche uniquement la rubrique demandée
  var main = document.querySelector("main");
  if (!main) return;
  var sections = Array.prototype.slice.call(main.querySelectorAll(":scope > section"));
  if (sections.length < 3) return;

  var params = new URLSearchParams(location.search);
  var vue = (params.get("vue") || "").toLowerCase();
  var hash = (location.hash || "").toLowerCase();

  var cartes = false;
  if (page === "index.html") {
    if (!vue) {
      if (hash === "#calculateur") vue = "calculateur";
      else if (hash === "#simulateur-accueil") vue = "simulateur";
      else if (hash === "#vitrine-bento" || hash === "#accueil-bureau") vue = "demo";
      else if (hash === "#mission-humaine" || hash === "#vos-donnees") vue = "mission";
      else vue = "presentation";
    }
    cartes = true;
  } else if (page === "solution.html") {
    if (!vue) {
      if (hash === "#video-promo") vue = "video";
      else vue = "comment";
    }
    cartes = true;
  } else if (page === "forfaits.html") {
    if (!vue) {
      if (hash === "#depassement") vue = "options";
      else if (hash === "#guide-installation-forfaits") vue = "installation";
      else if (hash === "#essai" || hash === "#annuler") vue = "questions";
      else vue = "grille";
    }
    cartes = true;
  }

  if (cartes) {
    var nomme = function (sec, nom) {
      return (sec.getAttribute("data-vue") || "").split(" ").indexOf(nom) !== -1;
    };
    if (!sections.some(function (sec) { return nomme(sec, vue); })) {
      vue = { "index.html": "presentation", "solution.html": "comment", "forfaits.html": "grille" }[page];
    }
    sections.forEach(function (sec) {
      sec.classList.toggle("vue-masquee", !nomme(sec, vue));
    });
    // Chaque vue garde un titre principal (h1) pour Google et les lecteurs d'écran
    var h1Visible = sections.some(function (sec) { return nomme(sec, vue) && sec.querySelector("h1"); });
    var choix = document.querySelector('.nav-item[href^="' + page + '?vue=' + vue + '"] .nav-item-titre');
    if (!h1Visible && choix && !main.querySelector(".h1-discret")) {
      var h1 = document.createElement("h1");
      h1.className = "h1-discret";
      h1.textContent = choix.textContent;
      main.insertBefore(h1, main.firstChild);
    }
    if (page === "forfaits.html" && vue === "comparatif") {
      main.querySelectorAll('[data-vue~="comparatif"] details.detail-tableau').forEach(function (d) { d.open = true; });
    }
  }
  document.documentElement.classList.remove("volet-en-attente");
})();

// ===== Retour d'expérience : trois questions déjà écrites dans le message (contact.html?sujet=retour-experience) =====
(function () {
  if (new URLSearchParams(location.search).get("sujet") !== "retour-experience") return;
  var champ = document.querySelector('main form textarea[name="message"]');
  if (!champ || champ.value) return;
  var anglais = false;
  try { anglais = localStorage.getItem("allo-langue") === "en"; } catch (e) {}
  champ.value = anglais ?
    "My feedback after my first 3 calls\n\n" +
    "1. What was difficult, from sign-up to setup?\n\n\n" +
    "2. Were the messages you received clear and useful?\n\n\n" +
    "3. What would make you move to a paid plan?\n\n" :
    "Mon retour après mes 3 premiers appels\n\n" +
    "1. Qu'est-ce qui a été difficile, de l'inscription jusqu'à l'installation ?\n\n\n" +
    "2. Les messages reçus étaient-ils clairs et utiles ?\n\n\n" +
    "3. Qu'est-ce qui vous ferait passer à un forfait payant ?\n\n";
  champ.rows = 12;
})();

// ===== Année du pied de page, toujours à jour =====
(function () {
  var an = new Date().getFullYear();
  document.querySelectorAll(".pied-bas").forEach(function (p) {
    var t = p.firstChild;
    if (t && t.nodeType === 3) t.data = t.data.replace(/© \d{4}/, "© " + an);
  });
})();
