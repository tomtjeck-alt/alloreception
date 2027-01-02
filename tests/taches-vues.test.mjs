import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const T = require("../taches.js");

test("affiche initiale et nom complet devant le titre", () => {
  const texte = T.titreAvecAssignes([{ nom: "Personne A" }], "Corriger la page forfaits");
  assert.equal(texte, "P Personne A · Corriger la page forfaits");
});

test("affiche deux assignes en co-attribution", () => {
  const texte = T.titreAvecAssignes(
    [{ nom: "Personne A" }, { nom: "Personne B" }],
    "Relire la page forfaits"
  );
  assert.equal(texte, "P Personne A · P Personne B · Relire la page forfaits");
});

test("une tache avec prerequis non termine reste visible mais ne peut pas demarrer", () => {
  const prereq = { id: "1", titre: "Préparer la page forfaits", statut: "a_faire" };
  const suivante = {
    id: "2",
    titre: "Relire la page forfaits",
    statut: "a_faire",
    prerequis_ids: ["1"],
  };
  const parId = { 1: prereq, 2: suivante };
  assert.equal(T.estBloquee(suivante, parId), true);
  assert.equal(T.peutDemarrer(suivante, parId), false);
  assert.equal(T.texteBlocage(suivante, parId), "Attend : Préparer la page forfaits");
});

test("la tache suivante peut demarrer quand le prerequis est marque termine", () => {
  const prereq = { id: "1", titre: "Préparer la page forfaits", statut: "termine" };
  const suivante = {
    id: "2",
    titre: "Relire la page forfaits",
    statut: "a_faire",
    prerequis_ids: ["1"],
  };
  const parId = { 1: prereq, 2: suivante };
  assert.equal(T.estBloquee(suivante, parId), false);
  assert.equal(T.peutDemarrer(suivante, parId), true);
});

test("garde au plus deux personnes distinctes", () => {
  assert.deepEqual(
    T.normaliserAssignes(["a", "a", "b", "c"]),
    ["a", "b"]
  );
});

test("retire le prerequis qui pointerait vers la tache elle-meme", () => {
  assert.deepEqual(T.normaliserPrerequis(["1", "2", "2"], "1"), ["2"]);
});

test("le statut termine de l'ancien systeme devient terminee dans les nouvelles tables", () => {
  assert.equal(T.statutPourNouvellesTables("termine"), "terminee");
  assert.equal(T.statutPourNouvellesTables("terminee"), "terminee");
  assert.equal(T.statutPourNouvellesTables("en_cours"), "en_cours");
});

test("plusieurs prerequis : un seul ouvert suffit a bloquer", () => {
  const a = { id: "1", titre: "A", statut: "termine" };
  const b = { id: "2", titre: "B", statut: "en_cours" };
  const suivante = { id: "3", titre: "C", statut: "a_faire", prerequis_ids: ["1", "2"] };
  const parId = { 1: a, 2: b, 3: suivante };
  assert.equal(T.estBloquee(suivante, parId), true);
  assert.match(T.texteBlocage(suivante, parId), /B/);
});

test("attribue une cle ALLO stable a chaque tache", () => {
  const cles = T.attribuerCles([
    { id: "b", ordre: 2, cree_le: "2026-12-21" },
    { id: "a", ordre: 1, cree_le: "2026-12-20" },
  ]);
  assert.equal(cles.a, "ALLO-1");
  assert.equal(cles.b, "ALLO-2");
});

test("lit le sprint depuis le champ ou le titre", () => {
  assert.equal(T.sprintDe({ sprint: "1" }), "Sprint 1");
  assert.equal(T.sprintDe({ titre: "S3 Relire la page" }), "Sprint 3");
  assert.equal(T.sprintDe({ titre: "Tache libre", statut: "en_cours" }), "Sprint en cours");
  assert.equal(T.sprintDe({ titre: "Tache libre", statut: "a_faire" }), "");
});

test("retire le prefixe de sprint du titre affiche", () => {
  assert.equal(T.titreAffiche({ titre: "S1 Préparer la page forfaits" }), "Préparer la page forfaits");
  assert.equal(T.titreAffiche({ titre: "Sprint 4 Corriger le lien équipe" }), "Corriger le lien équipe");
  assert.equal(T.titreAffiche({ titre: "[sprint 2] Relire la page" }), "Relire la page");
  assert.equal(T.titreAffiche({ titre: "Relire la page forfaits" }), "Relire la page forfaits");
});

test("groupe d abord les sprints puis le backlog", () => {
  const groupes = T.grouperSprintPuisBacklog([
    { id: "1", titre: "A", sprint: "Sprint 1", statut: "a_faire" },
    { id: "2", titre: "B", statut: "a_faire" },
  ]);
  assert.equal(groupes.sprints.length, 1);
  assert.equal(groupes.sprints[0].nom, "Sprint 1");
  assert.equal(groupes.backlog.length, 1);
});

test("signale une echeance depassee seulement si la tache n est pas terminee", () => {
  assert.equal(T.estEnRetard({ echeance: "2026-12-01", statut: "a_faire" }, "2026-12-28"), true);
  assert.equal(T.estEnRetard({ echeance: "2026-12-01", statut: "terminee" }, "2026-12-28"), false);
});

test("une tache terminee s affiche comme revue en cours", () => {
  assert.equal(T.libelleStatut({ statut: "terminee" }), "Revue en cours");
});

test("place l initiale de la personne a droite du titre", () => {
  assert.equal(T.initialesADroite([{ nom: "Kandjiep" }]), "K");
  assert.equal(T.initialesADroite([{ nom: "Camille" }, { nom: "Noah" }]), "C N");
});

test("trie les prerequis avant les taches dependantes", () => {
  const ordre = T.trierPrerequisPuisDependantes([
    { id: "2", titre: "Relire", ordre: 1, prerequis_ids: ["1"] },
    { id: "1", titre: "Preparer", ordre: 2, prerequis_ids: [] },
  ]);
  assert.deepEqual(ordre.map((t) => t.id), ["1", "2"]);
});

test("une tache ne s ouvre pas tant que le prerequis n est pas marque termine", () => {
  const prereq = { id: "1", titre: "Préparer", statut: "en_cours" };
  const suivante = { id: "2", titre: "Relire", statut: "a_faire", prerequis_ids: ["1"] };
  const parId = { 1: prereq, 2: suivante };
  assert.equal(T.peutOuvrir(suivante, parId), false);
  assert.match(T.texteOuvertureBloquee(suivante, parId), /Préparer/);
});

