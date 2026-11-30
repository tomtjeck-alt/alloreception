// Inscription au forfait Gratuit (page Forfaits) : sans carte bancaire.
// Le serveur (fonction inscription-gratuite) envoie un lien par courriel : le client confirme son adresse,
// choisit son mot de passe, puis obtient son numéro sur la page d'installation.
// 5 nouveaux comptes Gratuit par mois : quand les places sont prises, le bouton l'indique et mène aux forfaits payants.
(function () {
  var C = window.ALLO_CONFIG || {};
  var dialog = document.getElementById("inscription-gratuite");
  var form = document.getElementById("form-gratuit");
  if (!dialog || !form) return;
  var info = document.getElementById("gratuit-message");
  var URL_FONCTION = C.supabaseUrl + "/functions/v1/inscription-gratuite?forceFunctionRegion=ca-central-1";   // Loi 25 : au Canada
  var complet = false;

  function afficher(texte, type) {
    info.textContent = texte;
    info.className = "note-gratuit " + (type || "");
    info.hidden = false;
  }

  // Places gratuites complètes : le bouton devient un lien vers les forfaits payants
  function marquerComplet() {
    complet = true;
    document.querySelectorAll(".ouvrir-gratuit").forEach(function (b) {
      var lien = document.createElement("a");
      lien.href = "#demarrage";
      lien.className = b.className.replace("ouvrir-gratuit", "").trim();
      lien.textContent = "Places gratuites complètes ce mois-ci";
      b.parentNode.replaceChild(lien, b);
      var mention = lien.nextElementSibling;
      if (mention && mention.classList.contains("mention-essai")) mention.textContent = "Voir les forfaits payants, sans engagement en mensuel";
    });
    if (dialog.open) dialog.close();
  }

  fetch(URL_FONCTION, { headers: { apikey: C.supabaseCleAnon } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (d && d.complet) { marquerComplet(); return; }
      // Bouton « Commencer gratuitement » d'une autre page : la fenêtre s'ouvre directement
      if (new URLSearchParams(location.search).get("commencer") && location.hash === "#gratuit") {
        var b = document.querySelector(".ouvrir-gratuit"); if (b) b.click();
      }
    })
    .catch(function () {});

  document.querySelectorAll(".ouvrir-gratuit").forEach(function (b) {
    b.addEventListener("click", function () {
      if (complet) return;
      info.hidden = true;
      if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
    });
  });
  dialog.querySelector(".paiement-fermer").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });

  form.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var bouton = form.querySelector("button[type=submit]");
    bouton.disabled = true;
    var texteBouton = bouton.textContent;
    bouton.textContent = "Envoi…";
    try {
      var rep = await fetch(URL_FONCTION, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: C.supabaseCleAnon },
        body: JSON.stringify({
          courriel: form.courriel.value.trim(),
          entreprise: form.entreprise.value.trim(),
          conditions: form.conditions.checked,
        }),
      });
      var d = await rep.json().catch(function () { return {}; });
      if (d.complet) { marquerComplet(); throw new Error(d.erreur); }
      if (!rep.ok) throw new Error(d.erreur || "L'inscription n'a pas pu être faite. Réessayez dans quelques minutes.");
      form.reset();
      afficher(d.message || "C'est parti ! Vérifiez vos courriels : cliquez sur le lien reçu pour confirmer votre adresse.", "succes");
    } catch (err) {
      afficher(err.message, "erreur");
    } finally {
      bouton.disabled = false;
      bouton.textContent = texteBouton;
    }
  });
})();
