// Inscription au forfait Gratuit (page Forfaits) : sans carte bancaire.
// Le serveur (fonction inscription-gratuite) envoie un lien par courriel : le client confirme son adresse,
// choisit son mot de passe, puis obtient son numéro sur la page d'installation.
(function () {
  var C = window.ALLO_CONFIG || {};
  var dialog = document.getElementById("inscription-gratuite");
  var form = document.getElementById("form-gratuit");
  if (!dialog || !form) return;
  var info = document.getElementById("gratuit-message");
  // Offre « premier mois à prix réduit » (lien du courriel de fin du forfait Gratuit) : rappel au-dessus des forfaits
  if (new URLSearchParams(location.search).get("offre")) {
    var grille = document.querySelector(".grille-forfaits");
    if (grille) {
      var avis = document.createElement("p");
      avis.className = "note note-offre";
      avis.textContent = "Votre offre de premier mois à prix réduit sera appliquée automatiquement au paiement du forfait Essentiel mensuel, jusqu'à la date indiquée dans votre courriel.";
      grille.parentNode.insertBefore(avis, grille);
    }
  }
  // Lien de parrainage (forfaits.html?parrain=CODE) : transmis à l'inscription
  var parrain = (new URLSearchParams(location.search).get("parrain") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 16);
  // Lien de parrainage ou bouton « Commencer gratuitement » d'une autre page : la fenêtre s'ouvre directement
  if ((parrain || new URLSearchParams(location.search).get("commencer")) && location.hash === "#gratuit") {
    setTimeout(function () { var b = document.querySelector(".ouvrir-gratuit"); if (b) b.click(); }, 400);
  }

  function afficher(texte, type) {
    info.textContent = texte;
    info.className = "note-gratuit " + (type || "");
    info.hidden = false;
  }

  document.querySelectorAll(".ouvrir-gratuit").forEach(function (b) {
    b.addEventListener("click", function () {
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
      var rep = await fetch(C.supabaseUrl + "/functions/v1/inscription-gratuite?forceFunctionRegion=ca-central-1", {   // Loi 25 : au Canada
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: C.supabaseCleAnon },
        body: JSON.stringify({
          courriel: form.courriel.value.trim(),
          entreprise: form.entreprise.value.trim(),
          conditions: form.conditions.checked,
          parrain: parrain || undefined,
        }),
      });
      var d = await rep.json().catch(function () { return {}; });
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