test("une tache s ouvre quand le prerequis est marque termine", () => {
  const prereq = { id: "1", titre: "Préparer", statut: "terminee" };
  const suivante = { id: "2", titre: "Relire", statut: "a_faire", prerequis_ids: ["1"] };
  assert.equal(T.peutOuvrir(suivante, { 1: prereq, 2: suivante }), true);
});

test("affiche le sprint en forme courte S4", () => {
  assert.equal(T.sprintCourt({ sprint: "Sprint 4" }), "S4");
});

test("affiche la priorite medium avec le bon libelle", () => {
  assert.equal(T.libellePriorite({ priorite: "normale" }), "Normale");
  assert.equal(T.iconePriorite({ priorite: "normale" }), "=");
});

test("lit le story estimate depuis les points", () => {
  assert.equal(T.estimationDe({ points: 3 }), "3");
  assert.equal(T.estimationDe({ estimation: 5, points: 1 }), "5");
});

test("calcule les compteurs du resume", () => {
  const taches = [
    { id: "1", statut: "a_faire", priorite: "haute", sprint: "Sprint 1", estimation: 3, cree_le: "2026-12-27T10:00:00Z", echeance: "2026-12-30" },
    { id: "2", statut: "a_faire", priorite: "normale", estimation: 2, cree_le: "2026-12-10T10:00:00Z", echeance: "2026-12-20" },
  ];
  const stats = T.statsResume(taches, "2026-12-28");
  assert.equal(stats.total, 2);
  assert.equal(stats.estimation, 5);
  assert.equal(stats.creees7j, 1);
  assert.equal(stats.echeance7j, 1);
  assert.equal(stats.statuts.a_faire, 2);
  assert.equal(stats.priorites.haute, 1);
  assert.equal(stats.sprints[0].nom, "Sprint 1");
  assert.equal(stats.backlog, 1);
});

test("calcule les indicateurs de developpement", () => {
  const taches = [
    { id: "1", statut: "a_faire", titre: "Corriger un bug", etiquettes: ["bug"], echeance: "2026-12-20" },
    { id: "2", statut: "terminee", titre: "Page forfaits", terminee_le: "2026-12-27T10:00:00Z" },
    { id: "3", statut: "a_faire", titre: "Relire", rouverte: true, echeance: "2026-12-30" },
  ];
  const stats = T.statsDeveloppement(taches, "2026-12-28");
  assert.equal(stats.termineesSemaine, 1);
  assert.equal(stats.enRetard, 1);
  assert.equal(stats.rouvertes, 1);
  assert.equal(stats.bugsOuverts, 1);
  assert.equal(stats.cyclePr, 0);
  assert.equal(stats.prOuvertes, 0);
  assert.equal(stats.vulnsCritiques, 0);
});

test("libelle l etat et la resolution de la liste", () => {
  assert.equal(T.libelleEtatListe({ statut: "a_faire" }), "À faire");
  assert.equal(T.libelleEtatListe({ statut: "en_cours" }), "En cours");
  assert.equal(T.libelleEtatListe({ statut: "terminee" }), "Revue en cours");
  assert.equal(T.libelleEtatListe({ statut: "approuvee" }), "Terminée");
  assert.equal(T.libelleResolution({ statut: "a_faire" }), "Non résolue");
  assert.equal(T.libelleResolution({ statut: "approuvee" }), "Résolue");
});

test("liste les mois de chronologie en trois annees", () => {
  const cols = T.colonnesMoisChronologie(2026);
  assert.equal(cols.length, 36);
  assert.equal(cols[0].libelle, "Janvier 25");
  assert.equal(cols[11].libelle, "Décembre 25");
  assert.equal(cols[12].libelle, "Janvier");
  assert.equal(cols[23].libelle, "Décembre");
  assert.equal(cols[24].libelle, "2027 janvier");
  assert.equal(cols[35].libelle, "2027 décembre");
  assert.equal(T.moisChronologieTache({ echeance: "2026-12-30" }), "2026-12");
});

test("decale les mois de chronologie selon l annee courante", () => {
  const cols = T.colonnesMoisChronologie(2027);
  assert.equal(cols[0].libelle, "Janvier 26");
  assert.equal(cols[12].libelle, "Janvier");
  assert.equal(cols[24].libelle, "2028 janvier");
  assert.equal(T.anneeCouranteChronologie("2027-01-02"), 2027);
  assert.equal(T.colonnesMoisChronologie()[12].annee, new Date().getFullYear());
});

test("propose les echelles de chronologie", () => {
  assert.equal(T.colonnesEchelleChronologie("mois", "2026-12-28").length, 36);
  assert.equal(T.colonnesEchelleChronologie("trimestres", "2026-12-28").length, 12);
  assert.equal(T.colonnesEchelleChronologie("aujourdhui", "2026-12-28")[0].libelle, "Aujourd’hui");
  assert.equal(T.colonnesEchelleChronologie("semaines", "2026-12-28")[0].libelle, "Semaine 1");
});

test("propose le menu trois points des onglets", () => {
  assert.deepEqual(T.actionsMenuOnglet(), ["Renommer", "Déplacer l’onglet vers le haut", "Déplacer l’onglet vers le bas", "Supprimer"]);
  const defaut = T.ongletsNavigationDefaut();
  assert.equal(defaut[4].nom, "Sprints");
  assert.equal(defaut[5].nom, "Épiques");
  assert.equal(defaut[6].nom, "Formulaires");
  assert.equal(defaut[7].nom, "Développement");
  assert.equal(defaut[8].nom, "Chronologie");
  assert.equal(defaut[9].nom, "Documents");
  assert.equal(defaut[10].nom, "Rapports");
  const monte = T.deplacerOngletVersHaut(defaut, "rapport");
  assert.equal(monte[9].id, "rapport");
  const descend = T.deplacerOngletVersBas(defaut, "developpement");
  assert.equal(descend[8].id, "developpement");
  assert.equal(T.renommerOnglet(defaut, "rapport", "Rapports")[10].nom, "Rapports");
  assert.equal(T.supprimerOnglet(defaut, "document").some((o) => o.id === "document"), false);
});

