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
      return b;
    } catch (e) { zone.hidden = true; }
  }

  var ETATS = { a_faire: "À faire", en_cours: "En cours", terminee: "En revue", approuvee: "Approuvée" };
  var PAR_PAGE = 50;

  // Toutes les tâches du fondateur depuis le début, les mêmes que dans la page Tâches, quel que soit son compte.
  async function historiqueFondateur(sb) {
    var panneau = document.getElementById("eq-mes-taches");
    if (!panneau || !sb) return;
    var reponses = await Promise.all([sb.rpc("taches_role_courant"), sb.rpc("compte_principal")]);
    if (reponses[0].error || reponses[1].error || reponses[0].data !== "fondateur") return;
    var moi = reponses[1].data;
    var liste = document.getElementById("eq-mes-taches-liste");
    var etat = document.getElementById("eq-mes-taches-etat");
    var suite = document.getElementById("eq-mes-taches-suite");
    var champ = document.getElementById("eq-mes-taches-recherche");
    var montrees = 0;
    var demande = 0;
    var jour = new Intl.DateTimeFormat("fr-CA", { day: "numeric", month: "short", year: "numeric" });

    async function lire(depart) {
      var numero = ++demande;
      var mot = champ.value.trim().replace(/[%_\\]/g, "\\$&");
      var q = sb.from("taches").select("id, titre, statut, cree_le, etiquettes, taches_assignes!inner(user_id)", { count: "exact" })
        .eq("taches_assignes.user_id", moi);
      if (mot) q = q.ilike("titre", "%" + mot + "%");
      var r = await q.order("cree_le", { ascending: false }).order("id").range(depart, depart + PAR_PAGE - 1);
      // Une recherche plus récente est partie entre-temps : cette réponse ne compte plus.
      if (numero !== demande) return;
      if (r.error) { etat.textContent = "Vos tâches n’ont pas pu être lues. Rechargez la page."; return; }
      if (!depart) { liste.textContent = ""; montrees = 0; }
      r.data.forEach(function (t) {
        var li = document.createElement("li");
        var titre = document.createElement("span");
        titre.className = "eq-mes-taches-titre";
        titre.textContent = t.titre;
        var infos = document.createElement("span");
        infos.className = "eq-mes-taches-infos";
        infos.textContent = jour.format(new Date(t.cree_le)) + " · " + (ETATS[t.statut] || "En cours");
        li.appendChild(titre);
        li.appendChild(infos);
        liste.appendChild(li);
      });
      montrees += r.data.length;
      etat.textContent = r.count ? montrees + " affichées sur " + r.count : "Aucune tâche trouvée.";
      suite.hidden = montrees >= r.count;
    }
    var attente;
    champ.addEventListener("input", function () { clearTimeout(attente); attente = setTimeout(function () { lire(0); }, 250); });
    suite.addEventListener("click", function () { lire(montrees); });
    panneau.hidden = false;
    await lire(0);
  }
  window.AlloBilan = { afficher: afficher, historiqueFondateur: historiqueFondateur };
})();
