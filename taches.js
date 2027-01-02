// Plateforme de tâches Allo Réception.
// Réutilise les comptes Supabase et les tâches de l'espace équipe.
(function (racine) {
  "use strict";

  function initialeDepuisNom(nom) {
    const texte = String(nom || "").trim();
    return texte ? texte.charAt(0).toUpperCase() : "?";
  }

  function nomComplet(personne) {
    return String((personne && (personne.nom_affiche || personne.nom)) || "").trim() || "Sans nom";
  }

  function libelleAssigne(personne) {
    const nom = nomComplet(personne);
    return initialeDepuisNom(nom) + " " + nom;
  }

  function libelleAssignes(personnes) {
    const liste = (personnes || []).filter(Boolean).slice(0, 2);
    if (!liste.length) return "? Sans nom";
    return liste.map(libelleAssigne).join(" · ");
  }

  function titreAvecAssignes(personnes, titre) {
    return libelleAssignes(personnes) + " · " + String(titre || "");
  }

  function estApprouvee(tache) {
    if (!tache) return false;
    if (tache.statut === "approuvee" || tache.approuvee_le) return true;
    return tache.points != null && Number(tache.points) > 0;
  }

  function statutNormalise(tache) {
    if (estApprouvee(tache)) return "approuvee";
    const brut = String((tache && tache.statut) || "a_faire");
    if (brut === "termine" || brut === "terminee") return "terminee";
    if (brut === "en_cours") return "en_cours";
    if (brut === "a_faire") return "a_faire";
    if (brut === "approuvee") return "approuvee";
    if (/^[a-z][a-z0-9_]{1,39}$/.test(brut)) return brut;
    return "a_faire";
  }

  function libelleStatut(tache, flux) {
    const statut = statutNormalise(tache);
    const depuisFlux = libelleStatutFlux(flux, statut);
    if (depuisFlux) return depuisFlux;
    if (statut === "terminee") return "Revue en cours";
    if (statut === "approuvee") return "Approuvée";
    if (statut === "en_cours") return "En cours";
    if (statut === "a_faire") return "À faire";
    return statut.replace(/_/g, " ");
  }

  function estMarqueeTerminee(tache) {
    const statut = statutNormalise(tache);
    return statut === "terminee" || statut === "approuvee";
  }

  function prerequisOuverts(tache, tachesParId) {
    const ids = (tache && tache.prerequis_ids) || [];
    return ids
      .map((id) => tachesParId[id])
      .filter((p) => p && !estMarqueeTerminee(p));
  }

  function estBloquee(tache, tachesParId) {
    if (!tache || statutNormalise(tache) !== "a_faire") return false;
    return prerequisOuverts(tache, tachesParId || {}).length > 0;
  }

  function peutDemarrer(tache, tachesParId) {
    return statutNormalise(tache) === "a_faire" && !estBloquee(tache, tachesParId);
  }

  function texteBlocage(tache, tachesParId) {
    const ouverts = prerequisOuverts(tache, tachesParId || {});
    if (!ouverts.length) return "";
    return "Attend : " + ouverts.map((p) => p.titre || "prérequis").join(", ");
  }

  function trierParOrdre(taches) {
    return (taches || []).slice().sort((a, b) => {
      const oa = Number(a.ordre || 0);
      const ob = Number(b.ordre || 0);
      if (oa !== ob) return oa - ob;
      return String(a.cree_le || "").localeCompare(String(b.cree_le || ""));
    });
  }

  function trierPrerequisPuisDependantes(taches) {
    const liste = trierParOrdre(taches);
    const parId = {};
    liste.forEach((t) => {
      if (t && t.id) parId[t.id] = t;
    });
    const visites = {};
    const sortie = [];
    function visiter(tache, pile) {
      if (!tache || !tache.id || visites[tache.id]) return;
      if (pile[tache.id]) return;
      pile[tache.id] = true;
      (tache.prerequis_ids || []).forEach((id) => visiter(parId[id], pile));
      visites[tache.id] = true;
      sortie.push(tache);
      delete pile[tache.id];
    }
    liste.forEach((t) => visiter(t, {}));
    return sortie;
  }

  function peutOuvrir(tache, tachesParId) {
    if (!tache) return false;
    const ids = tache.prerequis_ids || [];
    if (!ids.length) return true;
    return ids.every((id) => {
      const prereq = (tachesParId || {})[id];
      return !!(prereq && estMarqueeTerminee(prereq));
    });
  }

  function texteOuvertureBloquee(tache, tachesParId) {
    if (peutOuvrir(tache, tachesParId)) return "";
    const noms = (tache.prerequis_ids || [])
      .map((id) => {
        const p = (tachesParId || {})[id];
        return (p && p.titre) || "prérequis";
      });
    return "Cette tâche ne peut pas être ouverte tant que le prérequis n’est pas marqué terminé : " + noms.join(", ");
  }

  function initialesADroite(personnes) {
    const liste = (personnes || []).filter(Boolean).slice(0, 2);
    if (!liste.length) return "?";
    return liste
      .map((p) => String(p.initiale || initialeDepuisNom(nomComplet(p))).slice(0, 2).toUpperCase())
      .join(" ");
  }

  function normaliserAssignes(ids) {
    const vus = {};
    const liste = [];
    (ids || []).forEach((id) => {
      const valeur = String(id || "").trim();
      if (!valeur || vus[valeur]) return;
      vus[valeur] = true;
      liste.push(valeur);
    });
    return liste.slice(0, 2);
  }

  function statutPourNouvellesTables(statut) {
    const brut = String(statut || "");
    if (brut === "termine" || brut === "terminee") return "terminee";
    if (brut === "approuvee") return "approuvee";
    if (brut === "en_cours") return "en_cours";
    return "a_faire";
  }

  function normaliserPrerequis(ids, tacheId) {
    const vus = {};
    const liste = [];
    (ids || []).forEach((id) => {
      const valeur = String(id || "").trim();
      if (!valeur || valeur === String(tacheId || "") || vus[valeur]) return;
      vus[valeur] = true;
      liste.push(valeur);
    });
    return liste;
  }

  function extraireSprintDepuisTitre(titre) {
    const texte = String(titre || "");
    const crochet = texte.match(/\[sprint\s*([^\]]+)\]/i);
    if (crochet) return "Sprint " + String(crochet[1]).trim();
    const prefixe = texte.match(/^(?:sprint\s+|s)(\d+)\b/i);
    if (prefixe) return "Sprint " + prefixe[1];
    return "";
  }

  function titreAffiche(tache) {
    const brut = String((tache && tache.titre) || "").trim();
    const sansCrochet = brut.replace(/^\[sprint\s*[^\]]+\]\s*/i, "").trim();
    const sansPrefixe = sansCrochet.replace(/^(?:sprint\s+|s)\d+\b[\s:.\-–—]*/i, "").trim();
    return sansPrefixe || brut;
  }

  function sprintDe(tache) {
    if (!tache) return "";
    const brut = String(tache.sprint || "").trim();
    if (brut) return /^sprint\b/i.test(brut) ? brut : "Sprint " + brut;
    const depuisTitre = extraireSprintDepuisTitre(tache.titre);
    if (depuisTitre) return depuisTitre;
    if (statutNormalise(tache) === "en_cours") return "Sprint en cours";
    return "";
  }

  function etiquettesDe(tache) {
    const liste = [];
    const vus = {};
    function ajouter(valeur) {
      const texte = String(valeur || "").trim();
      if (!texte || vus[texte.toLowerCase()]) return;
      vus[texte.toLowerCase()] = true;
      liste.push(texte);
    }
    const brut = tache && (tache.etiquettes || tache.labels);
    if (Array.isArray(brut)) brut.forEach(ajouter);
    else if (brut) String(brut).split(/[,;]/).forEach(ajouter);
    const sprint = sprintDe(tache);
    if (sprint) ajouter(sprint);
    if (tache && tache.priorite) ajouter(tache.priorite);
    const tags = String((tache && tache.description) || "").match(/#[\wÀ-ÿ-]+/g) || [];
    tags.forEach((tag) => ajouter(tag.slice(1)));
    return liste;
  }

  function colonnesListe() {
    return [
      "Tickets",
      "Personne",
      "Sprint",
      "Étiquettes",
      "Rapporteur",
      "Priorité",
      "État",
      "Résolution",
      "Création",
      "Mise à jour",
      "Date d’échéance",
    ];
  }

  function texteSprintListe(tache) {
    return sprintCourt(tache) || "—";
  }

  function texteEtiquettesListe(tache) {
    const liste = etiquettesLigne(tache);
    return liste.length ? liste.join(", ") : "—";
  }

  function colonnesKanban(flux) {
    const courant = flux && Array.isArray(flux.statuts) && flux.statuts.length ? flux : fluxParDefaut();
    return courant.statuts.map((s) => ({ statut: s.id, libelle: s.libelle }));
  }

  function statutKanbanCible(statut) {
    const brut = String(statut || "");
    if (brut === "termine" || brut === "terminee") return "terminee";
    if (brut === "en_cours") return "en_cours";
    if (brut === "approuvee") return "approuvee";
    if (brut === "a_faire") return "a_faire";
    if (/^[a-z][a-z0-9_]{1,39}$/.test(brut)) return brut;
    return "";
  }

  function personneAssignee(tache, moiId) {
    if (!tache || !moiId) return false;
    const ids = tache.assigne_ids || [];
    return ids.indexOf(moiId) !== -1 || tache.collaborateur_id === moiId;
  }

  function peutDeplacerKanban(tache, statutCible, contexte) {
    const ctx = contexte || {};
    const flux = ctx.flux && Array.isArray(ctx.flux.statuts) ? ctx.flux : null;
    const cible = statutKanbanCible(statutCible);
    if (!tache || !cible) return { ok: false, raison: "Colonne inconnue." };
    const actuel = statutNormalise(tache);
    if (actuel === cible) return { ok: false, raison: "La tâche est déjà dans cette colonne." };
    const parId = ctx.tachesParId || {};
    if (!peutOuvrir(tache, parId)) {
      return { ok: false, raison: texteOuvertureBloquee(tache, parId) };
    }
    const assigne = personneAssignee(tache, ctx.moiId);
    const controle = !!(tache.controleur_id && ctx.moiId && tache.controleur_id === ctx.moiId);
    const admin = !!ctx.admin || aDroit(ctx.role, "approuver");
    if (ctx.role === "lecteur" || (ctx.role && !peutModifierRole(ctx.role))) {
      return { ok: false, raison: "Un lecteur ne peut pas déplacer une tâche." };
    }
    if (flux && !estFluxParDefaut(flux)) {
      if (!transitionAutorisee(flux, actuel, cible)) {
        return { ok: false, raison: "Ce passage n’est pas autorisé par le flux du projet." };
      }
      if (cible === "en_cours" && !peutDemarrer(tache, parId) && actuel === "a_faire") {
        return {
          ok: false,
          raison: "La tâche dépendante ne peut pas passer à En cours tant que le prérequis n’est pas marqué Terminée.",
        };
      }
      if (cible === "approuvee") {
        if (!admin && !controle) return { ok: false, raison: "Seul le responsable de cette tâche peut l’approuver." };
        return { ok: true, action: "approuver", points: 1 };
      }
      if (!assigne && !admin) return { ok: false, raison: "Seule la personne assignée peut déplacer cette tâche." };
      return { ok: true, action: "statut", statut: cible === "terminee" ? "termine" : cible };
    }

    if (cible === "en_cours") {
      if (actuel !== "a_faire") return { ok: false, raison: "Seule une tâche À faire peut passer En cours." };
      if (!assigne && !admin) return { ok: false, raison: "Seule la personne assignée peut déplacer cette tâche." };
      if (!peutDemarrer(tache, parId)) {
        return {
          ok: false,
          raison: "La tâche dépendante ne peut pas passer à En cours tant que le prérequis n’est pas marqué Terminée.",
        };
      }
      return { ok: true, action: "statut", statut: "en_cours" };
    }

    if (cible === "terminee") {
      if (actuel !== "en_cours") return { ok: false, raison: "Seule une tâche En cours peut passer en revue." };
      if (!assigne && !admin) return { ok: false, raison: "Seule la personne assignée peut marquer cette tâche terminée." };
      return { ok: true, action: "statut", statut: "termine" };
    }

    if (cible === "approuvee") {
      if (actuel !== "terminee") return { ok: false, raison: "Seule une tâche en revue peut être approuvée." };
      if (!admin && !controle) return { ok: false, raison: "Seul le responsable de cette tâche peut l’approuver." };
      return { ok: true, action: "approuver", points: 1 };
    }

    if (cible === "a_faire") {
      if (actuel !== "en_cours") return { ok: false, raison: "On ne peut ramener ici qu’une tâche En cours." };
      if (!assigne && !admin) return { ok: false, raison: "Seule la personne assignée peut déplacer cette tâche." };
      return { ok: true, action: "statut", statut: "a_faire" };
    }

    return { ok: false, raison: "Déplacement impossible." };
  }

  function texteCommentaireValide(texte) {
    const propre = String(texte || "").trim();
    return propre.length >= 1 && propre.length <= 2000;
  }

  function normaliserCommentaire(commentaire) {
    return {
      id: String((commentaire && commentaire.id) || ""),
      tache_id: String((commentaire && commentaire.tache_id) || ""),
      auteur_id: String((commentaire && (commentaire.auteur_id || commentaire.user_id)) || ""),
      texte: String((commentaire && (commentaire.texte || commentaire.contenu)) || "").trim(),
      cree_le: (commentaire && commentaire.cree_le) || "",
    };
  }

  function commentairesDeTache(commentaires, tacheId) {
    return (commentaires || [])
      .map(normaliserCommentaire)
      .filter((c) => c.tache_id === String(tacheId || "") && c.texte)
      .sort((a, b) => String(a.cree_le).localeCompare(String(b.cree_le)));
  }

  function nouveauCommentaire(tacheId, auteurId, texte, maintenant) {
    if (!tacheId || !texteCommentaireValide(texte)) return null;
    const quand = maintenant || new Date().toISOString();
    return {
      id: "c-" + String(quand),
      tache_id: String(tacheId),
      auteur_id: String(auteurId || ""),
      texte: String(texte).trim(),
      cree_le: quand,
    };
  }

  const TAILLE_PIECE_MAX = 10 * 1024 * 1024;

  function nomPieceValide(nom) {
    const propre = String(nom || "").trim();
    return propre.length >= 1 && propre.length <= 180 && !/[\\/]/.test(propre);
  }

  function pieceAcceptable(fichier) {
    if (!fichier || !nomPieceValide(fichier.nom || fichier.name)) return false;
    const taille = Number(fichier.taille != null ? fichier.taille : fichier.size);
    return Number.isFinite(taille) && taille >= 0 && taille <= TAILLE_PIECE_MAX;
  }

  function normaliserPiece(piece) {
    return {
      id: String((piece && piece.id) || ""),
      tache_id: String((piece && piece.tache_id) || ""),
      auteur_id: String((piece && (piece.auteur_id || piece.user_id)) || ""),
      nom: String((piece && (piece.nom || piece.name)) || "").trim(),
      taille: Number((piece && (piece.taille != null ? piece.taille : piece.size)) || 0),
      type_mime: String((piece && (piece.type_mime || piece.type)) || ""),
      contenu: String((piece && (piece.contenu || piece.url)) || ""),
      chemin: String((piece && piece.chemin) || ""),
      cree_le: (piece && piece.cree_le) || "",
    };
  }

  function piecesDeTache(pieces, tacheId) {
    return (pieces || [])
      .map(normaliserPiece)
      .filter((p) => p.tache_id === String(tacheId || "") && nomPieceValide(p.nom))
      .sort((a, b) => String(a.cree_le).localeCompare(String(b.cree_le)));
  }

  function nouvellePiece(tacheId, auteurId, fichier, maintenant) {
    if (!tacheId || !pieceAcceptable(fichier)) return null;
    const quand = maintenant || new Date().toISOString();
    return {
      id: "pj-" + String(quand),
      tache_id: String(tacheId),
      auteur_id: String(auteurId || ""),
      nom: String(fichier.nom || fichier.name).trim(),
      taille: Number(fichier.taille != null ? fichier.taille : fichier.size),
      type_mime: String(fichier.type_mime || fichier.type || ""),
      contenu: String(fichier.contenu || fichier.url || ""),
      chemin: String(fichier.chemin || ""),
      cree_le: quand,
    };
  }

  function retirerPiece(pieces, pieceId) {
    return (pieces || []).filter((p) => String(p.id) !== String(pieceId));
  }

  function libelleTaillePiece(octets) {
    const n = Number(octets) || 0;
    if (n < 1024) return n + " o";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " Ko";
    return (Math.round((n / (1024 * 1024)) * 10) / 10).toString().replace(".", ",") + " Mo";
  }

  function nomSprintValide(nom) {
    const propre = String(nom || "").trim();
    const nomFinal = /^sprint\b/i.test(propre) ? propre : propre ? "Sprint " + propre : "";
    return propre.length >= 1 && nomFinal.length >= 2 && nomFinal.length <= 40;
  }

  function datesSprintValides(debut, fin) {
    const d = String(debut || "").trim();
    const f = String(fin || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
    return f >= d;
  }

  function normaliserSprintPlanifie(sprint) {
    const etatBrut = String((sprint && (sprint.etat || sprint.statut)) || "planifie");
    const etatOk = etatBrut === "actif" || etatBrut === "clos" ? etatBrut : "planifie";
    return {
      id: String((sprint && sprint.id) || ""),
      nom: String((sprint && sprint.nom) || "").trim(),
      debut: String((sprint && sprint.debut) || "").trim(),
      fin: String((sprint && sprint.fin) || "").trim(),
      etat: etatOk,
      projet_id: String((sprint && sprint.projet_id) || ""),
    };
  }

  function nouveauSprintPlanifie(champs, maintenant) {
    const nom = String((champs && champs.nom) || "").trim();
    const debut = String((champs && champs.debut) || "").trim();
    const fin = String((champs && champs.fin) || "").trim();
    if (!nomSprintValide(nom) || !datesSprintValides(debut, fin)) return null;
    return {
      id: "sp-" + String(maintenant || Date.now()),
      nom: /^sprint\b/i.test(nom) ? nom : "Sprint " + nom,
      debut: debut,
      fin: fin,
      etat: "planifie",
      projet_id: String((champs && champs.projet_id) || ""),
    };
  }

  function sprintsDuProjet(sprints, projetId) {
    const id = String(projetId || "");
    return (sprints || [])
      .map(normaliserSprintPlanifie)
      .filter((s) => s.nom && (!id || !s.projet_id || s.projet_id === id));
  }

  function sprintActifDe(sprints, projetId) {
    return sprintsDuProjet(sprints, projetId).find((s) => s.etat === "actif") || null;
  }

  function nomSprintChamp(tache) {
    const brut = String((tache && tache.sprint) || "").trim();
    if (!brut) return "";
    return /^sprint\b/i.test(brut) ? brut : "Sprint " + brut;
  }

  function tachesDuSprintPlanifie(taches, sprint) {
    const nom = sprintDe({ sprint: sprint && sprint.nom });
    if (!nom) return [];
    return (taches || []).filter((t) => (nomSprintChamp(t) || sprintDe(t)) === nom);
  }

  function progressionSprint(taches) {
    const liste = taches || [];
    const total = liste.length;
    const faites = liste.filter((t) => estMarqueeTerminee(t)).length;
    return {
      total: total,
      faites: faites,
      pourcent: total ? Math.round((faites / total) * 100) : 0,
    };
  }

  function peutDemarrerSprint(sprints, sprint, projetId) {
    const cible = normaliserSprintPlanifie(sprint);
    if (!cible.id || cible.etat !== "planifie") return { ok: false, raison: "Seul un sprint planifié peut démarrer." };
    if (sprintActifDe(sprints, projetId || cible.projet_id)) {
      return { ok: false, raison: "Un sprint est déjà actif. Clôturez-le avant d’en démarrer un autre." };
    }
    return { ok: true };
  }

  function tachesApresCloture(taches, sprint) {
    const nom = sprintDe({ sprint: sprint && sprint.nom });
    return (taches || []).map((t) => {
      if ((nomSprintChamp(t) || sprintDe(t)) !== nom) return t;
      if (estMarqueeTerminee(t)) return t;
      return Object.assign({}, t, { sprint: "" });
    });
  }

  const TYPES_NOTIFICATION = ["creation", "assignation", "statut", "commentaire", "piece", "modification"];

  function typeNotificationValide(type) {
    return TYPES_NOTIFICATION.indexOf(String(type || "")) !== -1;
  }

  function destinatairesNotification(tache, auteurId) {
    const ids = [];
    const vus = {};
    function ajouter(id) {
      const valeur = String(id || "").trim();
      if (!valeur || valeur === String(auteurId || "") || vus[valeur]) return;
      vus[valeur] = true;
      ids.push(valeur);
    }
    ((tache && tache.assigne_ids) || []).forEach(ajouter);
    if (tache && tache.collaborateur_id) ajouter(tache.collaborateur_id);
    if (tache && tache.controleur_id) ajouter(tache.controleur_id);
    return ids;
  }

  function nouvelleNotification(champs, maintenant) {
    const type = String((champs && champs.type) || "");
    const tacheId = String((champs && champs.tache_id) || "");
    const destinataireId = String((champs && champs.destinataire_id) || "");
    if (!typeNotificationValide(type) || !tacheId || !destinataireId) return null;
    const quand = maintenant || new Date().toISOString();
    return {
      id: "n-" + String(quand) + "-" + destinataireId + "-" + type,
      type: type,
      tache_id: tacheId,
      destinataire_id: destinataireId,
      auteur_id: String((champs && champs.auteur_id) || ""),
      texte: String((champs && champs.texte) || "").trim(),
      lue: !!(champs && champs.lue),
      cree_le: quand,
    };
  }

  function notificationsPourPersonne(notifications, personneId) {
    return (notifications || [])
      .filter((n) => n && String(n.destinataire_id) === String(personneId || ""))
      .slice()
      .sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
  }

  function notificationsNonLues(notifications, personneId) {
    return notificationsPourPersonne(notifications, personneId).filter((n) => !n.lue);
  }

  function texteNotification(notification, tache) {
    if (notification && notification.texte) return notification.texte;
    const titre = (tache && (tache.titre || tache.cle)) || "une tâche";
    const type = notification && notification.type;
    if (type === "creation") return "Nouvelle tâche : " + titre;
    if (type === "assignation") return "Tâche assignée : " + titre;
    if (type === "statut") return "Statut changé : " + titre;
    if (type === "commentaire") return "Nouveau commentaire : " + titre;
    if (type === "piece") return "Pièce jointe ajoutée : " + titre;
    if (type === "modification") return "Tâche modifiée : " + titre;
    return "Mise à jour : " + titre;
  }

  function nouvelleEntreeHistorique(champs, maintenant) {
    const tacheId = String((champs && champs.tache_id) || "");
    const champ = String((champs && (champs.champ || champs.nouveau_statut)) || "").trim();
    if (!tacheId || !champ) return null;
    const quand = maintenant || new Date().toISOString();
    return {
      id: "h-" + String(quand) + "-" + champ,
      tache_id: tacheId,
      auteur_id: String((champs && champs.auteur_id) || ""),
      champ: champ,
      ancien: String((champs && (champs.ancien != null ? champs.ancien : champs.ancien_statut)) || ""),
      nouveau: String((champs && (champs.nouveau != null ? champs.nouveau : champs.nouveau_statut)) || ""),
      cree_le: quand,
    };
  }

  function historiqueDeTache(historique, tacheId) {
    return (historique || [])
      .map((entree) =>
        nouvelleEntreeHistorique(
          {
            tache_id: entree && entree.tache_id,
            auteur_id: entree && entree.auteur_id,
            champ: (entree && (entree.champ || (entree.nouveau_statut ? "statut" : ""))) || "",
            ancien: entree && (entree.ancien != null ? entree.ancien : entree.ancien_statut),
            nouveau: entree && (entree.nouveau != null ? entree.nouveau : entree.nouveau_statut),
          },
          (entree && entree.cree_le) || ""
        )
      )
      .filter((entree) => entree && entree.tache_id === String(tacheId || ""))
      .sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
  }

  function texteHistorique(entree, personnes) {
    const auteur = personnes && personnes[entree && entree.auteur_id];
    const nom = auteur ? nomComplet(auteur) : "Membre";
    const champ = (entree && entree.champ) || "champ";
    const ancien = (entree && entree.ancien) || "vide";
    const nouveau = (entree && entree.nouveau) || "vide";
    const quand = entree && entree.cree_le ? formaterDateCourte(entree.cree_le) : "";
    return nom + " a changé " + champ + " de " + ancien + " à " + nouveau + (quand ? " · " + quand : "");
  }

  function pieceAvecContenu(fichier) {
    if (!pieceAcceptable(fichier)) return false;
    const contenu = fichier && (fichier.contenu || fichier.url || fichier.chemin);
    return !!String(contenu || "").trim();
  }

  function pieceTelechargeable(piece) {
    return !!(piece && String((piece.contenu || piece.url || piece.chemin) || "").trim());
  }

  function documentsDesTaches(taches) {
    return (taches || []).filter((t) => String((t && t.description) || "").trim());
  }

  function tachesArchivees(taches) {
    return (taches || []).filter((t) => t && t.archivee);
  }

  function raccourcisEquipe() {
    return [
      { nom: "Backlog", href: "taches.html" },
      { nom: "À approuver", href: "taches-a-approuver.html" },
      { nom: "Approuvées", href: "taches-approuvees.html" },
      { nom: "Espace équipe", href: "equipe.html" },
    ];
  }

  function versionsDesSprints(sprints, taches, projetId) {
    return sprintsDuProjet(sprints, projetId).map((sprint) => {
      const dansSprint = tachesDuSprintPlanifie(taches, sprint);
      const prog = progressionSprint(dansSprint);
      return {
        nom: sprint.nom,
        etat: sprint.etat,
        debut: sprint.debut,
        fin: sprint.fin,
        total: prog.total,
        faites: prog.faites,
        pourcent: prog.pourcent,
      };
    });
  }

  const VUES_LIEN_DIRECT = [
    "resume",
    "liste",
    "tableau",
    "backlog",
    "sprints",
    "developpement",
    "formulaire",
    "chronologie",
    "document",
    "rapport",
    "calendrier",
    "pieces",
    "raccourcis",
    "archives",
    "versions",
    "flux",
    "automatisations",
    "epiques",
  ];

  function vueDepuisHash(hash, vuePage) {
    if (vuePage && vuePage !== "toutes") return "liste";
    const brut = String(hash || "").replace(/^#/, "");
    if (!brut) return "backlog";
    if (/^tache-/.test(brut)) return "";
    return VUES_LIEN_DIRECT.indexOf(brut) !== -1 ? brut : "backlog";
  }

  function roleNormalise(personne) {
    const role = String((personne && personne.role) || "").toLowerCase();
    if (role === "fondateur" || role === "pdg") return "fondateur";
    if (role === "plateforme") return "plateforme";
    if (role === "contenu") return "contenu";
    if (role === "administration") return "administration";
    if (role === "admin" || role === "responsable" || (personne && personne.peut_assigner)) return "admin";
    if (role === "lecteur" || role === "reader" || role === "lecture") return "lecteur";
    return "membre";
  }

  function droitsDuRole(role) {
    const r = String(role || "");
    const tous = [
      "lire",
      "modifier_tache",
      "creer_tache",
      "assigner",
      "approuver",
      "commenter",
      "joindre",
      "saisir_temps",
      "voir_rapports",
      "configurer_flux",
      "gerer_roles",
      "gerer_automatisations",
      "gerer_integrations",
    ];
    if (r === "fondateur" || r === "admin") return tous.slice();
    if (r === "plateforme") {
      return ["lire", "modifier_tache", "creer_tache", "assigner", "commenter", "joindre", "saisir_temps", "voir_rapports", "configurer_flux", "gerer_automatisations", "gerer_integrations", "approuver"];
    }
    if (r === "administration") {
      return ["lire", "modifier_tache", "creer_tache", "assigner", "approuver", "commenter", "joindre", "saisir_temps", "voir_rapports", "gerer_roles"];
    }
    if (r === "contenu") {
      return ["lire", "modifier_tache", "creer_tache", "approuver", "commenter", "joindre", "saisir_temps", "voir_rapports"];
    }
    if (r === "membre") {
      return ["lire", "modifier_tache", "creer_tache", "commenter", "joindre", "saisir_temps", "voir_rapports"];
    }
    if (r === "lecteur") return ["lire", "voir_rapports"];
    return ["lire"];
  }

  function aDroit(role, droit) {
    return droitsDuRole(role).indexOf(String(droit || "")) !== -1;
  }

  function peutLireRole(role) {
    return aDroit(role, "lire");
  }

  function peutModifierRole(role) {
    return aDroit(role, "modifier_tache");
  }

  function peutAdministrerRole(role) {
    return aDroit(role, "gerer_roles") || role === "admin" || role === "fondateur";
  }

  function peutAccorderDroitCreation(role) {
    const r = String(role || "");
    return r === "fondateur" || r === "admin";
  }

  // Le fondateur et les cofondateurs ajoutent des membres. Seul le fondateur nomme un cofondateur. La base vérifie aussi.
  function peutGererMembres(role, personne) {
    if (peutAccorderDroitCreation(role)) return true;
    return !!(personne && personne.cofondateur);
  }

  const TYPES_MEMBRE = [["collaborateur", "Collaborateur"], ["travailleur", "Travailleur"], ["etudiant", "Étudiant"], ["invite", "Invité (enseignant ou autre)"]];
  function typesMembrePermis(role) {
    return role === "fondateur"
      ? [["cofondateur", "Cofondateur"]].concat(TYPES_MEMBRE)
      : TYPES_MEMBRE;
  }

  // Qui peut être retiré : jamais le fondateur ; un cofondateur ou un administrateur, seulement par le fondateur.
  function peutRetirerMembre(role, auteur, cible) {
    if (!cible || cible.role === "fondateur" || !peutGererMembres(role, auteur)) return false;
    if (auteur && auteur.user_id && auteur.user_id === cible.user_id) return false;
    return role === "fondateur" || !(cible.cofondateur || cible.role === "admin" || cible.role === "responsable");
  }

  function rolePourNouveauMembre(type, roleChoisi) {
    const t = String(type || "");
    if (t === "travailleur") return "membre";
    if (t === "invite") return "lecteur";
    if (t === "etudiant") return String(roleChoisi || "") === "membre" ? "membre" : "lecteur";
    if (t === "collaborateur" || t === "cofondateur") {
      const r = String(roleChoisi || "plateforme");
      if (["plateforme", "administration", "contenu", "membre", "lecteur", "admin"].indexOf(r) !== -1) return r;
      return "plateforme";
    }
    return "";
  }

  function initialeMembre(nom, initiale) {
    const brut = String(initiale || "").trim() || String(nom || "").trim().charAt(0);
    return brut.slice(0, 3);
  }

  function courrielMembreValide(mail) {
    return /^[a-z0-9._%+-]+@alloreception\.ca$/i.test(String(mail || "").trim());
  }

  function preparerNouveauMembre(donnees, auteur) {
    const type = String((donnees && donnees.type) || "");
    const role = rolePourNouveauMembre(type, donnees && donnees.role);
    const nom = String((donnees && donnees.nom) || "").trim();
    const courriel = String((donnees && donnees.courriel) || "").trim().toLowerCase();
    const initiale = initialeMembre(nom, donnees && donnees.initiale);
    if (["cofondateur", "collaborateur", "travailleur", "etudiant", "invite"].indexOf(type) === -1) {
      return { ok: false, erreur: "Choisissez le type de compte." };
    }
    if (!typesMembrePermis(auteur && auteur.role).some((x) => x[0] === type)) {
      return { ok: false, erreur: "Seul le fondateur peut ajouter un cofondateur." };
    }
    if (!courrielMembreValide(courriel)) {
      return { ok: false, erreur: "Utilisez un identifiant @alloreception.ca." };
    }
    if (nom.length < 2) return { ok: false, erreur: "Indiquez le nom de la personne." };
    if (initiale.length < 1 || initiale.length > 3) {
      return { ok: false, erreur: "L’initiale doit avoir entre 1 et 3 caractères." };
    }
    if (!role) return { ok: false, erreur: "Le rôle de base est invalide." };
    const auteurRole = auteur && auteur.role;
    const peutAccorder = peutAccorderDroitCreation(auteurRole);
    if (role === "admin" && !peutAccorder) return { ok: false, erreur: "Seul le fondateur peut nommer un administrateur." };
    return {
      ok: true,
      membre: {
        type: type,
        courriel: courriel,
        nom: nom,
        initiale: initiale,
        role: role,
        peut_assigner: !!(donnees && donnees.peut_assigner),
        peut_creer_membres: false,
        actif: true,
      },
    };
  }

  function motDePasseTemporaireMembre() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    const octets = new Uint8Array(12);
    if (racine.crypto && racine.crypto.getRandomValues) racine.crypto.getRandomValues(octets);
    else {
      for (let i = 0; i < 12; i++) octets[i] = Math.floor(Math.random() * 256);
    }
    let mdp = "";
    for (let i = 0; i < 12; i++) mdp += alphabet[octets[i] % alphabet.length];
    return mdp;
  }

  function peutAgirSurTache(role, tache) {
    return !!(tache && peutModifierRole(role));
  }

  function fluxParDefaut() {
    return {
      id: "flux-defaut",
      nom: "Flux Allo Réception",
      statuts: [
        { id: "a_faire", libelle: "À faire", termine: false },
        { id: "en_cours", libelle: "En cours", termine: false },
        { id: "terminee", libelle: "Revue en cours", termine: true },
        { id: "approuvee", libelle: "Approuvée", termine: true },
      ],
      transitions: [
        { de: "a_faire", vers: "en_cours" },
        { de: "en_cours", vers: "terminee" },
        { de: "en_cours", vers: "a_faire" },
        { de: "terminee", vers: "approuvee" },
      ],
    };
  }

  function estFluxParDefaut(flux) {
    const defaut = fluxParDefaut();
    if (!flux || !Array.isArray(flux.statuts) || !Array.isArray(flux.transitions)) return true;
    if (flux.statuts.length !== defaut.statuts.length || flux.transitions.length !== defaut.transitions.length) return false;
    return defaut.statuts.every((s, i) => flux.statuts[i] && flux.statuts[i].id === s.id);
  }

  function identifiantStatutValide(id) {
    return /^[a-z][a-z0-9_]{1,39}$/.test(String(id || ""));
  }

  function libelleStatutFlux(flux, statut) {
    const liste = (flux && flux.statuts) || [];
    const trouve = liste.find((s) => s && s.id === statut);
    return trouve ? String(trouve.libelle || "") : "";
  }

  function transitionAutorisee(flux, de, vers) {
    const actuel = String(de || "");
    const cible = String(vers || "");
    return ((flux && flux.transitions) || []).some((t) => t && t.de === actuel && t.vers === cible);
  }

  function ajouterStatutFlux(flux, statut) {
    const courant = flux && Array.isArray(flux.statuts) ? flux : fluxParDefaut();
    const id = String((statut && statut.id) || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const libelle = String((statut && statut.libelle) || "").trim();
    if (!identifiantStatutValide(id) || libelle.length < 2 || libelle.length > 40) return courant;
    if (courant.statuts.some((s) => s.id === id)) return courant;
    return {
      id: courant.id,
      nom: courant.nom,
      projet_id: courant.projet_id || "",
      statuts: courant.statuts.concat([{ id: id, libelle: libelle, termine: !!(statut && statut.termine) }]),
      transitions: (courant.transitions || []).slice(),
    };
  }

  function ajouterTransitionFlux(flux, de, vers) {
    const courant = flux && Array.isArray(flux.statuts) ? flux : fluxParDefaut();
    const depuis = String(de || "");
    const cible = String(vers || "");
    if (!courant.statuts.some((s) => s.id === depuis) || !courant.statuts.some((s) => s.id === cible) || depuis === cible) {
      return courant;
    }
    if (transitionAutorisee(courant, depuis, cible)) return courant;
    return {
      id: courant.id,
      nom: courant.nom,
      projet_id: courant.projet_id || "",
      statuts: courant.statuts.slice(),
      transitions: (courant.transitions || []).concat([{ de: depuis, vers: cible }]),
    };
  }

  function retirerTransitionFlux(flux, de, vers) {
    const courant = flux && Array.isArray(flux.statuts) ? flux : fluxParDefaut();
    return {
      id: courant.id,
      nom: courant.nom,
      projet_id: courant.projet_id || "",
      statuts: courant.statuts.slice(),
      transitions: (courant.transitions || []).filter((t) => !(t.de === de && t.vers === vers)),
    };
  }

  function minutesTempsValides(minutes) {
    const n = Number(minutes);
    return Number.isFinite(n) && n >= 1 && n <= 24 * 60;
  }

  function nouvelleEntreeTemps(champs, maintenant) {
    const tacheId = String((champs && champs.tache_id) || "");
    const minutes = Number((champs && champs.minutes) || 0);
    if (!tacheId || !minutesTempsValides(minutes)) return null;
    const quand = maintenant || new Date().toISOString();
    return {
      id: String((champs && champs.id) || "tp-" + quand),
      tache_id: tacheId,
      auteur_id: String((champs && champs.auteur_id) || ""),
      minutes: Math.round(minutes),
      note: String((champs && champs.note) || "").trim().slice(0, 240),
      jour: String((champs && champs.jour) || quand.slice(0, 10)),
      cree_le: quand,
    };
  }

  function tempsDeTache(entrees, tacheId) {
    return (entrees || [])
      .filter((e) => e && String(e.tache_id) === String(tacheId || ""))
      .slice()
      .sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
  }

  function totalMinutesTache(entrees, tacheId) {
    return tempsDeTache(entrees, tacheId).reduce((somme, e) => somme + (Number(e.minutes) || 0), 0);
  }

  function formaterDuree(minutes) {
    const n = Math.max(0, Math.round(Number(minutes) || 0));
    const h = Math.floor(n / 60);
    const m = n % 60;
    if (!h) return m + " min";
    if (!m) return h + " h";
    return h + " h " + m + " min";
  }

  function rapportsDetailles(taches, personnes, temps) {
    const liste = taches || [];
    const parStatut = {};
    const parPriorite = { haute: 0, normale: 0, basse: 0 };
    const parSprint = {};
    const parAssigne = {};
    liste.forEach((t) => {
      const statut = statutNormalise(t);
      parStatut[statut] = (parStatut[statut] || 0) + 1;
      parPriorite[prioriteNormalisee(t)] += 1;
      const sprint = sprintDe(t) || "Hors sprint";
      parSprint[sprint] = (parSprint[sprint] || 0) + 1;
      const ids = (t.assigne_ids && t.assigne_ids.length ? t.assigne_ids : t.collaborateur_id ? [t.collaborateur_id] : ["sans"]);
      ids.forEach((id) => {
        const cle = String(id || "sans");
        if (!parAssigne[cle]) parAssigne[cle] = { id: cle, n: 0, minutes: 0 };
        parAssigne[cle].n += 1;
      });
    });
    (temps || []).forEach((e) => {
      const tache = liste.find((t) => t && t.id === e.tache_id);
      if (!tache) return;
      const ids = (tache.assigne_ids && tache.assigne_ids.length ? tache.assigne_ids : tache.collaborateur_id ? [tache.collaborateur_id] : ["sans"]);
      ids.forEach((id) => {
        const cle = String(id || "sans");
        if (!parAssigne[cle]) parAssigne[cle] = { id: cle, n: 0, minutes: 0 };
        parAssigne[cle].minutes += Number(e.minutes) || 0;
      });
    });
    const noms = personnes || {};
    return {
      total: liste.length,
      minutes: (temps || []).reduce((somme, e) => somme + (Number(e.minutes) || 0), 0),
      parStatut: Object.keys(parStatut).map((id) => ({ id: id, n: parStatut[id] })),
      parPriorite: Object.keys(parPriorite).map((id) => ({ id: id, n: parPriorite[id] })),
      parSprint: Object.keys(parSprint).map((id) => ({ id: id, n: parSprint[id] })),
      parAssigne: Object.keys(parAssigne).map((id) => ({
        id: id,
        nom: id === "sans" ? "Sans assigné" : noms[id] ? nomComplet(noms[id]) : id,
        n: parAssigne[id].n,
        minutes: parAssigne[id].minutes,
      })),
    };
  }

  function automatisationsParDefaut() {
    return [
      { id: "auto-assigner", type: "auto_assigner", actif: true, personne_id: "" },
      { id: "auto-notifier-statut", type: "notifier_statut", actif: true },
    ];
  }

  function appliquerAutomatisations(evenement, tache, regles, contexte) {
    const ctx = contexte || {};
    const resultat = { tache: Object.assign({}, tache || {}), notifications: [], crochets: [] };
    (regles || []).forEach((regle) => {
      if (!regle || regle.actif === false) return;
      if (regle.type === "auto_assigner" && evenement === "creation") {
        const ids = resultat.tache.assigne_ids || [];
        const cible = regle.personne_id || ctx.auteurId;
        if (!ids.length && cible) {
          resultat.tache.assigne_ids = [String(cible)];
          resultat.tache.collaborateur_id = String(cible);
        }
      }
      if (regle.type === "notifier_statut" && evenement === "statut") {
        destinatairesNotification(resultat.tache, ctx.auteurId).forEach((id) => {
          resultat.notifications.push({ destinataire_id: id, type: "statut" });
        });
      }
    });
    (ctx.integrations || []).forEach((hook) => {
      if (!hook || hook.actif === false) return;
      if (hook.evenement && hook.evenement !== evenement && hook.evenement !== "tous") return;
      resultat.crochets.push(preparerCrochetIntegration(hook, evenement, resultat.tache));
    });
    return resultat;
  }

  function preparerCrochetIntegration(hook, evenement, tache) {
    if (!hook || !hook.id) return null;
    return {
      integration_id: String(hook.id),
      evenement: String(evenement || ""),
      tache_id: String((tache && tache.id) || ""),
      url: String((hook && hook.url) || ""),
      charge: {
        titre: String((tache && tache.titre) || ""),
        description: String((tache && tache.description) || ""),
        statut: statutNormalise(tache),
        projet_id: projetDe(tache),
        assigne_ids: (tache && tache.assigne_ids) || [],
        sprint: nomSprintChamp(tache) || sprintDe(tache) || "",
      },
    };
  }

  function titreTacheValide(titre) {
    const texte = String(titre || "").trim();
    return texte.length >= 1 && texte.length <= 180;
  }

  function uuidOuNull(valeur) {
    const texte = String(valeur || "").trim();
    return texte ? texte : null;
  }

  function modificationsTache(avant, apres) {
    const champs = ["titre", "description", "statut", "sprint", "etiquettes", "assigne_ids", "parent_id", "epique_id", "type_ticket"];
    const liste = [];
    champs.forEach((champ) => {
      const a = avant ? avant[champ] : "";
      const b = apres ? apres[champ] : "";
      const texteA = Array.isArray(a) ? a.join(", ") : String(a || "");
      const texteB = Array.isArray(b) ? b.join(", ") : String(b || "");
      if (texteA !== texteB) liste.push({ champ: champ, ancien: texteA, nouveau: texteB });
    });
    return liste;
  }

  function tacheCorrespondPleinTexte(tache, recherche) {
    const q = String(recherche || "").trim().toLowerCase();
    if (!q) return true;
    const texte = [tache && tache.titre, tache && tache.description].join(" ").toLowerCase();
    return q.split(/\s+/).filter(Boolean).every((mot) => texte.indexOf(mot) !== -1);
  }

  function criteresRechercheDepuisFiltres(criteres) {
    const f = criteres || {};
    return {
      recherche: String(f.recherche || ""),
      personneId: String(f.personneId || ""),
      statut: String(f.statut || ""),
      sprint: String(f.sprint || ""),
      etiquette: String(f.etiquette || ""),
      echeance: String(f.echeance || ""),
      echeanceDebut: String(f.echeanceDebut || ""),
      echeanceFin: String(f.echeanceFin || ""),
      epiqueId: String(f.epiqueId || ""),
      typeTicket: String(f.typeTicket || ""),
      pleinTexte: !!f.pleinTexte,
    };
  }

  function nomRechercheFavoriteValide(nom) {
    const texte = String(nom || "").trim();
    return texte.length >= 2 && texte.length <= 60;
  }

  function nouvelleRechercheFavorite(nom, criteres, maintenant) {
    if (!nomRechercheFavoriteValide(nom)) return null;
    const quand = maintenant || new Date().toISOString();
    return {
      id: "fav-" + String(quand).replace(/[^\d]/g, "").slice(0, 14) + "-" + String(nom).trim().slice(0, 12),
      nom: String(nom).trim(),
      criteres: criteresRechercheDepuisFiltres(criteres),
      cree_le: quand,
    };
  }

  function normaliserRecherchesFavorites(liste) {
    const vus = {};
    const propres = [];
    (liste || []).forEach((item) => {
      if (!item || !item.id || !nomRechercheFavoriteValide(item.nom)) return;
      const id = String(item.id);
      if (vus[id]) return;
      vus[id] = true;
      propres.push({
        id: id,
        nom: String(item.nom).trim(),
        criteres: criteresRechercheDepuisFiltres(item.criteres || item),
        cree_le: String(item.cree_le || ""),
      });
    });
    return propres.slice(0, 20);
  }

  function appliquerRechercheFavorite(filtresCible, favorite) {
    const cible = filtresCible || {};
    const criteres = criteresRechercheDepuisFiltres(favorite && favorite.criteres);
    Object.keys(criteres).forEach((cle) => {
      cible[cle] = criteres[cle];
    });
    return cible;
  }

  function tacheLivreePourSprint(tache) {
    const statut = statutNormalise(tache);
    return statut === "terminee" || statut === "approuvee";
  }

  function dateLivraisonTache(tache) {
    return String((tache && (tache.approuvee_le || tache.terminee_le)) || "").slice(0, 10);
  }

  function pointsTache(tache) {
    const n = Number(estimationDe(tache));
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  function tachesDuNomSprint(taches, nom) {
    const voulu = String(nom || "");
    if (!voulu) return [];
    return (taches || []).filter(
      (t) => sprintDe(t) === voulu || nomSprintChamp(t) === voulu || sprintCourt(t) === voulu
    );
  }

  function velociteParSprint(taches, sprints) {
    const noms = [];
    const vus = {};
    (sprints || []).forEach((sprint) => {
      const nom = String((sprint && (sprint.nom || sprint.id)) || "");
      if (!nom || vus[nom]) return;
      vus[nom] = true;
      noms.push(nom);
    });
    (taches || []).forEach((tache) => {
      const nom = nomSprintChamp(tache) || sprintDe(tache);
      if (!nom || vus[nom]) return;
      vus[nom] = true;
      noms.push(nom);
    });
    return noms.map((nom) => {
      const liste = tachesDuNomSprint(taches, nom);
      const livrees = liste.filter(tacheLivreePourSprint);
      return {
        nom: nom,
        total: liste.length,
        livrees: livrees.length,
        points: livrees.reduce((somme, tache) => somme + pointsTache(tache), 0),
        pointsTotal: liste.reduce((somme, tache) => somme + pointsTache(tache), 0),
      };
    });
  }

  function joursCalendrier(debut, fin) {
    const d0 = String(debut || "").slice(0, 10);
    const d1 = String(fin || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d0) || !/^\d{4}-\d{2}-\d{2}$/.test(d1) || d0 > d1) return [];
    const jours = [];
    const cur = new Date(d0 + "T12:00:00");
    const finD = new Date(d1 + "T12:00:00");
    while (cur <= finD && jours.length < 90) {
      const y = cur.getFullYear();
      const m = String(cur.getMonth() + 1).padStart(2, "0");
      const j = String(cur.getDate()).padStart(2, "0");
      jours.push(y + "-" + m + "-" + j);
      cur.setDate(cur.getDate() + 1);
    }
    return jours;
  }

  function burndownSprint(taches, sprint, aujourdhui) {
    const s = sprint || {};
    const jours = joursCalendrier(s.debut, s.fin);
    const liste = tachesDuNomSprint(taches, s.nom || s.id);
    const total = liste.reduce((somme, tache) => somme + pointsTache(tache), 0);
    const jourAuj = String(aujourdhui || "").slice(0, 10);
    return jours.map((jour, i) => {
      const denom = Math.max(jours.length - 1, 1);
      const ideal = Math.round(total * (1 - i / denom) * 10) / 10;
      const restant = liste.reduce((somme, tache) => {
        if (!tacheLivreePourSprint(tache)) return somme + pointsTache(tache);
        const livree = dateLivraisonTache(tache);
        if (livree && livree <= jour) return somme;
        if (!livree && jourAuj && jour >= jourAuj) return somme;
        return somme + pointsTache(tache);
      }, 0);
      return { jour: jour, ideal: ideal, restant: restant, total: total };
    });
  }

  function tempsParPersonne(temps, personnes, taches) {
    const idsTaches = {};
    const filtrerTaches = Array.isArray(taches);
    (taches || []).forEach((tache) => {
      if (tache && tache.id) idsTaches[tache.id] = true;
    });
    const par = {};
    (temps || []).forEach((entree) => {
      if (!entree) return;
      if (filtrerTaches && !idsTaches[entree.tache_id]) return;
      const id = String(entree.auteur_id || "sans");
      if (!par[id]) par[id] = { id: id, minutes: 0, n: 0 };
      par[id].minutes += Number(entree.minutes) || 0;
      par[id].n += 1;
    });
    const noms = personnes || {};
    return Object.keys(par)
      .map((id) => ({
        id: id,
        nom: id === "sans" ? "Sans auteur" : noms[id] ? nomComplet(noms[id]) : id,
        minutes: par[id].minutes,
        n: par[id].n,
      }))
      .sort((a, b) => b.minutes - a.minutes);
  }

  function csvChamp(valeur) {
    let texte = String(valeur == null ? "" : valeur);
    if (/^[=+\-@]/.test(texte)) texte = "'" + texte;
    if (/[",\n\r]/.test(texte)) return '"' + texte.replace(/"/g, '""') + '"';
    return texte;
  }

  function tachesVersCsv(taches, cles, personnes) {
    const entetes = [
      "cle",
      "titre",
      "description",
      "statut",
      "priorite",
      "sprint",
      "etiquettes",
      "echeance",
      "assignes",
      "type",
      "epique",
      "estimation",
    ];
    const lignes = [entetes.join(",")];
    (taches || []).forEach((tache) => {
      const ids =
        tache.assigne_ids && tache.assigne_ids.length
          ? tache.assigne_ids
          : tache.collaborateur_id
            ? [tache.collaborateur_id]
            : [];
      const noms = ids.map((id) => (personnes && personnes[id] ? nomComplet(personnes[id]) : id)).join(" | ");
      lignes.push(
        [
          csvChamp((cles && cles[tache.id]) || ""),
          csvChamp(tache.titre || ""),
          csvChamp(tache.description || ""),
          csvChamp(statutNormalise(tache)),
          csvChamp(prioriteNormalisee(tache)),
          csvChamp(nomSprintChamp(tache) || sprintDe(tache) || ""),
          csvChamp(etiquettesLigne(tache).join(" | ")),
          csvChamp(dateEcheance(tache) || ""),
          csvChamp(noms),
          csvChamp(typeTicketNormalise(tache)),
          csvChamp(tache.epique_id || ""),
          csvChamp(estimationDe(tache) || ""),
        ].join(",")
      );
    });
    return lignes.join("\n");
  }

  function urlWebhookValide(url) {
    const texte = String(url || "").trim();
    if (!texte) return false;
    try {
      const cible = new URL(texte);
      if (cible.protocol !== "https:") return false;
      if (cible.username || cible.password) return false;
      const hote = String(cible.hostname || "").toLowerCase();
      if (!hote || hote === "localhost" || hote.endsWith(".local") || hote === "127.0.0.1" || hote === "::1") return false;
      if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.)/.test(hote)) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function evenementIntegrationValide(evenement) {
    return ["tous", "creation", "statut", "assignation", "commentaire"].indexOf(String(evenement || "")) !== -1;
  }

  function tacheCorrespondFiltres(tache, criteres, personnes, cle, commentaires) {
    const f = criteres || {};
    if (f.pleinTexte) {
      if (!tacheCorrespondPleinTexte(tache, f.recherche)) return false;
    } else if (!tacheCorrespondRecherche(tache, f.recherche, personnes, cle, commentaires)) return false;
    if (f.statut && statutNormalise(tache) !== f.statut) return false;
    if (f.personneId) {
      const ids = tache && tache.assigne_ids && tache.assigne_ids.length
        ? tache.assigne_ids
        : tache && tache.collaborateur_id
          ? [tache.collaborateur_id]
          : [];
      if (ids.indexOf(f.personneId) === -1) return false;
    }
    if (f.sprint) {
      const voulu = String(f.sprint);
      if (sprintDe(tache) !== voulu && sprintCourt(tache) !== voulu && nomSprintChamp(tache) !== voulu) return false;
    }
    if (f.etiquette) {
      const voulu = String(f.etiquette).toLowerCase();
      const liste = etiquettesLigne(tache).map((x) => String(x).toLowerCase());
      if (liste.indexOf(voulu) === -1) return false;
    }
    const echeance = dateEcheance(tache);
    if (f.echeanceDebut && (!echeance || echeance < f.echeanceDebut)) return false;
    if (f.echeanceFin && (!echeance || echeance > f.echeanceFin)) return false;
    if (f.echeance === "retard" && !estEnRetard(tache)) return false;
    if (f.echeance === "sans" && echeance) return false;
    if (f.epiqueId && String((tache && tache.epique_id) || "") !== String(f.epiqueId)) return false;
    if (f.typeTicket && typeTicketNormalise(tache) !== f.typeTicket) return false;
    return true;
  }

  function courrielNotificationPret(destinataire, sujet, texte) {
    const nom = String((destinataire && (destinataire.nom || destinataire.nom_affiche || destinataire.id)) || "").trim();
    const titre = String(sujet || "").trim();
    const corps = String(texte || "").trim();
    if (!nom || !titre || !corps) return null;
    return {
      destinataire_id: String((destinataire && (destinataire.id || destinataire.user_id)) || ""),
      destinataire_nom: nom,
      destinataire_courriel: String((destinataire && destinataire.courriel) || ""),
      sujet: titre,
      texte: corps,
    };
  }

  function donneesASynchroniser(charge) {
    const source = charge || {};
    return {
      taches: Array.isArray(source.taches) ? source.taches : [],
      commentaires: Array.isArray(source.commentaires) ? source.commentaires : [],
      pieces: Array.isArray(source.pieces) ? source.pieces : [],
      notifications: Array.isArray(source.notifications) ? source.notifications : [],
      historique: Array.isArray(source.historique) ? source.historique : [],
    };
  }

  function etiquettesLigne(tache) {
    const liste = [];
    const vus = {};
    function ajouter(valeur) {
      const texte = String(valeur || "").trim();
      if (!texte || vus[texte.toLowerCase()]) return;
      if (/^sprint\b/i.test(texte) || /^(haute|normale|basse|medium|high|low)$/i.test(texte)) return;
      vus[texte.toLowerCase()] = true;
      liste.push(texte);
    }
    const brut = tache && (tache.etiquettes || tache.labels);
    if (Array.isArray(brut)) brut.forEach(ajouter);
    else if (brut) String(brut).split(/[,;]/).forEach(ajouter);
    const tags = String((tache && tache.description) || "").match(/#[\wÀ-ÿ-]+/g) || [];
    tags.forEach((tag) => ajouter(tag.slice(1)));
    return liste;
  }

  function sprintCourt(tache) {
    const sprint = sprintDe(tache);
    if (!sprint) return "";
    const m = String(sprint).match(/(\d+)/);
    if (m) return "S" + m[1];
    if (/en cours/i.test(sprint)) return "S…";
    return sprint;
  }

  function prioriteNormalisee(tache) {
    const brut = String((tache && tache.priorite) || "normale").toLowerCase();
    if (brut === "haute" || brut === "high") return "haute";
    if (brut === "basse" || brut === "low") return "basse";
    return "normale";
  }

  function libellePriorite(tache) {
    const p = prioriteNormalisee(tache);
    if (p === "haute") return "Haute";
    if (p === "basse") return "Basse";
    return "Normale";
  }

  function iconePriorite(tache) {
    const p = prioriteNormalisee(tache);
    if (p === "haute") return "↑";
    if (p === "basse") return "↓";
    return "=";
  }

  function estimationDe(tache) {
    if (!tache) return "";
    const brut = tache.estimation != null ? tache.estimation : tache.points;
    if (brut == null || brut === "") return "";
    const n = Number(brut);
    return Number.isFinite(n) && n > 0 ? String(n) : "";
  }

  function formaterEcheanceJira(iso) {
    const texte = String(iso || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return "";
    const jours = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
    const d = new Date(texte + "T12:00:00");
    const jour = jours[d.getDay()] || "";
    return (jour ? jour + " " : "") + formaterDateCourte(texte);
  }

  function dateEcheance(tache) {
    const brut = tache && (tache.echeance || tache.date_echeance || tache.due_le);
    if (!brut) return "";
    return String(brut).slice(0, 10);
  }

  function estEnRetard(tache, aujourdhui) {
    const echeance = dateEcheance(tache);
    if (!echeance || estMarqueeTerminee(tache)) return false;
    const jour = aujourdhui || new Date().toISOString().slice(0, 10);
    return echeance < jour;
  }

  function formaterDateCourte(iso) {
    const texte = String(iso || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return "";
    const mois = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
    const m = Number(texte.slice(5, 7));
    const j = Number(texte.slice(8, 10));
    return j + " " + (mois[m - 1] || texte);
  }

  function attribuerCles(taches) {
    const ordreStable = (taches || []).slice().sort((a, b) => {
      const da = String(a.cree_le || "");
      const db = String(b.cree_le || "");
      if (da !== db) return da.localeCompare(db);
      return String(a.id || "").localeCompare(String(b.id || ""));
    });
    const cles = {};
    ordreStable.forEach((t, i) => {
      if (!t || !t.id) return;
      const numero = Number(t.numero || t.ordre || 0);
      cles[t.id] = "ALLO-" + (numero > 0 ? numero : i + 1);
    });
    const vus = {};
    Object.keys(cles).forEach((id) => {
      let cle = cles[id];
      if (!vus[cle]) {
        vus[cle] = id;
        return;
      }
      let n = 1;
      while (vus[cle + "-" + n]) n += 1;
      cle = cle + "-" + n;
      cles[id] = cle;
      vus[cle] = id;
    });
    return cles;
  }

  function jourISO(valeur) {
    const texte = String(valeur || "").slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(texte) ? texte : "";
  }

  function decalerJour(iso, delta) {
    const jour = jourISO(iso) || new Date().toISOString().slice(0, 10);
    const d = new Date(jour + "T12:00:00");
    d.setDate(d.getDate() + delta);
    return d.toISOString().slice(0, 10);
  }

  function creeesDepuis(taches, jours, aujourdhui) {
    const fin = jourISO(aujourdhui) || new Date().toISOString().slice(0, 10);
    const debut = decalerJour(fin, -(Number(jours) || 7));
    return (taches || []).filter((t) => {
      const jour = jourISO(t && t.cree_le);
      return jour && jour >= debut && jour <= fin;
    });
  }

  function echeanceDansLesJours(taches, jours, aujourdhui) {
    const debut = jourISO(aujourdhui) || new Date().toISOString().slice(0, 10);
    const fin = decalerJour(debut, Number(jours) || 7);
    return (taches || []).filter((t) => {
      if (estMarqueeTerminee(t)) return false;
      const jour = dateEcheance(t);
      return jour && jour >= debut && jour <= fin;
    });
  }

  function totalEstimation(taches) {
    return (taches || []).reduce((somme, t) => somme + (Number(estimationDe(t)) || 0), 0);
  }

  function libelleEtatListe(tache) {
    const statut = statutNormalise(tache);
    if (statut === "en_cours") return "En cours";
    if (statut === "terminee") return "Revue en cours";
    if (statut === "approuvee") return "Terminée";
    return "À faire";
  }

  function libelleResolution(tache) {
    const brut = String((tache && tache.resolution) || "").trim();
    if (brut) return brut;
    return statutNormalise(tache) === "approuvee" ? "Résolue" : "Non résolue";
  }

  function dateMajTache(tache) {
    return (tache && (tache.maj_le || tache.approuvee_le || tache.terminee_le || tache.cree_le)) || "";
  }

  function statsResume(taches, aujourdhui) {
    const liste = taches || [];
    const statuts = { a_faire: 0, en_cours: 0, terminee: 0, approuvee: 0 };
    const priorites = { haute: 0, normale: 0, basse: 0 };
    liste.forEach((t) => {
      statuts[statutNormalise(t)] = (statuts[statutNormalise(t)] || 0) + 1;
      priorites[prioriteNormalisee(t)] += 1;
    });
    const groupes = grouperSprintPuisBacklog(liste);
    return {
      total: liste.length,
      estimation: totalEstimation(liste),
      creees7j: creeesDepuis(liste, 7, aujourdhui).length,
      echeance7j: echeanceDansLesJours(liste, 7, aujourdhui).length,
      bloquees: liste.filter((t) => (t.prerequis_ids || []).length).length,
      statuts: statuts,
      priorites: priorites,
      sprints: groupes.sprints.map((s) => ({ nom: s.nom, n: s.taches.length, estimation: totalEstimation(s.taches) })),
      backlog: groupes.backlog.length,
    };
  }

  function anneeCouranteChronologie(aujourdhui) {
    if (aujourdhui && /^\d{4}/.test(String(aujourdhui))) return Number(String(aujourdhui).slice(0, 4));
    return new Date().getFullYear();
  }

  function colonnesMoisChronologie(anneeCourante) {
    const mois = [
      "janvier",
      "février",
      "mars",
      "avril",
      "mai",
      "juin",
      "juillet",
      "août",
      "septembre",
      "octobre",
      "novembre",
      "décembre",
    ];
    const annee = Number(anneeCourante) || anneeCouranteChronologie();
    const precedente = annee - 1;
    const suivante = annee + 1;
    const suffixePrecedent = String(precedente).slice(-2);
    const capitaliser = (nom) => nom.charAt(0).toUpperCase() + nom.slice(1);
    const colonnes = [];
    mois.forEach((nom, i) => {
      colonnes.push({
        annee: precedente,
        mois: i + 1,
        groupe: "precedente",
        libelle: capitaliser(nom) + " " + suffixePrecedent,
        cle: precedente + "-" + String(i + 1).padStart(2, "0"),
      });
    });
    mois.forEach((nom, i) => {
      colonnes.push({
        annee: annee,
        mois: i + 1,
        groupe: "actuelle",
        libelle: capitaliser(nom),
        cle: annee + "-" + String(i + 1).padStart(2, "0"),
      });
    });
    mois.forEach((nom, i) => {
      colonnes.push({
        annee: suivante,
        mois: i + 1,
        groupe: "suivante",
        libelle: suivante + " " + nom,
        cle: suivante + "-" + String(i + 1).padStart(2, "0"),
      });
    });
    return colonnes;
  }

  function colonnesEchelleChronologie(echelle, aujourdhui) {
    const jour = jourISO(aujourdhui) || new Date().toISOString().slice(0, 10);
    const annee = anneeCouranteChronologie(jour);
    if (echelle === "semaines") {
      const colonnes = [];
      for (let s = 1; s <= 12; s += 1) {
        colonnes.push({ cle: "S" + s, libelle: "Semaine " + s, groupe: "actuelle" });
      }
      return colonnes;
    }
    if (echelle === "trimestres") {
      return [annee - 1, annee, annee + 1].flatMap((a) =>
        [1, 2, 3, 4].map((t) => ({
          cle: a + "-T" + t,
          libelle: a === annee ? "T" + t : a === annee - 1 ? "T" + t + " " + String(a).slice(-2) : a + " T" + t,
          groupe: a === annee ? "actuelle" : a < annee ? "precedente" : "suivante",
        }))
      );
    }
    if (echelle === "aujourdhui") {
      return [{ cle: jour, libelle: "Aujourd’hui", groupe: "actuelle" }];
    }
    return colonnesMoisChronologie(annee);
  }

  function moisChronologieTache(tache) {
    const jour = dateEcheance(tache) || String((tache && tache.cree_le) || "").slice(0, 10);
    return /^\d{4}-\d{2}/.test(jour) ? jour.slice(0, 7) : "";
  }

  function statsDeveloppement(taches, aujourdhui) {
    const liste = taches || [];
    const fin = jourISO(aujourdhui) || new Date().toISOString().slice(0, 10);
    const debut = decalerJour(fin, -6);
    const termineesSemaine = liste.filter((t) => {
      if (!estMarqueeTerminee(t)) return false;
      const jour = jourISO(t.terminee_le || t.approuvee_le || t.maj_le);
      return jour && jour >= debut && jour <= fin;
    }).length;
    const etiquettesDeTache = (t) => {
      const brut = t && (t.etiquettes || t.labels);
      if (Array.isArray(brut)) return brut.join(" ");
      return String(brut || "");
    };
    return {
      termineesSemaine: termineesSemaine,
      cyclePr: 0,
      leadTime: 0,
      enRetard: liste.filter((t) => estEnRetard(t, fin)).length,
      rouvertes: liste.filter((t) => t && (t.rouverte || t.reopened)).length,
      bugsOuverts: liste.filter((t) => !estMarqueeTerminee(t) && /\bbugs?\b/i.test(etiquettesDeTache(t) + " " + (t.titre || ""))).length,
      prOuvertes: 0,
      vulnsCritiques: 0,
    };
  }

  function grouperSprintPuisBacklog(taches) {
    const sprints = [];
    const parNom = {};
    const backlog = [];
    (taches || []).forEach((t) => {
      const nom = sprintDe(t);
      if (!nom) {
        backlog.push(t);
        return;
      }
      if (!parNom[nom]) {
        parNom[nom] = { nom: nom, taches: [] };
        sprints.push(parNom[nom]);
      }
      parNom[nom].taches.push(t);
    });
    sprints.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    return { sprints: sprints, backlog: backlog };
  }

  function tacheCorrespondRecherche(tache, recherche, personnes, cle, commentaires) {
    const q = String(recherche || "").trim().toLowerCase();
    if (!q) return true;
    const noms = (personnes || []).map(nomComplet).join(" ");
    const textesCommentaires = (commentaires || [])
      .filter((c) => c && String(c.tache_id) === String((tache && tache.id) || ""))
      .map((c) => c.texte || c.contenu || "")
      .join(" ");
    const texte = [
      cle || "",
      tache && tache.titre,
      tache && tache.description,
      tache && tache.priorite,
      libelleStatut(tache),
      sprintDe(tache),
      etiquettesDe(tache).join(" "),
      etiquettesLigne(tache).join(" "),
      textesCommentaires,
      noms,
      tache && tache.type_ticket,
      tache && tache.parent_id,
      tache && tache.epique_id,
    ]
      .join(" ")
      .toLowerCase();
    const mots = q.split(/\s+/).filter(Boolean);
    return mots.every((mot) => texte.indexOf(mot) !== -1);
  }

  function typeTicketNormalise(tache) {
    const brut = String((tache && tache.type_ticket) || "").toLowerCase();
    if (brut === "epique" || brut === "epic") return "epique";
    if (brut === "sous_tache" || brut === "sous-tache" || (tache && tache.parent_id)) return "sous_tache";
    return "tache";
  }

  function estEpique(tache) {
    return typeTicketNormalise(tache) === "epique";
  }

  function tachesDeLEpique(taches, epiqueId) {
    const id = String(epiqueId || "");
    if (!id) return [];
    return (taches || []).filter((t) => t && String(t.epique_id || "") === id && !estEpique(t));
  }

  function progressionEpique(taches, epiqueId) {
    const liste = tachesDeLEpique(taches, epiqueId);
    const faites = liste.filter((t) => {
      const statut = statutNormalise(t);
      return statut === "terminee" || statut === "approuvee";
    }).length;
    return {
      total: liste.length,
      faites: faites,
      pourcent: liste.length ? Math.round((faites / liste.length) * 100) : 0,
    };
  }

  function parentTacheValide(tacheId, parentId, parId) {
    if (!parentId) return true;
    if (String(tacheId || "") === String(parentId)) return false;
    if (!parId || !parId[parentId]) return false;
    let courant = parId[parentId];
    const vus = {};
    while (courant) {
      if (String(courant.id) === String(tacheId || "")) return false;
      if (vus[courant.id]) return false;
      vus[courant.id] = true;
      courant = courant.parent_id ? parId[courant.parent_id] : null;
    }
    return true;
  }

  function widgetsTableauDefaut() {
    return ["compteurs", "etat", "activite", "priorites", "sprints", "charge", "parents", "epiques", "retards"];
  }

  function normaliserWidgetsTableau(liste) {
    const autorises = widgetsTableauDefaut();
    const vus = {};
    const propres = [];
    (Array.isArray(liste) ? liste : []).forEach((id) => {
      const cle = String(id || "");
      if (autorises.indexOf(cle) === -1 || vus[cle]) return;
      vus[cle] = true;
      propres.push(cle);
    });
    return propres.length ? propres : widgetsTableauDefaut();
  }

  function actionsMenuOnglet() {
    return ["Renommer", "Déplacer l’onglet vers le haut", "Déplacer l’onglet vers le bas", "Supprimer"];
  }

  function ongletsNavigationDefaut() {
    return [
      { id: "resume", nom: "Résumé" },
      { id: "liste", nom: "Liste" },
      { id: "tableau", nom: "Tableau" },
      { id: "backlog", nom: "Backlog" },
      { id: "sprints", nom: "Sprints" },
      { id: "epiques", nom: "Épiques" },
      { id: "formulaire", nom: "Formulaires" },
      { id: "developpement", nom: "Développement" },
      { id: "chronologie", nom: "Chronologie" },
      { id: "document", nom: "Documents" },
      { id: "rapport", nom: "Rapports" },
      { id: "flux", nom: "Flux" },
      { id: "automatisations", nom: "Automatisations" },
    ];
  }

  function deplacerOngletVersHaut(onglets, id) {
    const liste = (onglets || []).map((o) => ({ id: o.id, nom: o.nom }));
    const i = liste.findIndex((o) => o.id === id);
    if (i <= 0) return liste;
    const tmp = liste[i - 1];
    liste[i - 1] = liste[i];
    liste[i] = tmp;
    return liste;
  }

  function deplacerOngletVersBas(onglets, id) {
    const liste = (onglets || []).map((o) => ({ id: o.id, nom: o.nom }));
    const i = liste.findIndex((o) => o.id === id);
    if (i < 0 || i >= liste.length - 1) return liste;
    const tmp = liste[i + 1];
    liste[i + 1] = liste[i];
    liste[i] = tmp;
    return liste;
  }

  function renommerOnglet(onglets, id, nom) {
    const texte = String(nom || "").trim();
    return (onglets || []).map((o) => (o.id === id && texte ? { id: o.id, nom: texte } : { id: o.id, nom: o.nom }));
  }

  function supprimerOnglet(onglets, id) {
    const liste = (onglets || []).filter((o) => o.id !== id);
    return liste.length ? liste : (onglets || []).slice();
  }

  function vuesAjoutNavigation() {
    return [
      {
        id: "calendrier",
        nom: "Calendrier",
        texte: "Découvrez la date d’échéance des tâches et jetez un coup d’œil au mois prochain.",
      },
      {
        id: "chronologie",
        nom: "Chronologie",
        texte: "Suivez les tickets sur les mois, les semaines ou les trimestres.",
      },
      {
        id: "liste",
        nom: "Liste",
        texte: "Affichez les tickets en tableau, avec les personnes et les dates.",
      },
      {
        id: "pieces",
        nom: "Pièces jointes",
        texte: "Retrouvez les fichiers liés aux tickets.",
      },
      {
        id: "raccourcis",
        nom: "Raccourcis",
        texte: "Ajoutez des liens utiles pour l’équipe.",
      },
      {
        id: "archives",
        nom: "Tickets archivés",
        texte: "Consultez les tickets retirés du suivi courant.",
      },
      {
        id: "versions",
        nom: "Versions",
        texte: "Suivez les versions et les livraisons du projet.",
      },
      {
        id: "flux",
        nom: "Flux",
        texte: "Définissez les statuts et les passages autorisés.",
      },
      {
        id: "automatisations",
        nom: "Automatisations",
        texte: "Activez les règles simples et les crochets d’intégration.",
      },
    ];
  }

  function ajouterOngletNavigation(onglets, vue) {
    const liste = (onglets || []).map((o) => ({ id: o.id, nom: o.nom }));
    if (!vue || !vue.id) return liste;
    if (liste.some((o) => o.id === vue.id)) return liste;
    liste.push({ id: vue.id, nom: vue.nom || vue.id });
    return liste;
  }

  const PROJET_DEFAUT_ID = "allo";
  const PROJET_DEFAUT_NOM = "Allo Réception";

  function nomProjetValide(nom) {
    const texte = String(nom || "").trim();
    return texte.length >= 2 && texte.length <= 60;
  }

  function projetDe(tache) {
    const brut = tache && (tache.projet_id || tache.projet);
    return brut ? String(brut) : PROJET_DEFAUT_ID;
  }

  function tachesDuProjet(taches, projetId) {
    const voulu = String(projetId || "");
    if (!voulu) return (taches || []).slice();
    return (taches || []).filter((t) => projetDe(t) === voulu);
  }

  function projetsPourPersonne(projets, liens, moiId, admin) {
    const liste = (projets || []).filter((p) => p && p.id && p.actif !== false);
    if (admin) return liste;
    const ids = {};
    (liens || []).forEach((lien) => {
      if (lien && String(lien.user_id) === String(moiId)) ids[String(lien.projet_id)] = true;
    });
    const visibles = liste.filter((p) => ids[String(p.id)]);
    return visibles.length ? visibles : liste.filter((p) => String(p.id) === PROJET_DEFAUT_ID);
  }

  const api = {
    initialeDepuisNom,
    nomComplet,
    libelleAssigne,
    libelleAssignes,
    titreAvecAssignes,
    estApprouvee,
    statutNormalise,
    libelleStatut,
    estMarqueeTerminee,
    prerequisOuverts,
    estBloquee,
    peutDemarrer,
    texteBlocage,
    trierParOrdre,
    trierPrerequisPuisDependantes,
    peutOuvrir,
    texteOuvertureBloquee,
    initialesADroite,
    normaliserAssignes,
    normaliserPrerequis,
    statutPourNouvellesTables,
    extraireSprintDepuisTitre,
    titreAffiche,
    sprintDe,
    etiquettesDe,
    etiquettesLigne,
    sprintCourt,
    prioriteNormalisee,
    libellePriorite,
    iconePriorite,
    estimationDe,
    dateEcheance,
    estEnRetard,
    formaterDateCourte,
    formaterEcheanceJira,
    attribuerCles,
    grouperSprintPuisBacklog,
    tacheCorrespondRecherche,
    tacheCorrespondPleinTexte,
    criteresRechercheDepuisFiltres,
    nomRechercheFavoriteValide,
    nouvelleRechercheFavorite,
    normaliserRecherchesFavorites,
    appliquerRechercheFavorite,
    velociteParSprint,
    burndownSprint,
    tempsParPersonne,
    tachesVersCsv,
    urlWebhookValide,
    evenementIntegrationValide,
    typeTicketNormalise,
    estEpique,
    tachesDeLEpique,
    progressionEpique,
    parentTacheValide,
    widgetsTableauDefaut,
    normaliserWidgetsTableau,
    creeesDepuis,
    echeanceDansLesJours,
    totalEstimation,
    statsResume,
    statsDeveloppement,
    anneeCouranteChronologie,
    colonnesMoisChronologie,
    colonnesEchelleChronologie,
    moisChronologieTache,
    actionsMenuOnglet,
    ongletsNavigationDefaut,
    deplacerOngletVersHaut,
    deplacerOngletVersBas,
    renommerOnglet,
    supprimerOnglet,
    vuesAjoutNavigation,
    ajouterOngletNavigation,
    nomProjetValide,
    projetDe,
    tachesDuProjet,
    projetsPourPersonne,
    libelleEtatListe,
    libelleResolution,
    dateMajTache,
    colonnesListe,
    texteSprintListe,
    texteEtiquettesListe,
    colonnesKanban,
    statutKanbanCible,
    peutDeplacerKanban,
    texteCommentaireValide,
    commentairesDeTache,
    nouveauCommentaire,
    pieceAcceptable,
    piecesDeTache,
    nouvellePiece,
    retirerPiece,
    libelleTaillePiece,
    nomSprintValide,
    datesSprintValides,
    nouveauSprintPlanifie,
    sprintsDuProjet,
    sprintActifDe,
    nomSprintChamp,
    tachesDuSprintPlanifie,
    progressionSprint,
    peutDemarrerSprint,
    tachesApresCloture,
    typeNotificationValide,
    destinatairesNotification,
    nouvelleNotification,
    notificationsPourPersonne,
    notificationsNonLues,
    texteNotification,
    nouvelleEntreeHistorique,
    historiqueDeTache,
    texteHistorique,
    pieceAvecContenu,
    pieceTelechargeable,
    documentsDesTaches,
    tachesArchivees,
    raccourcisEquipe,
    versionsDesSprints,
    vueDepuisHash,
    roleNormalise,
    peutLireRole,
    peutModifierRole,
    peutAdministrerRole,
    peutAccorderDroitCreation,
    peutGererMembres,
    peutRetirerMembre,
    typesMembrePermis,
    rolePourNouveauMembre,
    preparerNouveauMembre,
    peutAgirSurTache,
    droitsDuRole,
    aDroit,
    fluxParDefaut,
    estFluxParDefaut,
    identifiantStatutValide,
    transitionAutorisee,
    ajouterStatutFlux,
    ajouterTransitionFlux,
    retirerTransitionFlux,
    minutesTempsValides,
    nouvelleEntreeTemps,
    tempsDeTache,
    totalMinutesTache,
    formaterDuree,
    rapportsDetailles,
    automatisationsParDefaut,
    appliquerAutomatisations,
    preparerCrochetIntegration,
    titreTacheValide,
    modificationsTache,
    tacheCorrespondFiltres,
    courrielNotificationPret,
    donneesASynchroniser,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  racine.TachesAllo = api;

  if (typeof document === "undefined") return;

  const cfg = racine.ALLO_CONFIG || {};
  const vue = document.body.dataset.vue || "toutes";
  const apercuLocal =
    /^(localhost|127\.0\.0\.1)$/i.test(String(racine.location && racine.location.hostname)) &&
    /(?:\?|&)apercu=1(?:&|$)/.test(String(racine.location && racine.location.search));
  const apercuRoleDemande = apercuLocal
    ? String((String(racine.location.search || "").match(/(?:\?|&)role=([a-z]+)/) || [])[1] || "")
    : "";

  if (!apercuLocal && (!cfg.supabaseUrl || !cfg.supabaseCleAnon || !racine.supabase)) return;

  const sb = !apercuLocal ? racine.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon) : null;
  const URL_FN = cfg.supabaseUrl ? cfg.supabaseUrl.replace(/\/+$/, "") + "/functions/v1/collaborateurs" : "";
  const URL_FN_MEMBRES = cfg.supabaseUrl ? cfg.supabaseUrl.replace(/\/+$/, "") + "/functions/v1/taches-ajouter-membre" : "";

  const blocConnexion = document.getElementById("bloc-connexion");
  const blocAttente = document.getElementById("bloc-attente");
  const blocTaches = document.getElementById("bloc-taches");
  const formConnexion = document.getElementById("form-taches-connexion");
  const msgConnexion = document.getElementById("message");
  const msgTaches = document.getElementById("taches-message");
  const meta = document.getElementById("taches-meta");
  const btnDeconnexion = document.getElementById("btn-deconnexion");
  const btnActualiser = document.getElementById("btn-actualiser");
  const formCreer = document.getElementById("form-creer-tache");
  const dialogueTache = document.getElementById("dialogue-tache");
  const formMembre = document.getElementById("form-creer-membre");
  const champMembreType = document.getElementById("membre-type");
  const champMembreRole = document.getElementById("membre-role");
  const blocMembreCreation = document.getElementById("membre-creation-bloc");
  const champRecherche = document.getElementById("taches-recherche");
  const zoneFiltres = document.getElementById("taches-filtres-personnes");
  const zoneVue = document.getElementById("vue-contenu");
  const choixProjet = document.getElementById("taches-projet-choix");
  const formProjet = document.getElementById("taches-projet-creer");
  const champProjetNom = document.getElementById("taches-projet-nom");

  let etat = {
    admin: false,
    moiId: "",
    personnes: {},
    taches: [],
    tachesParId: {},
    cles: {},
    projets: [],
    projetLiens: [],
    commentaires: [],
    pieces: [],
    sprints: [],
    notifications: [],
    historique: [],
    temps: [],
    flux: fluxParDefaut(),
    automatisations: automatisationsParDefaut(),
    integrations: [],
    widgets: widgetsTableauDefaut(),
    recherches: [],
    crochets: [],
    role: "membre",
    moi: null,
    courriels: [],
  };

  let filtres = {
    recherche: "",
    personneId: "",
    projetId: "",
    statut: "",
    sprint: "",
    etiquette: "",
    echeance: "",
    echeanceDebut: "",
    echeanceFin: "",
    epiqueId: "",
    typeTicket: "",
    pleinTexte: false,
    vueAffichee: vueDepuisHash((racine.location && racine.location.hash) || "", vue) || (vue === "toutes" ? "backlog" : "liste"),
  };

  let ongletDev = "connexions";
  let chronoOuvertes = {};
  let chronoEchelle = "mois";
  let chronoTriPersonne = false;
  let ongletsNav = ongletsNavigationDefaut();
  let menuOngletOuvert = "";
  let menuPlusOuvert = false;
  let menuAjoutOuvert = false;
  let vueAjoutChoisie = "calendrier";
  let tacheGlisseeId = "";
  const ONGLETS_VISIBLES = 5;

  function afficherMsg(el, texte, estErreur) {
    if (!el) return;
    el.textContent = texte || "";
    el.className = "message " + (estErreur ? "message-erreur" : "message-succes");
    el.hidden = !texte;
  }

  function estCourrielPro(mail) {
    return /^[a-z0-9._%+-]+@alloreception\.ca$/i.test(String(mail || "").trim());
  }

  async function appelerServeur(corps) {
    const { data: sess } = await sb.auth.getSession();
    const jeton = sess && sess.session && sess.session.access_token;
    if (!jeton) throw new Error("Session expirée. Reconnectez-vous.");
    const rep = await fetch(URL_FN, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: cfg.supabaseCleAnon,
        Authorization: "Bearer " + jeton,
      },
      body: JSON.stringify(corps),
    });
    const d = await rep.json().catch(() => ({}));
    if (!rep.ok) throw new Error(d.erreur || "Erreur serveur (" + rep.status + ")");
    return d;
  }

  function indexerPersonnes(liste) {
    const parId = {};
    (liste || []).forEach((p) => {
      if (p && p.id) parId[p.id] = p;
      if (p && p.user_id) parId[p.user_id] = p;
    });
    return parId;
  }

  function assignesDe(tache) {
    const ids = tache.assigne_ids && tache.assigne_ids.length
      ? tache.assigne_ids
      : tache.collaborateur_id
        ? [tache.collaborateur_id]
        : tache.assignee_id
          ? [tache.assignee_id]
          : [];
    return ids.map((id) => etat.personnes[id]).filter(Boolean);
  }

  function extraireChampsOptionnels(t) {
    return {
      sprint: t.sprint || "",
      etiquettes: t.etiquettes || t.labels || [],
      echeance: t.echeance || t.date_echeance || t.due_le || "",
      numero: t.numero || 0,
      estimation: t.estimation,
      parent_id: t.parent_id || "",
      epique_id: t.epique_id || "",
      type_ticket: typeTicketNormalise(t),
      indicateur: !!t.indicateur,
      rapporteur_id: t.rapporteur_id || t.controleur_id || "",
      resolution: t.resolution || "",
      maj_le: t.maj_le || t.updated_at || "",
      votes: t.votes || 0,
      observateurs: t.observateurs || [],
      projet_id: t.projet_id || t.projet || PROJET_DEFAUT_ID,
    };
  }

  function normaliserTacheEquipe(t) {
    return {
      id: t.id,
      titre: t.titre,
      description: t.description || "",
      collaborateur_id: t.collaborateur_id,
      assigne_ids: t.collaborateur_id ? [t.collaborateur_id] : [],
      statut: t.statut,
      priorite: t.priorite,
      points: t.points,
      ordre: t.ordre || 0,
      cree_le: t.cree_le,
      terminee_le: t.terminee_le,
      approuvee_le: t.approuvee_le,
      controleur_id: t.controleur_id || "",
      prerequis_ids: t.prerequis_ids || [],
      ...extraireChampsOptionnels(t),
    };
  }

  // La base donne au plus 1 000 lignes par demande : on lit la suite jusqu'au bout, toujours dans le même ordre.
  const LIGNES_PAR_LECTURE = 1000;
  async function lireTout(table, colonnes, tri) {
    const lire = (debut) => {
      let demande = sb.from(table).select(colonnes, debut ? undefined : { count: "exact" });
      tri.forEach((cle) => { demande = demande.order(cle, { ascending: true }); });
      return demande.range(debut, debut + LIGNES_PAR_LECTURE - 1);
    };
    const premier = await lire(0);
    if (premier.error) return { data: null, error: premier.error };
    const lignes = (premier.data || []).slice();
    // Le nombre total est connu dès la première lecture : les suivantes partent toutes en même temps.
    const suites = [];
    for (let debut = LIGNES_PAR_LECTURE; debut < (premier.count || 0); debut += LIGNES_PAR_LECTURE) suites.push(lire(debut));
    for (const lot of await Promise.all(suites)) {
      if (lot.error) return { data: null, error: lot.error };
      lignes.push(...(lot.data || []));
    }
    return { data: lignes, error: null };
  }

  // Essaie la lecture la plus complète, puis les plus simples si une colonne ou une table manque.
  async function lirePremiereQuiMarche(essais) {
    let lecture = null;
    for (const essai of essais) {
      lecture = await essai();
      if (!lecture.error) return lecture;
    }
    return lecture;
  }

  async function chargerDepuisNouvellesTables() {
    const { data: sess } = await sb.auth.getSession();
    let uid = sess && sess.session && sess.session.user && sess.session.user.id;
    const M = "user_id, nom_affiche, initiale, role, peut_assigner";
    const T = "id, titre, description, statut, priorite, ordre, cree_le, terminee_le, approuvee_le, controleur_id";
    const lireTaches = (plus) => () => lireTout("taches", T + plus, ["id"]);
    const parDate = (table, colonnes, ascending) => () => sb.from(table).select(colonnes).order("cree_le", { ascending: ascending });
    // Plusieurs comptes peuvent appartenir à la même personne : on prend son compte principal.
    const lirePersonnel = async () => {
      const principal = uid ? await sb.rpc("compte_principal") : null;
      if (principal && !principal.error && principal.data) uid = principal.data;
      if (!uid) return [{ data: null, error: true }, { data: null, error: true }];
      return Promise.all([
        sb.from("taches_tableaux").select("widgets").eq("user_id", uid).maybeSingle(),
        sb.from("taches_recherches").select("recherches").eq("user_id", uid).maybeSingle(),
      ]);
    };
    // Toutes les lectures partent ensemble : l'attente est celle de la plus lente, pas la somme de toutes.
    const [
      membres, taches, assignes, prereqs, [tableauLecture, recherchesLecture], projetsLecture, liensLecture, commentairesLecture,
      piecesLecture, sprintsLecture, notificationsLecture, historiqueLecture, tempsLecture, fluxLecture, autoLecture, integLecture,
    ] = await Promise.all([
      lirePremiereQuiMarche([
        () => sb.from("taches_membres").select(M + ", peut_creer_membres, cofondateur, actif"),
        () => sb.from("taches_membres").select(M + ", peut_creer_membres, actif"),
        () => sb.from("taches_membres").select(M + ", actif"),
      ]),
      lirePremiereQuiMarche([
        lireTaches(", sprint, etiquettes, echeance, numero, projet_id, parent_id, epique_id, type_ticket"),
        lireTaches(", sprint, etiquettes, echeance, numero, parent_id, epique_id, type_ticket"),
        lireTaches(", sprint, etiquettes, echeance, numero, projet_id"),
        lireTaches(", sprint, etiquettes, echeance, numero"),
        lireTaches(""),
      ]),
      lireTout("taches_assignes", "tache_id, user_id, ordre", ["tache_id", "user_id"]),
      sb.from("taches_prerequis").select("tache_id, prerequis_id"),
      lirePersonnel(),
      sb.from("taches_projets").select("id, nom, actif"),
      sb.from("taches_projet_membres").select("projet_id, user_id"),
      parDate("taches_commentaires", "id, tache_id, auteur_id, texte, cree_le", true)(),
      lirePremiereQuiMarche([
        parDate("taches_pieces", "id, tache_id, auteur_id, nom, taille, type_mime, cree_le, chemin", true),
        parDate("taches_pieces", "id, tache_id, auteur_id, nom, taille, type_mime, cree_le", true),
      ]),
      sb.from("taches_sprints").select("id, nom, debut, fin, etat, projet_id").order("debut", { ascending: true }),
      parDate("taches_notifications", "id, type, tache_id, destinataire_id, auteur_id, texte, lue, cree_le", false)(),
      lirePremiereQuiMarche([
        parDate("taches_journal", "id, tache_id, auteur_id, champ, ancien, nouveau, cree_le", false),
        parDate("taches_historique", "id, tache_id, auteur_id, ancien_statut, nouveau_statut, cree_le", false),
      ]),
      parDate("taches_temps", "id, tache_id, auteur_id, minutes, note, jour, cree_le", false)(),
      sb.from("taches_flux").select("id, nom, projet_id, statuts, transitions"),
      sb.from("taches_automatisations").select("id, type, actif, personne_id, projet_id"),
      lirePremiereQuiMarche([
        () => sb.from("taches_integrations").select("id, nom, evenement, actif, projet_id, url"),
        () => sb.from("taches_integrations").select("id, nom, evenement, actif, projet_id"),
      ]),
    ]);
    if (membres.error || taches.error) return null;
    const personnes = (membres.data || []).map((m) => ({
      id: m.user_id,
      user_id: m.user_id,
      nom: m.nom_affiche,
      nom_affiche: m.nom_affiche,
      initiale: m.initiale,
      role: m.role,
      peut_assigner: m.peut_assigner,
      peut_creer_membres: !!m.peut_creer_membres,
      cofondateur: !!m.cofondateur,
      actif: m.actif !== false,
    }));
    const parTache = {};
    (assignes.data || []).forEach((a) => {
      if (!parTache[a.tache_id]) parTache[a.tache_id] = [];
      parTache[a.tache_id].push(a);
    });
    const prereqParTache = {};
    (prereqs.data || []).forEach((p) => {
      if (!prereqParTache[p.tache_id]) prereqParTache[p.tache_id] = [];
      prereqParTache[p.tache_id].push(p.prerequis_id);
    });
    const moi = personnes.find((p) => p.user_id === uid);
    const projets = !projetsLecture.error && projetsLecture.data && projetsLecture.data.length
      ? projetsLecture.data
      : [{ id: PROJET_DEFAUT_ID, nom: PROJET_DEFAUT_NOM, actif: true }];
    return {
      admin: !!(moi && (moi.role === "responsable" || moi.role === "admin" || moi.role === "fondateur" || moi.peut_assigner || aDroit(roleNormalise(moi), "approuver"))),
      role: roleNormalise(moi),
      moiId: uid || "",
      moi: moi || null,
      personnes: indexerPersonnes(personnes),
      projets: projets,
      projetLiens: liensLecture.error ? [] : liensLecture.data || [],
      commentaires: commentairesLecture.error ? [] : commentairesLecture.data || [],
      pieces: piecesLecture.error ? [] : piecesLecture.data || [],
      sprints: sprintsLecture.error ? [] : sprintsLecture.data || [],
      notifications: notificationsLecture.error ? [] : notificationsLecture.data || [],
      historique: historiqueLecture.error ? [] : historiqueLecture.data || [],
      temps: tempsLecture.error ? [] : tempsLecture.data || [],
      flux: !fluxLecture.error && fluxLecture.data && fluxLecture.data[0] ? fluxLecture.data[0] : fluxParDefaut(),
      automatisations: !autoLecture.error && autoLecture.data && autoLecture.data.length ? autoLecture.data : automatisationsParDefaut(),
      integrations: integLecture.error ? [] : integLecture.data || [],
      widgets: !tableauLecture.error && tableauLecture.data ? normaliserWidgetsTableau(tableauLecture.data.widgets) : null,
      recherches:
        !recherchesLecture.error && recherchesLecture.data
          ? normaliserRecherchesFavorites(recherchesLecture.data.recherches)
          : null,
      taches: (taches.data || []).map((t) => ({
        id: t.id,
        titre: t.titre,
        description: t.description || "",
        assigne_ids: (parTache[t.id] || [])
          .slice()
          .sort((a, b) => (a.ordre || 0) - (b.ordre || 0))
          .map((a) => a.user_id)
          .slice(0, 2),
        statut: t.statut,
        priorite: t.priorite,
        ordre: t.ordre || 0,
        cree_le: t.cree_le,
        terminee_le: t.terminee_le,
        approuvee_le: t.approuvee_le,
        controleur_id: t.controleur_id || "",
        prerequis_ids: prereqParTache[t.id] || [],
        ...extraireChampsOptionnels(t),
      })),
      source: "nouvelles-tables",
      membres: personnes.length,
    };
  }

  async function chargerDepuisEspaceEquipe() {
    try {
      const d = await appelerServeur({ action: "admin_lister" });
      return {
        admin: true,
        role: "admin",
        moiId: "",
        personnes: indexerPersonnes(d.collaborateurs || []),
        taches: (d.taches || []).map(normaliserTacheEquipe),
        source: "espace-equipe-admin",
      };
    } catch (_) {
      const moi = await appelerServeur({ action: "mon_espace" });
      const profil = moi.profil || {};
      const personne = {
        id: profil.id || profil.collaborateur_id || "moi",
        nom: profil.nom,
        nom_affiche: profil.nom,
      };
      const taches = (moi.taches || []).map((t) =>
        normaliserTacheEquipe({
          ...t,
          collaborateur_id: t.collaborateur_id || personne.id,
        })
      );
      let personnes = [personne];
      let toutes = taches;
      try {
        const lecture = await sb
          .from("collaborateur_taches")
          .select("id, titre, description, statut, priorite, ordre, cree_le, terminee_le, approuvee_le, controleur_id, collaborateur_id, points");
        if (!lecture.error && lecture.data && lecture.data.length) {
          toutes = lecture.data.map((t) => normaliserTacheEquipe(t));
        }
      } catch (_) {}
      try {
        const equipe = await sb.from("collaborateurs").select("id, nom, role, actif");
        if (!equipe.error && equipe.data && equipe.data.length) {
          personnes = equipe.data.map((c) => ({
            id: c.id,
            nom: c.nom,
            nom_affiche: c.nom,
            role: c.role,
          }));
        }
      } catch (_) {}
      return {
        admin: false,
        role: roleNormalise(personne),
        moiId: personne.id,
        personnes: indexerPersonnes(personnes),
        taches: toutes,
        source: toutes.length > taches.length ? "espace-equipe-toutes" : "espace-equipe-membre",
      };
    }
  }

  let apercuCharge = null;

  function chargerApercuLocal() {
    if (apercuCharge) return apercuCharge;
    const roleApercu = ["fondateur", "admin", "plateforme", "administration", "contenu", "membre", "lecteur"].indexOf(apercuRoleDemande) !== -1
      ? apercuRoleDemande
      : "membre";
    const personnes = [
      { id: "p1", nom: "Camille Martin", nom_affiche: "Camille Martin", role: roleApercu, peut_creer_membres: peutAccorderDroitCreation(roleApercu) },
      { id: "p2", nom: "Noah Bernard", nom_affiche: "Noah Bernard", role: "membre" },
      { id: "p3", nom: "Lecture seule", nom_affiche: "Lecture seule", role: "lecteur" },
    ];
    apercuCharge = {
      admin: roleApercu === "fondateur" || roleApercu === "admin" || roleApercu === "administration",
      moiId: "p1",
      moi: personnes[0],
      role: roleApercu,
      courriels: [],
      personnes: indexerPersonnes(personnes),
      projets: [
        { id: "site", nom: "Site", actif: true },
        { id: "equipe", nom: "Équipe", actif: true },
      ],
      projetLiens: [
        { projet_id: "site", user_id: "p1" },
        { projet_id: "equipe", user_id: "p2" },
      ],
      taches: [
        {
          id: "e1",
          titre: "Site public",
          description: "Regroupe le travail du site.",
          assigne_ids: ["p1"],
          controleur_id: "p1",
          statut: "en_cours",
          priorite: "haute",
          ordre: 0,
          cree_le: "2026-12-19T10:00:00Z",
          projet_id: "site",
          type_ticket: "epique",
          prerequis_ids: [],
        },
        {
          id: "t1",
          titre: "S1 Préparer la page forfaits",
          description: "Mettre à jour les prix. #MVP",
          assigne_ids: ["p1"],
          controleur_id: "p1",
          statut: "en_cours",
          priorite: "haute",
          ordre: 1,
          cree_le: "2026-12-20T10:00:00Z",
          echeance: "2026-12-30",
          sprint: "Sprint 1",
          etiquettes: ["MVP fonctionnel"],
          estimation: 3,
          projet_id: "site",
          epique_id: "e1",
          prerequis_ids: [],
        },
        {
          id: "t2",
          titre: "Relire la page forfaits",
          description: "Relecture finale",
          assigne_ids: ["p2"],
          controleur_id: "p1",
          statut: "a_faire",
          priorite: "normale",
          ordre: 2,
          cree_le: "2026-12-21T10:00:00Z",
          echeance: "2026-12-22",
          sprint: "Sprint 1",
          etiquettes: ["catalogue"],
          estimation: 2,
          projet_id: "site",
          parent_id: "t1",
          type_ticket: "sous_tache",
          epique_id: "e1",
          prerequis_ids: ["t1"],
        },
        {
          id: "t7",
          titre: "Publier les tarifs",
          description: "Mise en ligne des nouveaux prix.",
          assigne_ids: ["p1"],
          controleur_id: "p1",
          statut: "approuvee",
          priorite: "haute",
          ordre: 7,
          cree_le: "2026-12-16T10:00:00Z",
          approuvee_le: "2026-12-22T16:00:00Z",
          echeance: "2026-12-23",
          sprint: "Sprint 1",
          etiquettes: ["MVP fonctionnel"],
          estimation: 2,
          projet_id: "site",
          epique_id: "e1",
          prerequis_ids: [],
        },
        {
          id: "t3",
          titre: "Publier le suivi interne",
          description: "",
          assigne_ids: ["p1", "p2"],
          statut: "a_faire",
          priorite: "basse",
          ordre: 3,
          cree_le: "2026-12-22T10:00:00Z",
          etiquettes: ["authentification"],
          estimation: 1,
          projet_id: "site",
          prerequis_ids: [],
        },
        {
          id: "t6",
          titre: "Ancien bandeau d’accueil",
          description: "Retiré du suivi courant.",
          assigne_ids: ["p1"],
          controleur_id: "p1",
          statut: "a_faire",
          priorite: "basse",
          ordre: 6,
          cree_le: "2026-12-10T10:00:00Z",
          etiquettes: ["archive"],
          projet_id: "site",
          archivee: true,
          prerequis_ids: [],
        },
        {
          id: "t4",
          titre: "Corriger le lien équipe",
          description: "",
          assigne_ids: ["p2"],
          controleur_id: "p1",
          statut: "terminee",
          priorite: "normale",
          ordre: 4,
          cree_le: "2026-12-18T10:00:00Z",
          terminee_le: "2026-12-27T10:00:00Z",
          echeance: "2026-12-26",
          sprint: "Sprint 4",
          etiquettes: ["suivi interne"],
          estimation: 2,
          projet_id: "equipe",
          prerequis_ids: [],
        },
        {
          id: "t5",
          titre: "Valider les accès équipe",
          description: "",
          assigne_ids: ["p1"],
          statut: "approuvee",
          priorite: "haute",
          ordre: 5,
          cree_le: "2026-12-15T10:00:00Z",
          approuvee_le: "2026-12-19T10:00:00Z",
          points: 2,
          estimation: 2,
          etiquettes: ["accès"],
          projet_id: "equipe",
          prerequis_ids: [],
        },
      ],
      commentaires: [
        {
          id: "c1",
          tache_id: "t1",
          auteur_id: "p1",
          texte: "Les prix de la page forfaits sont à jour.",
          cree_le: "2026-12-20T12:00:00Z",
        },
      ],
      pieces: [
        {
          id: "pj1",
          tache_id: "t1",
          auteur_id: "p1",
          nom: "grille-prix.pdf",
          taille: 24800,
          type_mime: "application/pdf",
          contenu: "data:text/plain;charset=utf-8,Grille%20de%20prix%20Allo%20Reception",
          cree_le: "2026-12-20T13:00:00Z",
        },
      ],
      notifications: [
        {
          id: "n1",
          type: "commentaire",
          tache_id: "t1",
          destinataire_id: "p1",
          auteur_id: "p2",
          texte: "Nouveau commentaire : S1 Préparer la page forfaits",
          lue: false,
          cree_le: "2026-12-20T12:00:00Z",
        },
      ],
      historique: [
        {
          id: "h1",
          tache_id: "t1",
          auteur_id: "p1",
          champ: "statut",
          ancien: "a_faire",
          nouveau: "en_cours",
          cree_le: "2026-12-20T11:00:00Z",
        },
      ],
      temps: [
        {
          id: "tp1",
          tache_id: "t1",
          auteur_id: "p1",
          minutes: 45,
          note: "Mise à jour des prix",
          jour: "2026-12-20",
          cree_le: "2026-12-20T14:00:00Z",
        },
      ],
      flux: fluxParDefaut(),
      automatisations: automatisationsParDefaut(),
      integrations: [{ id: "int1", nom: "Journal interne", evenement: "tous", actif: true, projet_id: "site", url: "" }],
      crochets: [],
      sprints: [
        {
          id: "sp1",
          nom: "Sprint 1",
          debut: "2026-12-15",
          fin: "2026-12-29",
          etat: "actif",
          projet_id: "site",
        },
        {
          id: "sp2",
          nom: "Sprint 2",
          debut: "2026-12-30",
          fin: "2027-01-12",
          etat: "planifie",
          projet_id: "site",
        },
        {
          id: "sp4",
          nom: "Sprint 4",
          debut: "2026-12-08",
          fin: "2026-12-22",
          etat: "clos",
          projet_id: "equipe",
        },
      ],
      source: "apercu-local",
    };
    return apercuCharge;
  }

  async function chargerDonnees() {
    const charge = apercuLocal
      ? chargerApercuLocal()
      : await (async () => {
          const nouvelles = await chargerDepuisNouvellesTables();
          return nouvelles && nouvelles.membres ? nouvelles : await chargerDepuisEspaceEquipe();
        })();
    etat.admin = !!charge.admin;
    etat.role = charge.role || (charge.admin ? "admin" : "membre");
    etat.courriels = charge.courriels || [];
    etat.moiId = charge.moiId || "";
    etat.personnes = charge.personnes || {};
    etat.moi = charge.moi || etat.personnes[etat.moiId] || null;
    etat.taches = trierPrerequisPuisDependantes(charge.taches || []);
    etat.tachesParId = {};
    etat.taches.forEach((t) => {
      etat.tachesParId[t.id] = t;
    });
    etat.cles = attribuerCles(etat.taches);
    etat.source = charge.source;
    if (sb && racine.AlloBilan) racine.AlloBilan.afficher(sb);
    etat.projets = charge.projets && charge.projets.length
      ? charge.projets
      : [{ id: PROJET_DEFAUT_ID, nom: PROJET_DEFAUT_NOM, actif: true }];
    etat.projetLiens = charge.projetLiens || [];
    etat.commentaires = charge.commentaires || [];
    etat.pieces = charge.pieces || [];
    etat.sprints = charge.sprints || [];
    etat.notifications = charge.notifications || [];
    etat.historique = charge.historique || [];
    etat.temps = charge.temps || [];
    etat.flux = charge.flux && charge.flux.statuts ? charge.flux : fluxParDefaut();
    etat.automatisations = charge.automatisations && charge.automatisations.length ? charge.automatisations : automatisationsParDefaut();
    etat.integrations = charge.integrations || [];
    etat.widgets = normaliserWidgetsTableau(charge.widgets || lireWidgetsLocaux());
    etat.recherches = normaliserRecherchesFavorites(
      Array.isArray(charge.recherches) && charge.recherches.length ? charge.recherches : lireRecherchesLocales()
    );
    etat.crochets = charge.crochets || [];
    etat.courriels = charge.courriels || etat.courriels || [];
    const visibles = projetsPourPersonne(etat.projets, etat.projetLiens, etat.moiId, etat.admin);
    if (filtres.projetId && !visibles.some((p) => String(p.id) === String(filtres.projetId))) {
      filtres.projetId = "";
    }
    if (!filtres.projetId && visibles.length === 1) filtres.projetId = String(visibles[0].id);
  }

  function jeSuisAssigne(tache) {
    const ids = tache.assigne_ids || [];
    return ids.indexOf(etat.moiId) !== -1 || tache.collaborateur_id === etat.moiId;
  }

  function jeControle(tache) {
    if (!tache) return false;
    if (tache.controleur_id && etat.moiId && tache.controleur_id === etat.moiId) return true;
    return false;
  }

  function peutApprouver(tache) {
    if (!peutModifierRole(etat.role) && !etat.admin) return false;
    return !!(etat.admin || jeControle(tache));
  }

  function tachesVisibles(liste) {
    const projets = projetsPourPersonne(etat.projets, etat.projetLiens, etat.moiId, etat.admin);
    const ids = {};
    projets.forEach((p) => {
      ids[String(p.id)] = true;
    });
    return (liste || []).filter((t) => etat.admin || ids[projetDe(t)]);
  }

  function tachesFiltrees(liste) {
    return tachesDuProjet(liste || [], filtres.projetId).filter((t) =>
      tacheCorrespondFiltres(t, filtres, assignesDe(t), etat.cles[t.id], etat.commentaires)
    );
  }

  function creerPastilles(tache) {
    const zone = document.createElement("span");
    zone.className = "tache-avatars";
    const personnes = assignesDe(tache);
    (personnes.length ? personnes : [{ nom: "Sans nom" }]).slice(0, 2).forEach((p) => {
      const pastille = document.createElement("span");
      pastille.className = "tache-assigne";
      pastille.title = nomComplet(p);
      const ini = document.createElement("span");
      ini.className = "tache-initiale";
      ini.textContent = (p.initiale || initialeDepuisNom(nomComplet(p))).slice(0, 2).toUpperCase();
      pastille.appendChild(ini);
      zone.appendChild(pastille);
    });
    return zone;
  }

  function creerActions(tache) {
    const actions = document.createElement("div");
    actions.className = "tache-actions";
    const statut = statutNormalise(tache);

    if (!peutOuvrir(tache, etat.tachesParId)) {
      const bloque = document.createElement("span");
      bloque.className = "tache-attente";
      bloque.textContent = "Verrouillée";
      actions.appendChild(bloque);
      return actions;
    }
    if (!peutModifierRole(etat.role)) {
      const lecture = document.createElement("span");
      lecture.className = "tache-attente";
      lecture.textContent = "Lecture seule";
      actions.appendChild(lecture);
      return actions;
    }

    if (jeSuisAssigne(tache) && statut === "a_faire") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton bouton-contour-clair bouton-petit";
      btn.textContent = "Passer en cours";
      if (!peutDemarrer(tache, etat.tachesParId)) {
        btn.disabled = true;
        btn.title = "La tâche ne peut pas passer à En cours tant que le prérequis n’est pas marqué Terminée";
      } else {
        btn.addEventListener("click", () => changerStatut(tache, "en_cours"));
      }
      actions.appendChild(btn);
    }

    if (jeSuisAssigne(tache) && statut === "en_cours") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton bouton-jaune bouton-petit";
      btn.textContent = "Marquer terminée";
      btn.addEventListener("click", () => changerStatut(tache, "termine"));
      actions.appendChild(btn);
    }

    if (peutApprouver(tache) && statut === "terminee") {
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", "Points de la tâche");
      [["1", "1 point"], ["2", "2 points"], ["3", "3 points"]].forEach(([v, lib]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lib;
        sel.appendChild(o);
      });
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton bouton-jaune bouton-petit";
      btn.textContent = "Approuver";
      btn.addEventListener("click", () => approuver(tache, Number(sel.value)));
      actions.appendChild(sel);
      actions.appendChild(btn);
    }

    return actions;
  }

  function lienTache(tache) {
    const cle = etat.cles[tache.id] || tache.id;
    return racine.location.origin + racine.location.pathname + racine.location.search + "#tache-" + encodeURIComponent(cle);
  }

  function fermerMenus() {
    document.querySelectorAll(".tache-menu").forEach((m) => m.remove());
  }

  // En-tête commun des volets : titre et bouton « Fermer », toujours visibles.
  function creerTeteVolet(titre, surFermer) {
    const tete = document.createElement("div");
    tete.className = "taches-volet-tete";
    const t = document.createElement("h2");
    t.textContent = titre;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "taches-volet-fermer";
    b.textContent = "✕ Fermer";
    b.setAttribute("aria-label", "Fermer");
    b.addEventListener("click", surFermer);
    tete.appendChild(t);
    tete.appendChild(b);
    return tete;
  }

  let retourVolet = null;

  function fermerDetail() {
    const panneau = document.getElementById("tache-detail");
    if (!panneau || panneau.hidden) return;
    if (panneau.dataset.modifie === "1" &&
        !racine.confirm("Vous avez écrit quelque chose qui n’est pas enregistré. Fermer quand même ?")) return;
    panneau.hidden = true;
    panneau.dataset.modifie = "";
    if (String(racine.location.hash || "").indexOf("#tache-") === 0) {
      racine.history.replaceState(null, "", racine.location.pathname + racine.location.search);
    }
    if (retourVolet && retourVolet.isConnected) retourVolet.focus();
    retourVolet = null;
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]")) return;
    const avis = document.getElementById("taches-notifications");
    if (avis) {
      avis.remove();
      document.querySelector("[data-ouvre-notifications]")?.focus();
      return;
    }
    fermerDetail();
  });

  function ouvrirDetail(tache) {
    if (!peutOuvrir(tache, etat.tachesParId)) {
      afficherMsg(msgTaches, texteOuvertureBloquee(tache, etat.tachesParId), true);
      return;
    }
    let panneau = document.getElementById("tache-detail");
    if (!panneau) {
      panneau = document.createElement("aside");
      panneau.id = "tache-detail";
      panneau.className = "tache-detail";
      panneau.setAttribute("role", "dialog");
      panneau.setAttribute("aria-label", "Fiche de la tâche");
      panneau.addEventListener("input", () => { panneau.dataset.modifie = "1"; });
      document.body.appendChild(panneau);
    }
    if (panneau.hidden || !retourVolet) {
      const actif = document.activeElement;
      retourVolet = actif && actif !== document.body && !panneau.contains(actif) ? actif : null;
    }
    const cle = etat.cles[tache.id] || "ALLO";
    panneau.hidden = false;
    panneau.textContent = "";
    panneau.dataset.modifie = "";
    panneau.scrollTop = 0;
    const h = document.createElement("h2");
    h.textContent = tache.titre || cle;
    const infos = document.createElement("p");
    infos.textContent =
      libelleStatut(tache) +
      " · " +
      libellePriorite(tache) +
      (sprintCourt(tache) ? " · " + sprintCourt(tache) : "") +
      (estimationDe(tache) ? " · estimation " + estimationDe(tache) : "");
    const tete = creerTeteVolet(cle, fermerDetail);
    panneau.appendChild(tete);
    panneau.appendChild(h);
    panneau.appendChild(infos);
    if (tache.description) {
      const d = document.createElement("p");
      d.textContent = tache.description;
      panneau.appendChild(d);
    }
    const qui = document.createElement("p");
    qui.textContent = "Assignée à : " + libelleAssignes(assignesDe(tache));
    panneau.appendChild(qui);
    panneau.appendChild(creerEditionTache(tache));
    if (tache.parent_id && etat.tachesParId[tache.parent_id]) {
      const parent = document.createElement("p");
      parent.textContent =
        "Parent : " + (etat.cles[tache.parent_id] || "") + " " + (etat.tachesParId[tache.parent_id].titre || "");
      panneau.appendChild(parent);
    }
    if (tache.epique_id && etat.tachesParId[tache.epique_id]) {
      const epique = document.createElement("p");
      epique.textContent =
        "Épique : " + (etat.cles[tache.epique_id] || "") + " " + (etat.tachesParId[tache.epique_id].titre || "");
      panneau.appendChild(epique);
    }
    if (estEpique(tache)) {
      const liees = tachesDeLEpique(etat.taches, tache.id);
      const bloc = document.createElement("p");
      bloc.textContent = liees.length
        ? "Tâches liées : " + liees.map((t) => etat.cles[t.id] || t.titre).join(", ")
        : "Aucune tâche liée à cette épique.";
      panneau.appendChild(bloc);
    }
    if ((tache.prerequis_ids || []).length) {
      const pre = document.createElement("p");
      pre.textContent =
        "Prérequis : " +
        tache.prerequis_ids
          .map((id) => (etat.cles[id] || "") + " " + ((etat.tachesParId[id] && etat.tachesParId[id].titre) || ""))
          .join(", ");
      panneau.appendChild(pre);
    }
    panneau.appendChild(creerActions(tache));
    panneau.appendChild(creerChoixSprint(tache));
    panneau.appendChild(creerSuiviTemps(tache));
    panneau.appendChild(creerFilCommentaires(tache));
    panneau.appendChild(creerPiecesJointes(tache));
    panneau.appendChild(creerHistoriqueTache(tache));
    racine.location.hash = "tache-" + encodeURIComponent(cle);
  }

  function creerHistoriqueTache(tache) {
    const zone = document.createElement("section");
    zone.className = "tache-historique";
    const titre = document.createElement("h3");
    titre.textContent = "Historique";
    zone.appendChild(titre);
    const liste = historiqueDeTache(etat.historique, tache.id);
    if (!liste.length) {
      const vide = document.createElement("p");
      vide.className = "tache-historique-vide";
      vide.textContent = "Aucune modification enregistrée.";
      zone.appendChild(vide);
      return zone;
    }
    liste.forEach((entree) => {
      const ligne = document.createElement("p");
      ligne.className = "tache-historique-ligne";
      ligne.textContent = texteHistorique(entree, etat.personnes);
      zone.appendChild(ligne);
    });
    return zone;
  }

  function creerEditionTache(tache) {
    const zone = document.createElement("section");
    zone.className = "tache-edition";
    const titreZone = document.createElement("h3");
    titreZone.textContent = "Modifier la fiche";
    zone.appendChild(titreZone);
    if (!peutAgirSurTache(etat.role, tache)) {
      const note = document.createElement("p");
      note.className = "tache-edition-lecture";
      note.textContent = "Lecture seule : vous pouvez consulter cette fiche.";
      zone.appendChild(note);
      return zone;
    }
    const form = document.createElement("form");
    form.className = "tache-edition-form";
    const titre = document.createElement("input");
    titre.type = "text";
    titre.maxLength = 180;
    titre.value = tache.titre || "";
    titre.setAttribute("aria-label", "Titre de la tâche");
    const description = document.createElement("textarea");
    description.rows = 3;
    description.value = tache.description || "";
    description.setAttribute("aria-label", "Description de la tâche");
    const statut = document.createElement("select");
    statut.setAttribute("aria-label", "Statut de la tâche");
    colonnesKanban(etat.flux).forEach((colonne) => {
      const option = document.createElement("option");
      option.value = colonne.statut;
      option.textContent = colonne.libelle;
      statut.appendChild(option);
    });
    statut.value = statutNormalise(tache);
    const assigne = document.createElement("select");
    assigne.setAttribute("aria-label", "Personne assignée");
    const videAssigne = document.createElement("option");
    videAssigne.value = "";
    videAssigne.textContent = "Sans assigné";
    assigne.appendChild(videAssigne);
    Object.keys(etat.personnes).forEach((id) => {
      const personne = etat.personnes[id];
      if (!personne) return;
      const option = document.createElement("option");
      option.value = personne.id || id;
      option.textContent = nomComplet(personne);
      assigne.appendChild(option);
    });
    assigne.value = (tache.assigne_ids && tache.assigne_ids[0]) || tache.collaborateur_id || "";
    const sprint = document.createElement("input");
    sprint.type = "text";
    sprint.value = nomSprintChamp(tache) || tache.sprint || "";
    sprint.setAttribute("aria-label", "Sprint de la tâche");
    const etiquettes = document.createElement("input");
    etiquettes.type = "text";
    etiquettes.value = etiquettesLigne(tache).join(", ");
    etiquettes.setAttribute("aria-label", "Étiquettes de la tâche");
    const sauver = document.createElement("button");
    sauver.type = "submit";
    sauver.className = "bouton bouton-jaune bouton-petit";
    sauver.textContent = "Enregistrer";
    form.appendChild(titre);
    form.appendChild(description);
    form.appendChild(statut);
    form.appendChild(assigne);
    form.appendChild(sprint);
    form.appendChild(etiquettes);
    const parent = document.createElement("select");
    parent.setAttribute("aria-label", "Tâche parente");
    const sansParent = document.createElement("option");
    sansParent.value = "";
    sansParent.textContent = "Sans parent";
    parent.appendChild(sansParent);
    etat.taches
      .filter((autre) => autre.id !== tache.id && !estEpique(autre))
      .forEach((autre) => {
        const o = document.createElement("option");
        o.value = autre.id;
        o.textContent = (etat.cles[autre.id] ? etat.cles[autre.id] + " · " : "") + (autre.titre || "Tâche");
        parent.appendChild(o);
      });
    parent.value = tache.parent_id || "";
    const epique = document.createElement("select");
    epique.setAttribute("aria-label", "Épique de la tâche");
    const sansEpique = document.createElement("option");
    sansEpique.value = "";
    sansEpique.textContent = "Sans épique";
    epique.appendChild(sansEpique);
    etat.taches.filter(estEpique).forEach((autre) => {
      const o = document.createElement("option");
      o.value = autre.id;
      o.textContent = (etat.cles[autre.id] ? etat.cles[autre.id] + " · " : "") + (autre.titre || "Épique");
      epique.appendChild(o);
    });
    epique.value = tache.epique_id || "";
    form.appendChild(parent);
    form.appendChild(epique);
    form.appendChild(sauver);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      enregistrerEditionTache(tache, {
        titre: titre.value,
        description: description.value,
        statut: statut.value,
        assigne_ids: assigne.value ? [assigne.value] : [],
        sprint: sprint.value,
        etiquettes: String(etiquettes.value || "")
          .split(/[,;]/)
          .map((x) => x.trim())
          .filter(Boolean),
        parent_id: parent.value || "",
        epique_id: epique.value || "",
        type_ticket: parent.value ? "sous_tache" : estEpique(tache) ? "epique" : "tache",
      });
    });
    zone.appendChild(form);
    return zone;
  }

  async function enregistrerEditionTache(tache, champs) {
    if (!peutAgirSurTache(etat.role, tache)) {
      afficherMsg(msgTaches, "Votre rôle ne permet pas de modifier cette fiche.", true);
      return;
    }
    if (!titreTacheValide(champs.titre)) {
      afficherMsg(msgTaches, "Le titre doit avoir entre 1 et 180 caractères.", true);
      return;
    }
    const apres = {
      titre: String(champs.titre || "").trim(),
      description: String(champs.description || ""),
      statut: statutKanbanCible(champs.statut) || statutNormalise(tache),
      sprint: String(champs.sprint || "").trim(),
      etiquettes: champs.etiquettes || [],
      assigne_ids: normaliserAssignes(champs.assigne_ids || []),
      parent_id: champs.parent_id || "",
      epique_id: champs.epique_id || "",
      type_ticket: champs.type_ticket || typeTicketNormalise(tache),
    };
    const avant = {
      titre: tache.titre || "",
      description: tache.description || "",
      statut: statutNormalise(tache),
      sprint: nomSprintChamp(tache) || tache.sprint || "",
      etiquettes: etiquettesLigne(tache),
      assigne_ids: tache.assigne_ids || [],
      parent_id: tache.parent_id || "",
      epique_id: tache.epique_id || "",
      type_ticket: typeTicketNormalise(tache),
    };
    if (apres.parent_id && !parentTacheValide(tache.id, apres.parent_id, etat.tachesParId)) {
      afficherMsg(msgTaches, "Ce parent créerait une boucle.", true);
      return;
    }
    const changements = modificationsTache(avant, apres);
    if (!changements.length) {
      afficherMsg(msgTaches, "Aucun changement à enregistrer.", false);
      return;
    }
    // Vérifié avant tout avis : sinon l'équipe reçoit un avis pour un changement qui n'est pas enregistré.
    if (!apercuLocal && etat.source !== "nouvelles-tables") {
      afficherMsg(msgTaches, "La modification de fiche demande les nouvelles tables de tâches.", true);
      return;
    }
    Object.keys(apres).forEach((cle) => {
      tache[cle] = apres[cle];
    });
    tache.collaborateur_id = apres.assigne_ids[0] || "";
    for (let i = 0; i < changements.length; i += 1) {
      const changement = changements[i];
      const typeNotif = changement.champ === "assigne_ids" ? "assignation" : changement.champ === "statut" ? "statut" : "modification";
      await noterEvenement(tache, typeNotif, changement.champ, changement.ancien, changement.nouveau);
      if (changement.champ === "assigne_ids") await declencherCrochets("assignation", tache);
      if (changement.champ === "statut") await declencherCrochets("statut", tache);
    }
    if (apercuLocal && apercuCharge) {
      apercuCharge.taches = (apercuCharge.taches || []).map((item) => (item.id === tache.id ? Object.assign({}, item, apres, { collaborateur_id: tache.collaborateur_id }) : item));
      afficherMsg(msgTaches, "Fiche enregistrée.", false);
      await demarrerEspace();
      ouvrirDetail(etat.tachesParId[tache.id] || tache);
      return;
    }
    try {
      if (etat.source !== "nouvelles-tables") {
        throw new Error("La modification de fiche demande les nouvelles tables de tâches.");
      }
      const maj = await sb
        .from("taches")
        .update({
          titre: apres.titre,
          description: apres.description,
          statut: apres.statut,
          sprint: apres.sprint,
          etiquettes: apres.etiquettes,
          parent_id: uuidOuNull(apres.parent_id),
          epique_id: uuidOuNull(apres.epique_id),
          type_ticket: apres.type_ticket || "tache",
        })
        .eq("id", tache.id);
      if (maj.error) throw new Error(maj.error.message);
      await enregistrerAssignesTache(tache.id, apres.assigne_ids);
      afficherMsg(msgTaches, "Fiche enregistrée.", false);
      await demarrerEspace();
      if (etat.tachesParId[tache.id]) ouvrirDetail(etat.tachesParId[tache.id]);
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function enregistrerAssignesTache(tacheId, ids) {
    const liste = normaliserAssignes(ids || []);
    const suppression = await sb.from("taches_assignes").delete().eq("tache_id", tacheId);
    if (suppression.error) throw new Error(suppression.error.message);
    if (!liste.length) return;
    const insertion = await sb.from("taches_assignes").insert(
      liste.map((userId, i) => ({
        tache_id: tacheId,
        user_id: userId,
        ordre: i + 1,
      }))
    );
    if (insertion.error) throw new Error(insertion.error.message);
  }

  function nomAuteurCommentaire(commentaire) {
    const personne = etat.personnes[commentaire.auteur_id];
    return personne ? nomComplet(personne) : "Membre";
  }

  function creerFilCommentaires(tache) {
    const zone = document.createElement("section");
    zone.className = "tache-commentaires";
    const titre = document.createElement("h3");
    titre.textContent = "Commentaires";
    zone.appendChild(titre);

    const liste = commentairesDeTache(etat.commentaires, tache.id);
    if (!liste.length) {
      const vide = document.createElement("p");
      vide.className = "tache-commentaires-vide";
      vide.textContent = "Aucun commentaire.";
      zone.appendChild(vide);
    } else {
      liste.forEach((commentaire) => {
        const item = document.createElement("article");
        item.className = "tache-commentaire";
        const meta = document.createElement("p");
        meta.className = "tache-commentaire-meta";
        meta.textContent =
          nomAuteurCommentaire(commentaire) +
          (commentaire.cree_le ? " · " + formaterDateCourte(commentaire.cree_le) : "");
        const texte = document.createElement("p");
        texte.className = "tache-commentaire-texte";
        texte.textContent = commentaire.texte;
        item.appendChild(meta);
        item.appendChild(texte);
        zone.appendChild(item);
      });
    }

    if (peutModifierRole(etat.role)) {
      const form = document.createElement("form");
      form.className = "tache-commentaire-form";
      const champ = document.createElement("textarea");
      champ.rows = 3;
      champ.maxLength = 2000;
      champ.placeholder = "Ajouter un commentaire";
      champ.setAttribute("aria-label", "Ajouter un commentaire");
      const btn = document.createElement("button");
      btn.type = "submit";
      btn.className = "bouton bouton-jaune bouton-petit";
      btn.textContent = "Ajouter";
      form.appendChild(champ);
      form.appendChild(btn);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        ajouterCommentaire(tache, champ.value);
      });
      zone.appendChild(form);
    }
    return zone;
  }

  async function ajouterCommentaire(tache, texte) {
    if (!peutModifierRole(etat.role)) {
      afficherMsg(msgTaches, "Un lecteur ne peut pas ajouter de commentaire.", true);
      return;
    }
    const commentaire = nouveauCommentaire(tache.id, etat.moiId, texte);
    if (!commentaire) {
      afficherMsg(msgTaches, "Écrivez un commentaire avant de l’ajouter.", true);
      return;
    }
    if (apercuLocal) {
      apercuCharge.commentaires = (apercuCharge.commentaires || []).concat([commentaire]);
      await noterEvenement(tache, "commentaire", "commentaire", "", commentaire.texte);
      await declencherCrochets("commentaire", tache);
      afficherMsg(msgTaches, "Commentaire ajouté.", false);
      await demarrerEspace();
      return;
    }
    try {
      if (etat.source === "nouvelles-tables") {
        const insertion = await sb.from("taches_commentaires").insert({
          tache_id: tache.id,
          auteur_id: etat.moiId || null,
          texte: commentaire.texte,
        });
        if (insertion.error) throw new Error(insertion.error.message);
        await noterEvenement(tache, "commentaire", "commentaire", "", commentaire.texte);
        await declencherCrochets("commentaire", tache);
      } else {
        throw new Error("Les commentaires demandent les nouvelles tables de tâches.");
      }
      afficherMsg(msgTaches, "Commentaire ajouté.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  function creerPiecesJointes(tache) {
    const zone = document.createElement("section");
    zone.className = "tache-pieces";
    const titre = document.createElement("h3");
    titre.textContent = "Pièces jointes";
    zone.appendChild(titre);

    const liste = piecesDeTache(etat.pieces, tache.id);
    if (!liste.length) {
      const vide = document.createElement("p");
      vide.className = "tache-pieces-vide";
      vide.textContent = "Aucune pièce jointe.";
      zone.appendChild(vide);
    } else {
      liste.forEach((piece) => {
        const item = document.createElement("article");
        item.className = "tache-piece";
        const nom = document.createElement("p");
        nom.className = "tache-piece-nom";
        nom.textContent = piece.nom;
        const meta = document.createElement("p");
        meta.className = "tache-piece-meta";
        const personne = etat.personnes[piece.auteur_id];
        meta.textContent =
          (personne ? nomComplet(personne) : "Membre") +
          " · " +
          libelleTaillePiece(piece.taille) +
          (piece.cree_le ? " · " + formaterDateCourte(piece.cree_le) : "");
        item.appendChild(nom);
        item.appendChild(meta);
        if (pieceTelechargeable(piece)) {
          const telecharger = document.createElement("a");
          telecharger.className = "tache-piece-telecharger";
          telecharger.href = piece.contenu || piece.url || "#";
          telecharger.download = piece.nom;
          telecharger.textContent = "Télécharger";
          telecharger.addEventListener("click", (e) => {
            if (piece.chemin && !piece.contenu) {
              e.preventDefault();
              telechargerPieceJointe(piece);
            }
          });
          item.appendChild(telecharger);
        }
        if (peutModifierRole(etat.role)) {
          const retirer = document.createElement("button");
          retirer.type = "button";
          retirer.className = "bouton bouton-contour-clair bouton-petit";
          retirer.textContent = "Retirer";
          retirer.setAttribute("aria-label", "Retirer " + piece.nom);
          retirer.addEventListener("click", () => retirerPieceJointe(tache, piece));
          item.appendChild(retirer);
        }
        zone.appendChild(item);
      });
    }

    if (peutModifierRole(etat.role)) {
      const champ = document.createElement("input");
      champ.type = "file";
      champ.className = "tache-piece-fichier";
      champ.setAttribute("aria-label", "Ajouter une pièce jointe");
      champ.addEventListener("change", () => {
        const fichier = champ.files && champ.files[0];
        if (fichier) ajouterPieceJointe(tache, fichier);
      });
      zone.appendChild(champ);
    }
    return zone;
  }

  function lireFichierCommeDataUrl(fichier) {
    return new Promise((resolve, reject) => {
      if (!fichier || typeof FileReader === "undefined") {
        resolve("");
        return;
      }
      const lecteur = new FileReader();
      lecteur.onload = () => resolve(String(lecteur.result || ""));
      lecteur.onerror = () => reject(new Error("Le fichier n’a pas pu être lu."));
      lecteur.readAsDataURL(fichier);
    });
  }

  async function telechargerPieceJointe(piece) {
    try {
      if (!sb || !piece || !piece.chemin) throw new Error("Fichier introuvable.");
      const lecture = await sb.storage.from("taches-pieces").createSignedUrl(piece.chemin, 60);
      if (lecture.error) throw new Error(lecture.error.message);
      racine.open(lecture.data.signedUrl, "_blank");
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function ajouterPieceJointe(tache, fichier) {
    if (!peutModifierRole(etat.role)) {
      afficherMsg(msgTaches, "Un lecteur ne peut pas ajouter de pièce jointe.", true);
      return;
    }
    let contenu = "";
    try {
      contenu = await lireFichierCommeDataUrl(fichier);
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
      return;
    }
    const piece = nouvellePiece(tache.id, etat.moiId, {
      name: fichier.name,
      size: fichier.size,
      type: fichier.type,
      contenu: contenu,
    });
    if (!piece || !pieceAvecContenu(piece)) {
      afficherMsg(msgTaches, "Choisissez un fichier de 10 Mo au maximum, avec un nom simple.", true);
      return;
    }
    if (apercuLocal) {
      apercuCharge.pieces = (apercuCharge.pieces || []).concat([piece]);
      await noterEvenement(tache, "piece", "piece", "", piece.nom);
      afficherMsg(msgTaches, "Pièce jointe ajoutée.", false);
      await demarrerEspace();
      return;
    }
    try {
      if (etat.source !== "nouvelles-tables") {
        throw new Error("Les pièces jointes demandent les nouvelles tables de tâches.");
      }
      const chemin = String(tache.id) + "/" + Date.now() + "-" + piece.nom;
      const envoi = await sb.storage.from("taches-pieces").upload(chemin, fichier, {
        contentType: piece.type_mime || "application/octet-stream",
        upsert: false,
      });
      if (envoi.error) throw new Error(envoi.error.message);
      let insertion = await sb.from("taches_pieces").insert({
        tache_id: tache.id,
        auteur_id: etat.moiId || null,
        nom: piece.nom,
        taille: piece.taille,
        type_mime: piece.type_mime,
        chemin: chemin,
      });
      if (insertion.error) {
        insertion = await sb.from("taches_pieces").insert({
          tache_id: tache.id,
          auteur_id: etat.moiId || null,
          nom: piece.nom,
          taille: piece.taille,
          type_mime: piece.type_mime,
        });
      }
      if (insertion.error) throw new Error(insertion.error.message);
      await noterEvenement(tache, "piece", "piece", "", piece.nom);
      afficherMsg(msgTaches, "Pièce jointe ajoutée.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function retirerPieceJointe(tache, piece) {
    if (!peutModifierRole(etat.role)) {
      afficherMsg(msgTaches, "Un lecteur ne peut pas retirer de pièce jointe.", true);
      return;
    }
    if (apercuLocal) {
      apercuCharge.pieces = retirerPiece(apercuCharge.pieces, piece.id);
      afficherMsg(msgTaches, "Pièce jointe retirée.", false);
      await demarrerEspace();
      return;
    }
    try {
      if (etat.source !== "nouvelles-tables") {
        throw new Error("Les pièces jointes demandent les nouvelles tables de tâches.");
      }
      const suppression = await sb.from("taches_pieces").delete().eq("id", piece.id);
      if (suppression.error) throw new Error(suppression.error.message);
      afficherMsg(msgTaches, "Pièce jointe retirée.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function noterEvenement(tache, typeNotif, champ, ancien, nouveau) {
    if (!tache || !tache.id) return;
    const entree = nouvelleEntreeHistorique({
      tache_id: tache.id,
      auteur_id: etat.moiId,
      champ: champ,
      ancien: ancien,
      nouveau: nouveau,
    });
    const destinataires = destinatairesNotification(tache, etat.moiId);
    const texte = texteNotification({ type: typeNotif }, tache);
    const notes = destinataires
      .map((id) =>
        nouvelleNotification({
          type: typeNotif,
          tache_id: tache.id,
          destinataire_id: id,
          auteur_id: etat.moiId,
          texte: texte,
        })
      )
      .filter(Boolean);
    if (apercuLocal && apercuCharge) {
      if (entree) apercuCharge.historique = (apercuCharge.historique || []).concat([entree]);
      apercuCharge.notifications = (apercuCharge.notifications || []).concat(notes);
      await envoyerCourrielsNotification(notes, tache, texte);
      return;
    }
    try {
      if (entree && etat.source === "nouvelles-tables") {
        const journal = await sb.from("taches_journal").insert({
          tache_id: tache.id,
          auteur_id: etat.moiId || null,
          champ: entree.champ,
          ancien: entree.ancien,
          nouveau: entree.nouveau,
        });
        if (journal.error && champ === "statut") {
          await enregistrerHistorique(tache.id, ancien, nouveau);
        }
      }
      if (notes.length && etat.source === "nouvelles-tables") {
        await sb.from("taches_notifications").insert(
          notes.map((n) => ({
            type: n.type,
            tache_id: n.tache_id,
            destinataire_id: n.destinataire_id,
            auteur_id: n.auteur_id || null,
            texte: n.texte,
            lue: false,
          }))
        );
      }
      await envoyerCourrielsNotification(notes, tache, texte);
    } catch (_) {}
  }

  async function envoyerCourrielsNotification(notes, tache, texte) {
    const liste = notes || [];
    for (let i = 0; i < liste.length; i += 1) {
      const note = liste[i];
      const personne = etat.personnes[note.destinataire_id] || { id: note.destinataire_id, nom: "Membre" };
      const pret = courrielNotificationPret(personne, texte || note.texte, (texte || note.texte || "") + " — " + ((tache && tache.titre) || ""));
      if (!pret) continue;
      if (apercuLocal && apercuCharge) {
        apercuCharge.courriels = (apercuCharge.courriels || []).concat([pret]);
        etat.courriels = apercuCharge.courriels;
        continue;
      }
      let envoye = false;
      try {
        const appel = await sb.functions.invoke("taches-courriel", {
          body: Object.assign({}, pret, { tache_id: tache && tache.id }),
        });
        envoye = !(appel && appel.error) && !(appel && appel.data && appel.data.envoye === false);
      } catch (_) {
        envoye = false;
      }
      if (!envoye) {
        try {
          await sb.from("taches_courriels").insert({
            destinataire_id: pret.destinataire_id || null,
            destinataire_nom: pret.destinataire_nom,
            destinataire_courriel: pret.destinataire_courriel || "",
            sujet: pret.sujet,
            texte: pret.texte,
            tache_id: tache && tache.id,
            envoye: false,
          });
        } catch (_) {}
      }
    }
  }

  async function appliquerChamp(tache, champs) {
    if (!peutModifierRole(etat.role)) {
      afficherMsg(msgTaches, "Un lecteur ne peut pas modifier une tâche.", true);
      return;
    }
    if (Object.prototype.hasOwnProperty.call(champs, "parent_id") && champs.parent_id) {
      if (!parentTacheValide(tache.id, champs.parent_id, etat.tachesParId)) {
        afficherMsg(msgTaches, "Ce parent créerait une boucle.", true);
        return;
      }
    }
    const avant = {};
    Object.keys(champs).forEach((k) => {
      avant[k] = tache[k];
      tache[k] = champs[k];
    });
    const champ = Object.keys(champs)[0] || "champ";
    const typeNotif = champ === "assigne_ids" || champ === "collaborateur_id" ? "assignation" : champ === "statut" ? "statut" : "modification";
    await noterEvenement(
      tache,
      typeNotif,
      champ,
      Array.isArray(avant[champ]) ? avant[champ].join(", ") : String(avant[champ] || ""),
      Array.isArray(champs[champ]) ? champs[champ].join(", ") : String(champs[champ] || "")
    );
    if (champ === "assigne_ids" || champ === "collaborateur_id") await declencherCrochets("assignation", tache);
    if (champ === "statut") await declencherCrochets("statut", tache);
    if (apercuLocal) {
      await demarrerEspace();
      return;
    }
    try {
      if (etat.source === "nouvelles-tables") {
        const majChamps = Object.assign({}, champs);
        delete majChamps.assigne_ids;
        delete majChamps.collaborateur_id;
        delete majChamps.prerequis_ids;
        delete majChamps.votes;
        delete majChamps.observateurs;
        delete majChamps.archivee;
        delete majChamps.resolution;
        delete majChamps.indicateur;
        if (Object.prototype.hasOwnProperty.call(majChamps, "parent_id")) {
          majChamps.parent_id = uuidOuNull(majChamps.parent_id);
        }
        if (Object.prototype.hasOwnProperty.call(majChamps, "epique_id")) {
          majChamps.epique_id = uuidOuNull(majChamps.epique_id);
        }
        if (Object.keys(majChamps).length) {
          const maj = await sb.from("taches").update(majChamps).eq("id", tache.id);
          if (maj.error) throw new Error(maj.error.message);
        }
        if (champs.assigne_ids) await enregistrerAssignesTache(tache.id, champs.assigne_ids);
      }
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  function messageListe(texte) {
    afficherMsg(msgTaches, texte, false);
  }

  async function clonerTache(tache) {
    if (!apercuLocal || !apercuCharge) {
      messageListe("Le clonage est disponible dans l’aperçu local.");
      return;
    }
    const copie = JSON.parse(JSON.stringify(tache));
    copie.id = "t" + Date.now();
    copie.titre = (tache.titre || "") + " (copie)";
    copie.ordre = (Number(tache.ordre) || 0) + 1;
    apercuCharge.taches.push(copie);
    await demarrerEspace();
  }

  async function supprimerTache(tache) {
    if (!apercuLocal || !apercuCharge) {
      messageListe("La suppression est disponible dans l’aperçu local.");
      return;
    }
    apercuCharge.taches = apercuCharge.taches.filter((t) => t.id !== tache.id);
    await demarrerEspace();
  }

  function ouvrirMenuListe(tache, bouton) {
    fermerMenus();
    const menu = document.createElement("div");
    menu.className = "tache-menu tache-menu-liste";
    const options = [
      ["Afficher le ticket", () => ouvrirDetail(tache)],
      ["Commentaire", () => {
        const texte = racine.prompt("Commentaire pour " + (etat.cles[tache.id] || "la tâche"));
        if (texte) return appliquerChamp(tache, { description: ((tache.description || "") + "\n" + texte).trim() });
      }],
      ["Journal de travail", () => {
        ouvrirDetail(tache);
      }],
      ["Connexes", () => {
        const liens = [];
        if (tache.parent_id) liens.push("Parent " + (etat.cles[tache.parent_id] || tache.parent_id));
        (tache.prerequis_ids || []).forEach((id) => liens.push("Prérequis " + (etat.cles[id] || id)));
        messageListe(liens.length ? liens.join(" · ") : "Aucun ticket connexe.");
      }],
      ["Channel", () => messageListe("Aucun channel n’est relié à ce ticket.")],
      ["Tableau AG", () => {
        filtres.vueAffichee = "tableau";
        rendre();
      }],
      ["Classé en premier", () => {
        const min = Math.min.apply(null, etat.taches.map((t) => Number(t.ordre) || 0).concat([0]));
        return appliquerChamp(tache, { ordre: min - 1 });
      }],
      ["Classé en dernier", () => {
        const max = Math.max.apply(null, etat.taches.map((t) => Number(t.ordre) || 0).concat([0]));
        return appliquerChamp(tache, { ordre: max + 1 });
      }],
      ["Joindre des fichiers", () => ouvrirDetail(tache)],
      ["Ajouter un vote", () => appliquerChamp(tache, { votes: (Number(tache.votes) || 0) + 1 })],
      ["Afficher les votants", () => messageListe((Number(tache.votes) || 0) + " vote(s).")],
      ["Observer le ticket", () => {
        const liste = (tache.observateurs || []).slice();
        if (etat.moiId && liste.indexOf(etat.moiId) === -1) liste.push(etat.moiId);
        return appliquerChamp(tache, { observateurs: liste });
      }],
      ["Observateur", () => {
        const noms = (tache.observateurs || []).map((id) => (etat.personnes[id] ? nomComplet(etat.personnes[id]) : id));
        messageListe(noms.length ? "Observateurs : " + noms.join(", ") : "Aucun observateur.");
      }],
      ["Convertir en sous-tâche", () => {
        const choix = etat.taches.filter((t) => t.id !== tache.id && !estEpique(t));
        if (!choix.length) return;
        const parentId = tache.parent_id || choix[0].id;
        if (!parentTacheValide(tache.id, parentId, etat.tachesParId)) {
          afficherMsg(msgTaches, "Ce parent créerait une boucle.", true);
          return;
        }
        return appliquerChamp(tache, { parent_id: parentId, type_ticket: "sous_tache" });
      }],
      ["Lier à une épique", () => {
        const choix = etat.taches.filter((t) => estEpique(t) && t.id !== tache.id);
        if (!choix.length) {
          afficherMsg(msgTaches, "Créez d’abord une épique.", true);
          return;
        }
        return appliquerChamp(tache, { epique_id: tache.epique_id || choix[0].id });
      }],
      ["Déplacer", () => {
        const actuel = sprintDe(tache);
        const suivant = actuel === "Sprint 1" ? "Sprint 4" : actuel === "Sprint 4" ? "" : "Sprint 1";
        return appliquerChamp(tache, { sprint: suivant });
      }],
      ["Cloner", () => clonerTache(tache)],
      ["Supprimer", () => supprimerTache(tache)],
      ["Archiver", () => appliquerChamp(tache, { archivee: true, resolution: "Archivée" })],
      ["Associer le ticket", () => {
        const choix = etat.taches.filter((t) => t.id !== tache.id);
        if (!choix.length) return;
        const ids = (tache.prerequis_ids || []).slice();
        if (ids.indexOf(choix[0].id) === -1) ids.push(choix[0].id);
        return appliquerChamp(tache, { prerequis_ids: ids });
      }],
    ];
    options.forEach(([lib, action]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = lib;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        fermerMenus();
        action();
      });
      menu.appendChild(b);
    });
    bouton.parentElement.appendChild(menu);
    setTimeout(() => {
      document.addEventListener("click", fermerMenus, { once: true });
    }, 0);
  }

  function ouvrirMenuActions(tache, bouton) {
    fermerMenus();
    const menu = document.createElement("div");
    menu.className = "tache-menu";
    const options = [
      ["Copier le lien", async () => {
        try {
          await navigator.clipboard.writeText(lienTache(tache));
          afficherMsg(msgTaches, "Lien copié.", false);
        } catch (_) {
          afficherMsg(msgTaches, lienTache(tache), false);
        }
      }],
      [tache.indicateur ? "Retirer l’indicateur" : "Ajouter un indicateur", () => appliquerChamp(tache, { indicateur: !tache.indicateur })],
      ["Retirer l’assigné", () => appliquerChamp(tache, { assigne_ids: [], collaborateur_id: "" })],
      ["Changer la priorité", () => {
        const suite = { basse: "normale", normale: "haute", haute: "basse" };
        return appliquerChamp(tache, { priorite: suite[prioriteNormalisee(tache)] || "normale" });
      }],
      ["Définir un parent", () => {
        const choix = etat.taches.filter((t) => t.id !== tache.id && !estEpique(t));
        if (!choix.length) return;
        const actuel = choix.findIndex((t) => t.id === tache.parent_id);
        const suivant = choix[(actuel + 1) % choix.length];
        if (!parentTacheValide(tache.id, suivant.id, etat.tachesParId)) {
          afficherMsg(msgTaches, "Ce parent créerait une boucle.", true);
          return;
        }
        return appliquerChamp(tache, { parent_id: suivant.id, type_ticket: "sous_tache" });
      }],
    ];
    options.forEach(([lib, action]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = lib;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        fermerMenus();
        action();
      });
      menu.appendChild(b);
    });
    bouton.parentElement.appendChild(menu);
    setTimeout(() => {
      document.addEventListener("click", fermerMenus, { once: true });
    }, 0);
  }

  function creerBoutonDetail(tache, libelle, classe) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tache-outil " + classe;
    btn.title = "Ouvrir le détail de la tâche";
    btn.setAttribute("aria-label", libelle);
    btn.textContent = classe === "est-case" ? "" : libelle;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      ouvrirDetail(tache);
    });
    return btn;
  }

  function creerLigne(tache) {
    const ouverte = peutOuvrir(tache, etat.tachesParId);
    const ligne = document.createElement("article");
    ligne.className = "tache-ligne";
    if (!ouverte || estBloquee(tache, etat.tachesParId)) ligne.classList.add("est-bloquee");
    if (jeControle(tache)) ligne.classList.add("est-controlee");
    if (!ouverte) ligne.classList.add("est-verrouillee");
    if (tache.indicateur) ligne.classList.add("est-indiquee");

    const principale = document.createElement("div");
    principale.className = "tache-ligne-principale";

    const outils = document.createElement("div");
    outils.className = "tache-outils-ligne";
    outils.appendChild(creerBoutonDetail(tache, "Sélectionner et ouvrir le détail", "est-case"));
    outils.appendChild(creerBoutonDetail(tache, "▣", "est-type"));
    outils.appendChild(creerBoutonDetail(tache, "↗", "est-ouvrir"));
    principale.appendChild(outils);

    const cle = document.createElement("span");
    cle.className = "tache-cle";
    cle.textContent = etat.cles[tache.id] || "ALLO";
    const titreTexte = document.createElement("span");
    titreTexte.className = "tache-titre";
    titreTexte.textContent = tache.titre || "";
    principale.appendChild(cle);
    principale.appendChild(titreTexte);

    const sprint = document.createElement("span");
    sprint.className = "tache-sprint";
    sprint.textContent = sprintCourt(tache);
    principale.appendChild(sprint);

    const labels = document.createElement("span");
    labels.className = "tache-labels";
    etiquettesLigne(tache).forEach((lib) => {
      const chip = document.createElement("span");
      chip.className = "tache-label";
      chip.textContent = lib;
      labels.appendChild(chip);
    });
    principale.appendChild(labels);

    const badge = document.createElement("button");
    badge.type = "button";
    badge.className = "tache-statut tache-statut-" + statutNormalise(tache);
    badge.textContent = !ouverte || estBloquee(tache, etat.tachesParId) ? "Bloquée" : libelleStatut(tache);
    badge.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!ouverte) {
        afficherMsg(msgTaches, texteOuvertureBloquee(tache, etat.tachesParId), true);
        return;
      }
      ouvrirDetail(tache);
    });
    principale.appendChild(badge);

    const date = dateEcheance(tache);
    const echeance = document.createElement("span");
    echeance.className = "tache-echeance" + (date && estEnRetard(tache) ? " est-retard" : "");
    echeance.textContent = date ? formaterEcheanceJira(date) + (estEnRetard(tache) ? " ⚠" : "") : "";
    principale.appendChild(echeance);

    const estimate = document.createElement("span");
    estimate.className = "tache-estimate";
    estimate.title = "Story estimate";
    estimate.textContent = estimationDe(tache) || "—";
    principale.appendChild(estimate);

    const priorite = document.createElement("span");
    priorite.className = "tache-priorite tache-priorite-" + prioriteNormalisee(tache);
    priorite.title = libellePriorite(tache);
    priorite.textContent = iconePriorite(tache) + " " + libellePriorite(tache);
    principale.appendChild(priorite);

    if (jeControle(tache)) {
      const ctrl = document.createElement("span");
      ctrl.className = "tache-controle";
      ctrl.textContent = "À contrôler";
      principale.appendChild(ctrl);
    }

    const droite = document.createElement("div");
    droite.className = "tache-ligne-droite";
    droite.title = libelleAssignes(assignesDe(tache));
    droite.appendChild(creerPastilles(tache));
    principale.appendChild(droite);

    const plus = document.createElement("div");
    plus.className = "tache-plus";
    const btnPlus = document.createElement("button");
    btnPlus.type = "button";
    btnPlus.className = "tache-outil est-plus";
    btnPlus.setAttribute("aria-label", "Plus d’actions");
    btnPlus.textContent = "⋯";
    btnPlus.addEventListener("click", (e) => {
      e.stopPropagation();
      ouvrirMenuActions(tache, btnPlus);
    });
    plus.appendChild(btnPlus);
    principale.appendChild(plus);
    ligne.appendChild(principale);

    const details = document.createElement("div");
    details.className = "tache-ligne-details";
    if (ouverte && tache.description) {
      const desc = document.createElement("p");
      desc.className = "tache-desc";
      desc.textContent = tache.description;
      details.appendChild(desc);
    }
    if ((tache.prerequis_ids || []).length) {
      const pre = document.createElement("p");
      pre.className = "tache-prerequis";
      const noms = (tache.prerequis_ids || [])
        .map((id) => {
          const p = etat.tachesParId[id];
          return (etat.cles[id] || "") + (p && p.titre ? " " + p.titre : "");
        })
        .filter(Boolean);
      pre.textContent = "Prérequis : " + (noms.join(", ") || tache.prerequis_ids.join(", "));
      details.appendChild(pre);
    }
    if (!ouverte) {
      const attente = document.createElement("p");
      attente.className = "tache-attente";
      attente.textContent = texteOuvertureBloquee(tache, etat.tachesParId);
      details.appendChild(attente);
    } else if (estBloquee(tache, etat.tachesParId)) {
      const attente = document.createElement("p");
      attente.className = "tache-attente";
      attente.textContent = "Bloquée · " + texteBlocage(tache, etat.tachesParId);
      details.appendChild(attente);
    }
    if (details.childNodes.length) ligne.appendChild(details);

    ligne.addEventListener("click", (e) => {
      if (e.target.closest("button, select, a, .tache-menu")) return;
      ouvrirDetail(tache);
    });

    return ligne;
  }

  function creerLigneBacklog(tache) {
    const ouverte = peutOuvrir(tache, etat.tachesParId);
    const ligne = document.createElement("div");
    ligne.className = "tache-backlog-ligne";
    if (!ouverte || estBloquee(tache, etat.tachesParId)) ligne.classList.add("est-bloquee");
    if (!ouverte) ligne.classList.add("est-verrouillee");
    if (tache.indicateur) ligne.classList.add("est-indiquee");

    const type = document.createElement("span");
    type.className = "tache-backlog-type" + (statutNormalise(tache) === "approuvee" ? " est-faite" : "");
    type.title = "Tâche";
    type.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("focusable", "false");
    const marque = document.createElementNS("http://www.w3.org/2000/svg", "path");
    marque.setAttribute("d", "M3.2 1.4h9.6c.4 0 .7.3.7.7v12.1c0 .5-.6.8-1 .5L8 11.6l-4.5 3.1c-.4.3-1 0-1-.5V2.1c0-.4.3-.7.7-.7z");
    marque.setAttribute("fill", "currentColor");
    svg.appendChild(marque);
    type.appendChild(svg);

    const cle = document.createElement("button");
    cle.type = "button";
    cle.className = "tache-backlog-cle";
    cle.textContent = etat.cles[tache.id] || "ALLO";
    cle.addEventListener("click", (e) => {
      e.stopPropagation();
      ouvrirDetail(tache);
    });

    const titre = document.createElement("span");
    titre.className = "tache-backlog-titre";
    titre.textContent = titreAffiche(tache);
    titre.title = titreAffiche(tache);

    const labels = document.createElement("span");
    labels.className = "tache-backlog-labels";
    etiquettesLigne(tache).slice(0, 1).forEach((lib) => {
      const chip = document.createElement("span");
      chip.className = "tache-backlog-label";
      chip.textContent = lib;
      chip.title = lib;
      labels.appendChild(chip);
    });

    const statut = document.createElement("button");
    statut.type = "button";
    statut.className = "tache-backlog-statut tache-statut-" + statutNormalise(tache);
    statut.textContent = (!ouverte || estBloquee(tache, etat.tachesParId) ? "Bloquée" : libelleStatut(tache)) + " ▾";
    statut.addEventListener("click", (e) => {
      e.stopPropagation();
      ouvrirDetail(tache);
    });

    const date = dateEcheance(tache);
    const echeance = document.createElement("span");
    echeance.className = "tache-backlog-echeance" + (date && estEnRetard(tache) ? " est-retard" : "");
    echeance.textContent = date ? formaterDateCourte(date) + (estEnRetard(tache) ? " ⚠" : "") : "";

    const estimate = document.createElement("span");
    estimate.className = "tache-backlog-estimate";
    estimate.textContent = estimationDe(tache) || "–";

    const priorite = document.createElement("span");
    priorite.className = "tache-backlog-priorite tache-priorite-" + prioriteNormalisee(tache);
    priorite.title = libellePriorite(tache);
    priorite.textContent = iconePriorite(tache);

    const personne = document.createElement("span");
    personne.className = "tache-backlog-personne";
    const gens = assignesDe(tache);
    if (!gens.length) {
      personne.textContent = "?";
    } else {
      gens.slice(0, 2).forEach((p) => {
        const pastille = document.createElement("span");
        pastille.className = "tache-initiale";
        pastille.title = nomComplet(p);
        pastille.textContent = (p.initiale || initialeDepuisNom(nomComplet(p))).slice(0, 2).toUpperCase();
        personne.appendChild(pastille);
      });
    }

    ligne.appendChild(type);
    ligne.appendChild(cle);
    ligne.appendChild(titre);
    ligne.appendChild(labels);
    ligne.appendChild(statut);
    ligne.appendChild(echeance);
    ligne.appendChild(estimate);
    ligne.appendChild(priorite);
    ligne.appendChild(personne);
    ligne.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      ouvrirDetail(tache);
    });
    return ligne;
  }

  // Les longues listes se dessinent par morceaux : le début tout de suite, la suite quand on y arrive.
  const LIGNES_PAR_MORCEAU = 60;
  let morceauxMontres = {};
  let morceauxFiltres = "";
  function remplirParMorceaux(zone, liste, creer, cle) {
    const filtresActuels = JSON.stringify(filtres);
    if (filtresActuels !== morceauxFiltres) {
      morceauxFiltres = filtresActuels;
      morceauxMontres = {};
    }
    let fait = 0;
    const suite = document.createElement("button");
    suite.type = "button";
    suite.className = "taches-suite";
    function ajouter(combien) {
      const lot = document.createDocumentFragment();
      liste.slice(fait, fait + combien).forEach((t) => lot.appendChild(creer(t)));
      fait = Math.min(liste.length, fait + combien);
      if (suite.parentNode) zone.insertBefore(lot, suite);
      else zone.appendChild(lot);
      morceauxMontres[cle] = fait;
      suite.textContent = "Afficher la suite (" + (liste.length - fait) + ")";
      if (fait >= liste.length) suite.remove();
    }
    // Après une modification, on garde à l'écran autant de tâches qu'avant.
    ajouter(Math.max(LIGNES_PAR_MORCEAU, morceauxMontres[cle] || 0));
    if (fait >= liste.length) return;
    zone.appendChild(suite);
    suite.addEventListener("click", () => ajouter(LIGNES_PAR_MORCEAU));
    if (!("IntersectionObserver" in racine)) return;
    const guetteur = new IntersectionObserver((vues) => {
      if (!suite.isConnected) return guetteur.disconnect();
      if (!vues.some((v) => v.isIntersecting)) return;
      ajouter(LIGNES_PAR_MORCEAU);
      // On regarde de nouveau : si la suite est encore visible, le morceau suivant part aussitôt.
      guetteur.unobserve(suite);
      if (fait < liste.length) guetteur.observe(suite);
    }, { rootMargin: "400px" });
    guetteur.observe(suite);
  }

  function creerTableauBacklog(taches, vide) {
    if (!taches.length) {
      const p = document.createElement("p");
      p.className = "taches-vide";
      p.textContent = vide;
      return p;
    }
    const liste = document.createElement("div");
    liste.className = "taches-backlog-liste";
    remplirParMorceaux(liste, trierPrerequisPuisDependantes(taches), creerLigneBacklog, "backlog " + vide);
    return liste;
  }

  function creerSectionBacklog(titre, taches, vide) {
    const section = document.createElement("section");
    section.className = "taches-backlog-section";
    const tete = document.createElement("div");
    tete.className = "taches-backlog-tete";
    const caseSel = document.createElement("input");
    caseSel.type = "checkbox";
    caseSel.setAttribute("aria-label", "Sélectionner " + titre);
    const h = document.createElement("h2");
    h.textContent = titre + " (" + taches.length + " ticket" + (taches.length > 1 ? "s" : "") + ")";
    const compteurs = document.createElement("span");
    compteurs.className = "taches-backlog-compteurs";
    compteurs.textContent =
      taches.filter((t) => statutNormalise(t) === "a_faire").length +
      "  " +
      taches.filter((t) => statutNormalise(t) === "en_cours").length +
      "  " +
      taches.filter((t) => statutNormalise(t) === "terminee" || statutNormalise(t) === "approuvee").length;
    tete.appendChild(caseSel);
    tete.appendChild(h);
    tete.appendChild(compteurs);
    section.appendChild(tete);
    section.appendChild(creerTableauBacklog(taches, vide));
    return section;
  }

  async function creerTacheBacklogRapide(titre) {
    if (!peutModifierRole(etat.role)) throw new Error("Un lecteur ne peut pas créer de tâche.");
    const texte = String(titre || "").trim();
    if (!texte) throw new Error("Écrivez un titre.");
    const assigne = etat.moiId || Object.keys(etat.personnes)[0] || "";
    if (apercuLocal) {
      const charge = chargerApercuLocal();
      charge.taches.push({
        id: "t" + Date.now(),
        titre: texte,
        description: "",
        assigne_ids: assigne ? [assigne] : [],
        controleur_id: etat.moiId || "",
        statut: "a_faire",
        priorite: "normale",
        ordre: charge.taches.length + 1,
        cree_le: new Date().toISOString(),
        sprint: "",
        etiquettes: [],
        projet_id: filtres.projetId || PROJET_DEFAUT_ID,
        prerequis_ids: [],
      });
      const creee = charge.taches[charge.taches.length - 1];
      await noterEvenement(creee, "creation", "creation", "", creee.titre);
      if (assigne) await noterEvenement(creee, "assignation", "assignation", "", assigne);
      return;
    }
    if (!formCreer) throw new Error("Le formulaire de création n’est pas disponible.");
    formCreer.titre.value = texte;
    if (formCreer.sprint) formCreer.sprint.value = "";
    if (formCreer.assigne_1 && assigne) formCreer.assigne_1.value = assigne;
    await creerTacheDepuisFormulaire();
  }

  function ouvrirCreationInlineBacklog(zone) {
    if (!peutModifierRole(etat.role)) {
      afficherMsg(msgTaches, "Un lecteur ne peut pas créer de tâche.", true);
      return;
    }
    const existante = zone.querySelector(".taches-backlog-inline");
    if (existante) {
      const champ = existante.querySelector("input");
      if (champ) champ.focus();
      return;
    }
    const sections = zone.querySelectorAll(".taches-backlog-section");
    const cible = sections[sections.length - 1] || zone;
    const form = document.createElement("form");
    form.className = "taches-backlog-inline";
    const champ = document.createElement("input");
    champ.type = "text";
    champ.required = true;
    champ.placeholder = "Que faut-il faire ?";
    champ.setAttribute("aria-label", "Titre de la nouvelle tâche");
    const valider = document.createElement("button");
    valider.type = "submit";
    valider.className = "taches-liste-creer";
    valider.textContent = "Créer";
    form.appendChild(champ);
    form.appendChild(valider);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await creerTacheBacklogRapide(champ.value);
        await demarrerEspace();
        afficherMsg(msgTaches, "Tâche créée dans le backlog.", false);
      } catch (err) {
        afficherMsg(msgTaches, err.message, true);
      }
    });
    cible.appendChild(form);
    champ.focus();
  }

  function creerBoutonCreerBacklog(zone, enBas) {
    const creer = document.createElement("button");
    creer.type = "button";
    creer.className = "taches-liste-creer";
    creer.textContent = "+ Créer";
    creer.hidden = !peutModifierRole(etat.role);
    creer.addEventListener("click", () => {
      if (enBas) {
        ouvrirCreationInlineBacklog(zone);
        return;
      }
      ouvrirCreation();
    });
    return creer;
  }

  function creerTableau(taches, vide) {
    if (!taches.length) {
      const p = document.createElement("p");
      p.className = "taches-vide";
      p.textContent = vide;
      return p;
    }
    const liste = document.createElement("div");
    liste.className = "taches-liste";
    remplirParMorceaux(liste, trierPrerequisPuisDependantes(taches), creerLigne, "tableau " + vide);
    return liste;
  }

  function formaterDateListe(valeur) {
    const jour = String(valeur || "").slice(0, 10);
    return jour ? formaterDateCourte(jour) || jour : "—";
  }

  function nomRapporteur(tache) {
    const id = (tache && (tache.rapporteur_id || tache.controleur_id)) || "";
    const personne = id && etat.personnes[id];
    return personne ? nomComplet(personne) : "—";
  }

  function creerCelluleListe(texte, classe) {
    const cell = document.createElement("span");
    cell.className = "tache-liste-cell" + (classe ? " " + classe : "");
    cell.textContent = texte || "—";
    return cell;
  }

  function creerLigneListe(tache) {
    const ouverte = peutOuvrir(tache, etat.tachesParId);
    const ligne = document.createElement("div");
    ligne.className = "tache-liste-ligne";
    if (!ouverte || estBloquee(tache, etat.tachesParId)) ligne.classList.add("est-bloquee");
    if (!ouverte) ligne.classList.add("est-verrouillee");
    if (tache.indicateur) ligne.classList.add("est-indiquee");

    const caseSel = document.createElement("input");
    caseSel.type = "checkbox";
    caseSel.className = "tache-liste-case";
    caseSel.setAttribute("aria-label", "Sélectionner " + (etat.cles[tache.id] || "la tâche"));
    caseSel.addEventListener("click", (e) => e.stopPropagation());

    const ticket = document.createElement("div");
    ticket.className = "tache-liste-ticket";
    const type = document.createElement("span");
    type.className = "tache-liste-type";
    type.title = "Tâche";
    type.textContent = "⚡";
    const cle = document.createElement("button");
    cle.type = "button";
    cle.className = "tache-liste-cle";
    cle.textContent = etat.cles[tache.id] || "ALLO";
    cle.addEventListener("click", (e) => {
      e.stopPropagation();
      ouvrirDetail(tache);
    });
    const titre = document.createElement("span");
    titre.className = "tache-liste-titre";
    titre.textContent = tache.titre || "";
    ticket.appendChild(type);
    ticket.appendChild(cle);
    ticket.appendChild(titre);
    if (!ouverte) {
      const lock = document.createElement("span");
      lock.className = "tache-liste-lock";
      lock.textContent = "Bloquée";
      ticket.appendChild(lock);
    }

    const personne = document.createElement("div");
    personne.className = "tache-liste-personne";
    const gens = assignesDe(tache);
    if (!gens.length) {
      personne.textContent = "Non assignée";
    } else {
      gens.forEach((p) => {
        const bloc = document.createElement("span");
        bloc.className = "tache-liste-assigne";
        const pastille = document.createElement("span");
        pastille.className = "tache-initiale";
        pastille.textContent = (p.initiale || initialeDepuisNom(nomComplet(p))).slice(0, 2).toUpperCase();
        const nom = document.createElement("span");
        nom.className = "tache-liste-nom";
        nom.textContent = nomComplet(p);
        bloc.appendChild(pastille);
        bloc.appendChild(nom);
        personne.appendChild(bloc);
      });
    }

    const plus = document.createElement("div");
    plus.className = "tache-plus";
    const btnPlus = document.createElement("button");
    btnPlus.type = "button";
    btnPlus.className = "tache-outil est-plus";
    btnPlus.setAttribute("aria-label", "Plus d’actions");
    btnPlus.textContent = "⋯";
    btnPlus.addEventListener("click", (e) => {
      e.stopPropagation();
      ouvrirMenuListe(tache, btnPlus);
    });
    plus.appendChild(btnPlus);

    const etiquettes = document.createElement("span");
    etiquettes.className = "tache-liste-cell tache-liste-etiquettes";
    const libs = etiquettesLigne(tache);
    if (!libs.length) {
      etiquettes.textContent = "—";
    } else {
      libs.forEach((lib) => {
        const pastille = document.createElement("span");
        pastille.className = "tache-liste-etiquette";
        pastille.textContent = lib;
        etiquettes.appendChild(pastille);
      });
    }

    ligne.appendChild(caseSel);
    ligne.appendChild(ticket);
    ligne.appendChild(personne);
    ligne.appendChild(creerCelluleListe(texteSprintListe(tache), "tache-liste-sprint"));
    ligne.appendChild(etiquettes);
    ligne.appendChild(creerCelluleListe(nomRapporteur(tache)));
    ligne.appendChild(creerCelluleListe(iconePriorite(tache) + " " + libellePriorite(tache), "tache-priorite tache-priorite-" + prioriteNormalisee(tache)));
    ligne.appendChild(creerCelluleListe(libelleEtatListe(tache)));
    ligne.appendChild(creerCelluleListe(libelleResolution(tache)));
    ligne.appendChild(creerCelluleListe(formaterDateListe(tache.cree_le)));
    ligne.appendChild(creerCelluleListe(formaterDateListe(dateMajTache(tache))));
    ligne.appendChild(creerCelluleListe(dateEcheance(tache) ? formaterEcheanceJira(dateEcheance(tache)) : "—"));
    ligne.appendChild(plus);
    ligne.addEventListener("click", (e) => {
      if (e.target.closest("button, input, .tache-menu")) return;
      ouvrirDetail(tache);
    });
    return ligne;
  }

  function rendreListe(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-liste-jira";

    const barre = document.createElement("div");
    barre.className = "taches-liste-barre";
    const filtrer = document.createElement("button");
    filtrer.type = "button";
    filtrer.className = "taches-liste-outil";
    filtrer.textContent = filtres.personneId || filtres.recherche ? "Filtrer 1" : "Filtrer";
    filtrer.addEventListener("click", () => {
      if (champRecherche) champRecherche.focus();
    });
    const regrouper = document.createElement("button");
    regrouper.type = "button";
    regrouper.className = "taches-liste-outil";
    regrouper.textContent = "Regrouper";
    regrouper.addEventListener("click", () => {
      filtres.vueAffichee = "backlog";
      rendre();
    });
    barre.appendChild(filtrer);
    barre.appendChild(regrouper);
    zone.appendChild(barre);

    const table = document.createElement("div");
    table.className = "taches-liste-table";
    const entete = document.createElement("div");
    entete.className = "tache-liste-ligne tache-liste-entete";
    const caseTout = document.createElement("input");
    caseTout.type = "checkbox";
    caseTout.className = "tache-liste-case";
    caseTout.setAttribute("aria-label", "Tout sélectionner");
    const tickets = document.createElement("span");
    tickets.textContent = "Tickets";
    const personnes = document.createElement("span");
    personnes.textContent = "Personne";
    entete.appendChild(caseTout);
    entete.appendChild(tickets);
    entete.appendChild(personnes);
    ["Sprint", "Étiquettes", "Rapporteur", "Priorité", "État", "Résolution", "Création", "Mise à jour", "Date d’échéance", ""].forEach((lib) => {
      const col = document.createElement("span");
      col.textContent = lib;
      entete.appendChild(col);
    });
    table.appendChild(entete);

    if (!taches.length) {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucune tâche pour le moment.";
      table.appendChild(vide);
    } else {
      remplirParMorceaux(table, trierPrerequisPuisDependantes(taches), creerLigneListe, "liste");
    }
    zone.appendChild(table);

    const pied = document.createElement("div");
    pied.className = "taches-liste-pied";
    const creer = document.createElement("button");
    creer.type = "button";
    creer.className = "taches-liste-creer";
    creer.textContent = "+ Créer";
    creer.hidden = !peutModifierRole(etat.role);
    creer.addEventListener("click", () => {
      ouvrirCreation();
    });
    const compte = document.createElement("span");
    compte.textContent = taches.length + " sur " + etat.taches.length;
    pied.appendChild(creer);
    pied.appendChild(compte);
    zone.appendChild(pied);
    return zone;
  }

  function creerSection(titre, taches, vide) {
    const section = document.createElement("section");
    section.className = "taches-section";
    const h = document.createElement("h2");
    h.textContent = titre + " (" + taches.length + ")";
    section.appendChild(h);
    section.appendChild(creerTableau(taches, vide));
    return section;
  }

  function creerCarteResume(titre, aide) {
    const carte = document.createElement("article");
    carte.className = "taches-resume-carte";
    const h = document.createElement("h2");
    h.textContent = titre;
    carte.appendChild(h);
    if (aide) {
      const p = document.createElement("p");
      p.className = "taches-resume-aide";
      p.textContent = aide;
      carte.appendChild(p);
    }
    return carte;
  }

  function creerCompteurResume(n, libelle, aide) {
    const carte = document.createElement("article");
    carte.className = "taches-resume-compteur";
    const chiffre = document.createElement("p");
    chiffre.className = "taches-resume-compteur-n";
    chiffre.textContent = String(n);
    const titre = document.createElement("p");
    titre.className = "taches-resume-compteur-l";
    titre.textContent = libelle;
    carte.appendChild(chiffre);
    carte.appendChild(titre);
    if (aide) {
      const p = document.createElement("p");
      p.className = "taches-resume-aide";
      p.textContent = aide;
      carte.appendChild(p);
    }
    return carte;
  }

  function creerBarrePourcent(libelle, n, total, couleur) {
    const ligne = document.createElement("div");
    ligne.className = "taches-resume-barre";
    const haut = document.createElement("div");
    haut.className = "taches-resume-barre-haut";
    const nom = document.createElement("span");
    nom.textContent = libelle;
    const val = document.createElement("span");
    const pct = total ? Math.round((n / total) * 100) : 0;
    val.textContent = n + " sur " + total;
    haut.appendChild(nom);
    haut.appendChild(val);
    const piste = document.createElement("div");
    piste.className = "taches-resume-piste";
    const fill = document.createElement("span");
    fill.style.width = pct + "%";
    if (couleur) fill.style.background = couleur;
    piste.appendChild(fill);
    ligne.appendChild(haut);
    ligne.appendChild(piste);
    return ligne;
  }

  function creerDonutStatuts(statuts, total) {
    const couleurs = {
      a_faire: "#3b82f6",
      en_cours: "#facc15",
      terminee: "#a78bfa",
      approuvee: "#34d399",
    };
    const ordre = [
      ["a_faire", "À faire"],
      ["en_cours", "En cours"],
      ["terminee", "Revue en cours"],
      ["approuvee", "Approuvées"],
    ];
    const wrap = document.createElement("div");
    wrap.className = "taches-resume-donut-wrap";
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 42 42");
    svg.setAttribute("class", "taches-resume-donut");
    svg.setAttribute("aria-hidden", "true");
    const fond = document.createElementNS(svgNS, "circle");
    fond.setAttribute("cx", "21");
    fond.setAttribute("cy", "21");
    fond.setAttribute("r", "15.915");
    fond.setAttribute("fill", "none");
    fond.setAttribute("stroke", "rgba(148,163,184,0.2)");
    fond.setAttribute("stroke-width", "6");
    svg.appendChild(fond);
    let offset = 25;
    ordre.forEach(([cle]) => {
      const n = statuts[cle] || 0;
      if (!n || !total) return;
      const pct = (n / total) * 100;
      const cercle = document.createElementNS(svgNS, "circle");
      cercle.setAttribute("cx", "21");
      cercle.setAttribute("cy", "21");
      cercle.setAttribute("r", "15.915");
      cercle.setAttribute("fill", "none");
      cercle.setAttribute("stroke", couleurs[cle]);
      cercle.setAttribute("stroke-width", "6");
      cercle.setAttribute("stroke-dasharray", pct + " " + (100 - pct));
      cercle.setAttribute("stroke-dashoffset", String(offset));
      svg.appendChild(cercle);
      offset -= pct;
    });
    const centre = document.createElement("div");
    centre.className = "taches-resume-donut-centre";
    const n = document.createElement("strong");
    n.textContent = String(total);
    const l = document.createElement("span");
    l.textContent = "Total des tâches";
    centre.appendChild(n);
    centre.appendChild(l);
    const visuel = document.createElement("div");
    visuel.className = "taches-resume-donut-boite";
    visuel.appendChild(svg);
    visuel.appendChild(centre);
    const legende = document.createElement("ul");
    legende.className = "taches-resume-legende";
    ordre.forEach(([cle, lib]) => {
      const li = document.createElement("li");
      const pastille = document.createElement("span");
      pastille.className = "taches-resume-pastille";
      pastille.style.background = couleurs[cle];
      li.appendChild(pastille);
      li.appendChild(document.createTextNode(lib + " : " + (statuts[cle] || 0)));
      legende.appendChild(li);
    });
    wrap.appendChild(visuel);
    wrap.appendChild(legende);
    return wrap;
  }

  function cleWidgetsLocaux() {
    return "allo-taches-tableau-" + (etat.moiId || "local");
  }

  function lireWidgetsLocaux() {
    try {
      const brut = racine.localStorage && racine.localStorage.getItem(cleWidgetsLocaux());
      return brut ? JSON.parse(brut) : widgetsTableauDefaut();
    } catch (_) {
      return widgetsTableauDefaut();
    }
  }

  async function enregistrerWidgetsTableau(widgets) {
    const propres = normaliserWidgetsTableau(widgets);
    etat.widgets = propres;
    try {
      if (racine.localStorage) racine.localStorage.setItem(cleWidgetsLocaux(), JSON.stringify(propres));
    } catch (_) {}
    if (!apercuLocal && etat.source === "nouvelles-tables" && etat.moiId) {
      await sb.from("taches_tableaux").upsert({
        user_id: etat.moiId,
        widgets: propres,
        maj_le: new Date().toISOString(),
      });
    }
  }

  function widgetVisible(id) {
    return normaliserWidgetsTableau(etat.widgets).indexOf(id) !== -1;
  }

  function cleRecherchesLocales() {
    return "allo-taches-recherches-" + (etat.moiId || "local");
  }

  function lireRecherchesLocales() {
    try {
      const brut = racine.localStorage && racine.localStorage.getItem(cleRecherchesLocales());
      return brut ? JSON.parse(brut) : [];
    } catch (_) {
      return [];
    }
  }

  async function enregistrerRecherchesFavorites(liste) {
    const propres = normaliserRecherchesFavorites(liste);
    etat.recherches = propres;
    try {
      if (racine.localStorage) racine.localStorage.setItem(cleRecherchesLocales(), JSON.stringify(propres));
    } catch (_) {}
    if (apercuLocal && apercuCharge) apercuCharge.recherches = propres;
    if (!apercuLocal && etat.source === "nouvelles-tables" && etat.moiId) {
      try {
        await sb.from("taches_recherches").upsert({
          user_id: etat.moiId,
          recherches: propres,
          maj_le: new Date().toISOString(),
        });
      } catch (_) {}
    }
  }

  function tachesPourExport() {
    let base = tachesVisibles(etat.taches);
    if (vue === "a-approuver") base = base.filter((t) => statutNormalise(t) === "terminee");
    else if (vue === "approuvees") base = base.filter((t) => statutNormalise(t) === "approuvee");
    return tachesFiltrees(base).filter((t) => !t.archivee);
  }

  function exporterTachesCsv() {
    const csv = tachesVersCsv(tachesPourExport(), etat.cles, etat.personnes);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(blob);
    lien.download = "taches-allo.csv";
    lien.click();
    URL.revokeObjectURL(lien.href);
    afficherMsg(msgTaches, "Export CSV prêt.", false);
  }

  function rendreResume(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-resume";
    const stats = statsResume(taches);
    const total = stats.total;

    const perso = document.createElement("form");
    perso.className = "taches-tableau-perso";
    const titrePerso = document.createElement("h2");
    titrePerso.textContent = "Personnaliser le tableau";
    perso.appendChild(titrePerso);
    const choixPerso = document.createElement("div");
    choixPerso.className = "taches-perso-choix";
    perso.appendChild(choixPerso);
    const nomsWidgets = {
      compteurs: "Compteurs",
      etat: "Vue d’ensemble de l’état",
      activite: "Activité récente",
      priorites: "Priorités",
      sprints: "Sprints",
      charge: "Charge de l’équipe",
      parents: "Tâches parentes",
      epiques: "Épiques",
      retards: "Retards et totaux",
    };
    widgetsTableauDefaut().forEach((id) => {
      const label = document.createElement("label");
      label.className = "taches-case";
      const caseWidget = document.createElement("input");
      caseWidget.type = "checkbox";
      caseWidget.checked = widgetVisible(id);
      caseWidget.addEventListener("change", async () => {
        const suivants = widgetsTableauDefaut().filter((w) => {
          if (w === id) return caseWidget.checked;
          return widgetVisible(w);
        });
        await enregistrerWidgetsTableau(suivants);
        rendre();
      });
      label.appendChild(caseWidget);
      label.appendChild(document.createTextNode(nomsWidgets[id] || id));
      choixPerso.appendChild(label);
    });
    zone.appendChild(perso);

    const compteurs = document.createElement("div");
    compteurs.className = "taches-resume-compteurs";
    compteurs.appendChild(creerCompteurResume(stats.creees7j, "tâches créées", "au cours des 7 derniers jours"));
    compteurs.appendChild(creerCompteurResume(stats.echeance7j, "à échéance proche", "dans les 7 prochains jours"));
    compteurs.appendChild(creerCompteurResume(stats.estimation, "estimation totale", "somme des estimations"));
    compteurs.appendChild(
      creerCompteurResume(
        taches.filter((t) => estBloquee(t, etat.tachesParId)).length,
        "tâches bloquées",
        "en attente d’un prérequis"
      )
    );
    if (widgetVisible("compteurs")) zone.appendChild(compteurs);

    const etatCarte = creerCarteResume(
      "Vue d’ensemble de l’état",
      "Obtenez un instantané de l’état de vos tâches."
    );
    const lienListe = document.createElement("button");
    lienListe.type = "button";
    lienListe.className = "taches-resume-lien";
    lienListe.textContent = "Afficher toutes les tâches";
    lienListe.addEventListener("click", () => {
      filtres.vueAffichee = "liste";
      rendre();
    });
    etatCarte.appendChild(lienListe);
    etatCarte.appendChild(creerDonutStatuts(stats.statuts, total));
    const duo = document.createElement("div");
    duo.className = "taches-resume-duo";
    if (widgetVisible("etat")) duo.appendChild(etatCarte);

    const activite = creerCarteResume("Activité récente", "Dernières tâches créées dans l’espace.");
    const recentes = taches
      .slice()
      .sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")))
      .slice(0, 5);
    if (!recentes.length) {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucune activité pour le moment. Créez quelques tâches et invitez l’équipe pour suivre l’activité.";
      activite.appendChild(vide);
    } else {
      const liste = document.createElement("ul");
      liste.className = "taches-resume-activite";
      recentes.forEach((t) => {
        const li = document.createElement("li");
        const cle = etat.cles[t.id] || "";
        const jour = formaterDateCourte(String(t.cree_le || "").slice(0, 10));
        li.textContent = (cle ? cle + " · " : "") + (t.titre || "") + (jour ? " · " + jour : "");
        liste.appendChild(li);
      });
      activite.appendChild(liste);
    }
    if (widgetVisible("activite")) duo.appendChild(activite);
    if (duo.children.length) zone.appendChild(duo);

    const grille = document.createElement("div");
    grille.className = "taches-resume-grille";
    const pileGauche = document.createElement("div");
    const pileDroite = document.createElement("div");
    pileGauche.className = pileDroite.className = "taches-resume-pile";

    const prio = creerCarteResume("Répartition des priorités", "Vue globale du travail selon la priorité.");
    [
      ["haute", "Haute", "#fca5a5"],
      ["normale", "Normale", "#facc15"],
      ["basse", "Basse", "#93c5fd"],
    ].forEach(([cle, lib, couleur]) => {
      prio.appendChild(creerBarrePourcent(lib, stats.priorites[cle] || 0, total, couleur));
    });
    if (widgetVisible("priorites")) pileGauche.appendChild(prio);

    // Une tâche « En cours » n'est pas dans un sprint pour autant : on ne compte que les sprints réellement choisis.
    const parSprint = {};
    taches.forEach((t) => {
      const nom = String(t.sprint || "").trim() || extraireSprintDepuisTitre(t.titre);
      if (nom) parSprint[nom] = (parSprint[nom] || 0) + 1;
    });
    const nomsSprints = Object.keys(parSprint);
    const dansSprint = nomsSprints.reduce((somme, nom) => somme + parSprint[nom], 0);
    const sprints = creerCarteResume("Répartition des sprints", nomsSprints.length ? "Tâches placées dans un sprint." : "Aucun sprint créé pour le moment.");
    if (nomsSprints.length) {
      nomsSprints.forEach((nom) => sprints.appendChild(creerBarrePourcent(nom, parSprint[nom], total, "#93c5fd")));
      sprints.appendChild(creerBarrePourcent("Hors sprint", total - dansSprint, total, "#94a3b8"));
    }
    if (widgetVisible("sprints")) pileGauche.appendChild(sprints);

    const charge = creerCarteResume("Charge de travail de l’équipe", "Hors liste : travail fait sans qu’on l’ait assigné.");
    const parPersonne = {};
    let totalAssign = 0;
    taches.forEach((t) => {
      const gens = assignesDe(t);
      const horsListe = etiquettesLigne(t).some((e) => String(e).toLowerCase() === "hors liste");
      (gens.length ? gens : [null]).forEach((p) => {
        const id = p ? p.id || p.user_id || nomComplet(p) : "sans";
        const ligne = (parPersonne[id] = parPersonne[id] || { nom: p ? nomComplet(p) : "Non assignée", assignees: 0, faites: 0, hors: 0 });
        if (!horsListe) ligne.assignees += 1;
        if (estMarqueeTerminee(t)) ligne[horsListe ? "hors" : "faites"] += 1;
        totalAssign += 1;
      });
    });
    if (totalAssign) {
      const table = document.createElement("table");
      table.className = "taches-charge";
      const entete = table.createTHead().insertRow();
      ["Personne", "Assignées", "Déjà faites", "Hors liste"].forEach((lib) => {
        const th = document.createElement("th");
        th.scope = "col";
        th.textContent = lib;
        entete.appendChild(th);
      });
      const corps = table.createTBody();
      Object.values(parPersonne).forEach((p) => {
        const rang = corps.insertRow();
        const nom = document.createElement("th");
        nom.scope = "row";
        nom.textContent = p.nom;
        rang.appendChild(nom);
        [p.assignees, p.faites, p.hors].forEach((n) => { rang.insertCell().textContent = n; });
      });
      charge.appendChild(table);
    }
    if (!totalAssign) {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucune personne assignée pour le moment.";
      charge.appendChild(vide);
    }
    charge.classList.add("taches-resume-equipe");

    const parents = taches.filter((t) => taches.some((autre) => autre.parent_id === t.id));
    const epic = creerCarteResume("Avancement des tâches parentes", "Suivi des tâches qui ont des sous-tâches.");
    if (!parents.length) {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucune tâche parente pour le moment.";
      epic.appendChild(vide);
    } else {
      parents.forEach((parent) => {
        const enfants = taches.filter((t) => t.parent_id === parent.id);
        const faits = enfants.filter((t) => estMarqueeTerminee(t)).length;
        epic.appendChild(
          creerBarrePourcent(
            (etat.cles[parent.id] || "") + " " + (parent.titre || ""),
            faits,
            enfants.length,
            "#34d399"
          )
        );
      });
    }
    if (widgetVisible("parents")) pileDroite.appendChild(epic);

    const carteEpiques = creerCarteResume("Avancement des épiques", "Tâches liées à chaque épique.");
    const listeEpiques = taches.filter(estEpique);
    if (!listeEpiques.length) {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucune épique pour le moment.";
      carteEpiques.appendChild(vide);
    } else {
      listeEpiques.forEach((epique) => {
        const prog = progressionEpique(taches, epique.id);
        carteEpiques.appendChild(
          creerBarrePourcent(
            (etat.cles[epique.id] || "") + " " + (epique.titre || ""),
            prog.faites,
            prog.total,
            "#a78bfa"
          )
        );
      });
    }
    if (widgetVisible("epiques")) pileDroite.appendChild(carteEpiques);

    if (pileGauche.children.length) grille.appendChild(pileGauche);
    if (widgetVisible("charge")) grille.appendChild(charge);
    if (pileDroite.children.length) grille.appendChild(pileDroite);
    if (grille.children.length) zone.appendChild(grille);

    const extras = document.createElement("div");
    extras.className = "taches-resume-compteurs";
    extras.appendChild(creerCompteurResume(stats.statuts.a_faire, "À faire"));
    extras.appendChild(creerCompteurResume(stats.statuts.en_cours, "En cours"));
    extras.appendChild(creerCompteurResume(stats.statuts.terminee, "Revue en cours"));
    extras.appendChild(creerCompteurResume(stats.statuts.approuvee, "Approuvées"));
    extras.appendChild(creerCompteurResume(taches.filter((t) => estEnRetard(t)).length, "En retard"));
    if (dansSprint) extras.appendChild(creerCompteurResume(total - dansSprint, "Hors sprint"));
    if (widgetVisible("retards")) zone.appendChild(extras);

    return zone;
  }

  function contexteDeplacementKanban() {
    return {
      moiId: etat.moiId,
      admin: etat.admin,
      role: etat.role,
      tachesParId: etat.tachesParId,
      flux: etat.flux,
    };
  }

  function erreurCreation(texte) {
    const p = document.getElementById("dialogue-tache-erreur");
    if (!p) return;
    p.textContent = texte || "";
    p.hidden = !texte;
  }

  // Fenêtre « Nouvelle tâche », ouverte depuis n'importe quelle vue
  function ouvrirCreation() {
    if (!formCreer || !dialogueTache || !peutModifierRole(etat.role)) return;
    erreurCreation("");
    const choix = document.getElementById("taches-projet-choix");
    const puce = document.getElementById("dialogue-tache-projet");
    const option = choix && choix.selectedOptions && choix.selectedOptions[0];
    if (puce) puce.textContent = (option && option.textContent) || "Projet";
    if (!dialogueTache.open) dialogueTache.showModal();
    formCreer.titre.focus();
  }

  function fermerCreation() {
    if (dialogueTache && dialogueTache.open) dialogueTache.close();
  }

  document.getElementById("btn-nouvelle-tache")?.addEventListener("click", ouvrirCreation);
  document.getElementById("dialogue-tache-fermer")?.addEventListener("click", fermerCreation);
  document.getElementById("dialogue-tache-annuler")?.addEventListener("click", fermerCreation);

  // Bandeau : signale la tâche la plus en retard, seulement s'il y en a une
  function rendreAlerteRetard(taches) {
    const zone = document.getElementById("taches-alerte");
    if (!zone) return;
    zone.textContent = "";
    const retard = vue === "toutes"
      ? taches.filter((t) => estEnRetard(t)).sort((a, b) => String(a.echeance).localeCompare(String(b.echeance)))
      : [];
    zone.hidden = !retard.length;
    if (!retard.length) return;
    const icone = document.createElement("span");
    icone.className = "vp-alerte-icone";
    icone.setAttribute("aria-hidden", "true");
    icone.textContent = "!";
    const texte = document.createElement("p");
    const fort = document.createElement("strong");
    fort.textContent = retard.length > 1 ? retard.length + " tâches en retard. " : "1 tâche en retard. ";
    texte.appendChild(fort);
    texte.appendChild(document.createTextNode(
      "La plus ancienne : « " + (retard[0].titre || "Tâche") + " », prévue le " + formaterDateCourte(retard[0].echeance).replace(/\.$/, "") + "."
    ));
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bouton bouton-contour bouton-petit";
    btn.textContent = "Voir la tâche";
    btn.addEventListener("click", () => ouvrirDetail(retard[0]));
    zone.appendChild(icone);
    zone.appendChild(texte);
    zone.appendChild(btn);
  }

  function rendreTableauKanban(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-kanban";
    colonnesKanban(etat.flux).forEach((colonne) => {
      const statut = colonne.statut;
      const col = document.createElement("section");
      col.className = "taches-colonne";
      col.dataset.statut = statut;
      col.setAttribute("aria-label", colonne.libelle);
      const h = document.createElement("h2");
      const liste = taches.filter((t) => statutNormalise(t) === statut);
      h.textContent = colonne.libelle + " ";
      const nombre = document.createElement("span");
      nombre.className = "vp-nombre";
      nombre.textContent = String(liste.length);
      h.appendChild(nombre);
      const tete = document.createElement("div");
      tete.className = "vp-colonne-tete";
      tete.appendChild(h);
      if (statut === "a_faire" && peutModifierRole(etat.role)) {
        const ajout = document.createElement("button");
        ajout.type = "button";
        ajout.className = "vp-ajout";
        ajout.textContent = "+";
        ajout.setAttribute("aria-label", "Nouvelle tâche");
        ajout.addEventListener("click", ouvrirCreation);
        tete.appendChild(ajout);
      }
      col.appendChild(tete);
      if (!liste.length) {
        const vide = document.createElement("p");
        vide.className = "taches-vide";
        vide.textContent = "Aucune tâche.";
        col.appendChild(vide);
      } else {
        remplirParMorceaux(col, liste, (t) => {
          const carte = document.createElement("article");
          carte.className = "tache-kanban-carte";
          carte.dataset.tacheId = t.id;
          const deplacable = colonnesKanban(etat.flux).some((c) => peutDeplacerKanban(t, c.statut, contexteDeplacementKanban()).ok);
          carte.draggable = deplacable;
          if (deplacable) {
            carte.title = "Glisser vers une autre colonne";
            carte.setAttribute("aria-grabbed", "false");
          }
          carte.addEventListener("dragstart", (e) => {
            if (!carte.draggable || (e.target && e.target.closest && e.target.closest("button, select, a, input"))) {
              e.preventDefault();
              return;
            }
            e.dataTransfer.setData("text/plain", t.id);
            e.dataTransfer.effectAllowed = "move";
            tacheGlisseeId = t.id;
            carte.classList.add("est-glissee");
            carte.setAttribute("aria-grabbed", "true");
          });
          carte.addEventListener("dragend", () => {
            tacheGlisseeId = "";
            carte.classList.remove("est-glissee");
            carte.setAttribute("aria-grabbed", "false");
            zone.querySelectorAll(".taches-colonne").forEach((c) => {
              c.classList.remove("est-cible", "est-cible-refusee");
            });
          });
          const cle = document.createElement("p");
          cle.className = "tache-cle";
          cle.textContent = etat.cles[t.id] || "";
          const titre = document.createElement("p");
          titre.className = "tache-titre";
          titre.textContent = t.titre || "";
          const haut = document.createElement("div");
          haut.className = "vp-carte-haut";
          haut.appendChild(cle);
          haut.appendChild(creerPastilles(t));
          carte.appendChild(haut);
          const puces = document.createElement("div");
          puces.className = "vp-puces";
          const prio = document.createElement("span");
          const niveau = ["haute", "basse"].includes(t.priorite) ? t.priorite : "normale";
          prio.className = "vp-prio vp-prio-" + niveau;
          prio.textContent = { haute: "Haute", normale: "Normale", basse: "Basse" }[niveau];
          puces.appendChild(prio);
          (t.etiquettes || []).slice(0, 2).forEach((e) => {
            const puce = document.createElement("span");
            puce.className = "vp-puce";
            puce.textContent = e;
            puces.appendChild(puce);
          });
          carte.appendChild(puces);
          carte.appendChild(titre);
          if (estBloquee(t, etat.tachesParId)) {
            const b = document.createElement("p");
            b.className = "tache-attente";
            b.textContent = "Bloquée · " + texteBlocage(t, etat.tachesParId);
            carte.appendChild(b);
          }
          const bas = document.createElement("div");
          bas.className = "vp-carte-bas";
          const quand = document.createElement("span");
          if (statut === "terminee" || statut === "approuvee") {
            quand.className = "vp-fait";
            quand.textContent = "✓ Terminée";
          } else {
            quand.textContent = t.echeance ? "📅 " + formaterDateCourte(t.echeance) : "Sans échéance";
            if (estEnRetard(t)) quand.className = "vp-retard";
          }
          bas.appendChild(quand);
          const nbCom = commentairesDeTache(etat.commentaires, t.id).length;
          const nbPieces = piecesDeTache(etat.pieces, t.id).length;
          if (nbCom || nbPieces) {
            const infos = document.createElement("span");
            infos.textContent = [nbCom ? "💬 " + nbCom : "", nbPieces ? "📎 " + nbPieces : ""].filter(Boolean).join("  ");
            infos.setAttribute("aria-label", nbCom + " commentaire(s), " + nbPieces + " pièce(s) jointe(s)");
            bas.appendChild(infos);
          }
          carte.appendChild(bas);
          const actions = creerActions(t);
          if (actions.childNodes.length) carte.appendChild(actions);
          return carte;
        }, "colonne " + statut);
      }
      col.addEventListener("dragover", (e) => {
        e.preventDefault();
        const id = tacheGlisseeId || e.dataTransfer.getData("text/plain");
        const tache = id ? etat.tachesParId[id] : null;
        const verdict = tache ? peutDeplacerKanban(tache, statut, contexteDeplacementKanban()) : { ok: false };
        e.dataTransfer.dropEffect = verdict.ok ? "move" : "none";
        col.classList.toggle("est-cible", !!verdict.ok);
        col.classList.toggle("est-cible-refusee", !verdict.ok);
      });
      col.addEventListener("dragleave", (e) => {
        if (e.relatedTarget && col.contains(e.relatedTarget)) return;
        col.classList.remove("est-cible", "est-cible-refusee");
      });
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("est-cible", "est-cible-refusee");
        const id = tacheGlisseeId || e.dataTransfer.getData("text/plain");
        tacheGlisseeId = "";
        const tache = etat.tachesParId[id];
        deplacerTacheKanban(tache, statut);
      });
      zone.appendChild(col);
    });
    return zone;
  }

  function rendreChronologie(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-chrono";
    const outils = document.createElement("div");
    outils.className = "taches-chrono-outils";
    const tri = document.createElement("button");
    tri.type = "button";
    tri.className = "taches-chrono-tri" + (chronoTriPersonne ? " actif" : "");
    tri.textContent = "Trier : Personne assignée";
    tri.addEventListener("click", () => {
      chronoTriPersonne = !chronoTriPersonne;
      rendre();
    });
    outils.appendChild(tri);
    zone.appendChild(outils);
    const table = document.createElement("div");
    table.className = "taches-chrono-table";

    const tete = document.createElement("div");
    tete.className = "tache-chrono-ligne tache-chrono-tete";
    const caseTout = document.createElement("input");
    caseTout.type = "checkbox";
    caseTout.setAttribute("aria-label", "Sélectionner toutes les tâches");
    tete.appendChild(caseTout);
    ["", "Tickets", "État", "Personnes assignées"].forEach((lib) => {
      const cell = document.createElement("div");
      cell.className = "tache-chrono-cell";
      cell.textContent = lib;
      tete.appendChild(cell);
    });
    const moisCols = colonnesEchelleChronologie(chronoEchelle);
    moisCols.forEach((col) => {
      const cell = document.createElement("div");
      cell.className = "tache-chrono-cell tache-chrono-mois tache-chrono-mois-" + col.groupe;
      cell.textContent = col.libelle;
      tete.appendChild(cell);
    });
    table.appendChild(tete);

    const groupe = document.createElement("div");
    groupe.className = "tache-chrono-groupe";
    groupe.textContent = "Sprints";
    table.appendChild(groupe);

    const lignes = chronoTriPersonne
      ? taches.slice().sort((a, b) => {
          const na = nomComplet(assignesDe(a)[0] || {});
          const nb = nomComplet(assignesDe(b)[0] || {});
          return na.localeCompare(nb, "fr");
        })
      : trierPrerequisPuisDependantes(taches);
    lignes.forEach((tache) => {
      const ligne = document.createElement("div");
      ligne.className = "tache-chrono-ligne";
      if (!peutOuvrir(tache, etat.tachesParId)) ligne.classList.add("est-verrouillee");

      const caseSel = document.createElement("input");
      caseSel.type = "checkbox";
      caseSel.setAttribute("aria-label", "Sélectionner " + (etat.cles[tache.id] || "la tâche"));
      caseSel.addEventListener("click", (e) => e.stopPropagation());
      ligne.appendChild(caseSel);

      const fleche = document.createElement("button");
      fleche.type = "button";
      fleche.className = "tache-chrono-fleche";
      fleche.setAttribute("aria-label", chronoOuvertes[tache.id] ? "Fermer la ligne" : "Ouvrir la ligne");
      fleche.textContent = chronoOuvertes[tache.id] ? "⌄" : "›";
      fleche.addEventListener("click", (e) => {
        e.stopPropagation();
        chronoOuvertes[tache.id] = !chronoOuvertes[tache.id];
        rendre();
      });
      ligne.appendChild(fleche);

      const ticket = document.createElement("div");
      ticket.className = "tache-chrono-cell tache-chrono-ticket";
      const type = document.createElement("span");
      type.className = "tache-backlog-type" + (statutNormalise(tache) === "approuvee" ? " est-faite" : "");
      type.title = "Tâche";
      type.setAttribute("aria-hidden", "true");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 16 16");
      svg.setAttribute("width", "14");
      svg.setAttribute("height", "14");
      const marque = document.createElementNS("http://www.w3.org/2000/svg", "path");
      marque.setAttribute("d", "M3.2 1.4h9.6c.4 0 .7.3.7.7v12.1c0 .5-.6.8-1 .5L8 11.6l-4.5 3.1c-.4.3-1 0-1-.5V2.1c0-.4.3-.7.7-.7z");
      marque.setAttribute("fill", "currentColor");
      svg.appendChild(marque);
      type.appendChild(svg);
      const cle = document.createElement("button");
      cle.type = "button";
      cle.className = "tache-backlog-cle";
      cle.textContent = etat.cles[tache.id] || "ALLO";
      cle.addEventListener("click", (e) => {
        e.stopPropagation();
        ouvrirDetail(tache);
      });
      const titre = document.createElement("span");
      titre.className = "tache-chrono-titre";
      titre.textContent = titreAffiche(tache);
      titre.title = titreAffiche(tache);
      ticket.appendChild(type);
      ticket.appendChild(cle);
      ticket.appendChild(titre);

      const etatCell = document.createElement("div");
      etatCell.className = "tache-chrono-cell";
      const barre = document.createElement("span");
      barre.className = "tache-chrono-barre tache-chrono-barre-" + statutNormalise(tache);
      barre.title = libelleStatut(tache);
      etatCell.appendChild(barre);

      const pers = document.createElement("div");
      pers.className = "tache-chrono-cell tache-chrono-personnes";
      const gens = assignesDe(tache);
      if (!gens.length) {
        pers.textContent = "—";
      } else {
        gens.slice(0, 2).forEach((p) => {
          const pastille = document.createElement("span");
          pastille.className = "tache-initiale";
          pastille.title = nomComplet(p);
          pastille.textContent = (p.initiale || initialeDepuisNom(nomComplet(p))).slice(0, 2).toUpperCase();
          pers.appendChild(pastille);
        });
        const noms = document.createElement("span");
        noms.className = "tache-chrono-noms";
        noms.textContent = gens.map((p) => nomComplet(p)).join(", ");
        pers.appendChild(noms);
      }

      ligne.appendChild(ticket);
      ligne.appendChild(etatCell);
      ligne.appendChild(pers);
      const moisTache = moisChronologieTache(tache);
      const jourTache = dateEcheance(tache) || String(tache.cree_le || "").slice(0, 10);
      moisCols.forEach((col) => {
        const cell = document.createElement("div");
        cell.className = "tache-chrono-cell tache-chrono-mois";
        const correspond =
          chronoEchelle === "mois"
            ? moisTache === col.cle
            : chronoEchelle === "aujourdhui"
              ? jourTache === col.cle
              : chronoEchelle === "trimestres"
                ? moisTache && col.cle === moisTache.slice(0, 4) + "-T" + Math.ceil(Number(moisTache.slice(5, 7)) / 3)
                : moisTache === jourTache.slice(0, 7) && col.cle === "S" + Math.min(12, Math.ceil(Number((jourTache || "01").slice(8, 10)) / 7) || 1);
        if (correspond) {
          const marque = document.createElement("span");
          marque.className = "tache-chrono-barre tache-chrono-barre-" + statutNormalise(tache);
          marque.title = col.libelle;
          cell.appendChild(marque);
        }
        ligne.appendChild(cell);
      });
      ligne.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        ouvrirDetail(tache);
      });
      table.appendChild(ligne);
    });

    if (!taches.length) {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucune tâche pour le moment.";
      table.appendChild(vide);
    }

    zone.appendChild(table);

    const pied = document.createElement("div");
    pied.className = "taches-chrono-pied";
    const creer = document.createElement("button");
    creer.type = "button";
    creer.className = "taches-liste-creer";
    creer.textContent = "+ Créer";
    creer.hidden = !peutModifierRole(etat.role);
    creer.addEventListener("click", () => {
      ouvrirCreation();
    });
    pied.appendChild(creer);
    const compteur = document.createElement("span");
    compteur.className = "taches-chrono-compteur";
    compteur.textContent = taches.length + " sur " + taches.length;
    pied.appendChild(compteur);
    const echelles = document.createElement("div");
    echelles.className = "taches-chrono-echelles";
    [
      ["aujourdhui", "Aujourd’hui"],
      ["semaines", "Semaines"],
      ["mois", "Mois"],
      ["trimestres", "Trimestres"],
    ].forEach(([id, lib]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "taches-chrono-echelle" + (chronoEchelle === id ? " actif" : "");
      b.textContent = lib;
      b.addEventListener("click", () => {
        chronoEchelle = id;
        rendre();
      });
      echelles.appendChild(b);
    });
    pied.appendChild(echelles);
    zone.appendChild(pied);
    return zone;
  }

  function creerCarteMetriqueDev(titre, valeur, sousTitre, avecCourbe) {
    const carte = document.createElement("article");
    carte.className = "taches-dev-metrique" + (avecCourbe ? " est-large" : "");
    const h = document.createElement("h3");
    h.textContent = titre;
    const n = document.createElement("p");
    n.className = "taches-dev-metrique-n";
    n.textContent = String(valeur);
    const s = document.createElement("p");
    s.className = "taches-dev-metrique-s";
    s.textContent = sousTitre;
    carte.appendChild(h);
    carte.appendChild(n);
    carte.appendChild(s);
    if (avecCourbe) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 80 28");
      svg.setAttribute("class", "taches-dev-courbe");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M2 22 C 18 22, 22 8, 36 10 S 52 24, 78 18");
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "2");
      svg.appendChild(path);
      carte.appendChild(svg);
    }
    return carte;
  }

  function creerCarteConnexionDev(titre, detail, action) {
    const carte = document.createElement("article");
    carte.className = "taches-dev-connexion";
    const tete = document.createElement("div");
    tete.className = "taches-dev-connexion-tete";
    const nom = document.createElement("strong");
    nom.textContent = titre;
    tete.appendChild(nom);
    if (detail) {
      const badge = document.createElement("span");
      badge.className = "taches-dev-badge";
      badge.textContent = detail;
      tete.appendChild(badge);
    }
    carte.appendChild(tete);
    if (action) {
      const info = document.createElement("p");
      info.className = "taches-dev-info";
      info.textContent = action;
      carte.appendChild(info);
    }
    return carte;
  }

  function creerDemandeDev(libelle) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "taches-dev-demande";
    btn.textContent = libelle;
    btn.addEventListener("click", () => {
      afficherMsg(msgTaches, libelle + " : outil non configuré pour Allo Réception.", false);
    });
    return btn;
  }

  function creerIllustrationFormulaire(variante) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 160 120");
    svg.setAttribute("class", "taches-formulaire-dessin");
    svg.setAttribute("aria-hidden", "true");
    const fond = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    fond.setAttribute("x", "28");
    fond.setAttribute("y", "16");
    fond.setAttribute("width", "104");
    fond.setAttribute("height", "88");
    fond.setAttribute("rx", "8");
    fond.setAttribute("fill", variante === "suivi" ? "rgba(34,197,94,0.16)" : "rgba(250,204,21,0.16)");
    fond.setAttribute("stroke", variante === "suivi" ? "#86efac" : "#facc15");
    svg.appendChild(fond);
    [36, 52, 68].forEach((y, i) => {
      const ligne = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      ligne.setAttribute("x", "44");
      ligne.setAttribute("y", String(y));
      ligne.setAttribute("width", String(i === 2 ? 48 : 72));
      ligne.setAttribute("height", "8");
      ligne.setAttribute("rx", "3");
      ligne.setAttribute("fill", "rgba(255,255,255,0.28)");
      svg.appendChild(ligne);
    });
    return svg;
  }

  function rendreCalendrier(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    const maintenant = new Date();
    h.textContent =
      "Calendrier · " +
      maintenant.toLocaleDateString("fr-CA", { month: "long", year: "numeric" });
    zone.appendChild(h);
    const grille = document.createElement("div");
    grille.className = "taches-calendrier";
    const annee = maintenant.getFullYear();
    const mois = maintenant.getMonth();
    const dernier = new Date(annee, mois + 1, 0).getDate();
    for (let jour = 1; jour <= dernier; jour += 1) {
      const cell = document.createElement("div");
      cell.className = "taches-calendrier-jour";
      const num = document.createElement("strong");
      num.textContent = String(jour);
      cell.appendChild(num);
      const iso = annee + "-" + String(mois + 1).padStart(2, "0") + "-" + String(jour).padStart(2, "0");
      (taches || [])
        .filter((t) => dateEcheance(t) === iso)
        .forEach((t) => {
          const item = document.createElement("span");
          item.textContent = (etat.cles[t.id] || "") + " " + titreAffiche(t);
          cell.appendChild(item);
        });
      grille.appendChild(cell);
    }
    zone.appendChild(grille);
    return zone;
  }

  function rendreVueSimple(titre, texte) {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = titre;
    const p = document.createElement("p");
    p.textContent = texte;
    zone.appendChild(h);
    zone.appendChild(p);
    return zone;
  }

  function rendreDocuments(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Documents";
    zone.appendChild(h);
    const docs = documentsDesTaches(taches);
    if (!docs.length) {
      const vide = document.createElement("p");
      vide.textContent = "Aucun document pour le moment.";
      zone.appendChild(vide);
      return zone;
    }
    docs.forEach((tache) => {
      const carte = document.createElement("article");
      carte.className = "taches-vue-carte";
      const titre = document.createElement("h3");
      titre.textContent = (etat.cles[tache.id] || "") + " · " + (tache.titre || "");
      const texte = document.createElement("p");
      texte.textContent = tache.description;
      carte.appendChild(titre);
      carte.appendChild(texte);
      carte.addEventListener("click", () => ouvrirDetail(tache));
      zone.appendChild(carte);
    });
    return zone;
  }

  function rendreRapports(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Rapports";
    zone.appendChild(h);
    if (!aDroit(etat.role, "voir_rapports")) {
      const refus = document.createElement("p");
      refus.textContent = "Votre rôle ne permet pas de voir les rapports.";
      zone.appendChild(refus);
      return zone;
    }
    const stats = statsResume(taches);
    const details = rapportsDetailles(taches, etat.personnes, etat.temps);
    [
      ["Tâches", stats.total],
      ["À faire", stats.statuts.a_faire],
      ["En cours", stats.statuts.en_cours],
      ["Revue en cours", stats.statuts.terminee],
      ["Approuvées", stats.statuts.approuvee],
      ["En retard", taches.filter((t) => estEnRetard(t)).length],
      ["Hors sprint", stats.backlog],
      ["Temps saisi", formaterDuree(details.minutes)],
    ].forEach(([lib, n]) => {
      const ligne = document.createElement("p");
      ligne.className = "taches-vue-carte";
      ligne.textContent = lib + " : " + n;
      zone.appendChild(ligne);
    });
    function ajouterGroupe(titre, lignes) {
      const bloc = document.createElement("section");
      bloc.className = "taches-rapport-groupe";
      const h3 = document.createElement("h3");
      h3.textContent = titre;
      bloc.appendChild(h3);
      (lignes || []).forEach((ligne) => {
        const p = document.createElement("p");
        p.className = "taches-vue-carte";
        p.textContent = ligne;
        bloc.appendChild(p);
      });
      zone.appendChild(bloc);
    }
    ajouterGroupe(
      "Par statut",
      details.parStatut.map((x) => libelleStatut({ statut: x.id }, etat.flux) + " : " + x.n)
    );
    ajouterGroupe(
      "Par priorité",
      details.parPriorite.map((x) => libellePriorite({ priorite: x.id }) + " : " + x.n)
    );
    ajouterGroupe(
      "Par sprint",
      details.parSprint.map((x) => x.id + " : " + x.n)
    );
    ajouterGroupe(
      "Par personne",
      details.parAssigne.map((x) => x.nom + " : " + x.n + " tâche(s) · " + formaterDuree(x.minutes))
    );

    const velocite = velociteParSprint(taches, etat.sprints);
    const blocVelocite = document.createElement("section");
    blocVelocite.className = "taches-rapport-groupe";
    const titreVelocite = document.createElement("h3");
    titreVelocite.textContent = "Vélocité par sprint";
    blocVelocite.appendChild(titreVelocite);
    if (!velocite.length) {
      const vide = document.createElement("p");
      vide.textContent = "Aucun sprint à mesurer.";
      blocVelocite.appendChild(vide);
    } else {
      const maxPoints = Math.max.apply(
        null,
        velocite.map((x) => x.points).concat([1])
      );
      velocite.forEach((sprint) => {
        const ligne = document.createElement("div");
        ligne.className = "taches-velocite-ligne";
        const lib = document.createElement("p");
        lib.textContent =
          sprint.nom + " : " + sprint.points + " point(s) livré(s) · " + sprint.livrees + "/" + sprint.total + " tâche(s)";
        const barre = document.createElement("div");
        barre.className = "taches-velocite-barre";
        const fill = document.createElement("span");
        fill.style.width = Math.round((sprint.points / maxPoints) * 100) + "%";
        barre.appendChild(fill);
        ligne.appendChild(lib);
        ligne.appendChild(barre);
        blocVelocite.appendChild(ligne);
      });
    }
    zone.appendChild(blocVelocite);

    const sprintsBurndown = (etat.sprints || []).filter((s) => s && s.debut && s.fin);
    const blocBurn = document.createElement("section");
    blocBurn.className = "taches-rapport-groupe";
    const titreBurn = document.createElement("h3");
    titreBurn.textContent = "Burndown par sprint";
    blocBurn.appendChild(titreBurn);
    if (!sprintsBurndown.length) {
      const vide = document.createElement("p");
      vide.textContent = "Aucun sprint daté pour le burndown.";
      blocBurn.appendChild(vide);
    } else {
      const choix = document.createElement("select");
      choix.setAttribute("aria-label", "Sprint du burndown");
      sprintsBurndown.forEach((sprint) => {
        const o = document.createElement("option");
        o.value = sprint.id || sprint.nom;
        o.textContent = sprint.nom;
        choix.appendChild(o);
      });
      const actif = sprintActifDe(etat.sprints, filtres.projetId);
      if (actif) choix.value = actif.id || actif.nom;
      const graphique = document.createElement("div");
      graphique.className = "taches-burndown-zone";
      function dessinerBurndown() {
        graphique.textContent = "";
        const sprint = sprintsBurndown.find((s) => String(s.id || s.nom) === choix.value) || sprintsBurndown[0];
        const points = burndownSprint(taches, sprint, new Date().toISOString().slice(0, 10));
        graphique.appendChild(creerBurndownSvg(points));
        const resume = document.createElement("p");
        const dernier = points[points.length - 1];
        resume.textContent = dernier
          ? "Reste " + dernier.restant + " point(s) sur " + dernier.total + " au " + dernier.jour
          : "Pas de jour à afficher.";
        graphique.appendChild(resume);
      }
      choix.addEventListener("change", dessinerBurndown);
      blocBurn.appendChild(choix);
      blocBurn.appendChild(graphique);
      dessinerBurndown();
    }
    zone.appendChild(blocBurn);

    const tempsPersonnes = tempsParPersonne(etat.temps, etat.personnes, taches);
    ajouterGroupe(
      "Temps passé par personne",
      tempsPersonnes.length
        ? tempsPersonnes.map((x) => x.nom + " : " + formaterDuree(x.minutes) + " · " + x.n + " saisie(s)")
        : ["Aucun temps saisi."]
    );
    return zone;
  }

  function creerBurndownSvg(points) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 320 140");
    svg.setAttribute("class", "taches-burndown");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Burndown du sprint");
    const liste = points || [];
    if (!liste.length) return svg;
    const max = Math.max.apply(
      null,
      liste.map((p) => Math.max(p.ideal, p.restant, p.total)).concat([1])
    );
    function xy(i, valeur) {
      const x = 16 + (liste.length === 1 ? 0 : (i * 288) / (liste.length - 1));
      const y = 120 - (valeur / max) * 100;
      return x.toFixed(1) + "," + y.toFixed(1);
    }
    const ideal = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    ideal.setAttribute("fill", "none");
    ideal.setAttribute("stroke", "rgba(148, 163, 184, 0.8)");
    ideal.setAttribute("stroke-dasharray", "4 3");
    ideal.setAttribute("points", liste.map((p, i) => xy(i, p.ideal)).join(" "));
    const restant = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    restant.setAttribute("fill", "none");
    restant.setAttribute("stroke", "#f5c542");
    restant.setAttribute("stroke-width", "2");
    restant.setAttribute("points", liste.map((p, i) => xy(i, p.restant)).join(" "));
    svg.appendChild(ideal);
    svg.appendChild(restant);
    return svg;
  }

  function creerSuiviTemps(tache) {
    const zone = document.createElement("section");
    zone.className = "tache-temps";
    const titre = document.createElement("h3");
    titre.textContent = "Temps passé";
    zone.appendChild(titre);
    const total = document.createElement("p");
    total.textContent = "Total : " + formaterDuree(totalMinutesTache(etat.temps, tache.id));
    zone.appendChild(total);
    const liste = tempsDeTache(etat.temps, tache.id);
    if (!liste.length) {
      const vide = document.createElement("p");
      vide.className = "tache-temps-vide";
      vide.textContent = "Aucun temps saisi.";
      zone.appendChild(vide);
    } else {
      liste.forEach((entree) => {
        const ligne = document.createElement("p");
        ligne.className = "tache-temps-ligne";
        const personne = etat.personnes[entree.auteur_id];
        ligne.textContent =
          formaterDuree(entree.minutes) +
          " · " +
          (personne ? nomComplet(personne) : "Membre") +
          (entree.jour ? " · " + entree.jour : "") +
          (entree.note ? " · " + entree.note : "");
        zone.appendChild(ligne);
      });
    }
    if (aDroit(etat.role, "saisir_temps")) {
      const form = document.createElement("form");
      form.className = "tache-temps-form";
      const minutes = document.createElement("input");
      minutes.type = "number";
      minutes.min = "1";
      minutes.max = "1440";
      minutes.placeholder = "Minutes";
      minutes.setAttribute("aria-label", "Minutes passées");
      const note = document.createElement("input");
      note.type = "text";
      note.maxLength = 240;
      note.placeholder = "Note (facultatif)";
      note.setAttribute("aria-label", "Note de temps");
      const btn = document.createElement("button");
      btn.type = "submit";
      btn.className = "bouton bouton-jaune bouton-petit";
      btn.textContent = "Enregistrer le temps";
      form.appendChild(minutes);
      form.appendChild(note);
      form.appendChild(btn);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        enregistrerTempsTache(tache, minutes.value, note.value);
      });
      zone.appendChild(form);
    }
    return zone;
  }

  async function enregistrerTempsTache(tache, minutes, note) {
    if (!aDroit(etat.role, "saisir_temps")) {
      afficherMsg(msgTaches, "Votre rôle ne permet pas de saisir du temps.", true);
      return;
    }
    const entree = nouvelleEntreeTemps({
      tache_id: tache.id,
      auteur_id: etat.moiId,
      minutes: minutes,
      note: note,
    });
    if (!entree) {
      afficherMsg(msgTaches, "Indiquez un temps entre 1 minute et 24 heures.", true);
      return;
    }
    if (apercuLocal && apercuCharge) {
      apercuCharge.temps = (apercuCharge.temps || []).concat([entree]);
      await noterEvenement(tache, "modification", "temps", "", String(entree.minutes));
      afficherMsg(msgTaches, "Temps enregistré.", false);
      await demarrerEspace();
      ouvrirDetail(etat.tachesParId[tache.id] || tache);
      return;
    }
    try {
      if (etat.source !== "nouvelles-tables") throw new Error("Le suivi du temps demande les nouvelles tables de tâches.");
      const insertion = await sb.from("taches_temps").insert({
        tache_id: tache.id,
        auteur_id: etat.moiId || null,
        minutes: entree.minutes,
        note: entree.note,
        jour: entree.jour,
      });
      if (insertion.error) throw new Error(insertion.error.message);
      await noterEvenement(tache, "modification", "temps", "", String(entree.minutes));
      afficherMsg(msgTaches, "Temps enregistré.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  function rendreFlux() {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Flux de travail";
    zone.appendChild(h);
    const flux = etat.flux || fluxParDefaut();
    const intro = document.createElement("p");
    intro.textContent = flux.nom + " · " + flux.statuts.length + " statut(s)";
    zone.appendChild(intro);
    flux.statuts.forEach((statut) => {
      const ligne = document.createElement("p");
      ligne.className = "taches-vue-carte";
      ligne.textContent = statut.libelle + " (" + statut.id + ")";
      zone.appendChild(ligne);
    });
    const titrePassages = document.createElement("h3");
    titrePassages.textContent = "Passages autorisés";
    zone.appendChild(titrePassages);
    (flux.transitions || []).forEach((passage) => {
      const ligne = document.createElement("p");
      ligne.className = "taches-vue-carte";
      ligne.textContent =
        (libelleStatutFlux(flux, passage.de) || passage.de) +
        " → " +
        (libelleStatutFlux(flux, passage.vers) || passage.vers);
      if (aDroit(etat.role, "configurer_flux")) {
        const retirer = document.createElement("button");
        retirer.type = "button";
        retirer.className = "bouton bouton-contour-clair bouton-petit";
        retirer.textContent = "Retirer";
        retirer.addEventListener("click", () => enregistrerFlux(retirerTransitionFlux(flux, passage.de, passage.vers)));
        ligne.appendChild(retirer);
      }
      zone.appendChild(ligne);
    });
    if (!aDroit(etat.role, "configurer_flux")) {
      const note = document.createElement("p");
      note.textContent = "Seul un rôle autorisé peut modifier le flux.";
      zone.appendChild(note);
      return zone;
    }
    const formStatut = document.createElement("form");
    formStatut.className = "taches-flux-form";
    const idStatut = document.createElement("input");
    idStatut.placeholder = "bloque";
    idStatut.setAttribute("aria-label", "Identifiant du statut");
    const nomStatut = document.createElement("input");
    nomStatut.placeholder = "Bloquée";
    nomStatut.setAttribute("aria-label", "Nom du statut");
    const ajouterStatut = document.createElement("button");
    ajouterStatut.type = "submit";
    ajouterStatut.className = "bouton bouton-bleu bouton-petit";
    ajouterStatut.textContent = "Ajouter le statut";
    formStatut.appendChild(idStatut);
    formStatut.appendChild(nomStatut);
    formStatut.appendChild(ajouterStatut);
    formStatut.addEventListener("submit", (e) => {
      e.preventDefault();
      enregistrerFlux(ajouterStatutFlux(flux, { id: idStatut.value, libelle: nomStatut.value }));
    });
    zone.appendChild(formStatut);
    const formPassage = document.createElement("form");
    formPassage.className = "taches-flux-form";
    const de = document.createElement("select");
    de.setAttribute("aria-label", "Statut de départ");
    const vers = document.createElement("select");
    vers.setAttribute("aria-label", "Statut d’arrivée");
    flux.statuts.forEach((statut) => {
      const o1 = document.createElement("option");
      o1.value = statut.id;
      o1.textContent = statut.libelle;
      de.appendChild(o1);
      vers.appendChild(o1.cloneNode(true));
    });
    const ajouterPassage = document.createElement("button");
    ajouterPassage.type = "submit";
    ajouterPassage.className = "bouton bouton-jaune bouton-petit";
    ajouterPassage.textContent = "Ajouter le passage";
    formPassage.appendChild(de);
    formPassage.appendChild(vers);
    formPassage.appendChild(ajouterPassage);
    formPassage.addEventListener("submit", (e) => {
      e.preventDefault();
      enregistrerFlux(ajouterTransitionFlux(flux, de.value, vers.value));
    });
    zone.appendChild(formPassage);
    return zone;
  }

  async function enregistrerFlux(flux) {
    if (!aDroit(etat.role, "configurer_flux")) {
      afficherMsg(msgTaches, "Votre rôle ne permet pas de modifier le flux.", true);
      return;
    }
    etat.flux = flux;
    if (apercuLocal && apercuCharge) {
      apercuCharge.flux = flux;
      afficherMsg(msgTaches, "Flux mis à jour.", false);
      await demarrerEspace();
      return;
    }
    try {
      if (etat.source !== "nouvelles-tables") throw new Error("Le flux demande les nouvelles tables de tâches.");
      const maj = await sb.from("taches_flux").upsert({
        id: flux.id || "flux-defaut",
        nom: flux.nom || "Flux Allo Réception",
        projet_id: filtres.projetId || null,
        statuts: flux.statuts,
        transitions: flux.transitions,
      });
      if (maj.error) throw new Error(maj.error.message);
      afficherMsg(msgTaches, "Flux mis à jour.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  function rendreAutomatisations() {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Automatisations et intégrations";
    zone.appendChild(h);
    (etat.automatisations || []).forEach((regle) => {
      const ligne = document.createElement("p");
      ligne.className = "taches-vue-carte";
      const lib =
        regle.type === "auto_assigner"
          ? "Assigner automatiquement à la création"
          : "Prévenir les personnes concernées lors d’un changement de statut";
      ligne.textContent = lib + " · " + (regle.actif === false ? "inactive" : "active");
      if (aDroit(etat.role, "gerer_automatisations")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bouton bouton-contour-clair bouton-petit";
        btn.textContent = regle.actif === false ? "Activer" : "Désactiver";
        btn.addEventListener("click", () => basculerAutomatisation(regle));
        ligne.appendChild(btn);
      }
      zone.appendChild(ligne);
    });
    const h2 = document.createElement("h3");
    h2.textContent = "Crochets d’intégration";
    zone.appendChild(h2);
    if (!(etat.integrations || []).length) {
      const vide = document.createElement("p");
      vide.textContent = "Aucun crochet pour le moment.";
      zone.appendChild(vide);
    } else {
      etat.integrations.forEach((hook) => {
        const ligne = document.createElement("p");
        ligne.className = "taches-vue-carte";
        ligne.textContent =
          hook.nom +
          " · " +
          (hook.evenement || "tous") +
          " · " +
          (hook.url ? hook.url : "sans URL") +
          " · " +
          (hook.actif === false ? "inactif" : "actif");
        zone.appendChild(ligne);
      });
    }
    if ((etat.crochets || []).length) {
      const h3 = document.createElement("h3");
      h3.textContent = "Derniers crochets déclenchés";
      zone.appendChild(h3);
      etat.crochets.slice(-5).forEach((c) => {
        const ligne = document.createElement("p");
        ligne.className = "taches-vue-carte";
        ligne.textContent = (c.evenement || "") + " · " + (c.tache_id || "");
        zone.appendChild(ligne);
      });
    }
    if (aDroit(etat.role, "gerer_integrations")) {
      const form = document.createElement("form");
      form.className = "taches-flux-form";
      const nom = document.createElement("input");
      nom.placeholder = "Nom du crochet";
      nom.setAttribute("aria-label", "Nom du crochet");
      const evenement = document.createElement("select");
      evenement.setAttribute("aria-label", "Événement du crochet");
      [
        ["tous", "Tous les événements"],
        ["creation", "Création"],
        ["statut", "Changement de statut"],
        ["assignation", "Assignation"],
        ["commentaire", "Commentaire"],
      ].forEach(([v, lib]) => {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = lib;
        evenement.appendChild(o);
      });
      const url = document.createElement("input");
      url.type = "url";
      url.placeholder = "https://exemple.com/crochet";
      url.setAttribute("aria-label", "URL du crochet");
      const btn = document.createElement("button");
      btn.type = "submit";
      btn.className = "bouton bouton-bleu bouton-petit";
      btn.textContent = "Ajouter le crochet";
      form.appendChild(nom);
      form.appendChild(evenement);
      form.appendChild(url);
      form.appendChild(btn);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        ajouterIntegration(nom.value, evenement.value, url.value);
      });
      zone.appendChild(form);
    }
    return zone;
  }

  async function basculerAutomatisation(regle) {
    if (!aDroit(etat.role, "gerer_automatisations")) {
      afficherMsg(msgTaches, "Votre rôle ne permet pas de modifier les automatisations.", true);
      return;
    }
    const suivant = (etat.automatisations || []).map((r) =>
      r.id === regle.id ? Object.assign({}, r, { actif: r.actif === false }) : r
    );
    etat.automatisations = suivant;
    if (apercuLocal && apercuCharge) {
      apercuCharge.automatisations = suivant;
      await demarrerEspace();
      return;
    }
    try {
      await sb.from("taches_automatisations").update({ actif: regle.actif === false }).eq("id", regle.id);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function ajouterIntegration(nom, evenement, url) {
    if (!aDroit(etat.role, "gerer_integrations")) {
      afficherMsg(msgTaches, "Votre rôle ne permet pas d’ajouter un crochet.", true);
      return;
    }
    const texte = String(nom || "").trim();
    if (texte.length < 2) {
      afficherMsg(msgTaches, "Donnez un nom au crochet.", true);
      return;
    }
    const evenementOk = evenementIntegrationValide(evenement || "tous") ? evenement || "tous" : "tous";
    const adresse = String(url || "").trim();
    if (!urlWebhookValide(adresse)) {
      afficherMsg(msgTaches, "Indiquez une adresse https publique pour recevoir les événements.", true);
      return;
    }
    const hook = {
      id: "int-" + Date.now(),
      nom: texte,
      evenement: evenementOk,
      url: adresse,
      actif: true,
      projet_id: filtres.projetId || "",
    };
    if (apercuLocal && apercuCharge) {
      apercuCharge.integrations = (apercuCharge.integrations || []).concat([hook]);
      await demarrerEspace();
      return;
    }
    try {
      let insertion = await sb.from("taches_integrations").insert(hook);
      if (insertion.error && /url/i.test(insertion.error.message || "")) {
        const sansUrl = Object.assign({}, hook);
        delete sansUrl.url;
        insertion = await sb.from("taches_integrations").insert(sansUrl);
      }
      if (insertion.error) throw new Error(insertion.error.message);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function declencherCrochets(evenement, tache) {
    const resultat = appliquerAutomatisations(evenement, tache, etat.automatisations, {
      auteurId: etat.moiId,
      integrations: etat.integrations,
    });
    if (resultat.tache && resultat.tache.assigne_ids && !(tache.assigne_ids || []).length && resultat.tache.assigne_ids.length) {
      tache.assigne_ids = resultat.tache.assigne_ids;
      tache.collaborateur_id = resultat.tache.collaborateur_id;
    }
    const crochets = (resultat.crochets || []).filter(Boolean);
    if (!crochets.length) return resultat;
    if (apercuLocal && apercuCharge) {
      apercuCharge.crochets = (apercuCharge.crochets || []).concat(crochets);
      etat.crochets = apercuCharge.crochets;
      await envoyerCrochetsSortants(crochets);
      return resultat;
    }
    try {
      await sb.from("taches_integrations_journal").insert(
        crochets.map((c) => ({
          integration_id: c.integration_id,
          evenement: c.evenement,
          tache_id: c.tache_id,
          charge: c.charge,
        }))
      );
    } catch (_) {}
    await envoyerCrochetsSortants(crochets);
    return resultat;
  }

  async function envoyerCrochetsSortants(crochets) {
    for (let i = 0; i < (crochets || []).length; i += 1) {
      const crochet = crochets[i];
      const hook = (etat.integrations || []).find((item) => String(item.id) === String(crochet.integration_id));
      const url = (hook && hook.url) || crochet.url || "";
      if (!urlWebhookValide(url)) continue;
      if (apercuLocal && apercuCharge) {
        apercuCharge.envoisWebhook = (apercuCharge.envoisWebhook || []).concat([
          { url: url, evenement: crochet.evenement, charge: crochet.charge },
        ]);
        continue;
      }
      try {
        await sb.functions.invoke("taches-webhook", {
          body: {
            integration_id: crochet.integration_id,
            evenement: crochet.evenement,
            tache_id: crochet.tache_id,
            charge: crochet.charge,
          },
        });
      } catch (_) {}
    }
  }

  function rendrePiecesGlobales(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Pièces jointes";
    zone.appendChild(h);
    const ids = {};
    (taches || []).forEach((t) => {
      ids[t.id] = t;
    });
    const pieces = (etat.pieces || []).filter((p) => ids[p.tache_id]);
    if (!pieces.length) {
      const vide = document.createElement("p");
      vide.textContent = "Aucune pièce jointe pour le moment.";
      zone.appendChild(vide);
      return zone;
    }
    pieces.forEach((piece) => {
      const tache = ids[piece.tache_id];
      const ligne = document.createElement("p");
      ligne.className = "taches-vue-carte";
      ligne.textContent =
        (etat.cles[piece.tache_id] || "") +
        " · " +
        piece.nom +
        " · " +
        libelleTaillePiece(piece.taille);
      ligne.addEventListener("click", () => {
        if (tache) ouvrirDetail(tache);
      });
      zone.appendChild(ligne);
    });
    return zone;
  }

  function rendreRaccourcis() {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Raccourcis";
    zone.appendChild(h);
    raccourcisEquipe().forEach((lien) => {
      const a = document.createElement("a");
      a.href = lien.href;
      a.className = "taches-vue-carte";
      a.textContent = lien.nom;
      zone.appendChild(a);
    });
    return zone;
  }

  function rendreArchives(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Tickets archivés";
    zone.appendChild(h);
    const archives = tachesArchivees(taches);
    if (!archives.length) {
      const vide = document.createElement("p");
      vide.textContent = "Aucun ticket archivé pour le moment.";
      zone.appendChild(vide);
      return zone;
    }
    archives.forEach((tache) => {
      const ligne = document.createElement("p");
      ligne.className = "taches-vue-carte";
      ligne.textContent = (etat.cles[tache.id] || "") + " · " + (tache.titre || "");
      ligne.addEventListener("click", () => ouvrirDetail(tache));
      zone.appendChild(ligne);
    });
    return zone;
  }

  function rendreVersions(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-vue-simple";
    const h = document.createElement("h2");
    h.textContent = "Versions";
    zone.appendChild(h);
    const versions = versionsDesSprints(etat.sprints, taches, filtres.projetId);
    if (!versions.length) {
      const vide = document.createElement("p");
      vide.textContent = "Aucune version pour le moment.";
      zone.appendChild(vide);
      return zone;
    }
    versions.forEach((version) => {
      const ligne = document.createElement("p");
      ligne.className = "taches-vue-carte";
      ligne.textContent =
        version.nom +
        " · " +
        version.debut +
        " → " +
        version.fin +
        " · " +
        version.faites +
        "/" +
        version.total +
        " · " +
        version.etat;
      zone.appendChild(ligne);
    });
    return zone;
  }

  function rendreNotifications() {
    const entete = document.querySelector(".taches-entete");
    if (!entete) return;
    let bouton = document.getElementById("btn-notifications");
    if (!bouton) {
      bouton = document.createElement("button");
      bouton.type = "button";
      bouton.id = "btn-notifications";
      bouton.className = "bouton bouton-contour-clair bouton-petit";
      entete.appendChild(bouton);
    }
    const nonLues = notificationsNonLues(etat.notifications, etat.moiId);
    bouton.textContent = nonLues.length ? "Notifications (" + nonLues.length + ")" : "Notifications";
    bouton.setAttribute("data-ouvre-notifications", "");
    bouton.onclick = () => {
      let panneau = document.getElementById("taches-notifications");
      if (panneau) {
        panneau.remove();
        return;
      }
      panneau = document.createElement("aside");
      panneau.id = "taches-notifications";
      panneau.className = "taches-notifications";
      panneau.setAttribute("role", "dialog");
      panneau.setAttribute("aria-label", "Notifications");
      panneau.appendChild(creerTeteVolet("Notifications", () => { panneau.remove(); bouton.focus(); }));
      const liste = notificationsPourPersonne(etat.notifications, etat.moiId);
      if (!liste.length) {
        const vide = document.createElement("p");
        vide.textContent = "Aucune notification.";
        panneau.appendChild(vide);
      } else {
        liste.forEach((notification) => {
          const tache = etat.tachesParId[notification.tache_id];
          const ligne = document.createElement("button");
          ligne.type = "button";
          ligne.className = "taches-notification" + (notification.lue ? "" : " est-non-lue");
          ligne.textContent = texteNotification(notification, tache);
          ligne.addEventListener("click", () => {
            notification.lue = true;
            if (apercuLocal && apercuCharge) {
              apercuCharge.notifications = (apercuCharge.notifications || []).map((n) =>
                n.id === notification.id ? Object.assign({}, n, { lue: true }) : n
              );
            } else if (etat.source === "nouvelles-tables" && notification.id) {
              sb.from("taches_notifications").update({ lue: true }).eq("id", notification.id);
            }
            panneau.remove();
            if (tache) ouvrirDetail(tache);
            rendreNotifications();
          });
          panneau.appendChild(ligne);
        });
      }
      document.body.appendChild(panneau);
    };
  }

  function rendreFormulaire() {
    const zone = document.createElement("div");
    zone.className = "taches-formulaire";
    const titre = document.createElement("h2");
    titre.textContent = "Le moyen le plus simple de collecter et de suivre les demandes de travail";
    const aide = document.createElement("p");
    aide.className = "taches-formulaire-aide";
    aide.textContent = "Utilisez des formulaires pour créer facilement du travail à partir des demandes des parties prenantes.";
    zone.appendChild(titre);
    zone.appendChild(aide);

    const illustrations = document.createElement("div");
    illustrations.className = "taches-formulaire-illustrations";
    const gauche = document.createElement("div");
    gauche.className = "taches-formulaire-carte";
    gauche.appendChild(creerIllustrationFormulaire("saisie"));
    const texteGauche = document.createElement("p");
    texteGauche.textContent = "Capturez les informations clés et créez des demandes";
    gauche.appendChild(texteGauche);
    const droite = document.createElement("div");
    droite.className = "taches-formulaire-carte";
    droite.appendChild(creerIllustrationFormulaire("suivi"));
    const texteDroite = document.createElement("p");
    texteDroite.textContent = "Priorisez le travail sur votre tableau ou votre liste";
    droite.appendChild(texteDroite);
    illustrations.appendChild(gauche);
    illustrations.appendChild(droite);
    zone.appendChild(illustrations);

    const creer = document.createElement("button");
    creer.type = "button";
    creer.className = "bouton bouton-bleu taches-formulaire-creer";
    creer.textContent = "+ Créer un formulaire";
    creer.addEventListener("click", () => {
      ouvrirCreation();
    });
    zone.appendChild(creer);
    return zone;
  }

  function rendreDeveloppement(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-dev";
    const stats = statsDeveloppement(taches);

    const titreMetriques = document.createElement("div");
    titreMetriques.className = "taches-dev-titre-ligne";
    const hMetriques = document.createElement("h2");
    hMetriques.textContent = "Key metrics";
    const beta = document.createElement("span");
    beta.className = "taches-dev-beta";
    beta.textContent = "Beta";
    titreMetriques.appendChild(hMetriques);
    titreMetriques.appendChild(beta);
    zone.appendChild(titreMetriques);

    const haut = document.createElement("div");
    haut.className = "taches-dev-metriques-haut";
    haut.appendChild(creerCarteMetriqueDev("Work items", stats.termineesSemaine, "Completed this week", true));
    haut.appendChild(creerCarteMetriqueDev("Durée du cycle des pull requests", stats.cyclePr, "Rolling 7-day median", false));
    haut.appendChild(creerCarteMetriqueDev("Lead time for changes", stats.leadTime, "Rolling 12-week average", false));
    zone.appendChild(haut);

    const bas = document.createElement("div");
    bas.className = "taches-dev-metriques-bas";
    bas.appendChild(creerCarteMetriqueDev("Work items", stats.enRetard, "Overdue", false));
    bas.appendChild(creerCarteMetriqueDev("Work items", stats.rouvertes, "Reopened", false));
    bas.appendChild(creerCarteMetriqueDev("Bugs", stats.bugsOuverts, "Open", false));
    bas.appendChild(creerCarteMetriqueDev("Pull requests", stats.prOuvertes, "Open", false));
    bas.appendChild(creerCarteMetriqueDev("Vulnerabilities", stats.vulnsCritiques, "Critical", false));
    zone.appendChild(bas);

    const corps = document.createElement("div");
    corps.className = "taches-dev-corps";
    const principal = document.createElement("div");
    principal.className = "taches-dev-principal";

    const teteConnexions = document.createElement("div");
    teteConnexions.className = "taches-dev-connexions-tete";
    const hConn = document.createElement("h2");
    hConn.textContent = "Connexions";
    teteConnexions.appendChild(hConn);
    const onglets = document.createElement("div");
    onglets.className = "taches-dev-sous-onglets";
    [
      ["connexions", "Connexions"],
      ["pull", "Pull requests"],
      ["depots", "Dépôts"],
      ["vulns", "Vulnérabilités"],
      ["deplois", "Déploiements"],
    ].forEach(([id, lib]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "taches-dev-sous-onglet" + (ongletDev === id ? " actif" : "");
      b.textContent = lib;
      b.addEventListener("click", () => {
        ongletDev = id;
        rendre();
      });
      onglets.appendChild(b);
    });
    teteConnexions.appendChild(onglets);
    principal.appendChild(teteConnexions);

    if (ongletDev !== "connexions") {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      const libs = {
        pull: "Aucune pull request pour le moment.",
        depots: "Aucun dépôt connecté pour le moment.",
        vulns: "Aucune vulnérabilité signalée pour le moment.",
        deplois: "Aucun déploiement pour le moment.",
      };
      vide.textContent = libs[ongletDev] || "Aucun élément.";
      principal.appendChild(vide);
    } else {
      const hCode = document.createElement("h3");
      hCode.textContent = "Gestion du code source";
      const aideCode = document.createElement("p");
      aideCode.className = "taches-dev-aide";
      aideCode.textContent = "Associez vos outils pour mapper automatiquement les commits et les pull requests à vos tickets.";
      principal.appendChild(hCode);
      principal.appendChild(aideCode);
      principal.appendChild(
        creerCarteConnexionDev("GitHub for Atlassian", "En attente de la configuration", "Votre administrateur la configure pour vous.")
      );
      principal.appendChild(creerDemandeDev("Demander Bitbucket"));
      principal.appendChild(creerDemandeDev("Demander GitLab for Jira Cloud"));

      const hAgents = document.createElement("h3");
      hAgents.textContent = "Agents de codage";
      const aideAgents = document.createElement("p");
      aideAgents.className = "taches-dev-aide";
      aideAgents.textContent = "Ajoutez des agents IA qui analysent vos dépôts, génèrent du code et vous aident à gérer les branches, les commits et les pull requests.";
      principal.appendChild(hAgents);
      principal.appendChild(aideAgents);
      principal.appendChild(creerDemandeDev("Demander GitHub Copilot for Jira"));
      principal.appendChild(creerDemandeDev("Demander Cursor"));
      principal.appendChild(creerDemandeDev("Demander Claude Agent for Jira"));

      const hSecu = document.createElement("h3");
      hSecu.textContent = "Outils de sécurité";
      const aideSecu = document.createElement("p");
      aideSecu.className = "taches-dev-aide";
      aideSecu.textContent = "Connectez des outils de sécurité pour surveiller les vulnérabilités dans votre base de code.";
      principal.appendChild(hSecu);
      principal.appendChild(aideSecu);
      principal.appendChild(
        creerCarteConnexionDev("GitHub Security", "En attente de la configuration", "Votre administrateur la configure pour vous.")
      );
      principal.appendChild(creerDemandeDev("Demander Snyk Security in Jira Cloud"));
    }

    const avis = document.createElement("p");
    avis.className = "taches-dev-avis";
    avis.textContent = "Comment s’est déroulée votre expérience avec la page de développement ? ";
    const lienAvis = document.createElement("button");
    lienAvis.type = "button";
    lienAvis.className = "taches-resume-lien";
    lienAvis.textContent = "Donnez votre avis";
    lienAvis.addEventListener("click", () => {
      afficherMsg(msgTaches, "Merci. Votre avis sur la page Développement a été noté dans cet aperçu.", false);
    });
    avis.appendChild(lienAvis);
    principal.appendChild(avis);
    corps.appendChild(principal);

    const cote = document.createElement("aside");
    cote.className = "taches-dev-cote";
    [
      ["1", "Gestion du code source", "Non configuré"],
      ["2", "Agents de codage", "Non configuré"],
      ["3", "Outils de sécurité", "Non configuré"],
    ].forEach(([num, nom, etatLib]) => {
      const ligne = document.createElement("div");
      ligne.className = "taches-dev-etape";
      const n = document.createElement("span");
      n.className = "taches-dev-etape-n";
      n.textContent = num;
      const t = document.createElement("span");
      t.textContent = nom;
      const e = document.createElement("span");
      e.className = "taches-dev-etape-etat";
      e.textContent = etatLib;
      ligne.appendChild(n);
      ligne.appendChild(t);
      ligne.appendChild(e);
      cote.appendChild(ligne);
    });
    const noteAgents = document.createElement("p");
    noteAgents.className = "taches-dev-aide";
    noteAgents.textContent = "Les agents de codage ne peuvent ni générer de code ni accéder à vos dépôts sans un outil de gestion du code source. Connectez-en un dès maintenant.";
    cote.appendChild(noteAgents);

    const hLocal = document.createElement("h3");
    hLocal.textContent = "Configuration du développeur local";
    const aideLocal = document.createElement("p");
    aideLocal.className = "taches-dev-aide";
    aideLocal.textContent = "Utilisez ces canaux de données sécurisés pour connecter le terminal de votre machine ou vos IDE personnels directement à cet espace.";
    const lienIde = document.createElement("p");
    lienIde.className = "taches-dev-aide";
    lienIde.textContent = "Intégrez le contexte de vos tickets dans votre IDE et vos outils de développement.";
    cote.appendChild(hLocal);
    cote.appendChild(aideLocal);
    cote.appendChild(lienIde);

    const hRes = document.createElement("h3");
    hRes.textContent = "Ressources";
    cote.appendChild(hRes);
    const listeRes = document.createElement("ul");
    listeRes.className = "taches-dev-ressources";
    [
      "CLI Teamwork Graph",
      "MCP Atlassian Rovo",
      "Atlassian for VS Code",
      "Agents Rovo",
      "Lier des workflows GitHub à Jira",
      "Intégrer Jira aux outils de développement",
      "Code Reviewer",
      "Fonctionnalité de sécurité Jira",
    ].forEach((lib) => {
      const li = document.createElement("li");
      li.textContent = lib;
      listeRes.appendChild(li);
    });
    cote.appendChild(listeRes);
    corps.appendChild(cote);
    zone.appendChild(corps);
    return zone;
  }

  function rendreBacklog(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-backlog";
    zone.appendChild(creerBoutonCreerBacklog(zone, false));
    const groupes = grouperSprintPuisBacklog(taches);
    if (!groupes.sprints.length) {
      zone.appendChild(creerSectionBacklog("Sprint en cours", [], "Aucune tâche dans le sprint. Les tâches en cours apparaîtront ici."));
    } else {
      groupes.sprints.forEach((s) => {
        zone.appendChild(creerSectionBacklog(s.nom, s.taches, "Aucune tâche dans ce sprint."));
      });
    }
    zone.appendChild(creerSectionBacklog("Backlog", groupes.backlog, "Aucune tâche dans le backlog."));
    zone.appendChild(creerBoutonCreerBacklog(zone, true));
    const actif = sprintActifDe(etat.sprints, filtres.projetId);
    if (actif) {
      const bandeau = document.createElement("p");
      bandeau.className = "taches-sprint-bandeau";
      const prog = progressionSprint(tachesDuSprintPlanifie(taches, actif));
      bandeau.textContent =
        actif.nom +
        " actif · " +
        actif.debut +
        " → " +
        actif.fin +
        " · " +
        prog.faites +
        "/" +
        prog.total +
        " (" +
        prog.pourcent +
        " %)";
      zone.insertBefore(bandeau, zone.firstChild);
    }
    return zone;
  }

  function creerChoixSprint(tache) {
    const label = document.createElement("label");
    label.className = "tache-sprint-choix";
    label.textContent = "Sprint";
    const sel = document.createElement("select");
    sel.setAttribute("aria-label", "Assigner un sprint");
    const vide = document.createElement("option");
    vide.value = "";
    vide.textContent = "Hors sprint";
    sel.appendChild(vide);
    sprintsDuProjet(etat.sprints, projetDe(tache))
      .filter((s) => s.etat !== "clos")
      .forEach((s) => {
        const o = document.createElement("option");
        o.value = s.nom;
        o.textContent = s.nom + (s.etat === "actif" ? " · actif" : "");
        sel.appendChild(o);
      });
    sel.value = nomSprintChamp(tache);
    sel.disabled = !peutModifierRole(etat.role);
    sel.addEventListener("change", () => appliquerChamp(tache, { sprint: sel.value }));
    label.appendChild(sel);
    return label;
  }

  function rendreSprints(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-sprints";
    const projetId = filtres.projetId || "";
    const liste = sprintsDuProjet(etat.sprints, projetId);
    const actif = sprintActifDe(etat.sprints, projetId);

    const titre = document.createElement("h2");
    titre.textContent = "Sprints planifiés";
    zone.appendChild(titre);

    if (actif) {
      const carte = document.createElement("section");
      carte.className = "taches-sprint-actif";
      const h = document.createElement("h3");
      h.textContent = actif.nom + " · actif";
      const dates = document.createElement("p");
      dates.textContent = "Du " + actif.debut + " au " + actif.fin;
      const dansSprint = tachesDuSprintPlanifie(taches, actif);
      const prog = progressionSprint(dansSprint);
      const barre = document.createElement("div");
      barre.className = "taches-sprint-progression";
      const fill = document.createElement("span");
      fill.style.width = prog.pourcent + "%";
      barre.appendChild(fill);
      const texte = document.createElement("p");
      texte.textContent = prog.faites + " / " + prog.total + " terminées · " + prog.pourcent + " %";
      const cloturer = document.createElement("button");
      cloturer.type = "button";
      cloturer.className = "bouton bouton-jaune bouton-petit";
      cloturer.textContent = "Clôturer le sprint";
      cloturer.hidden = !peutModifierRole(etat.role);
      cloturer.addEventListener("click", () => cloturerSprintActif(actif));
      carte.appendChild(h);
      carte.appendChild(dates);
      carte.appendChild(barre);
      carte.appendChild(texte);
      dansSprint.forEach((t) => {
        const ligne = document.createElement("p");
        ligne.className = "taches-sprint-tache";
        ligne.textContent = (etat.cles[t.id] || "") + " · " + titreAffiche(t) + " · " + libelleStatut(t);
        carte.appendChild(ligne);
      });
      carte.appendChild(cloturer);
      zone.appendChild(carte);
    } else {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucun sprint actif.";
      zone.appendChild(vide);
    }

    const form = document.createElement("form");
    form.className = "taches-sprint-form";
    const nom = document.createElement("input");
    nom.type = "text";
    nom.placeholder = "Sprint 3";
    nom.setAttribute("aria-label", "Nom du sprint");
    const debut = document.createElement("input");
    debut.type = "date";
    debut.setAttribute("aria-label", "Date de début");
    const fin = document.createElement("input");
    fin.type = "date";
    fin.setAttribute("aria-label", "Date de fin");
    const creer = document.createElement("button");
    creer.type = "submit";
    creer.className = "bouton bouton-bleu bouton-petit";
    creer.textContent = "Créer le sprint";
    form.appendChild(nom);
    form.appendChild(debut);
    form.appendChild(fin);
    form.appendChild(creer);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      creerSprintPlanifie({ nom: nom.value, debut: debut.value, fin: fin.value, projet_id: projetId });
    });
    if (peutModifierRole(etat.role)) zone.appendChild(form);

    liste.forEach((sprint) => {
      const ligne = document.createElement("article");
      ligne.className = "taches-sprint-ligne";
      const infos = document.createElement("p");
      infos.textContent = sprint.nom + " · " + sprint.debut + " → " + sprint.fin + " · " + libelleEtatSprint(sprint.etat);
      ligne.appendChild(infos);
      if (sprint.etat === "planifie") {
        const demarrer = document.createElement("button");
        demarrer.type = "button";
        demarrer.className = "bouton bouton-contour-clair bouton-petit";
        demarrer.textContent = "Démarrer";
        demarrer.addEventListener("click", () => demarrerSprintPlanifie(sprint));
        ligne.appendChild(demarrer);
      }
      const hors = taches.filter((t) => !nomSprintChamp(t));
      if (sprint.etat !== "clos" && hors.length) {
        const sel = document.createElement("select");
        sel.setAttribute("aria-label", "Ajouter une tâche à " + sprint.nom);
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Ajouter une tâche";
        sel.appendChild(opt);
        hors.forEach((t) => {
          const o = document.createElement("option");
          o.value = t.id;
          o.textContent = (etat.cles[t.id] || "") + " · " + titreAffiche(t);
          sel.appendChild(o);
        });
        sel.addEventListener("change", () => {
          const tache = etat.tachesParId[sel.value];
          if (tache) appliquerChamp(tache, { sprint: sprint.nom });
        });
        ligne.appendChild(sel);
      }
      zone.appendChild(ligne);
    });
    return zone;
  }

  function libelleEtatSprint(etatSprint) {
    if (etatSprint === "actif") return "actif";
    if (etatSprint === "clos") return "clos";
    return "planifié";
  }

  async function creerSprintPlanifie(champs) {
    const sprint = nouveauSprintPlanifie(champs);
    if (!sprint) {
      afficherMsg(msgTaches, "Indiquez un nom de sprint et des dates de début et de fin valides.", true);
      return;
    }
    if (apercuLocal) {
      apercuCharge.sprints = (apercuCharge.sprints || []).concat([sprint]);
      afficherMsg(msgTaches, "Sprint créé.", false);
      await demarrerEspace();
      return;
    }
    try {
      if (etat.source !== "nouvelles-tables") throw new Error("Les sprints demandent les nouvelles tables de tâches.");
      const insertion = await sb.from("taches_sprints").insert({
        nom: sprint.nom,
        debut: sprint.debut,
        fin: sprint.fin,
        etat: "planifie",
        projet_id: sprint.projet_id || null,
      });
      if (insertion.error) throw new Error(insertion.error.message);
      afficherMsg(msgTaches, "Sprint créé.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function demarrerSprintPlanifie(sprint) {
    const verdict = peutDemarrerSprint(etat.sprints, sprint, filtres.projetId);
    if (!verdict.ok) {
      afficherMsg(msgTaches, verdict.raison, true);
      return;
    }
    if (apercuLocal) {
      apercuCharge.sprints = (apercuCharge.sprints || []).map((s) =>
        String(s.id) === String(sprint.id) ? Object.assign({}, s, { etat: "actif" }) : s
      );
      afficherMsg(msgTaches, "Sprint démarré.", false);
      await demarrerEspace();
      return;
    }
    try {
      const maj = await sb.from("taches_sprints").update({ etat: "actif" }).eq("id", sprint.id);
      if (maj.error) throw new Error(maj.error.message);
      afficherMsg(msgTaches, "Sprint démarré.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function cloturerSprintActif(sprint) {
    if (!sprint || sprint.etat !== "actif") {
      afficherMsg(msgTaches, "Aucun sprint actif à clôturer.", true);
      return;
    }
    const suivantes = tachesApresCloture(etat.taches, sprint);
    if (apercuLocal) {
      apercuCharge.sprints = (apercuCharge.sprints || []).map((s) =>
        String(s.id) === String(sprint.id) ? Object.assign({}, s, { etat: "clos" }) : s
      );
      apercuCharge.taches = suivantes;
      afficherMsg(msgTaches, "Sprint clôturé. Les tâches non terminées sont revenues au backlog.", false);
      await demarrerEspace();
      return;
    }
    try {
      const maj = await sb.from("taches_sprints").update({ etat: "clos" }).eq("id", sprint.id);
      if (maj.error) throw new Error(maj.error.message);
      for (let i = 0; i < suivantes.length; i += 1) {
        const avant = etat.tachesParId[suivantes[i].id];
        if (avant && nomSprintChamp(avant) && !nomSprintChamp(suivantes[i])) {
          const patch = await sb.from("taches").update({ sprint: "" }).eq("id", suivantes[i].id);
          if (patch.error) throw new Error(patch.error.message);
        }
      }
      afficherMsg(msgTaches, "Sprint clôturé. Les tâches non terminées sont revenues au backlog.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  function remplirFiltresPersonnes() {
    if (!zoneFiltres) return;
    zoneFiltres.textContent = "";
    const tous = document.createElement("button");
    tous.type = "button";
    tous.className = "taches-filtre-personne" + (!filtres.personneId ? " actif" : "");
    tous.textContent = "Tous";
    tous.addEventListener("click", () => {
      filtres.personneId = "";
      rendre();
    });
    zoneFiltres.appendChild(tous);
    const vus = {};
    etat.taches.forEach((t) => {
      assignesDe(t).forEach((p) => {
        const id = p.id || p.user_id;
        if (!id || vus[id]) return;
        vus[id] = true;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "taches-filtre-personne" + (filtres.personneId === id ? " actif" : "");
        btn.title = nomComplet(p);
        btn.textContent = (p.initiale || initialeDepuisNom(nomComplet(p))).slice(0, 2).toUpperCase();
        btn.addEventListener("click", () => {
          filtres.personneId = id;
          rendre();
        });
        zoneFiltres.appendChild(btn);
      });
    });
  }

  function remplirFiltresAvances() {
    const outils = document.querySelector(".taches-outils");
    if (!outils) return;
    let zone = document.getElementById("taches-filtres-avances");
    if (!zone) {
      zone = document.createElement("div");
      zone.id = "taches-filtres-avances";
      zone.className = "taches-filtres-avances";
      zone.setAttribute("aria-label", "Filtres avancés");
      outils.appendChild(zone);
    }
    zone.textContent = "";
    if (champRecherche && champRecherche.value !== (filtres.recherche || "")) {
      champRecherche.value = filtres.recherche || "";
    }

    const favoris = document.createElement("div");
    favoris.className = "taches-recherches-favorites";
    favoris.setAttribute("aria-label", "Recherches favorites");
    (etat.recherches || []).forEach((favorite) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton bouton-contour-clair bouton-petit";
      btn.textContent = favorite.nom;
      btn.addEventListener("click", () => {
        appliquerRechercheFavorite(filtres, favorite);
        if (champRecherche) champRecherche.value = filtres.recherche || "";
        rendre();
      });
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.className = "bouton bouton-contour-clair bouton-petit";
      retirer.setAttribute("aria-label", "Retirer " + favorite.nom);
      retirer.textContent = "×";
      retirer.addEventListener("click", () => {
        enregistrerRecherchesFavorites((etat.recherches || []).filter((item) => item.id !== favorite.id)).then(() => rendre());
      });
      favoris.appendChild(btn);
      favoris.appendChild(retirer);
    });
    const nomFav = document.createElement("input");
    nomFav.type = "text";
    nomFav.maxLength = 60;
    nomFav.placeholder = "Nom de la recherche";
    nomFav.setAttribute("aria-label", "Nom de la recherche favorite");
    const sauverFav = document.createElement("button");
    sauverFav.type = "button";
    sauverFav.className = "bouton bouton-jaune bouton-petit";
    sauverFav.textContent = "Sauver la recherche";
    sauverFav.addEventListener("click", () => {
      const favorite = nouvelleRechercheFavorite(nomFav.value, filtres);
      if (!favorite) {
        afficherMsg(msgTaches, "Donnez un nom d’au moins deux lettres à la recherche.", true);
        return;
      }
      enregistrerRecherchesFavorites((etat.recherches || []).concat([favorite])).then(() => {
        afficherMsg(msgTaches, "Recherche favorite enregistrée.", false);
        rendre();
      });
    });
    const exportCsv = document.createElement("button");
    exportCsv.type = "button";
    exportCsv.className = "bouton bouton-bleu bouton-petit";
    exportCsv.textContent = "Exporter CSV";
    exportCsv.addEventListener("click", exporterTachesCsv);
    favoris.appendChild(nomFav);
    favoris.appendChild(sauverFav);
    favoris.appendChild(exportCsv);
    zone.appendChild(favoris);

    function ajouterSelect(id, libelle, valeur, options, champ) {
      const label = document.createElement("label");
      label.className = "taches-recherche-label";
      label.textContent = libelle;
      const sel = document.createElement("select");
      sel.id = id;
      sel.setAttribute("aria-label", libelle);
      options.forEach((opt) => {
        const o = document.createElement("option");
        o.value = opt.valeur;
        o.textContent = opt.libelle;
        sel.appendChild(o);
      });
      sel.value = valeur || "";
      sel.addEventListener("change", () => {
        filtres[champ] = sel.value || "";
        rendre();
      });
      label.appendChild(sel);
      zone.appendChild(label);
    }

    ajouterSelect(
      "taches-filtre-statut",
      "Statut",
      filtres.statut,
      [{ valeur: "", libelle: "Tous les statuts" }].concat(
        colonnesKanban(etat.flux).map((c) => ({ valeur: c.statut, libelle: c.libelle }))
      ),
      "statut"
    );

    const personnesFiltre = Object.keys(etat.personnes || {}).map((id) => ({
      valeur: id,
      libelle: nomComplet(etat.personnes[id]),
    }));
    ajouterSelect(
      "taches-filtre-assigne",
      "Assigné",
      filtres.personneId,
      [{ valeur: "", libelle: "Toutes les personnes" }].concat(personnesFiltre),
      "personneId"
    );

    const sprints = [];
    const vusSprint = {};
    etat.taches.forEach((t) => {
      const nom = nomSprintChamp(t) || sprintDe(t);
      if (!nom || vusSprint[nom]) return;
      vusSprint[nom] = true;
      sprints.push({ valeur: nom, libelle: nom });
    });
    ajouterSelect(
      "taches-filtre-sprint",
      "Sprint",
      filtres.sprint,
      [{ valeur: "", libelle: "Tous les sprints" }].concat(sprints),
      "sprint"
    );

    const etiquettes = [];
    const vusEtiq = {};
    etat.taches.forEach((t) => {
      etiquettesLigne(t).forEach((etiq) => {
        const cle = String(etiq).toLowerCase();
        if (vusEtiq[cle]) return;
        vusEtiq[cle] = true;
        etiquettes.push({ valeur: etiq, libelle: etiq });
      });
    });
    ajouterSelect(
      "taches-filtre-etiquette",
      "Étiquette",
      filtres.etiquette,
      [{ valeur: "", libelle: "Toutes les étiquettes" }].concat(etiquettes),
      "etiquette"
    );

    ajouterSelect(
      "taches-filtre-echeance",
      "Échéance",
      filtres.echeance,
      [
        { valeur: "", libelle: "Toutes les échéances" },
        { valeur: "retard", libelle: "En retard" },
        { valeur: "sans", libelle: "Sans échéance" },
      ],
      "echeance"
    );

    const debut = document.createElement("label");
    debut.className = "taches-recherche-label";
    debut.textContent = "Échéance dès";
    const champDebut = document.createElement("input");
    champDebut.type = "date";
    champDebut.id = "taches-filtre-echeance-debut";
    champDebut.value = filtres.echeanceDebut || "";
    champDebut.setAttribute("aria-label", "Échéance dès");
    champDebut.addEventListener("change", () => {
      filtres.echeanceDebut = champDebut.value || "";
      rendre();
    });
    debut.appendChild(champDebut);
    zone.appendChild(debut);

    const fin = document.createElement("label");
    fin.className = "taches-recherche-label";
    fin.textContent = "Échéance jusqu’au";
    const champFin = document.createElement("input");
    champFin.type = "date";
    champFin.id = "taches-filtre-echeance-fin";
    champFin.value = filtres.echeanceFin || "";
    champFin.setAttribute("aria-label", "Échéance jusqu’au");
    champFin.addEventListener("change", () => {
      filtres.echeanceFin = champFin.value || "";
      rendre();
    });
    fin.appendChild(champFin);
    zone.appendChild(fin);

    const epiques = etat.taches.filter(estEpique).map((t) => ({
      valeur: t.id,
      libelle: (etat.cles[t.id] ? etat.cles[t.id] + " · " : "") + (t.titre || "Épique"),
    }));
    ajouterSelect(
      "taches-filtre-epique",
      "Épique",
      filtres.epiqueId,
      [{ valeur: "", libelle: "Toutes les épiques" }].concat(epiques),
      "epiqueId"
    );
    ajouterSelect(
      "taches-filtre-type",
      "Type",
      filtres.typeTicket,
      [
        { valeur: "", libelle: "Tous les types" },
        { valeur: "tache", libelle: "Tâches" },
        { valeur: "epique", libelle: "Épiques" },
        { valeur: "sous_tache", libelle: "Sous-tâches" },
      ],
      "typeTicket"
    );

    const plein = document.createElement("label");
    plein.className = "taches-recherche-label taches-plein-texte";
    const casePlein = document.createElement("input");
    casePlein.type = "checkbox";
    casePlein.id = "taches-filtre-plein-texte";
    casePlein.checked = !!filtres.pleinTexte;
    casePlein.addEventListener("change", () => {
      filtres.pleinTexte = !!casePlein.checked;
      rendre();
    });
    plein.appendChild(casePlein);
    plein.appendChild(document.createTextNode(" Titres et descriptions seulement"));
    zone.appendChild(plein);
  }

  function fermerMenusOnglets() {
    menuOngletOuvert = "";
    menuPlusOuvert = false;
    menuAjoutOuvert = false;
  }

  function ouvrirVueOnglet(id) {
    filtres.vueAffichee = id || "backlog";
    if (racine.history && racine.history.replaceState) {
      racine.history.replaceState(null, "", racine.location.pathname + racine.location.search + "#" + filtres.vueAffichee);
    }
    fermerMenusOnglets();
    rendre();
  }

  function creerIconeVue(id) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("taches-onglet-svg");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    const d = {
      resume: "M2 3h12v2H2zm0 4h8v2H2zm0 4h10v2H2z",
      liste: "M2 3h2v2H2zm4 0h8v2H6zM2 7h2v2H2zm4 0h8v2H6zM2 11h2v2H2zm4 0h8v2H6z",
      tableau: "M2 2h3v12H2zm4.5 0h3v12h-3zM11 2h3v12h-3z",
      backlog: "M2 3h12v2H2zm0 4h12v2H2zm0 4h8v2H2z",
      sprints: "M3 3h10v2H3zm0 4h10v2H3zm0 4h7v2H3z",
      chronologie: "M2 4h5v2H2zm7 0h5v2H9zM2 8h8v2H2zm0 4h6v2H2z",
      developpement: "M5.2 3.2 1.8 8l3.4 4.8 1.2-.9L3.8 8l2.6-3.9zm5.6 0-1.2.9L12.2 8l-2.6 3.9 1.2.9L14.2 8z",
      formulaire: "M3 2h10v12H3zm2 3h6v1.2H5zm0 2.6h6V9H5zm0 2.6h4v1.2H5z",
      document: "M4 1.5h5.2L13 5.3V14.5H4zm5 1.2V6h3.2z",
      rapport: "M2 13h2V7H2zm4 0h2V3H6zm4 0h2V9h-2zm4 0h2V5h-2z",
      calendrier: "M3 3h10v11H3zm1 3h8v7H4zM5 1.5h1.2V4H5zm4.8 0H11V4H9.8z",
      pieces: "M6.2 3.2a2.4 2.4 0 0 1 3.4 3.4L6.4 9.8a1.4 1.4 0 0 1-2-2L7.6 4.6",
      raccourcis: "M6.2 9.8 9.8 6.2M5 11a2.5 2.5 0 0 1 0-3.5l1.2-1.2a2.5 2.5 0 0 1 3.5 0M11 5a2.5 2.5 0 0 1 0 3.5L9.8 9.7a2.5 2.5 0 0 1-3.5 0",
      archives: "M2 3h12v2.2H2zm1 2.2h10V14H3zm3 2.2h4v1.2H6z",
      versions: "M2 4.5 8 2l6 2.5v7L8 14 2 11.5z",
    };
    path.setAttribute("d", d[id] || d.liste);
    path.setAttribute("fill", id === "pieces" || id === "raccourcis" ? "none" : "currentColor");
    if (id === "pieces" || id === "raccourcis") {
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.3");
      path.setAttribute("fill", "none");
    }
    svg.appendChild(path);
    return svg;
  }

  function creerBoutonMenuOnglet(onglet) {
    const wrap = document.createElement("span");
    wrap.className = "taches-onglet-menu-wrap";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "taches-onglet-plus";
    btn.setAttribute("aria-label", "Actions de l’onglet " + onglet.nom);
    btn.textContent = "⋮";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      menuAjoutOuvert = false;
      if (ongletsNav.slice(0, ONGLETS_VISIBLES).some((o) => o.id === onglet.id)) menuPlusOuvert = false;
      menuOngletOuvert = menuOngletOuvert === onglet.id ? "" : onglet.id;
      construireBarreOnglets();
    });
    wrap.appendChild(btn);
    if (menuOngletOuvert === onglet.id) {
      const menu = document.createElement("div");
      menu.className = "taches-onglet-menu";
      actionsMenuOnglet().forEach((lib) => {
        const item = document.createElement("button");
        item.type = "button";
        item.textContent = lib;
        item.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (lib === "Renommer") {
            const nouveau = racine.prompt ? racine.prompt("Nouveau nom de l’onglet", onglet.nom) : onglet.nom;
            if (nouveau) ongletsNav = renommerOnglet(ongletsNav, onglet.id, nouveau);
          } else if (lib === "Déplacer l’onglet vers le haut") {
            ongletsNav = deplacerOngletVersHaut(ongletsNav, onglet.id);
          } else if (lib === "Déplacer l’onglet vers le bas") {
            ongletsNav = deplacerOngletVersBas(ongletsNav, onglet.id);
          } else if (lib === "Supprimer") {
            ongletsNav = supprimerOnglet(ongletsNav, onglet.id);
            if (!ongletsNav.some((o) => o.id === filtres.vueAffichee)) {
              filtres.vueAffichee = ongletsNav[0].id;
            }
          }
          menuOngletOuvert = "";
          rendre();
        });
        menu.appendChild(item);
      });
      wrap.appendChild(menu);
    }
    return wrap;
  }

  function creerOngletNav(onglet) {
    const item = document.createElement("span");
    item.className = "taches-onglet-item" + (filtres.vueAffichee === onglet.id ? " actif" : "");
    const lien = document.createElement("a");
    lien.href = "#" + onglet.id;
    lien.setAttribute("data-vue-onglet", onglet.id);
    lien.textContent = "";
    lien.appendChild(creerIconeVue(onglet.id));
    lien.appendChild(document.createTextNode(onglet.nom));
    if (filtres.vueAffichee === onglet.id) lien.classList.add("actif");
    lien.addEventListener("click", (e) => {
      e.preventDefault();
      ouvrirVueOnglet(onglet.id);
    });
    item.appendChild(lien);
    return item;
  }

  function placerMenuFlottant(menu, ancre) {
    const r = ancre.getBoundingClientRect();
    menu.style.position = "fixed";
    menu.style.right = "auto";
    menu.style.zIndex = "40";
    document.body.appendChild(menu);
    const largeur = menu.offsetWidth || 220;
    const gauche = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - largeur - 8));
    menu.style.top = Math.round(r.bottom + 4) + "px";
    menu.style.left = Math.round(gauche) + "px";
  }

  function construireBarreOnglets() {
    const nav = document.getElementById("taches-onglets");
    if (!nav) return;
    document.querySelectorAll(".taches-onglet-menu, .taches-ajout-nav").forEach((el) => el.remove());
    nav.textContent = "";
    const piste = document.createElement("div");
    piste.className = "taches-onglets-piste";
    nav.appendChild(piste);
    const visibles = ongletsNav.slice(0, ONGLETS_VISIBLES);
    const extras = ongletsNav.slice(ONGLETS_VISIBLES);
    visibles.forEach((onglet) => piste.appendChild(creerOngletNav(onglet)));
    if (extras.length) {
      const plusWrap = document.createElement("span");
      plusWrap.className = "taches-onglet-item taches-onglet-more";
      const more = document.createElement("button");
      more.type = "button";
      more.className = "taches-onglet-more-btn" + (extras.some((o) => o.id === filtres.vueAffichee) ? " actif" : "");
      more.textContent = "Plus (" + extras.length + ")";
      more.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        menuOngletOuvert = "";
        menuAjoutOuvert = false;
        menuPlusOuvert = !menuPlusOuvert;
        construireBarreOnglets();
      });
      plusWrap.appendChild(more);
      piste.appendChild(plusWrap);
      if (menuPlusOuvert) {
        const menu = document.createElement("div");
        menu.className = "taches-onglet-menu taches-onglet-menu-plus";
        extras.forEach((onglet) => {
          const ligne = document.createElement("div");
          ligne.className = "taches-onglet-more-ligne" + (filtres.vueAffichee === onglet.id ? " actif" : "");
          const lien = document.createElement("button");
          lien.type = "button";
          lien.textContent = "";
          lien.appendChild(creerIconeVue(onglet.id));
          lien.appendChild(document.createTextNode(onglet.nom));
          lien.addEventListener("click", (e) => {
            e.preventDefault();
            ouvrirVueOnglet(onglet.id);
          });
          ligne.appendChild(creerBoutonMenuOnglet(onglet));
          ligne.appendChild(lien);
          menu.appendChild(ligne);
        });
        placerMenuFlottant(menu, more);
        const sous = menu.querySelector(".taches-onglet-menu");
        const ancreSous = menu.querySelector(".taches-onglet-plus");
        if (sous && menuOngletOuvert) {
          const ligneActive = [...menu.querySelectorAll(".taches-onglet-menu-wrap")].find((w) =>
            w.querySelector("[aria-label]") && w.querySelector(".taches-onglet-menu")
          );
          const btnSous = ligneActive && ligneActive.querySelector(".taches-onglet-plus");
          if (btnSous) placerMenuFlottant(sous, btnSous);
        }
      }
    }
    const ajoutWrap = document.createElement("span");
    ajoutWrap.className = "taches-onglet-item taches-onglet-ajout";
    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "taches-onglet-ajout-btn";
    plus.setAttribute("aria-label", "Ajouter à la navigation");
    plus.textContent = "+";
    plus.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      menuOngletOuvert = "";
      menuPlusOuvert = false;
      menuAjoutOuvert = !menuAjoutOuvert;
      construireBarreOnglets();
    });
    ajoutWrap.appendChild(plus);
    if (menuAjoutOuvert) {
      const panneau = document.createElement("div");
      panneau.className = "taches-ajout-nav";
      panneau.addEventListener("click", (e) => e.stopPropagation());
      const gauche = document.createElement("div");
      gauche.className = "taches-ajout-liste";
      const titre = document.createElement("p");
      titre.className = "taches-ajout-titre";
      titre.textContent = "Vues";
      gauche.appendChild(titre);
      const vues = vuesAjoutNavigation();
      if (!vues.some((v) => v.id === vueAjoutChoisie)) vueAjoutChoisie = vues[0].id;
      vues.forEach((vueItem) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "taches-ajout-vue" + (vueAjoutChoisie === vueItem.id ? " actif" : "");
        b.appendChild(creerIconeVue(vueItem.id));
        b.appendChild(document.createTextNode(vueItem.nom));
        b.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          vueAjoutChoisie = vueItem.id;
          construireBarreOnglets();
        });
        gauche.appendChild(b);
      });
      const choisie = vues.find((v) => v.id === vueAjoutChoisie) || vues[0];
      const droite = document.createElement("div");
      droite.className = "taches-ajout-apercu";
      const visuel = document.createElement("div");
      visuel.className = "taches-ajout-visuel";
      visuel.setAttribute("aria-hidden", "true");
      const h = document.createElement("h3");
      h.textContent = choisie.nom;
      const p = document.createElement("p");
      p.textContent = choisie.texte;
      const ajouter = document.createElement("button");
      ajouter.type = "button";
      ajouter.className = "taches-ajout-bouton";
      ajouter.textContent = "Ajouter à la navigation";
      ajouter.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        ongletsNav = ajouterOngletNavigation(ongletsNav, choisie);
        menuAjoutOuvert = false;
        ouvrirVueOnglet(choisie.id);
      });
      droite.appendChild(visuel);
      droite.appendChild(h);
      droite.appendChild(p);
      droite.appendChild(ajouter);
      panneau.appendChild(gauche);
      panneau.appendChild(droite);
      placerMenuFlottant(panneau, plus);
    }
    piste.appendChild(ajoutWrap);
  }

  function majOnglets() {
    construireBarreOnglets();
    document.querySelectorAll("[data-vue-onglet]").forEach((el) => {
      el.classList.toggle("actif", el.getAttribute("data-vue-onglet") === filtres.vueAffichee);
    });
  }

  function remplirSelecteurProjet() {
    if (!choixProjet) return;
    const projets = projetsPourPersonne(etat.projets, etat.projetLiens, etat.moiId, etat.admin);
    choixProjet.textContent = "";
    if (etat.admin || projets.length > 1) {
      const tous = document.createElement("option");
      tous.value = "";
      tous.textContent = "Tous les projets";
      choixProjet.appendChild(tous);
    }
    projets.forEach((projet) => {
      const opt = document.createElement("option");
      opt.value = String(projet.id);
      opt.textContent = projet.nom || PROJET_DEFAUT_NOM;
      choixProjet.appendChild(opt);
    });
    choixProjet.value = filtres.projetId || "";
    if (formProjet) formProjet.hidden = !(peutAdministrerRole(etat.role) || etat.admin);
  }

  async function creerProjetDepuisFormulaire() {
    if (!peutAdministrerRole(etat.role) && !etat.admin) throw new Error("Seul un administrateur peut créer un projet.");
    const nom = String((champProjetNom && champProjetNom.value) || "").trim();
    if (!nomProjetValide(nom)) throw new Error("Le nom du projet doit avoir entre 2 et 60 caractères.");
    if (apercuLocal) {
      const charge = chargerApercuLocal();
      const id = "pjt-" + Date.now();
      charge.projets.push({ id: id, nom: nom, actif: true });
      charge.projetLiens.push({ projet_id: id, user_id: etat.moiId || "p1" });
      filtres.projetId = id;
      return;
    }
    if (etat.source !== "nouvelles-tables") {
      throw new Error("La création de projet sera possible dès que les tables de projets seront en place.");
    }
    const { data: sess } = await sb.auth.getSession();
    const uid = etat.moiId || (sess && sess.session && sess.session.user && sess.session.user.id);
    const insertion = await sb.from("taches_projets").insert({ nom: nom, cree_par: uid || null }).select("id").single();
    if (insertion.error) throw new Error(insertion.error.message);
    if (uid) {
      const lien = await sb.from("taches_projet_membres").insert({ projet_id: insertion.data.id, user_id: uid });
      if (lien.error) throw new Error(lien.error.message);
    }
    filtres.projetId = insertion.data.id;
  }

  function rendreEpiques(taches) {
    const zone = document.createElement("div");
    zone.className = "taches-epiques";
    const titre = document.createElement("h2");
    titre.textContent = "Épiques";
    zone.appendChild(titre);

    if (peutModifierRole(etat.role)) {
      const form = document.createElement("form");
      form.className = "taches-epique-form";
      const nom = document.createElement("input");
      nom.type = "text";
      nom.required = true;
      nom.placeholder = "Nom de l’épique";
      nom.setAttribute("aria-label", "Nom de l’épique");
      const creer = document.createElement("button");
      creer.type = "submit";
      creer.className = "bouton bouton-bleu bouton-petit";
      creer.textContent = "Créer l’épique";
      form.appendChild(nom);
      form.appendChild(creer);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await creerEpique(nom.value);
          await demarrerEspace();
          afficherMsg(msgTaches, "Épique créée.", false);
        } catch (err) {
          afficherMsg(msgTaches, err.message, true);
        }
      });
      zone.appendChild(form);
    }

    const epiques = (taches || []).filter(estEpique);
    if (!epiques.length) {
      const vide = document.createElement("p");
      vide.className = "taches-vide";
      vide.textContent = "Aucune épique pour le moment.";
      zone.appendChild(vide);
      return zone;
    }

    epiques.forEach((epique) => {
      const carte = document.createElement("section");
      carte.className = "taches-epique";
      const h = document.createElement("h3");
      h.textContent = (etat.cles[epique.id] ? etat.cles[epique.id] + " · " : "") + (epique.titre || "Épique");
      const prog = progressionEpique(etat.taches, epique.id);
      const texte = document.createElement("p");
      texte.textContent = prog.faites + " / " + prog.total + " tâches liées · " + prog.pourcent + " %";
      carte.appendChild(h);
      carte.appendChild(texte);
      tachesDeLEpique(etat.taches, epique.id).forEach((t) => {
        const ligne = document.createElement("p");
        ligne.className = "taches-epique-tache";
        ligne.textContent = (etat.cles[t.id] || "") + " · " + (t.titre || "") + " · " + libelleStatut(t);
        carte.appendChild(ligne);
      });
      if (peutModifierRole(etat.role)) {
        const sel = document.createElement("select");
        sel.setAttribute("aria-label", "Lier une tâche à " + (epique.titre || "l’épique"));
        const vide = document.createElement("option");
        vide.value = "";
        vide.textContent = "Lier une tâche";
        sel.appendChild(vide);
        (etat.taches || [])
          .filter((t) => !estEpique(t) && String(t.epique_id || "") !== String(epique.id) && !t.archivee)
          .forEach((t) => {
            const o = document.createElement("option");
            o.value = t.id;
            o.textContent = (etat.cles[t.id] || "") + " · " + (t.titre || "");
            sel.appendChild(o);
          });
        sel.addEventListener("change", () => {
          const cible = etat.tachesParId[sel.value];
          if (cible) appliquerChamp(cible, { epique_id: epique.id });
        });
        carte.appendChild(sel);
      }
      zone.appendChild(carte);
    });
    return zone;
  }

  async function creerEpique(titre) {
    if (!peutModifierRole(etat.role)) throw new Error("Un lecteur ne peut pas créer d’épique.");
    const texte = String(titre || "").trim();
    if (!texte) throw new Error("Indiquez le nom de l’épique.");
    if (apercuLocal) {
      const charge = chargerApercuLocal();
      charge.taches.push({
        id: "e" + Date.now(),
        titre: texte,
        description: "",
        assigne_ids: etat.moiId ? [etat.moiId] : [],
        controleur_id: etat.moiId || "",
        statut: "a_faire",
        priorite: "normale",
        ordre: charge.taches.length + 1,
        cree_le: new Date().toISOString(),
        type_ticket: "epique",
        projet_id: filtres.projetId || PROJET_DEFAUT_ID,
        prerequis_ids: [],
      });
      return;
    }
    if (etat.source !== "nouvelles-tables") throw new Error("Les épiques demandent les nouvelles tables de tâches.");
    const { data: sess } = await sb.auth.getSession();
    const uid = etat.moiId || (sess && sess.session && sess.session.user && sess.session.user.id);
    let insertion = await sb
      .from("taches")
      .insert({
        titre: texte,
        description: "",
        priorite: "normale",
        statut: "a_faire",
        type_ticket: "epique",
        cree_par: uid || null,
      })
      .select("id")
      .single();
    if (insertion.error) throw new Error(insertion.error.message);
  }

  let vueDessinee = "";
  function rendre() {
    remplirSelecteurProjet();
    // En changeant d'onglet après être descendu loin, on revient au début du nouvel onglet.
    const remonter = vueDessinee && vueDessinee !== filtres.vueAffichee;
    vueDessinee = filtres.vueAffichee;
    const toutes = etat.taches;
    let base = tachesVisibles(toutes);
    if (vue === "a-approuver") base = base.filter((t) => statutNormalise(t) === "terminee");
    else if (vue === "approuvees") base = base.filter((t) => statutNormalise(t) === "approuvee");
    const visibles = trierPrerequisPuisDependantes(tachesFiltrees(base).filter((t) => !t.archivee));

    if (zoneVue) {
      zoneVue.textContent = "";
      if (vue !== "toutes") {
        zoneVue.appendChild(
          creerTableau(
            visibles,
            vue === "a-approuver" ? "Aucune tâche en attente d’approbation." : "Aucune tâche approuvée."
          )
        );
      } else if (filtres.vueAffichee === "resume") {
        zoneVue.appendChild(rendreResume(visibles));
      } else if (filtres.vueAffichee === "tableau") {
        zoneVue.appendChild(rendreTableauKanban(visibles));
      } else if (filtres.vueAffichee === "chronologie") {
        zoneVue.appendChild(rendreChronologie(visibles));
      } else if (filtres.vueAffichee === "liste") {
        zoneVue.appendChild(rendreListe(visibles));
      } else if (filtres.vueAffichee === "developpement") {
        zoneVue.appendChild(rendreDeveloppement(visibles));
      } else if (filtres.vueAffichee === "sprints") {
        zoneVue.appendChild(rendreSprints(visibles));
      } else if (filtres.vueAffichee === "epiques") {
        zoneVue.appendChild(rendreEpiques(tachesVisibles(toutes).filter((t) => !t.archivee)));
      } else if (filtres.vueAffichee === "formulaire") {
        zoneVue.appendChild(rendreFormulaire());
      } else if (filtres.vueAffichee === "document") {
        zoneVue.appendChild(rendreDocuments(visibles));
      } else if (filtres.vueAffichee === "rapport") {
        zoneVue.appendChild(rendreRapports(visibles));
      } else if (filtres.vueAffichee === "calendrier") {
        zoneVue.appendChild(rendreCalendrier(visibles));
      } else if (filtres.vueAffichee === "pieces") {
        zoneVue.appendChild(rendrePiecesGlobales(visibles));
      } else if (filtres.vueAffichee === "raccourcis") {
        zoneVue.appendChild(rendreRaccourcis());
      } else if (filtres.vueAffichee === "archives") {
        zoneVue.appendChild(rendreArchives(tachesFiltrees(base)));
      } else if (filtres.vueAffichee === "versions") {
        zoneVue.appendChild(rendreVersions(visibles));
      } else if (filtres.vueAffichee === "flux") {
        zoneVue.appendChild(rendreFlux());
      } else if (filtres.vueAffichee === "automatisations") {
        zoneVue.appendChild(rendreAutomatisations());
      } else {
        zoneVue.appendChild(rendreBacklog(visibles));
      }
    }

    rendreAlerteRetard(visibles);
    remplirFiltresPersonnes();
    remplirFiltresAvances();
    rendreNotifications();
    majOnglets();
    document.body.classList.toggle("est-chrono", vue === "toutes" && filtres.vueAffichee === "chronologie");

    if (remonter && zoneVue && zoneVue.getBoundingClientRect().top < 0) {
      racine.scrollTo({ top: Math.max(0, racine.scrollY + zoneVue.getBoundingClientRect().top - 140), behavior: "instant" });
    }

    if (meta) {
      const role =
        etat.role === "fondateur"
          ? "Fondateur"
          : etat.role === "plateforme"
            ? "Plateforme"
            : etat.role === "contenu"
              ? "Contenu"
              : etat.role === "administration"
                ? "Administration"
                : etat.role === "admin" || etat.admin
                  ? "Administrateur"
                  : etat.role === "lecteur"
                    ? "Lecteur"
                    : "Membre";
      meta.textContent =
        role +
        " · " +
        visibles.length +
        " tâche(s)" +
        (etat.source === "espace-equipe-membre"
          ? " · toutes les tâches renvoyées par le serveur"
          : "") +
        (etat.source === "apercu-local" ? " · aperçu local" : "");
    }

    const hash = String(racine.location.hash || "");
    const mHash = hash.match(/^#tache-(.+)$/);
    if (mHash) {
      const cle = decodeURIComponent(mHash[1]);
      const trouvee = etat.taches.find((t) => (etat.cles[t.id] || "") === cle);
      if (trouvee) ouvrirDetail(trouvee);
    }

    if (formCreer) {
      const btnNouvelle = document.getElementById("btn-nouvelle-tache");
      if (btnNouvelle) btnNouvelle.hidden = vue !== "toutes" || !peutModifierRole(etat.role);
      if (formMembre) {
        const autorise = vue === "toutes" && peutGererMembres(etat.role, etat.moi);
        formMembre.hidden = !autorise;
        if (autorise) preparerFormulaireMembre();
      }
      const sel = document.getElementById("creer-assignee");
      const sel2 = document.getElementById("creer-assignee-2");
      const selPre = document.getElementById("creer-prerequis");
      if (sel && vue === "toutes") {
        sel.textContent = "";
        if (sel2) {
          sel2.textContent = "";
          const vide = document.createElement("option");
          vide.value = "";
          vide.textContent = "Aucune";
          sel2.appendChild(vide);
        }
        const vus = {};
        Object.keys(etat.personnes).filter((id) => etat.personnes[id] && etat.personnes[id].actif !== false).forEach((id) => {
          const p = etat.personnes[id];
          if (!p || (!p.nom && !p.nom_affiche)) return;
          const valeur = p.id || id;
          if (vus[valeur]) return;
          vus[valeur] = true;
          const o = document.createElement("option");
          o.value = valeur;
          o.textContent = libelleAssigne(p);
          sel.appendChild(o);
          if (sel2) sel2.appendChild(o.cloneNode(true));
        });
      }
      if (selPre && vue === "toutes") {
        selPre.textContent = "";
        visibles.forEach((t) => {
          const o = document.createElement("option");
          o.value = t.id;
          o.textContent = (etat.cles[t.id] ? etat.cles[t.id] + " · " : "") + (t.titre || "Tâche");
          selPre.appendChild(o);
        });
      }
      const selParent = document.getElementById("creer-parent");
      const selEpique = document.getElementById("creer-epique");
      if (selParent && vue === "toutes") {
        const actuel = selParent.value;
        selParent.textContent = "";
        const videParent = document.createElement("option");
        videParent.value = "";
        videParent.textContent = "Sans parent";
        selParent.appendChild(videParent);
        etat.taches
          .filter((t) => !estEpique(t) && !t.archivee)
          .forEach((t) => {
            const o = document.createElement("option");
            o.value = t.id;
            o.textContent = (etat.cles[t.id] ? etat.cles[t.id] + " · " : "") + (t.titre || "Tâche");
            selParent.appendChild(o);
          });
        selParent.value = actuel || "";
      }
      if (selEpique && vue === "toutes") {
        const actuel = selEpique.value;
        selEpique.textContent = "";
        const videEpique = document.createElement("option");
        videEpique.value = "";
        videEpique.textContent = "Sans épique";
        selEpique.appendChild(videEpique);
        etat.taches.filter(estEpique).forEach((t) => {
          const o = document.createElement("option");
          o.value = t.id;
          o.textContent = (etat.cles[t.id] ? etat.cles[t.id] + " · " : "") + (t.titre || "Épique");
          selEpique.appendChild(o);
        });
        selEpique.value = actuel || "";
      }
    }
  }

  async function enregistrerHistorique(tacheId, ancien, nouveau) {
    const { data: sess } = await sb.auth.getSession();
    const uid = etat.moiId || (sess && sess.session && sess.session.user && sess.session.user.id);
    await sb.from("taches_historique").insert({
      tache_id: tacheId,
      ancien_statut: ancien || null,
      nouveau_statut: nouveau,
      auteur_id: uid || null,
    });
  }

  async function deplacerTacheKanban(tache, statutCible) {
    const verdict = peutDeplacerKanban(tache, statutCible, contexteDeplacementKanban());
    if (!verdict.ok) {
      if (verdict.raison && verdict.raison !== "La tâche est déjà dans cette colonne.") {
        afficherMsg(msgTaches, verdict.raison, true);
      }
      return;
    }
    if (verdict.action === "approuver") {
      await approuver(tache, verdict.points || 1);
      return;
    }
    await changerStatut(tache, verdict.statut);
  }

  async function changerStatut(tache, statut) {
    if (!peutOuvrir(tache, etat.tachesParId)) {
      afficherMsg(msgTaches, texteOuvertureBloquee(tache, etat.tachesParId), true);
      return;
    }
    if (apercuLocal) {
      const ancien = tache.statut;
      tache.statut = statut === "termine" ? "terminee" : statut;
      if (tache.statut === "en_cours") tache.sprint = tache.sprint || "Sprint en cours";
      await noterEvenement(tache, "statut", "statut", ancien, tache.statut);
      await declencherCrochets("statut", tache);
      await demarrerEspace();
      return;
    }
    if (statut === "en_cours" && !peutDemarrer(tache, etat.tachesParId)) {
      afficherMsg(msgTaches, "La tâche dépendante ne peut pas passer à En cours tant que le prérequis n’est pas marqué Terminée.", true);
      return;
    }
    try {
      if (etat.source === "nouvelles-tables") {
        const nouveau = statutPourNouvellesTables(statut);
        const patch = { statut: nouveau };
        if (nouveau === "terminee") patch.terminee_le = new Date().toISOString();
        const maj = await sb.from("taches").update(patch).eq("id", tache.id);
        if (maj.error) throw new Error(maj.error.message);
        await noterEvenement(tache, "statut", "statut", tache.statut, nouveau);
        await declencherCrochets("statut", tache);
      } else {
        await appelerServeur({ action: "maj_tache", id: tache.id, statut: statut });
      }
      afficherMsg(msgTaches, "Statut mis à jour.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  async function approuver(tache, points) {
    if (!peutOuvrir(tache, etat.tachesParId)) {
      afficherMsg(msgTaches, texteOuvertureBloquee(tache, etat.tachesParId), true);
      return;
    }
    if (!peutApprouver(tache)) {
      afficherMsg(msgTaches, "Seul le responsable de cette tâche peut l’approuver.", true);
      return;
    }
    if (apercuLocal) {
      const ancien = tache.statut;
      tache.statut = "approuvee";
      tache.points = points;
      tache.approuvee_le = new Date().toISOString();
      await noterEvenement(tache, "statut", "statut", ancien, "approuvee");
      await demarrerEspace();
      return;
    }
    try {
      if (etat.source === "nouvelles-tables") {
        const { data: sess } = await sb.auth.getSession();
        const uid = etat.moiId || (sess && sess.session && sess.session.user && sess.session.user.id);
        const maj = await sb
          .from("taches")
          .update({
            statut: "approuvee",
            approuvee_par: uid || null,
            approuvee_le: new Date().toISOString(),
          })
          .eq("id", tache.id);
        if (maj.error) throw new Error(maj.error.message);
        await noterEvenement(tache, "statut", "statut", tache.statut, "approuvee");
      } else {
        await appelerServeur({ action: "admin_approuver_tache", id: tache.id, points: points });
      }
      afficherMsg(msgTaches, "Tâche approuvée.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  }

  function montrerConnexion() {
    if (blocAttente) blocAttente.hidden = true;
    if (blocConnexion) blocConnexion.hidden = false;
    if (blocTaches) blocTaches.hidden = true;
    if (btnDeconnexion) btnDeconnexion.hidden = true;
  }

  function montrerEspace() {
    if (blocAttente) blocAttente.hidden = true;
    if (blocConnexion) blocConnexion.hidden = true;
    if (blocTaches) blocTaches.hidden = false;
    if (btnDeconnexion) btnDeconnexion.hidden = false;
  }

  async function demarrerEspace() {
    if (apercuLocal) {
      await chargerDonnees();
      montrerEspace();
      rendre();
      return;
    }
    const { data: sess } = await sb.auth.getSession();
    const user = sess && sess.session && sess.session.user;
    if (!user || !user.email) {
      montrerConnexion();
      return;
    }
    if (!estCourrielPro(user.email)) {
      await sb.auth.signOut();
      montrerConnexion();
      afficherMsg(msgConnexion, "Accès refusé : utilisez un identifiant @alloreception.ca.", true);
      return;
    }
    try {
      await chargerDonnees();
      montrerEspace();
      rendre();
    } catch (err) {
      montrerConnexion();
      afficherMsg(msgConnexion, err.message, true);
    }
  }

  formConnexion?.addEventListener("submit", async (e) => {
    e.preventDefault();
    afficherMsg(msgConnexion, "", false);
    const mail = String(formConnexion.courriel.value || "").trim().toLowerCase();
    const mdp = String(formConnexion.motdepasse.value || "");
    if (!estCourrielPro(mail)) {
      afficherMsg(msgConnexion, "Seuls les identifiants professionnels @alloreception.ca sont acceptés.", true);
      return;
    }
    const { error } = await sb.auth.signInWithPassword({ email: mail, password: mdp });
    if (error) {
      afficherMsg(msgConnexion, "Identifiant @alloreception.ca ou mot de passe incorrect.", true);
      return;
    }
    await demarrerEspace();
  });

  async function creerTacheDepuisFormulaire() {
    if (!peutModifierRole(etat.role)) throw new Error("Un lecteur ne peut pas créer de tâche.");
    const assignes = normaliserAssignes([
      formCreer.assigne_1 && formCreer.assigne_1.value,
      formCreer.assigne_2 && formCreer.assigne_2.value,
    ]);
    if (!assignes.length) throw new Error("Choisissez au moins une personne.");
    const prerequis = normaliserPrerequis(
      formCreer.prerequis
        ? Array.prototype.map.call(formCreer.prerequis.selectedOptions, (o) => o.value)
        : []
    );
    const ordre = Number(formCreer.ordre && formCreer.ordre.value) || 0;
    const extra = {};
    const sprint = formCreer.sprint ? String(formCreer.sprint.value || "").trim() : "";
    const etiquettes = formCreer.etiquettes
      ? String(formCreer.etiquettes.value || "")
          .split(/[,;]/)
          .map((x) => x.trim())
          .filter(Boolean)
      : [];
    const echeance = formCreer.echeance ? String(formCreer.echeance.value || "") : "";
    if (sprint) extra.sprint = sprint;
    if (etiquettes.length) extra.etiquettes = etiquettes;
    if (echeance) extra.echeance = echeance;
    const projetChoisi = filtres.projetId && filtres.projetId !== PROJET_DEFAUT_ID ? filtres.projetId : "";
    if (projetChoisi) extra.projet_id = projetChoisi;
    const typeTicket = formCreer.type_ticket ? String(formCreer.type_ticket.value || "tache") : "tache";
    const parentId = formCreer.parent_id ? String(formCreer.parent_id.value || "") : "";
    const epiqueId = formCreer.epique_id ? String(formCreer.epique_id.value || "") : "";
    if (typeTicket === "sous_tache" && !parentId) throw new Error("Choisissez la tâche parente.");
    extra.type_ticket = typeTicket === "epique" ? "epique" : parentId || typeTicket === "sous_tache" ? "sous_tache" : "tache";
    if (extra.type_ticket === "epique") {
      delete extra.parent_id;
      delete extra.epique_id;
    }
    if (parentId) extra.parent_id = parentId;
    if (epiqueId && extra.type_ticket !== "epique") extra.epique_id = epiqueId;

    if (etat.source === "nouvelles-tables") {
      const { data: sess } = await sb.auth.getSession();
      const uid = etat.moiId || (sess && sess.session && sess.session.user && sess.session.user.id);
      const base = {
        titre: formCreer.titre.value,
        description: formCreer.description.value || "",
        priorite: formCreer.priorite.value,
        ordre: ordre,
        statut: "a_faire",
        cree_par: uid || null,
      };
      let insertion = await sb.from("taches").insert({ ...base, ...extra }).select("id").single();
      if (insertion.error && (extra.parent_id || extra.epique_id || extra.type_ticket === "epique" || extra.type_ticket === "sous_tache")) {
        throw new Error("Le parent, l’épique ou le type n’ont pas pu être enregistrés. Les colonnes correspondantes doivent être en place.");
      }
      if (insertion.error) {
        insertion = await sb.from("taches").insert(base).select("id").single();
      }
      if (insertion.error) throw new Error(insertion.error.message);
      const tacheId = insertion.data.id;
      const lignesAssignes = assignes.map((userId, i) => ({
        tache_id: tacheId,
        user_id: userId,
        ordre: i + 1,
      }));
      const insAssignes = await sb.from("taches_assignes").insert(lignesAssignes);
      if (insAssignes.error) throw new Error(insAssignes.error.message);
      if (prerequis.length) {
        const insPre = await sb.from("taches_prerequis").insert(
          prerequis.map((prerequisId) => ({
            tache_id: tacheId,
            prerequis_id: prerequisId,
          }))
        );
        if (insPre.error) throw new Error(insPre.error.message);
      }
      const creee = {
        id: tacheId,
        titre: formCreer.titre.value,
        assigne_ids: assignes,
        controleur_id: uid || "",
      };
      await declencherCrochets("creation", creee);
      await declencherCrochets("assignation", creee);
      await noterEvenement(creee, "creation", "creation", "", creee.titre);
      await noterEvenement(creee, "assignation", "assignation", "", assignes.join(", "));
      return;
    }

    await appelerServeur({
      action: "admin_creer_tache",
      collaborateur_id: assignes[0],
      titre: formCreer.titre.value,
      description: formCreer.description.value,
      priorite: formCreer.priorite.value,
    });
    if (assignes.length > 1 || prerequis.length) {
      throw new Error(
        "La tâche a été créée pour la première personne. La deuxième personne et les prérequis seront enregistrés dès que les nouvelles tables seront en place."
      );
    }
  }

  formCreer?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (apercuLocal) {
      const charge = chargerApercuLocal();
      const assignes = normaliserAssignes([
        formCreer.assigne_1 && formCreer.assigne_1.value,
        formCreer.assigne_2 && formCreer.assigne_2.value,
      ]);
      if (!assignes.length) {
        afficherMsg(msgTaches, "Choisissez au moins une personne.", true);
        return;
      }
      const prerequis = normaliserPrerequis(
        formCreer.prerequis
          ? Array.prototype.map.call(formCreer.prerequis.selectedOptions, (o) => o.value)
          : []
      );
      charge.taches.push({
        id: "t" + Date.now(),
        titre: formCreer.titre.value,
        description: formCreer.description.value || "",
        assigne_ids: assignes,
        controleur_id: etat.moiId,
        statut: "a_faire",
        priorite: formCreer.priorite.value,
        ordre: Number(formCreer.ordre && formCreer.ordre.value) || 0,
        cree_le: new Date().toISOString(),
        sprint: formCreer.sprint ? String(formCreer.sprint.value || "").trim() : "",
        etiquettes: formCreer.etiquettes
          ? String(formCreer.etiquettes.value || "")
              .split(/[,;]/)
              .map((x) => x.trim())
              .filter(Boolean)
          : [],
        echeance: formCreer.echeance ? String(formCreer.echeance.value || "") : "",
        projet_id: filtres.projetId || "site",
        prerequis_ids: prerequis,
        type_ticket: formCreer.type_ticket ? String(formCreer.type_ticket.value || "tache") : "tache",
        parent_id: formCreer.parent_id ? String(formCreer.parent_id.value || "") : "",
        epique_id: formCreer.epique_id ? String(formCreer.epique_id.value || "") : "",
      });
      if (charge.taches[charge.taches.length - 1].parent_id) {
        charge.taches[charge.taches.length - 1].type_ticket = "sous_tache";
      }
      const creee = charge.taches[charge.taches.length - 1];
      await declencherCrochets("creation", creee);
      await declencherCrochets("assignation", creee);
      await noterEvenement(creee, "creation", "creation", "", creee.titre);
      await noterEvenement(creee, "assignation", "assignation", "", (creee.assigne_ids || assignes).join(", "));
      formCreer.reset();
      fermerCreation();
      await demarrerEspace();
      afficherMsg(msgTaches, "Tâche assignée dans l’aperçu local.", false);
      return;
    }
    try {
      await creerTacheDepuisFormulaire();
      formCreer.reset();
      fermerCreation();
      afficherMsg(msgTaches, "Tâche assignée.", false);
      await demarrerEspace();
    } catch (err) {
      erreurCreation(err.message);
      afficherMsg(msgTaches, err.message, true);
      await demarrerEspace();
    }
  });

  function remplirRolesMembre() {
    if (!champMembreRole || !champMembreType) return;
    const types = typesMembrePermis(etat.role);
    const voulu = champMembreType.value;
    champMembreType.textContent = "";
    types.forEach((item) => champMembreType.appendChild(new Option(item[1], item[0])));
    champMembreType.value = types.some((item) => item[0] === voulu) ? voulu : types[0][0];
    const type = champMembreType.value;
    const choix = type === "etudiant"
      ? [["lecteur", "Lecteur"], ["membre", "Membre"]]
      : type === "invite"
        ? [["lecteur", "Lecteur"]]
      : type === "travailleur"
        ? [["membre", "Membre"]]
        : [["plateforme", "Plateforme"], ["administration", "Administration"], ["contenu", "Contenu"], ["membre", "Membre"]].concat(peutAccorderDroitCreation(etat.role) ? [["admin", "Administrateur"]] : []);
    const actuel = champMembreRole.value;
    champMembreRole.textContent = "";
    choix.forEach((item) => {
      const opt = document.createElement("option");
      opt.value = item[0];
      opt.textContent = item[1];
      champMembreRole.appendChild(opt);
    });
    if (choix.some((item) => item[0] === actuel)) champMembreRole.value = actuel;
    const peutAccorder = peutAccorderDroitCreation(etat.role);
    // Ajouter des comptes dépend maintenant du titre (fondateur ou cofondateur), plus d'une case à cocher.
    if (blocMembreCreation) blocMembreCreation.hidden = true;
    const caseCreation = document.getElementById("membre-peut-creer");
    if (caseCreation) caseCreation.checked = false;
  }

  function preparerFormulaireMembre() {
    remplirRolesMembre();
    const aide = document.getElementById("membre-aide-cofondateur");
    if (aide) aide.hidden = etat.role !== "fondateur";
    rendreListeMembres();
  }

  function rendreListeMembres() {
    const liste = document.getElementById("membres-liste");
    if (!liste) return;
    liste.textContent = "";
    const vus = new Set();
    Object.values(etat.personnes).forEach((p) => {
      if (!p || !p.user_id || p.actif === false || vus.has(p.user_id) || !peutRetirerMembre(etat.role, etat.moi, p)) return;
      vus.add(p.user_id);
      const li = document.createElement("li");
      const nom = document.createElement("span");
      nom.textContent = nomComplet(p) + (p.cofondateur && etat.role === "fondateur" ? " · cofondateur" : "");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bouton bouton-contour-clair bouton-petit";
      b.textContent = "Retirer";
      b.setAttribute("aria-label", "Retirer " + nomComplet(p));
      b.addEventListener("click", () => retirerMembre(p, b));
      li.append(nom, b);
      liste.appendChild(li);
    });
    const bloc = document.getElementById("membres-bloc");
    if (bloc) bloc.hidden = !vus.size;
  }

  async function retirerMembre(personne, bouton) {
    if (!window.confirm("Retirer " + nomComplet(personne) + " de la page des tâches ? Ses tâches et son travail passé restent.")) return;
    bouton.disabled = true;
    try {
      const reponse = await sb.rpc("taches_retirer_membre", { p_user_id: personne.user_id });
      verifierRefusAcces(reponse);
      const { error } = reponse;
      if (error) throw new Error(error.message || "Cette personne n’a pas pu être retirée.");
      await demarrerEspace();
      afficherMsg(msgTaches, nomComplet(personne) + " n’a plus accès à la page des tâches.", false);
    } catch (err) {
      bouton.disabled = false;
      afficherMsg(msgTaches, err.message, true);
    }
  }

  // Le robot gardien répond 403 sans détail : le geste est bloqué et le fondateur est averti.
  function verifierRefusAcces(reponse) {
    if (reponse && reponse.status === 403) {
      throw new Error("Action bloquée : vous n’avez pas le droit de changer cet accès. Le fondateur a été averti.");
    }
  }

  async function appelerAjoutMembre(corps) {
    const { data: sess } = await sb.auth.getSession();
    const jeton = sess && sess.session && sess.session.access_token;
    if (!jeton) throw new Error("Session expirée. Reconnectez-vous.");
    const rep = await fetch(URL_FN_MEMBRES, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: cfg.supabaseCleAnon,
        Authorization: "Bearer " + jeton,
      },
      body: JSON.stringify(corps),
    });
    const d = await rep.json().catch(() => ({}));
    if (rep.status === 404) {
      const err = new Error("fonction-absente");
      err.code = "fonction-absente";
      throw err;
    }
    if (!rep.ok) throw new Error(d.erreur || "Le compte n’a pas pu être créé.");
    return d;
  }

  async function creerCompteConnexion(courriel, motDePasse, nom) {
    const invite = racine.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await invite.auth.signUp({
      email: courriel,
      password: motDePasse,
      options: { data: { nom: nom } },
    });
    if (error && !/already|existe|registered/i.test(String(error.message || ""))) {
      throw new Error(error.message);
    }
    return data && data.user ? data.user.id : null;
  }

  async function ajouterMembreParRpc(membre, userId) {
    const reponse = await sb.rpc("taches_ajouter_membre", {
      p_user_id: userId,
      p_courriel: membre.courriel,
      p_nom: membre.nom,
      p_initiale: membre.initiale,
      p_role: membre.role,
      p_peut_assigner: membre.peut_assigner,
      p_peut_creer_membres: membre.peut_creer_membres,
    });
    verifierRefusAcces(reponse);
    const { data, error } = reponse;
    if (error) throw new Error(error.message || "La fiche membre n’a pas pu être enregistrée.");
    // Le titre suit le type choisi : ajouter de nouveau une personne comme collaborateur lui retire le titre de cofondateur.
    if (etat.role === "fondateur") {
      const titre = await sb.rpc("taches_definir_cofondateur", { p_user_id: data, p_cofondateur: membre.type === "cofondateur" });
      verifierRefusAcces(titre);
      if (titre.error) throw new Error("Le compte est créé, mais le titre de cofondateur n’a pas pu être enregistré.");
    }
    return data;
  }

  async function creerMembreDepuisFormulaire() {
    if (!peutGererMembres(etat.role, etat.moi)) {
      throw new Error("Vous n’avez pas le droit de créer un compte.");
    }
    const caseAssigner = document.getElementById("membre-peut-assigner");
    const caseCreation = document.getElementById("membre-peut-creer");
    const champs = formMembre.elements;
    const pret = preparerNouveauMembre({
      type: champs.type && champs.type.value,
      courriel: champs.courriel && champs.courriel.value,
      nom: champs.nom && champs.nom.value,
      initiale: champs.initiale && champs.initiale.value,
      role: champs.role && champs.role.value,
      peut_assigner: !!(caseAssigner && caseAssigner.checked),
      peut_creer_membres: !!(caseCreation && caseCreation.checked),
    }, { role: etat.role, peut_creer_membres: !!(etat.moi && etat.moi.peut_creer_membres) });
    if (!pret.ok) throw new Error(pret.erreur);
    const membre = pret.membre;
    if (apercuLocal) {
      const charge = chargerApercuLocal();
      const id = "m" + Date.now();
      const personne = {
        id: id,
        user_id: id,
        nom: membre.nom,
        nom_affiche: membre.nom,
        initiale: membre.initiale,
        role: membre.role,
        peut_assigner: membre.peut_assigner,
        peut_creer_membres: membre.peut_creer_membres,
      };
      charge.personnes[id] = personne;
      return { mot_de_passe_temporaire: "apercu-local", membre: membre };
    }
    try {
      return await appelerAjoutMembre(membre);
    } catch (err) {
      const absente = err && (err.code === "fonction-absente" || /Failed to fetch|404|fonction-absente/i.test(String(err.message || "")));
      if (!absente) throw err;
    }
    const motDePasse = motDePasseTemporaireMembre();
    const userId = await creerCompteConnexion(membre.courriel, motDePasse, membre.nom);
    await ajouterMembreParRpc(membre, userId);
    return { mot_de_passe_temporaire: motDePasse, membre: membre, compte_existant: !userId };
  }

  champMembreType?.addEventListener("change", () => {
    const caseCreation = document.getElementById("membre-peut-creer");
    if (caseCreation) delete caseCreation.dataset.touche;
    remplirRolesMembre();
  });
  document.getElementById("membre-peut-creer")?.addEventListener("change", (e) => {
    e.target.dataset.touche = "1";
  });

  formMembre?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await creerMembreDepuisFormulaire();
      formMembre.reset();
      const caseCreation = document.getElementById("membre-peut-creer");
      if (caseCreation) delete caseCreation.dataset.touche;
      await demarrerEspace();
      const mdp = res.mot_de_passe_temporaire
        ? " Mot de passe temporaire, à copier maintenant : " + res.mot_de_passe_temporaire
        : " Le compte de connexion existait déjà.";
      afficherMsg(msgTaches, "Compte créé pour " + (res.membre && res.membre.courriel) + "." + mdp, false);
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  });

  btnDeconnexion?.addEventListener("click", async () => {
    if (apercuLocal) {
      montrerConnexion();
      return;
    }
    await sb.auth.signOut();
    montrerConnexion();
    afficherMsg(msgConnexion, "Vous êtes déconnecté.", false);
  });

  choixProjet?.addEventListener("change", () => {
    filtres.projetId = String(choixProjet.value || "");
    rendre();
  });

  formProjet?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await creerProjetDepuisFormulaire();
      if (champProjetNom) champProjetNom.value = "";
      await demarrerEspace();
      afficherMsg(msgTaches, "Projet créé.", false);
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
    }
  });

  btnActualiser?.addEventListener("click", () => demarrerEspace());

  champRecherche?.addEventListener("input", () => {
    filtres.recherche = champRecherche.value || "";
    rendre();
  });

  racine.addEventListener("hashchange", () => {
    const suivante = vueDepuisHash(racine.location.hash, vue);
    if (suivante) filtres.vueAffichee = suivante;
    rendre();
  });

  document.addEventListener("click", (e) => {
    if (e.target && e.target.closest && (e.target.closest("#taches-onglets") || e.target.closest(".taches-onglet-menu") || e.target.closest(".taches-ajout-nav"))) return;
    if (!menuOngletOuvert && !menuPlusOuvert && !menuAjoutOuvert) return;
    fermerMenusOnglets();
    construireBarreOnglets();
  });

  demarrerEspace().catch(montrerConnexion);
})(typeof window !== "undefined" ? window : globalThis);