test("propose les vues a ajouter a la navigation", () => {
  const vues = T.vuesAjoutNavigation();
  assert.equal(vues[0].nom, "Calendrier");
  assert.equal(vues[1].nom, "Chronologie");
  assert.equal(vues[4].nom, "Raccourcis");
  assert.equal(vues[5].nom, "Tickets archivés");
  assert.equal(vues[6].nom, "Versions");
  const ajout = T.ajouterOngletNavigation(T.ongletsNavigationDefaut(), vues[0]);
  assert.equal(ajout[ajout.length - 1].id, "calendrier");
  assert.equal(T.ajouterOngletNavigation(ajout, vues[0]).length, ajout.length);
});

test("filtre les taches par projet", () => {
  const taches = [
    { id: "t1", projet_id: "site" },
    { id: "t2", projet_id: "equipe" },
    { id: "t3" },
  ];
  assert.equal(T.projetDe(taches[2]), "allo");
  assert.deepEqual(
    T.tachesDuProjet(taches, "site").map((t) => t.id),
    ["t1"]
  );
  assert.deepEqual(
    T.tachesDuProjet(taches, "allo").map((t) => t.id),
    ["t3"]
  );
  assert.equal(T.tachesDuProjet(taches, "").length, 3);
});

test("montre seulement les projets de la personne", () => {
  const projets = [
    { id: "site", nom: "Site", actif: true },
    { id: "equipe", nom: "Équipe", actif: true },
  ];
  const liens = [
    { projet_id: "site", user_id: "p1" },
    { projet_id: "equipe", user_id: "p2" },
  ];
  assert.deepEqual(
    T.projetsPourPersonne(projets, liens, "p1", false).map((p) => p.id),
    ["site"]
  );
  assert.equal(T.projetsPourPersonne(projets, liens, "p1", true).length, 2);
  assert.equal(T.nomProjetValide("Site"), true);
  assert.equal(T.nomProjetValide("A"), false);
});

test("affiche le sprint et les etiquettes dans la liste", () => {
  assert.equal(T.colonnesListe().includes("Sprint"), true);
  assert.equal(T.colonnesListe().includes("Étiquettes"), true);
  assert.equal(
    T.texteSprintListe({
      sprint: "Sprint 1",
      titre: "Préparer la page forfaits",
    }),
    "S1"
  );
  assert.equal(T.texteSprintListe({ titre: "Sans sprint", statut: "a_faire" }), "—");
  assert.equal(
    T.texteEtiquettesListe({
      sprint: "Sprint 1",
      priorite: "haute",
      etiquettes: ["MVP fonctionnel"],
      description: "Texte #catalogue",
    }),
    "MVP fonctionnel, catalogue"
  );
  assert.equal(T.texteEtiquettesListe({ titre: "Sans étiquette" }), "—");
});

test("autorise le glisser d une tache a faire vers en cours", () => {
  const tache = { id: "t3", titre: "Publier le suivi interne", statut: "a_faire", assigne_ids: ["p1"] };
  const verdict = T.peutDeplacerKanban(tache, "en_cours", {
    moiId: "p1",
    admin: false,
    tachesParId: { t3: tache },
  });
  assert.equal(verdict.ok, true);
  assert.equal(verdict.statut, "en_cours");
  assert.deepEqual(
    T.colonnesKanban().map((c) => c.statut),
    ["a_faire", "en_cours", "terminee", "approuvee"]
  );
});

test("refuse le glisser d une tache bloquee par un prerequis", () => {
  const prereq = { id: "t1", titre: "Préparer la page forfaits", statut: "en_cours" };
  const suivante = {
    id: "t2",
    titre: "Relire la page forfaits",
    statut: "a_faire",
    assigne_ids: ["p1"],
    prerequis_ids: ["t1"],
  };
  const verdict = T.peutDeplacerKanban(suivante, "en_cours", {
    moiId: "p1",
    admin: false,
    tachesParId: { t1: prereq, t2: suivante },
  });
  assert.equal(verdict.ok, false);
  assert.match(verdict.raison, /prérequis/i);
});

test("refuse l approbation par glisser si la personne n est pas responsable", () => {
  const tache = {
    id: "t4",
    titre: "Corriger le lien équipe",
    statut: "terminee",
    assigne_ids: ["p2"],
    controleur_id: "p1",
  };
  const refus = T.peutDeplacerKanban(tache, "approuvee", {
    moiId: "p2",
    admin: false,
    tachesParId: { t4: tache },
  });
  assert.equal(refus.ok, false);
  const accord = T.peutDeplacerKanban(tache, "approuvee", {
    moiId: "p1",
    admin: false,
    tachesParId: { t4: tache },
  });
  assert.equal(accord.ok, true);
  assert.equal(accord.action, "approuver");
});

test("autorise le retour d une tache en cours vers a faire", () => {
  const tache = { id: "t1", titre: "Préparer la page forfaits", statut: "en_cours", assigne_ids: ["p1"] };
  const verdict = T.peutDeplacerKanban(tache, "a_faire", {
    moiId: "p1",
    admin: false,
    tachesParId: { t1: tache },
  });
  assert.equal(verdict.ok, true);
  assert.equal(verdict.statut, "a_faire");
  assert.equal(T.statutKanbanCible("termine"), "terminee");
});

test("refuse un commentaire vide", () => {
  assert.equal(T.texteCommentaireValide("   "), false);
  assert.equal(T.nouveauCommentaire("t1", "p1", "  "), null);
  assert.equal(T.texteCommentaireValide("Les prix sont à jour."), true);
});

test("affiche le fil de commentaires d une tache dans l ordre", () => {
  const fil = T.commentairesDeTache(
    [
      { id: "c2", tache_id: "t1", auteur_id: "p2", texte: "Je relis ensuite.", cree_le: "2026-12-21T09:00:00Z" },
      { id: "c3", tache_id: "t2", auteur_id: "p1", texte: "Autre tâche.", cree_le: "2026-12-20T08:00:00Z" },
      { id: "c1", tache_id: "t1", auteur_id: "p1", texte: "Les prix sont à jour.", cree_le: "2026-12-20T12:00:00Z" },
    ],
    "t1"
  );
  assert.deepEqual(
    fil.map((c) => c.texte),
    ["Les prix sont à jour.", "Je relis ensuite."]
  );
});

