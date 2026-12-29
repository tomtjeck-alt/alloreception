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
  assert.equal(T.libellePriorite({ priorite: "normale" }), "Medium");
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
  assert.equal(defaut[5].nom, "Formulaires");
  assert.equal(defaut[6].nom, "Développement");
  assert.equal(defaut[7].nom, "Chronologie");
  assert.equal(defaut[8].nom, "Documents");
  assert.equal(defaut[9].nom, "Rapports");
  const monte = T.deplacerOngletVersHaut(defaut, "rapport");
  assert.equal(monte[8].id, "rapport");
  const descend = T.deplacerOngletVersBas(defaut, "developpement");
  assert.equal(descend[7].id, "developpement");
  assert.equal(T.renommerOnglet(defaut, "rapport", "Rapports")[9].nom, "Rapports");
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
