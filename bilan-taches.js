// Le même total de tâches dans l'administration, la page Équipe et la page Tâches, pour la personne et tous ses comptes.
(function () {
  "use strict";
  async function afficher(sb) {
    var zone = document.getElementById("mon-bilan-taches");
    if (!zone || !sb) return;
    try {
      var r = await sb.rpc("mon_bilan_taches");
      var b = r && !r.error && (Array.isArray(r.data) ? r.data[0] : r.data);
      if (!b) { zone.hidden = true; return; }
      var n = function (x, un, plusieurs) { return x + " " + (Number(x) > 1 ? plusieurs : un); };
      zone.textContent = "Mes tâches au total : " + b.total + " (" + n(b.terminees, "terminée", "terminées") + ", " +
        b.en_cours + " en cours, " + b.a_faire + " à faire)";
      zone.hidden = false;
    } catch (e) { zone.hidden = true; }
  }
  window.AlloBilan = { afficher: afficher };
})();