test("refuse une piece jointe sans nom ou trop lourde", () => {
  assert.equal(T.pieceAcceptable({ nom: "  ", taille: 12 }), false);
  assert.equal(T.nouvellePiece("t1", "p1", { nom: "trop-gros.pdf", taille: 11 * 1024 * 1024 }), null);
  assert.equal(T.pieceAcceptable({ nom: "grille-prix.pdf", taille: 24800 }), true);
  assert.equal(T.libelleTaillePiece(24800), "24 Ko");
});

test("affiche et retire les pieces jointes d une tache", () => {
  const pieces = [
    { id: "pj2", tache_id: "t1", nom: "capture.png", taille: 1200, cree_le: "2026-12-21T09:00:00Z" },
    { id: "pj3", tache_id: "t2", nom: "autre.txt", taille: 20, cree_le: "2026-12-20T08:00:00Z" },
    { id: "pj1", tache_id: "t1", nom: "grille-prix.pdf", taille: 24800, cree_le: "2026-12-20T13:00:00Z" },
  ];
  assert.deepEqual(
    T.piecesDeTache(pieces, "t1").map((p) => p.nom),
    ["grille-prix.pdf", "capture.png"]
  );
  const ajout = T.nouvellePiece("t1", "p1", { name: "note.txt", size: 18, type: "text/plain" }, "2026-12-22T10:00:00Z");
  assert.equal(ajout.nom, "note.txt");
  assert.deepEqual(
    T.retirerPiece(pieces.concat([ajout]), "pj2").map((p) => p.id),
    ["pj3", "pj1", ajout.id]
  );
});

test("refuse un sprint sans dates valides", () => {
  assert.equal(T.datesSprintValides("2026-12-30", "2026-12-15"), false);
  assert.equal(T.nouveauSprintPlanifie({ nom: "3", debut: "", fin: "2027-01-12" }), null);
  const sprint = T.nouveauSprintPlanifie({
    nom: "3",
    debut: "2026-12-30",
    fin: "2027-01-12",
    projet_id: "site",
  });
  assert.equal(sprint.nom, "Sprint 3");
  assert.equal(sprint.etat, "planifie");
});

test("calcule la progression du sprint actif et refuse un second sprint actif", () => {
  const sprints = [
    { id: "sp1", nom: "Sprint 1", debut: "2026-12-15", fin: "2026-12-29", etat: "actif", projet_id: "site" },
    { id: "sp2", nom: "Sprint 2", debut: "2026-12-30", fin: "2027-01-12", etat: "planifie", projet_id: "site" },
  ];
  const taches = [
    { id: "t1", sprint: "Sprint 1", statut: "en_cours" },
    { id: "t2", sprint: "Sprint 1", statut: "terminee" },
    { id: "t3", statut: "a_faire" },
  ];
  assert.equal(T.sprintActifDe(sprints, "site").nom, "Sprint 1");
  assert.deepEqual(T.progressionSprint(T.tachesDuSprintPlanifie(taches, sprints[0])), {
    total: 2,
    faites: 1,
    pourcent: 50,
  });
  assert.equal(T.peutDemarrerSprint(sprints, sprints[1], "site").ok, false);
});

test("renvoie au backlog les taches non terminees a la cloture", () => {
  const apres = T.tachesApresCloture(
    [
      { id: "t1", titre: "S1 Préparer la page forfaits", sprint: "Sprint 1", statut: "en_cours" },
      { id: "t2", sprint: "Sprint 1", statut: "approuvee" },
    ],
    { nom: "Sprint 1" }
  );
  assert.equal(apres[0].sprint, "");
  assert.equal(apres[1].sprint, "Sprint 1");
});

test("separe les etiquettes du sprint et de la priorite", () => {
  assert.deepEqual(
    T.etiquettesLigne({
      sprint: "Sprint 1",
      priorite: "haute",
      etiquettes: ["MVP fonctionnel"],
      description: "Texte #catalogue",
    }),
    ["MVP fonctionnel", "catalogue"]
  );
});

test("prepare une notification pour les personnes concernees", () => {
  const tache = { id: "t1", titre: "Page forfaits", assigne_ids: ["p1", "p2"], controleur_id: "p3" };
  assert.deepEqual(T.destinatairesNotification(tache, "p1"), ["p2", "p3"]);
  const note = T.nouvelleNotification({
    type: "commentaire",
    tache_id: "t1",
    destinataire_id: "p2",
    auteur_id: "p1",
  });
  assert.equal(note.type, "commentaire");
  assert.equal(T.nouvelleNotification({ type: "inconnu", tache_id: "t1", destinataire_id: "p2" }), null);
  assert.equal(T.notificationsNonLues([note], "p2").length, 1);
  assert.match(T.texteNotification(note, tache), /commentaire/i);
});

test("affiche l historique d une tache avec auteur et changement", () => {
  const historique = [
    {
      tache_id: "t1",
      auteur_id: "p1",
      champ: "statut",
      ancien: "a_faire",
      nouveau: "en_cours",
      cree_le: "2026-12-20T11:00:00Z",
    },
    {
      tache_id: "t2",
      auteur_id: "p2",
      ancien_statut: "en_cours",
      nouveau_statut: "terminee",
      cree_le: "2026-12-21T11:00:00Z",
    },
  ];
  const liste = T.historiqueDeTache(historique, "t1");
  assert.equal(liste.length, 1);
  assert.equal(liste[0].nouveau, "en_cours");
  assert.match(
    T.texteHistorique(liste[0], { p1: { nom: "Camille Martin" } }),
    /Camille Martin a changé statut de a_faire à en_cours/
  );
});

test("accepte une piece jointe seulement si le fichier a un contenu", () => {
  assert.equal(T.pieceAvecContenu({ nom: "note.txt", taille: 12 }), false);
  assert.equal(
    T.pieceAvecContenu({ nom: "note.txt", taille: 12, contenu: "data:text/plain,bonjour" }),
    true
  );
  const piece = T.nouvellePiece("t1", "p1", {
    name: "note.txt",
    size: 12,
    type: "text/plain",
    contenu: "data:text/plain,bonjour",
  });
  assert.equal(T.pieceTelechargeable(piece), true);
  assert.equal(T.piecesDeTache([piece], "t1")[0].contenu, "data:text/plain,bonjour");
});

