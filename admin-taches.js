// « Mes tâches d'administrateur » : réunit ce qui attend une décision, à partir des données déjà chargées par les autres onglets.
(function () {
  "use strict";
  var ATTENDUES = { clients: "clients", systeme: "système", projet: "feuille de route", prospects: "prospects", equipe: "équipe" };
  var sources = {};
  var COLONNES = [["urgent", "Urgent", "rouge"], ["important", "Important", "jaune"], ["plus-tard", "Plus tard", "gris"]];

  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte != null) n.textContent = texte;
    return n;
  }
  function poser(id, texte) { var n = document.getElementById(id); if (n) n.textContent = texte; }

  function rendre() {
    var zone = document.getElementById("mt-colonnes");
    if (!zone) return;
    var toutes = [];
    Object.keys(sources).forEach(function (s) { toutes = toutes.concat(sources[s] || []); });
    var nombre = function (t) { return t.reduce(function (n, x) { return n + (x.nombre || 1); }, 0); };
    poser("mt-total", String(nombre(toutes)));
    poser("mt-urgent", String(nombre(toutes.filter(function (x) { return x.priorite === "urgent"; }))));
    poser("mt-approuver", String(nombre(toutes.filter(function (x) { return x.approuver; }))));
    var badge = document.getElementById("mt-nav");
    if (badge) { badge.textContent = String(nombre(toutes)); badge.hidden = !toutes.length; }

    var attente = [], echecs = [];
    Object.keys(ATTENDUES).forEach(function (s) {
      if (!(s in sources)) attente.push(ATTENDUES[s]);
      else if (sources[s] === null) echecs.push(ATTENDUES[s]);
    });
    poser("mt-etat", [
      attente.length ? "Chargement : " + attente.join(", ") + "…" : "",
      echecs.length ? "Non chargé : " + echecs.join(", ") + ". Cliquez sur « Actualiser »." : "",
      !attente.length && !echecs.length ? (toutes.length ? "Liste complète et à jour." : "Rien n'attend de décision. Tout est à jour.") : ""
    ].filter(Boolean).join(" "));

    zone.textContent = "";
    COLONNES.forEach(function (c) {
      var liste = toutes.filter(function (x) { return x.priorite === c[0]; });
      var col = el("div", "admin-colonne"), titre = el("h3");
      titre.appendChild(el("span", "vp-point vp-point-" + c[2]));
      titre.appendChild(document.createTextNode(c[1] + " "));
      titre.appendChild(el("span", "admin-compte", String(nombre(liste))));
      col.appendChild(titre);
      var ol = el("ol", "admin-cartes");
      liste.forEach(function (x) {
        var li = el("li", "admin-carte");
        li.appendChild(el("strong", "", x.titre));
        if (x.detail) li.appendChild(el("em", "", x.detail));
        var bas = el("div", "vp-carte-bas");
        bas.appendChild(el("span", "vp-puce", x.domaine));
        var lien = el("a", "vp-lien", "Ouvrir");
        lien.href = "#" + x.page;
        lien.setAttribute("aria-label", "Ouvrir : " + x.titre);
        bas.appendChild(lien);
        li.appendChild(bas);
        ol.appendChild(li);
      });
      if (!liste.length) ol.appendChild(el("li", "vp-vide", "Rien ici."));
      col.appendChild(ol);
      zone.appendChild(col);
    });
  }

  // liste = tableau de tâches, ou null si la source n'a pas pu être chargée
  window.AlloMesTaches = { definir: function (source, liste) { sources[source] = liste; rendre(); } };
  rendre();
})();
