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
    return "a_faire";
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

  const api = {
    initialeDepuisNom,
    nomComplet,
    libelleAssigne,
    libelleAssignes,
    titreAvecAssignes,
    estApprouvee,
    statutNormalise,
    estMarqueeTerminee,
    prerequisOuverts,
    estBloquee,
    peutDemarrer,
    texteBlocage,
    trierParOrdre,
    normaliserAssignes,
    normaliserPrerequis,
    statutPourNouvellesTables,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  racine.TachesAllo = api;

  if (typeof document === "undefined") return;

  const cfg = racine.ALLO_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseCleAnon || !racine.supabase) return;

  const sb = racine.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon);
  const URL_FN = cfg.supabaseUrl.replace(/\/+$/, "") + "/functions/v1/collaborateurs";
  const vue = document.body.dataset.vue || "toutes";

  const blocConnexion = document.getElementById("bloc-connexion");
  const blocAttente = document.getElementById("bloc-attente"); // affiché tant qu'on ne sait pas si la personne est connectée
  const blocTaches = document.getElementById("bloc-taches");
  const formConnexion = document.getElementById("form-taches-connexion");
  const msgConnexion = document.getElementById("message");
  const msgTaches = document.getElementById("taches-message");
  const meta = document.getElementById("taches-meta");
  const btnDeconnexion = document.getElementById("btn-deconnexion");
  const btnActualiser = document.getElementById("btn-actualiser");
  const formCreer = document.getElementById("form-creer-tache");

  let etat = {
    admin: false,
    moiId: "",
    personnes: {},
    taches: [],
    tachesParId: {},
  };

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
      prerequis_ids: t.prerequis_ids || [],
    };
  }

  async function chargerDepuisNouvellesTables() {
    const membres = await sb.from("taches_membres").select("user_id, nom_affiche, initiale, role, peut_assigner, actif");
    if (membres.error) return null;
    const taches = await sb.from("taches").select("id, titre, description, statut, priorite, ordre, cree_le, terminee_le, approuvee_le, controleur_id");
    if (taches.error) return null;
    const assignes = await sb.from("taches_assignes").select("tache_id, user_id, ordre");
    const prereqs = await sb.from("taches_prerequis").select("tache_id, prerequis_id");
    const personnes = (membres.data || []).map((m) => ({
      id: m.user_id,
      user_id: m.user_id,
      nom: m.nom_affiche,
      nom_affiche: m.nom_affiche,
      initiale: m.initiale,
      role: m.role,
      peut_assigner: m.peut_assigner,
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
    const { data: sess } = await sb.auth.getSession();
    const uid = sess && sess.session && sess.session.user && sess.session.user.id;
    const moi = personnes.find((p) => p.user_id === uid);
    return {
      admin: !!(moi && (moi.role === "responsable" || moi.peut_assigner)),
      moiId: uid || "",
      personnes: indexerPersonnes(personnes),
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
        prerequis_ids: prereqParTache[t.id] || [],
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
      return {
        admin: false,
        moiId: personne.id,
        personnes: indexerPersonnes([personne]),
        taches,
        source: "espace-equipe-membre",
      };
    }
  }

  async function chargerDonnees() {
    const nouvelles = await chargerDepuisNouvellesTables();
    const charge =
      nouvelles && nouvelles.membres
        ? nouvelles
        : await chargerDepuisEspaceEquipe();
    etat.admin = !!charge.admin;
    etat.moiId = charge.moiId || "";
    etat.personnes = charge.personnes || {};
    etat.taches = trierParOrdre(charge.taches || []);
    etat.tachesParId = {};
    etat.taches.forEach((t) => {
      etat.tachesParId[t.id] = t;
    });
    etat.source = charge.source;
  }

  function jeSuisAssigne(tache) {
    const ids = tache.assigne_ids || [];
    return ids.indexOf(etat.moiId) !== -1 || tache.collaborateur_id === etat.moiId;
  }

  function tachesVisibles(liste) {
    if (etat.admin || vue === "toutes") return liste;
    return (liste || []).filter(jeSuisAssigne);
  }

  function creerCarte(tache) {
    const carte = document.createElement("article");
    carte.className = "tache-carte";
    const personnes = assignesDe(tache);
    const titre = document.createElement("p");
    titre.className = "tache-titre";

    (personnes.length ? personnes : [{ nom: "Sans nom" }]).slice(0, 2).forEach((p) => {
      const pastille = document.createElement("span");
      pastille.className = "tache-assigne";
      const ini = document.createElement("span");
      ini.className = "tache-initiale";
      ini.textContent = initialeDepuisNom(nomComplet(p));
      const nom = document.createElement("span");
      nom.className = "tache-nom";
      nom.textContent = nomComplet(p);
      pastille.appendChild(ini);
      pastille.appendChild(nom);
      titre.appendChild(pastille);
    });

    const sep = document.createElement("span");
    sep.className = "tache-sep";
    sep.textContent = " · ";
    titre.appendChild(sep);
    const texte = document.createElement("span");
    texte.textContent = tache.titre || "";
    titre.appendChild(texte);
    carte.appendChild(titre);

    if (tache.description) {
      const desc = document.createElement("p");
      desc.className = "tache-desc";
      desc.textContent = tache.description;
      carte.appendChild(desc);
    }

    const infos = document.createElement("p");
    infos.className = "tache-infos";
    const statut = statutNormalise(tache);
    const libStatut = {
      a_faire: "À faire",
      en_cours: "En cours",
      terminee: "Terminée",
      approuvee: "Approuvée",
    };
    const bloque = estBloquee(tache, etat.tachesParId);
    const dates = [];
    if (tache.terminee_le) dates.push("Fin : " + String(tache.terminee_le).slice(0, 10));
    if (tache.approuvee_le) dates.push("Approuvée : " + String(tache.approuvee_le).slice(0, 10));
    infos.textContent =
      (tache.ordre ? "Ordre " + tache.ordre + " · " : "") +
      (libStatut[statut] || statut) +
      (bloque ? " · Bloquée" : "") +
      (tache.priorite ? " · " + tache.priorite : "") +
      (dates.length ? " · " + dates.join(" · ") : "");
    carte.appendChild(infos);

    if (bloque) {
      const attente = document.createElement("p");
      attente.className = "tache-attente";
      attente.textContent = texteBlocage(tache, etat.tachesParId);
      carte.appendChild(attente);
    }

    const actions = document.createElement("div");
    actions.className = "tache-actions";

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

    if (etat.admin && statut === "terminee") {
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

    if (actions.childNodes.length) carte.appendChild(actions);
    return carte;
  }

  function remplirListe(id, taches, vide) {
    const zone = document.getElementById(id);
    if (!zone) return;
    zone.textContent = "";
    if (!taches.length) {
      const p = document.createElement("p");
      p.className = "taches-vide";
      p.textContent = vide;
      zone.appendChild(p);
      return;
    }
    taches.forEach((t) => zone.appendChild(creerCarte(t)));
  }

  function rendre() {
    const toutes = etat.taches;
    const visibles = tachesVisibles(toutes);
    if (vue === "toutes") {
      remplirListe("liste-a-faire", toutes.filter((t) => statutNormalise(t) === "a_faire"), "Aucune tâche à faire.");
      remplirListe("liste-en-cours", toutes.filter((t) => statutNormalise(t) === "en_cours"), "Aucune tâche en cours.");
      remplirListe("liste-toutes", toutes, "Aucune tâche pour le moment.");
    } else if (vue === "a-approuver") {
      remplirListe(
        "liste-a-approuver",
        visibles.filter((t) => statutNormalise(t) === "terminee"),
        "Aucune tâche en attente d’approbation."
      );
    } else {
      remplirListe(
        "liste-approuvees",
        visibles.filter((t) => statutNormalise(t) === "approuvee"),
        "Aucune tâche approuvée."
      );
    }

    if (meta) {
      const role = etat.admin ? "Administrateur" : "Membre";
      meta.textContent =
        role +
        " · " +
        toutes.length +
        " tâche(s) · vue partagée" +
        (etat.source === "espace-equipe-membre"
          ? " · le serveur n’a renvoyé que vos tâches pour ce compte"
          : "");
    }

    if (formCreer) {
      formCreer.hidden = !etat.admin || vue !== "toutes";
      const sel = document.getElementById("creer-assignee");
      const sel2 = document.getElementById("creer-assignee-2");
      const selPre = document.getElementById("creer-prerequis");
      if (sel && etat.admin) {
        sel.textContent = "";
        if (sel2) {
          sel2.textContent = "";
          const vide = document.createElement("option");
          vide.value = "";
          vide.textContent = "Aucune";
          sel2.appendChild(vide);
        }
        const vus = {};
        Object.keys(etat.personnes).forEach((id) => {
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
      if (selPre && etat.admin) {
        selPre.textContent = "";
        etat.taches.forEach((t) => {
          const o = document.createElement("option");
          o.value = t.id;
          o.textContent = (t.ordre ? t.ordre + ". " : "") + (t.titre || "Tâche");
          selPre.appendChild(o);
        });
      }
    }
  }

  async function enregistrerHistorique(tacheId, ancien, nouveau) {
    const { data: sess } = await sb.auth.getSession();
    const uid = sess && sess.session && sess.session.user && sess.session.user.id;
    await sb.from("taches_historique").insert({
      tache_id: tacheId,
      ancien_statut: ancien || null,
      nouveau_statut: nouveau,
      auteur_id: uid || null,
    });
  }

  async function changerStatut(tache, statut) {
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
        await enregistrerHistorique(tache.id, tache.statut, nouveau);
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
    try {
      if (etat.source === "nouvelles-tables") {
        const { data: sess } = await sb.auth.getSession();
        const uid = sess && sess.session && sess.session.user && sess.session.user.id;
        const maj = await sb
          .from("taches")
          .update({
            statut: "approuvee",
            approuvee_par: uid || null,
            approuvee_le: new Date().toISOString(),
          })
          .eq("id", tache.id);
        if (maj.error) throw new Error(maj.error.message);
        await enregistrerHistorique(tache.id, tache.statut, "approuvee");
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

    if (etat.source === "nouvelles-tables") {
      const { data: sess } = await sb.auth.getSession();
      const uid = sess && sess.session && sess.session.user && sess.session.user.id;
      const insertion = await sb
        .from("taches")
        .insert({
          titre: formCreer.titre.value,
          description: formCreer.description.value || "",
          priorite: formCreer.priorite.value,
          ordre: ordre,
          statut: "a_faire",
          cree_par: uid || null,
        })
        .select("id")
        .single();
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
    try {
      await creerTacheDepuisFormulaire();
      formCreer.reset();
      afficherMsg(msgTaches, "Tâche assignée.", false);
      await demarrerEspace();
    } catch (err) {
      afficherMsg(msgTaches, err.message, true);
      await demarrerEspace();
    }
  });

  btnDeconnexion?.addEventListener("click", async () => {
    await sb.auth.signOut();
    montrerConnexion();
    afficherMsg(msgConnexion, "Vous êtes déconnecté.", false);
  });

  btnActualiser?.addEventListener("click", () => demarrerEspace());

  demarrerEspace().catch(montrerConnexion);
})(typeof window !== "undefined" ? window : globalThis);