test("cherche un mot-cle dans le titre, la description, les commentaires et les etiquettes", () => {
  const tache = {
    id: "t1",
    titre: "Page forfaits",
    description: "Mettre a jour les prix",
    etiquettes: ["MVP"],
  };
  const commentaires = [{ tache_id: "t1", texte: "Relire le catalogue" }];
  assert.equal(T.tacheCorrespondRecherche(tache, "forfaits", [], "ALLO-1", commentaires), true);
  assert.equal(T.tacheCorrespondRecherche(tache, "prix", [], "ALLO-1", commentaires), true);
  assert.equal(T.tacheCorrespondRecherche(tache, "catalogue", [], "ALLO-1", commentaires), true);
  assert.equal(T.tacheCorrespondRecherche(tache, "mvp", [], "ALLO-1", commentaires), true);
  assert.equal(T.tacheCorrespondRecherche(tache, "introuvable", [], "ALLO-1", commentaires), false);
  assert.equal(T.tacheCorrespondRecherche(tache, "forfaits prix", [], "ALLO-1", commentaires), true);
  assert.equal(T.tacheCorrespondRecherche(tache, "forfaits introuvable", [], "ALLO-1", commentaires), false);
});

test("remplit les vues documents, archives, raccourcis et versions", () => {
  const taches = [
    { id: "t1", titre: "Page", description: "Texte utile", sprint: "Sprint 1", statut: "en_cours" },
    { id: "t2", titre: "Ancien", description: "", archivee: true },
  ];
  assert.equal(T.documentsDesTaches(taches).length, 1);
  assert.equal(T.tachesArchivees(taches)[0].id, "t2");
  assert.equal(T.raccourcisEquipe()[0].href, "taches.html");
  const versions = T.versionsDesSprints(
    [{ id: "sp1", nom: "Sprint 1", debut: "2026-12-15", fin: "2026-12-29", etat: "actif", projet_id: "site" }],
    taches,
    "site"
  );
  assert.equal(versions[0].nom, "Sprint 1");
  assert.equal(versions[0].total, 1);
});

test("choisit la vue a partir du hash de l adresse", () => {
  assert.equal(T.vueDepuisHash("#document", "toutes"), "document");
  assert.equal(T.vueDepuisHash("#rapport", "toutes"), "rapport");
  assert.equal(T.vueDepuisHash("#archives", "toutes"), "archives");
  assert.equal(T.vueDepuisHash("#liste", "toutes"), "liste");
  assert.equal(T.vueDepuisHash("#sprints", "toutes"), "sprints");
  assert.equal(T.vueDepuisHash("#epiques", "toutes"), "epiques");
  assert.equal(T.vueDepuisHash("#calendrier", "toutes"), "calendrier");
  assert.equal(T.vueDepuisHash("#pieces", "toutes"), "pieces");
  assert.equal(T.vueDepuisHash("#raccourcis", "toutes"), "raccourcis");
  assert.equal(T.vueDepuisHash("#versions", "toutes"), "versions");
  assert.equal(T.vueDepuisHash("#formulaire", "toutes"), "formulaire");
  assert.equal(T.vueDepuisHash("#chronologie", "toutes"), "chronologie");
  assert.equal(T.vueDepuisHash("#resume", "toutes"), "resume");
  assert.equal(T.vueDepuisHash("#tableau", "toutes"), "tableau");
  assert.equal(T.vueDepuisHash("#backlog", "toutes"), "backlog");
  assert.equal(T.vueDepuisHash("#developpement", "toutes"), "developpement");
  assert.equal(T.vueDepuisHash("", "toutes"), "backlog");
  assert.equal(T.vueDepuisHash("#inconnu", "toutes"), "backlog");
  assert.equal(T.vueDepuisHash("#tache-ALLO-1", "toutes"), "");
  assert.equal(T.vueDepuisHash("#document", "a-approuver"), "liste");
});

test("prepare les donnees a synchroniser depuis la base", () => {
  const pret = T.donneesASynchroniser({
    taches: [{ id: "t1" }],
    commentaires: [{ id: "c1" }],
    pieces: [{ id: "p1" }],
    notifications: [{ id: "n1" }],
    historique: [{ id: "h1" }],
  });
  assert.equal(pret.taches.length, 1);
  assert.equal(pret.commentaires.length, 1);
  assert.equal(pret.pieces.length, 1);
  assert.equal(pret.notifications.length, 1);
  assert.equal(pret.historique.length, 1);
  assert.deepEqual(T.donneesASynchroniser(null).taches, []);
});

test("restreint les actions selon le role admin, membre ou lecteur", () => {
  assert.equal(T.roleNormalise({ role: "responsable" }), "admin");
  assert.equal(T.roleNormalise({ role: "admin" }), "admin");
  assert.equal(T.roleNormalise({ role: "travailleur" }), "membre");
  assert.equal(T.roleNormalise({ role: "lecteur" }), "lecteur");
  assert.equal(T.peutLireRole("lecteur"), true);
  assert.equal(T.peutModifierRole("membre"), true);
  assert.equal(T.peutModifierRole("lecteur"), false);
  assert.equal(T.peutAdministrerRole("admin"), true);
  assert.equal(T.peutAdministrerRole("membre"), false);
  assert.equal(T.peutAgirSurTache("lecteur", { id: "t1" }), false);
  assert.equal(T.peutAgirSurTache("membre", { id: "t1" }), true);
  const refus = T.peutDeplacerKanban(
    { id: "t1", statut: "a_faire", assigne_ids: ["p1"] },
    "en_cours",
    { moiId: "p1", admin: false, role: "lecteur", tachesParId: {} }
  );
  assert.equal(refus.ok, false);
});

test("prepare la modification d une fiche existante", () => {
  assert.equal(T.titreTacheValide("Page forfaits"), true);
  assert.equal(T.titreTacheValide("  "), false);
  const changements = T.modificationsTache(
    { titre: "Ancien", description: "A", statut: "a_faire", sprint: "", etiquettes: ["MVP"], assigne_ids: ["p1"] },
    { titre: "Nouveau", description: "A", statut: "en_cours", sprint: "Sprint 1", etiquettes: ["MVP", "site"], assigne_ids: ["p2"] }
  );
  assert.equal(changements.length, 5);
  assert.equal(changements[0].champ, "titre");
  assert.equal(changements[1].champ, "statut");
});

test("prepare un courriel de notification pour l assigne", () => {
  const pret = T.courrielNotificationPret(
    { id: "p2", nom: "Noah Bernard" },
    "Nouveau commentaire : Page forfaits",
    "Nouveau commentaire : Page forfaits — Page forfaits"
  );
  assert.equal(pret.destinataire_id, "p2");
  assert.equal(pret.destinataire_nom, "Noah Bernard");
  assert.match(pret.sujet, /commentaire/);
  assert.equal(T.courrielNotificationPret({ nom: "" }, "Sujet", "Texte"), null);
});

test("combine la recherche par mot-cle avec les filtres avances", () => {
  const tache = {
    id: "t1",
    titre: "Page forfaits",
    description: "Mettre a jour les prix",
    statut: "en_cours",
    sprint: "Sprint 1",
    etiquettes: ["MVP"],
    echeance: "2026-12-20",
    assigne_ids: ["p1"],
  };
  const personnes = [{ id: "p1", nom: "Camille Martin" }];
  assert.equal(
    T.tacheCorrespondFiltres(tache, { recherche: "forfaits", statut: "en_cours", personneId: "p1", sprint: "Sprint 1", etiquette: "MVP" }, personnes, "ALLO-1", []),
    true
  );
  assert.equal(T.tacheCorrespondFiltres(tache, { recherche: "forfaits", statut: "a_faire" }, personnes, "ALLO-1", []), false);
  assert.equal(T.tacheCorrespondFiltres(tache, { etiquette: "site" }, personnes, "ALLO-1", []), false);
  assert.equal(T.tacheCorrespondFiltres(tache, { echeanceDebut: "2026-12-21" }, personnes, "ALLO-1", []), false);
  assert.equal(T.tacheCorrespondFiltres(tache, { echeanceFin: "2026-12-31" }, personnes, "ALLO-1", []), true);
  assert.equal(T.tacheCorrespondFiltres(tache, { echeance: "sans" }, personnes, "ALLO-1", []), false);
});

test("permet de definir et changer les passages du flux", () => {
  const defaut = T.fluxParDefaut();
  assert.equal(T.estFluxParDefaut(defaut), true);
  assert.equal(T.colonnesKanban().length, 4);
  const avecStatut = T.ajouterStatutFlux(defaut, { id: "bloque", libelle: "Bloquée" });
  assert.equal(avecStatut.statuts.some((s) => s.id === "bloque"), true);
  assert.equal(T.estFluxParDefaut(avecStatut), false);
  const avecPassage = T.ajouterTransitionFlux(avecStatut, "en_cours", "bloque");
  assert.equal(T.transitionAutorisee(avecPassage, "en_cours", "bloque"), true);
  const sansPassage = T.retirerTransitionFlux(avecPassage, "en_cours", "bloque");
  assert.equal(T.transitionAutorisee(sansPassage, "en_cours", "bloque"), false);
  const tache = { id: "t1", statut: "en_cours", assigne_ids: ["p1"] };
  const refus = T.peutDeplacerKanban(tache, "bloque", {
    moiId: "p1",
    admin: false,
    role: "membre",
    tachesParId: { t1: tache },
    flux: sansPassage,
  });
  assert.equal(refus.ok, false);
  const accord = T.peutDeplacerKanban(tache, "bloque", {
    moiId: "p1",
    admin: false,
    role: "membre",
    tachesParId: { t1: tache },
    flux: avecPassage,
  });
  assert.equal(accord.ok, true);
});

test("applique des droits fins selon les roles de l equipe", () => {
  assert.equal(T.roleNormalise({ role: "fondateur" }), "fondateur");
  assert.equal(T.roleNormalise({ role: "plateforme" }), "plateforme");
  assert.equal(T.roleNormalise({ role: "contenu" }), "contenu");
  assert.equal(T.roleNormalise({ role: "administration" }), "administration");
  assert.equal(T.aDroit("fondateur", "configurer_flux"), true);
  assert.equal(T.aDroit("plateforme", "configurer_flux"), true);
  assert.equal(T.aDroit("plateforme", "gerer_roles"), false);
  assert.equal(T.aDroit("administration", "gerer_roles"), true);
  assert.equal(T.aDroit("contenu", "saisir_temps"), true);
  assert.equal(T.aDroit("contenu", "assigner"), false);
  assert.equal(T.aDroit("lecteur", "modifier_tache"), false);
  assert.equal(T.peutModifierRole("contenu"), true);
  assert.equal(T.peutAdministrerRole("administration"), true);
});

test("enregistre et totalise le temps passe sur une tache", () => {
  assert.equal(T.minutesTempsValides(45), true);
  assert.equal(T.minutesTempsValides(0), false);
  assert.equal(T.nouvelleEntreeTemps({ tache_id: "t1", minutes: 0 }), null);
  const entree = T.nouvelleEntreeTemps({ tache_id: "t1", auteur_id: "p1", minutes: 45, note: "Prix" }, "2026-12-20T14:00:00Z");
  assert.equal(entree.minutes, 45);
  const liste = [entree, T.nouvelleEntreeTemps({ tache_id: "t1", minutes: 15 }, "2026-12-20T15:00:00Z")];
  assert.equal(T.tempsDeTache(liste, "t1").length, 2);
  assert.equal(T.totalMinutesTache(liste, "t1"), 60);
  assert.equal(T.formaterDuree(60), "1 h");
  assert.equal(T.formaterDuree(75), "1 h 15 min");
});

test("prepare des rapports par personne, statut, sprint et priorite", () => {
  const taches = [
    { id: "t1", statut: "en_cours", priorite: "haute", sprint: "Sprint 1", assigne_ids: ["p1"] },
    { id: "t2", statut: "a_faire", priorite: "normale", sprint: "", assigne_ids: ["p2"] },
  ];
  const personnes = { p1: { nom: "Camille Martin" }, p2: { nom: "Noah Bernard" } };
  const temps = [{ tache_id: "t1", minutes: 30 }];
  const rapport = T.rapportsDetailles(taches, personnes, temps);
  assert.equal(rapport.total, 2);
  assert.equal(rapport.minutes, 30);
  assert.equal(rapport.parStatut.some((x) => x.id === "en_cours" && x.n === 1), true);
  assert.equal(rapport.parPriorite.some((x) => x.id === "haute" && x.n === 1), true);
  assert.equal(rapport.parSprint.some((x) => x.id === "Sprint 1" && x.n === 1), true);
  assert.equal(rapport.parAssigne.some((x) => x.nom === "Camille Martin" && x.minutes === 30), true);
});

test("applique l assignation automatique et prepare un crochet d integration", () => {
  const tache = { id: "t9", titre: "Nouvelle demande", statut: "a_faire", assigne_ids: [], projet_id: "site" };
  const resultat = T.appliquerAutomatisations("creation", tache, T.automatisationsParDefaut(), {
    auteurId: "p1",
    integrations: [{ id: "int1", nom: "Journal interne", evenement: "tous", actif: true }],
  });
  assert.deepEqual(resultat.tache.assigne_ids, ["p1"]);
  assert.equal(resultat.crochets.length, 1);
  assert.equal(resultat.crochets[0].evenement, "creation");
  const statut = T.appliquerAutomatisations("statut", { id: "t1", statut: "en_cours", assigne_ids: ["p2"], controleur_id: "p1" }, T.automatisationsParDefaut(), {
    auteurId: "p2",
  });
  assert.equal(statut.notifications.length > 0, true);
  const crochet = T.preparerCrochetIntegration({ id: "int1" }, "statut", tache);
  assert.equal(crochet.integration_id, "int1");
  assert.equal(T.vueDepuisHash("#flux", "toutes"), "flux");
  assert.equal(T.vueDepuisHash("#automatisations", "toutes"), "automatisations");
});

test("seuls le fondateur et les cofondateurs ajoutent des membres", () => {
  assert.equal(T.peutGererMembres("fondateur"), true);
  assert.equal(T.peutGererMembres("admin"), true);
  ["plateforme", "administration", "contenu", "membre", "lecteur"].forEach((r) => {
    assert.equal(T.peutGererMembres(r), false);
    assert.equal(T.peutGererMembres(r, { peut_creer_membres: true }), false);
  });
  assert.equal(T.peutGererMembres("plateforme", { cofondateur: true }), true);
  assert.equal(T.peutAccorderDroitCreation("fondateur"), true);
  assert.equal(T.peutAccorderDroitCreation("administration"), false);
});

test("seul le fondateur ajoute un cofondateur ou un administrateur", () => {
  const essai = (type, role, auteur) => T.preparerNouveauMembre(
    { type: type, role: role, courriel: "essai@alloreception.ca", nom: "Essai Test", peut_creer_membres: true }, { role: auteur });
  assert.equal(essai("cofondateur", "plateforme", "fondateur").ok, true);
  assert.equal(essai("cofondateur", "plateforme", "administration").ok, false);
  assert.equal(essai("collaborateur", "admin", "administration").ok, false);
  assert.equal(essai("collaborateur", "plateforme", "administration").ok, true);
  assert.equal(essai("collaborateur", "plateforme", "fondateur").membre.peut_creer_membres, false);
  assert.equal(essai("invite", "admin", "plateforme").membre.role, "lecteur");
  assert.equal(essai("travailleur", "lecteur", "plateforme").membre.role, "membre");
  assert.equal(essai("etudiant", "lecteur", "plateforme").membre.role, "lecteur");
  assert.equal(essai("etudiant", "membre", "plateforme").membre.role, "membre");
  assert.equal(essai("inconnu", "membre", "fondateur").ok, false);
});

test("retirer un membre respecte les titres", () => {
  const chef = { user_id: "1", role: "fondateur" };
  const co = { user_id: "2", role: "plateforme", cofondateur: true };
  const co2 = { user_id: "3", role: "administration", cofondateur: true };
  const collab = { user_id: "4", role: "administration" };
  assert.equal(T.peutRetirerMembre("fondateur", chef, co), true);
  assert.equal(T.peutRetirerMembre("plateforme", co, collab), true);
  assert.equal(T.peutRetirerMembre("plateforme", co, co2), false);
  assert.equal(T.peutRetirerMembre("plateforme", co, chef), false);
  assert.equal(T.peutRetirerMembre("administration", collab, co), false);
  assert.equal(T.typesMembrePermis("fondateur")[0][0], "cofondateur");
  assert.equal(T.typesMembrePermis("administration").some((x) => x[0] === "cofondateur"), false);
});

test("cree une epique, y lie des taches et calcule l avancement", () => {
  const taches = [
    { id: "e1", titre: "Site public", type_ticket: "epique" },
    { id: "t1", titre: "Page forfaits", type_ticket: "tache", epique_id: "e1", statut: "approuvee" },
    { id: "t2", titre: "Relire", type_ticket: "sous_tache", parent_id: "t1", epique_id: "e1", statut: "a_faire" },
  ];
  assert.equal(T.estEpique(taches[0]), true);
  assert.equal(T.typeTicketNormalise(taches[2]), "sous_tache");
  assert.equal(T.tachesDeLEpique(taches, "e1").length, 2);
  assert.equal(T.progressionEpique(taches, "e1").faites, 1);
  assert.equal(T.progressionEpique(taches, "e1").pourcent, 50);
  assert.equal(T.vueDepuisHash("#epiques", "toutes"), "epiques");
});

test("refuse une hierarchie parent qui boucle", () => {
  const parId = {
    t1: { id: "t1", parent_id: "" },
    t2: { id: "t2", parent_id: "t1" },
    t3: { id: "t3", parent_id: "t2" },
  };
  assert.equal(T.parentTacheValide("t1", "t1", parId), false);
  assert.equal(T.parentTacheValide("t1", "t3", parId), false);
  assert.equal(T.parentTacheValide("t3", "t1", parId), true);
  assert.equal(T.parentTacheValide("t2", "", parId), true);
});

test("combine la recherche plein texte avec le filtre d epique et de type", () => {
  const tache = {
    id: "t2",
    titre: "Relire la page forfaits",
    description: "Relecture finale",
    statut: "a_faire",
    type_ticket: "sous_tache",
    parent_id: "t1",
    epique_id: "e1",
    etiquettes: ["catalogue"],
  };
  assert.equal(
    T.tacheCorrespondFiltres(tache, { recherche: "relire catalogue", epiqueId: "e1", typeTicket: "sous_tache" }, [], "ALLO-2", []),
    true
  );
  assert.equal(T.tacheCorrespondFiltres(tache, { epiqueId: "e2" }, [], "ALLO-2", []), false);
  assert.equal(T.tacheCorrespondFiltres(tache, { typeTicket: "epique" }, [], "ALLO-2", []), false);
});

test("normalise les widgets du tableau de bord personnel", () => {
  assert.deepEqual(T.normaliserWidgetsTableau(["epiques", "inconnu", "epiques", "charge"]), ["epiques", "charge"]);
  assert.deepEqual(T.normaliserWidgetsTableau([]), T.widgetsTableauDefaut());
  assert.equal(T.widgetsTableauDefaut().indexOf("epiques") !== -1, true);
});

test("cherche dans les titres et descriptions seulement", () => {
  const tache = { titre: "Relire la page forfaits", description: "Catalogue interne" };
  assert.equal(T.tacheCorrespondPleinTexte(tache, "relire catalogue"), true);
  assert.equal(T.tacheCorrespondPleinTexte(tache, "commentaire"), false);
  assert.equal(
    T.tacheCorrespondFiltres(
      { id: "t1", titre: "Relire", description: "Prix", statut: "a_faire" },
      { recherche: "prix", pleinTexte: true },
      [],
      "ALLO-1",
      [{ tache_id: "t1", texte: "prix dans un commentaire" }]
    ),
    true
  );
  assert.equal(
    T.tacheCorrespondFiltres(
      { id: "t1", titre: "Relire", description: "Catalogue", statut: "a_faire" },
      { recherche: "prix", pleinTexte: true },
      [],
      "ALLO-1",
      [{ tache_id: "t1", texte: "prix dans un commentaire" }]
    ),
    false
  );
});

test("enregistre et reapplique une recherche favorite", () => {
  const favorite = T.nouvelleRechercheFavorite("Forfaits en cours", {
    recherche: "forfaits",
    statut: "en_cours",
    personneId: "p1",
    epiqueId: "e1",
    etiquette: "MVP",
    echeance: "retard",
  }, "2026-12-30T16:00:00Z");
  assert.equal(favorite.nom, "Forfaits en cours");
  assert.equal(T.nomRechercheFavoriteValide("A"), false);
  const liste = T.normaliserRecherchesFavorites([favorite, { id: "x", nom: "A" }]);
  assert.equal(liste.length, 1);
  const filtres = { recherche: "", statut: "", personneId: "" };
  T.appliquerRechercheFavorite(filtres, favorite);
  assert.equal(filtres.recherche, "forfaits");
  assert.equal(filtres.statut, "en_cours");
  assert.equal(filtres.personneId, "p1");
  assert.equal(filtres.epiqueId, "e1");
});

test("calcule la velocite, le burndown et le temps par personne", () => {
  const taches = [
    { id: "t1", sprint: "Sprint 1", statut: "approuvee", estimation: 3, approuvee_le: "2026-12-16T10:00:00Z" },
    { id: "t2", sprint: "Sprint 1", statut: "en_cours", estimation: 2 },
    { id: "t3", sprint: "Sprint 2", statut: "a_faire", estimation: 1 },
  ];
  const sprints = [
    { id: "sp1", nom: "Sprint 1", debut: "2026-12-15", fin: "2026-12-17" },
    { id: "sp2", nom: "Sprint 2", debut: "2026-12-30", fin: "2027-01-02" },
  ];
  const velocite = T.velociteParSprint(taches, sprints);
  assert.equal(velocite.some((x) => x.nom === "Sprint 1" && x.points === 3 && x.livrees === 1), true);
  const burn = T.burndownSprint(taches, sprints[0], "2026-12-30");
  assert.equal(burn.length, 3);
  assert.equal(burn[0].total, 5);
  assert.equal(burn[0].restant, 5);
  assert.equal(burn[2].restant, 2);
  const temps = T.tempsParPersonne(
    [
      { tache_id: "t1", auteur_id: "p1", minutes: 45 },
      { tache_id: "t2", auteur_id: "p1", minutes: 15 },
      { tache_id: "t3", auteur_id: "p2", minutes: 20 },
    ],
    { p1: { nom: "Camille Martin" }, p2: { nom: "Noah Bernard" } },
    taches
  );
  assert.equal(temps[0].nom, "Camille Martin");
  assert.equal(temps[0].minutes, 60);
});

test("exporte les taches filtrees en CSV et valide une URL de crochet", () => {
  const csv = T.tachesVersCsv(
    [{ id: "t1", titre: "Relire, page", description: "Dit \"ok\"", statut: "en_cours", sprint: "Sprint 1", assigne_ids: ["p1"] }],
    { t1: "ALLO-1" },
    { p1: { nom: "Camille Martin" } }
  );
  assert.match(csv, /^cle,titre,description/);
  assert.match(csv, /"Relire, page"/);
  assert.match(csv, /Camille Martin/);
  assert.equal(T.urlWebhookValide("https://exemple.com/hook"), true);
  assert.equal(T.urlWebhookValide("http://exemple.com/hook"), false);
  assert.equal(T.urlWebhookValide("https://127.0.0.1/hook"), false);
  assert.equal(T.evenementIntegrationValide("commentaire"), true);
  const crochet = T.preparerCrochetIntegration({ id: "int1", url: "https://exemple.com/hook" }, "commentaire", {
    id: "t1",
    titre: "Relire",
    statut: "en_cours",
  });
  assert.equal(crochet.url, "https://exemple.com/hook");
  assert.equal(crochet.evenement, "commentaire");
});

test("prefixe d'une apostrophe les champs CSV qui commencent par une formule", () => {
  const csv = T.tachesVersCsv(
    [
      { id: "t1", titre: "=CMD()", description: "+1+1", statut: "a_faire" },
      { id: "t2", titre: "-2+3", description: "@SUM(A1)", statut: "a_faire" },
    ],
    { t1: "ALLO-1", t2: "ALLO-2" },
    {}
  );
  assert.match(csv, /'=CMD\(\)/);
  assert.match(csv, /'\+1\+1/);
  assert.match(csv, /'-2\+3/);
  assert.match(csv, /'@SUM\(A1\)/);
  assert.equal(csv.includes(",=CMD()"), false);
  assert.equal(csv.includes(",+1+1"), false);
  assert.equal(csv.includes(",-2+3"), false);
  assert.equal(csv.includes(",@SUM(A1)"), false);
});
