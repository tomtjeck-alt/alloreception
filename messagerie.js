// Messagerie interne des membres inscrits d'Allo Réception.
// Phase 1 : messages texte. Phase 2 : images, photos et fichiers. Phase 3 : appels vocaux et vidéo.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const cfg = window.ALLO_CONFIG || {};
  const blocConnexion = $("bloc-connexion");
  const blocMessagerie = $("bloc-messagerie");
  const zoneCompte = $("zone-compte");
  const btnDeconnexion = $("btn-deconnexion");
  const msgConnexion = $("message");
  const msgEtat = $("msg-etat");
  const formConnexion = $("form-connexion");
  const formNouvelle = $("form-nouvelle");
  const formEnvoi = $("form-envoi");
  const choixMembre = $("choix-membre");
  const cadre = $("cadre");
  const listeConversations = $("liste-conversations");
  const listeMessages = $("liste-messages");
  const titreFil = $("titre-fil");
  const champMessage = $("champ-message");
  const btnEnvoyer = $("btn-envoyer");
  const btnRetour = $("btn-retour");
  const btnPhoto = $("btn-photo");
  const btnImage = $("btn-image");
  const btnFichier = $("btn-fichier");
  const champPhoto = $("champ-photo");
  const champImage = $("champ-image");
  const champFichier = $("champ-fichier");
  const barreFichier = $("barre-fichier");
  const btnAppelAudio = $("btn-appel-audio");
  const btnAppelVideo = $("btn-appel-video");
  const zoneAppel = $("zone-appel");
  const appelTitre = $("appel-titre");
  const videoDistant = $("video-distant");
  const videoLocal = $("video-local");
  const btnAccepterAppel = $("btn-accepter-appel");
  const btnRefuserAppel = $("btn-refuser-appel");
  const btnRaccrocher = $("btn-raccrocher");
  const elNom = $("msg-nom");
  const elMeta = $("msg-meta");
  const RTC_CONFIG = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

  const TAILLE_MAX = 10 * 1024 * 1024;
  const TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "application/pdf": "pdf",
    "text/plain": "txt",
    "text/csv": "csv",
    "application/zip": "zip",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.ms-excel": "xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  };
  const CHAMPS_MESSAGE = "id, auteur_id, contenu, cree_le, lu, lu_le, fichier_chemin, fichier_nom, fichier_type, fichier_taille";

  if (!cfg.supabaseUrl || !cfg.supabaseCleAnon || !window.supabase) {
    afficher(msgConnexion, "La connexion au serveur est indisponible pour le moment.", true);
    return;
  }

  const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseCleAnon);

  let moi = null;
  let membres = [];
  let conversations = [];
  let nonLus = new Map();
  let conversationActive = null;
  let messages = [];
  let canal = null;
  let minuteur = null;
  let pieceJointe = null;
  let appel = null;
  let pc = null;
  let fluxLocal = null;
  let iceVus = new Set();
  let candidatsEnAttente = [];
  let iceLocaux = [];

  function estCourrielPro(mail) {
    return /^[a-z0-9._%+-]+@alloreception\.ca$/i.test(String(mail || "").trim());
  }

  function afficher(el, texte, estErreur) {
    if (!el) return;
    el.textContent = texte || "";
    el.className = "message " + (estErreur ? "message-erreur" : "message-info");
    el.hidden = !texte;
  }

  function creer(balise, classe, texte) {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
  }

  function nomDe(userId) {
    const m = membres.find((x) => x.user_id === userId);
    return m ? m.nom_affiche : "Dirigeant";
  }

  function autreMembre(conv) {
    if (!moi || !conv) return null;
    return conv.membre_min === moi.user_id ? conv.membre_max : conv.membre_min;
  }

  function heure(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("fr-CA", { dateStyle: "short", timeStyle: "short" });
  }

  function estImage(type) {
    return /^image\/(jpeg|png|webp|gif)$/i.test(String(type || ""));
  }

  function extensionDe(fichier) {
    if (fichier && TYPES[fichier.type]) return TYPES[fichier.type];
    const nom = String((fichier && fichier.name) || "").toLowerCase();
    const ext = nom.includes(".") ? nom.split(".").pop() : "";
    const parExt = {
      jpg: "jpg",
      jpeg: "jpg",
      png: "png",
      webp: "webp",
      gif: "gif",
      pdf: "pdf",
      txt: "txt",
      csv: "csv",
      zip: "zip",
      doc: "doc",
      docx: "docx",
      xls: "xls",
      xlsx: "xlsx",
    };
    return parExt[ext] || "";
  }

  function typeDe(fichier) {
    if (fichier && TYPES[fichier.type]) return fichier.type;
    const ext = extensionDe(fichier);
    const trouve = Object.keys(TYPES).find((t) => TYPES[t] === ext);
    return trouve || "";
  }

  function montrerConnexion() {
    arreterEcoute();
    pieceJointe = null;
    blocConnexion.hidden = false;
    blocMessagerie.hidden = true;
    btnDeconnexion.hidden = true;
    zoneCompte.classList.remove("ouverte");
  }

  function montrerMessagerie() {
    blocConnexion.hidden = true;
    blocMessagerie.hidden = false;
    btnDeconnexion.hidden = false;
    zoneCompte.classList.add("ouverte");
  }

  function erreurTables(err) {
    const texte = String((err && (err.message || err.code || err.hint)) || err || "");
    return /does not exist|schema cache|PGRST|404|messagerie_/i.test(texte);
  }

  async function verifierAcces(user) {
    if (!user || !estCourrielPro(user.email)) {
      throw new Error("Accès refusé : utilisez un identifiant @alloreception.ca.");
    }
    const authz = await sb.rpc("messagerie_est_autorise");
    if (authz.error) {
      if (erreurTables(authz.error)) {
        throw new Error("La messagerie n'est pas encore activée sur le serveur. Les tables doivent être créées dans la base au Canada.");
      }
      throw new Error(authz.error.message || "Impossible de vérifier l'accès.");
    }
    if (!authz.data) {
      throw new Error("Cet espace est réservé aux membres invités. Un compte non inscrit n'y a pas accès.");
    }
    const profil = await sb
      .from("messagerie_utilisateurs")
      .select("user_id, courriel, nom_affiche, actif")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profil.error) throw new Error(profil.error.message);
    if (!profil.data || !profil.data.actif) {
      throw new Error("Cet espace est réservé aux membres invités.");
    }
    return profil.data;
  }

  async function chargerMembres() {
    const rep = await sb
      .from("messagerie_utilisateurs")
      .select("user_id, nom_affiche, courriel")
      .eq("actif", true)
      .order("nom_affiche");
    if (rep.error) throw new Error(rep.error.message);
    membres = rep.data || [];
    choixMembre.textContent = "";
    const vide = creer("option", "", "Choisir un membre");
    vide.value = "";
    choixMembre.appendChild(vide);
    membres
      .filter((m) => m.user_id !== moi.user_id)
      .forEach((m) => {
        const opt = creer("option", "", m.nom_affiche);
        opt.value = m.user_id;
        choixMembre.appendChild(opt);
      });
  }

  async function chargerConversations() {
    const [rep, compte] = await Promise.all([
      sb
        .from("messagerie_conversations")
        .select("id, membre_min, membre_max, dernier_message_le, cree_le")
        .order("dernier_message_le", { ascending: false, nullsFirst: false }),
      sb.rpc("messagerie_non_lus"),
    ]);
    if (rep.error) throw new Error(rep.error.message);
    conversations = rep.data || [];
    nonLus = new Map();
    if (!compte.error) {
      (compte.data || []).forEach((l) => nonLus.set(l.conversation_id, Number(l.nb)));
    }
    rendreConversations();
  }

  function rendreConversations() {
    listeConversations.textContent = "";
    if (!conversations.length) {
      listeConversations.appendChild(creer("p", "messagerie-vide", "Aucune conversation pour le moment."));
      return;
    }
    conversations.forEach((conv) => {
      const btn = creer("button", "messagerie-item" + (conversationActive === conv.id ? " actif" : ""));
      btn.type = "button";
      const ligne = creer("span", "messagerie-ligne");
      ligne.appendChild(creer("strong", "", nomDe(autreMembre(conv))));
      const nb = nonLus.get(conv.id) || 0;
      if (nb) ligne.appendChild(creer("span", "pastille", String(nb)));
      btn.appendChild(ligne);
      btn.appendChild(
        creer("span", "detail", conv.dernier_message_le ? "Dernier message : " + heure(conv.dernier_message_le) : "Aucun message")
      );
      btn.addEventListener("click", function () {
        return ouvrirConversation(conv.id).catch(signaler);
      });
      listeConversations.appendChild(btn);
    });
  }

  async function chargerMessages() {
    if (!conversationActive) return;
    const rep = await sb
      .from("messagerie_messages")
      .select(CHAMPS_MESSAGE)
      .eq("conversation_id", conversationActive)
      .order("cree_le", { ascending: true });
    if (rep.error) throw new Error(rep.error.message);
    messages = rep.data || [];
    rendreMessages();
    await marquerLu();
  }

  async function telecharger(message) {
    const rep = await sb.storage.from("messagerie").download(message.fichier_chemin);
    if (rep.error) throw new Error("Le fichier n'a pas pu être téléchargé.");
    const url = URL.createObjectURL(rep.data);
    const lien = creer("a");
    lien.href = url;
    lien.download = message.fichier_nom || "fichier";
    if (document.body && document.body.appendChild) document.body.appendChild(lien);
    if (lien.click) lien.click();
    if (lien.remove) lien.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 60000);
  }

  function rendreMessages() {
    listeMessages.textContent = "";
    if (!messages.length) {
      listeMessages.appendChild(creer("p", "messagerie-vide", "Aucun message encore. Écrivez le premier."));
      return;
    }
    messages.forEach((m) => {
      const bulle = creer("div", "messagerie-bulle" + (m.auteur_id === moi.user_id ? " moi" : ""));
      if (m.fichier_chemin && estImage(m.fichier_type)) {
        const img = creer("img", "messagerie-image");
        img.alt = m.fichier_nom || "Image";
        bulle.appendChild(img);
        sb.storage
          .from("messagerie")
          .download(m.fichier_chemin)
          .then(function (rep) {
            if (!rep.error && rep.data) img.src = URL.createObjectURL(rep.data);
          })
          .catch(function () {});
      } else if (m.fichier_chemin) {
        const bouton = creer("button", "piece-jointe", "Fichier : " + (m.fichier_nom || "télécharger"));
        bouton.type = "button";
        bouton.addEventListener("click", function () {
          return telecharger(m).catch(signaler);
        });
        bulle.appendChild(bouton);
      }
      if (m.contenu) bulle.appendChild(creer("p", "", m.contenu));
      const statut = m.auteur_id === moi.user_id ? (m.lu ? " · Lu" : " · Non lu") : "";
      bulle.appendChild(creer("small", "", nomDe(m.auteur_id) + " · " + heure(m.cree_le) + statut));
      listeMessages.appendChild(bulle);
    });
    listeMessages.scrollTop = listeMessages.scrollHeight;
  }

  async function marquerLu() {
    if (!conversationActive) return;
    const rep = await sb.rpc("messagerie_marquer_lu", { p_conv: conversationActive });
    if (rep.error) return;
    nonLus.delete(conversationActive);
    rendreConversations();
  }

  async function ouvrirConversation(id) {
    conversationActive = id;
    cadre.classList.add("fil-ouvert");
    const conv = conversations.find((c) => c.id === id);
    titreFil.textContent = conv ? nomDe(autreMembre(conv)) : "Conversation";
    formEnvoi.hidden = false;
    if (btnAppelAudio) btnAppelAudio.hidden = false;
    if (btnAppelVideo) btnAppelVideo.hidden = false;
    rendreConversations();
    await chargerMessages();
  }

  function arreterEcoute() {
    if (canal) {
      sb.removeChannel(canal);
      canal = null;
    }
    if (minuteur) {
      clearInterval(minuteur);
      minuteur = null;
    }
  }

  function ecouterTempsReel() {
    arreterEcoute();
    if (!moi) return;
    canal = sb
      .channel("messagerie-texte")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messagerie_messages" },
        function (payload) {
          return recevoirTempsReel(payload && payload.new).catch(signaler);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messagerie_messages" },
        function () {
          if (conversationActive) return chargerMessages().catch(function () {});
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messagerie_appels" },
        function (payload) {
          return recevoirAppel(payload && payload.new).catch(signaler);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messagerie_appels" },
        function (payload) {
          return majAppel(payload && payload.new).catch(signaler);
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messagerie_appels_ice" },
        function (payload) {
          return recevoirIce(payload && payload.new).catch(function () {});
        }
      )
      .subscribe();
    minuteur = setInterval(function () {
      chargerConversations().catch(function () {});
      if (conversationActive) chargerMessages().catch(function () {});
    }, 10000);
  }

  async function recevoirTempsReel(message) {
    if (!message || !moi) return;
    await chargerConversations();
    if (message.conversation_id === conversationActive) {
      const deja = messages.some((m) => m.id === message.id);
      if (!deja) {
        messages.push(message);
        rendreMessages();
      }
      await marquerLu();
    }
  }

  function signaler(err) {
    afficher(msgEtat, (err && err.message) || "Une erreur est survenue.", true);
  }

  function montrerAppel(titre, options) {
    if (!zoneAppel) return;
    zoneAppel.hidden = false;
    if (appelTitre) appelTitre.textContent = titre;
    if (btnAccepterAppel) btnAccepterAppel.hidden = !options.accepter;
    if (btnRefuserAppel) btnRefuserAppel.hidden = !options.refuser;
    if (btnRaccrocher) btnRaccrocher.hidden = !options.raccrocher;
  }

  function cacherAppel() {
    if (zoneAppel) zoneAppel.hidden = true;
    if (btnAccepterAppel) btnAccepterAppel.hidden = true;
    if (btnRefuserAppel) btnRefuserAppel.hidden = true;
    if (btnRaccrocher) btnRaccrocher.hidden = true;
    if (videoLocal) videoLocal.srcObject = null;
    if (videoDistant) videoDistant.srcObject = null;
  }

  function arreterFlux() {
    if (fluxLocal && fluxLocal.getTracks) {
      fluxLocal.getTracks().forEach(function (piste) {
        if (piste.stop) piste.stop();
      });
    }
    fluxLocal = null;
    if (pc) {
      pc.close();
      pc = null;
    }
    candidatsEnAttente = [];
    iceLocaux = [];
    iceVus = new Set();
  }

  function envoyerIceLocaux() {
    if (!appel || !appel.id || !moi) return;
    const liste = iceLocaux.slice();
    iceLocaux = [];
    liste.forEach(function (candidat) {
      sb.from("messagerie_appels_ice").insert({
        appel_id: appel.id,
        auteur_id: moi.user_id,
        candidat: candidat,
      });
    });
  }

  async function obtenirMedia(type) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("Les appels ne sont pas disponibles sur cet appareil.");
    }
    return navigator.mediaDevices.getUserMedia({
      audio: true,
      video: type === "video",
    });
  }

  function creerConnexion() {
    const Connexion = window.RTCPeerConnection;
    if (!Connexion) throw new Error("Les appels ne sont pas disponibles sur cet appareil.");
    pc = new Connexion(RTC_CONFIG);
    pc.onicecandidate = function (ev) {
      if (!ev.candidate || !moi) return;
      const candidat = ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate;
      if (!appel || !appel.id) {
        iceLocaux.push(candidat);
        return;
      }
      sb.from("messagerie_appels_ice").insert({
        appel_id: appel.id,
        auteur_id: moi.user_id,
        candidat: candidat,
      });
    };
    pc.ontrack = function (ev) {
      if (videoDistant && ev.streams && ev.streams[0]) videoDistant.srcObject = ev.streams[0];
    };
    if (fluxLocal && fluxLocal.getTracks) {
      fluxLocal.getTracks().forEach(function (piste) {
        pc.addTrack(piste, fluxLocal);
      });
    }
    if (videoLocal) videoLocal.srcObject = fluxLocal;
    return pc;
  }

  async function ajouterCandidatsEnAttente() {
    if (!pc || !pc.remoteDescription) return;
    const liste = candidatsEnAttente.slice();
    candidatsEnAttente = [];
    for (const candidat of liste) {
      await pc.addIceCandidate(candidat);
    }
  }

  async function chargerIce(appelId) {
    const rep = await sb
      .from("messagerie_appels_ice")
      .select("id, appel_id, auteur_id, candidat")
      .eq("appel_id", appelId)
      .order("cree_le", { ascending: true });
    if (rep.error) return;
    for (const ligne of rep.data || []) {
      await recevoirIce(ligne);
    }
  }

  async function demarrerAppel(type) {
    if (!moi || !conversationActive) return;
    if (appel && appel.etat !== "termine" && appel.etat !== "refuse") {
      throw new Error("Un appel est déjà en cours.");
    }
    const conv = conversations.find((c) => c.id === conversationActive);
    const destinataire = autreMembre(conv);
    if (!destinataire) throw new Error("Choisissez une conversation pour appeler.");
    fluxLocal = await obtenirMedia(type);
    creerConnexion();
    const offre = await pc.createOffer();
    await pc.setLocalDescription(offre);
    const rep = await sb
      .from("messagerie_appels")
      .insert({
        conversation_id: conversationActive,
        appelant_id: moi.user_id,
        destinataire_id: destinataire,
        type: type,
        etat: "sonnerie",
        offre: { type: offre.type, sdp: offre.sdp },
      })
      .select("id, conversation_id, appelant_id, destinataire_id, type, etat, offre, reponse")
      .maybeSingle();
    if (rep.error) {
      arreterFlux();
      cacherAppel();
      throw new Error(rep.error.message || "L'appel n'a pas pu être lancé.");
    }
    appel = rep.data;
    envoyerIceLocaux();
    montrerAppel(type === "video" ? "Appel vidéo en cours…" : "Appel vocal en cours…", {
      accepter: false,
      refuser: false,
      raccrocher: true,
    });
  }

  async function recevoirAppel(ligne) {
    if (!ligne || !moi) return;
    if (ligne.destinataire_id !== moi.user_id) return;
    if (ligne.etat !== "sonnerie") return;
    if (appel && appel.id !== ligne.id && appel.etat !== "termine" && appel.etat !== "refuse") return;
    appel = ligne;
    if (ligne.conversation_id && ligne.conversation_id !== conversationActive) {
      await ouvrirConversation(ligne.conversation_id);
    }
    montrerAppel(
      (ligne.type === "video" ? "Appel vidéo" : "Appel vocal") + " de " + nomDe(ligne.appelant_id),
      { accepter: true, refuser: true, raccrocher: false }
    );
  }

  async function accepterAppel() {
    if (!appel || !moi || appel.destinataire_id !== moi.user_id) return;
    fluxLocal = await obtenirMedia(appel.type);
    creerConnexion();
    await pc.setRemoteDescription(appel.offre);
    await ajouterCandidatsEnAttente();
    const reponse = await pc.createAnswer();
    await pc.setLocalDescription(reponse);
    const rep = await sb
      .from("messagerie_appels")
      .update({
        etat: "accepte",
        reponse: { type: reponse.type, sdp: reponse.sdp },
      })
      .eq("id", appel.id)
      .select("id, conversation_id, appelant_id, destinataire_id, type, etat, offre, reponse")
      .maybeSingle();
    if (rep.error) throw new Error(rep.error.message || "L'appel n'a pas pu être accepté.");
    appel = rep.data || Object.assign({}, appel, { etat: "accepte", reponse: reponse });
    envoyerIceLocaux();
    montrerAppel(appel.type === "video" ? "Appel vidéo en cours" : "Appel vocal en cours", {
      accepter: false,
      refuser: false,
      raccrocher: true,
    });
    await chargerIce(appel.id);
  }

  async function majAppel(ligne) {
    if (!ligne || !appel || ligne.id !== appel.id) return;
    appel = Object.assign({}, appel, ligne);
    if (ligne.etat === "accepte" && moi && appel.appelant_id === moi.user_id && pc && ligne.reponse) {
      if (!pc.remoteDescription) {
        await pc.setRemoteDescription(ligne.reponse);
        await ajouterCandidatsEnAttente();
        await chargerIce(appel.id);
      }
      montrerAppel(appel.type === "video" ? "Appel vidéo en cours" : "Appel vocal en cours", {
        accepter: false,
        refuser: false,
        raccrocher: true,
      });
    }
    if (ligne.etat === "refuse" || ligne.etat === "termine") {
      arreterFlux();
      cacherAppel();
      appel = ligne;
    }
  }

  async function recevoirIce(ligne) {
    if (!ligne || !appel || ligne.appel_id !== appel.id || !moi) return;
    if (ligne.auteur_id === moi.user_id) return;
    if (iceVus.has(ligne.id)) return;
    iceVus.add(ligne.id);
    if (!pc || !pc.remoteDescription) {
      candidatsEnAttente.push(ligne.candidat);
      return;
    }
    await pc.addIceCandidate(ligne.candidat);
  }

  async function terminerAppel(etat) {
    if (!appel) {
      arreterFlux();
      cacherAppel();
      return;
    }
    const id = appel.id;
    appel = Object.assign({}, appel, { etat: etat, termine_le: new Date().toISOString() });
    arreterFlux();
    cacherAppel();
    await sb.from("messagerie_appels").update({ etat: etat, termine_le: appel.termine_le }).eq("id", id);
  }

  async function chargerAppelsEnAttente() {
    if (!moi) return;
    const rep = await sb
      .from("messagerie_appels")
      .select("id, conversation_id, appelant_id, destinataire_id, type, etat, offre, reponse")
      .eq("destinataire_id", moi.user_id)
      .eq("etat", "sonnerie");
    if (rep.error || !rep.data || !rep.data.length) return;
    await recevoirAppel(rep.data[0]);
  }

  function viderPieces() {
    pieceJointe = null;
    if (champPhoto) champPhoto.value = "";
    if (champImage) champImage.value = "";
    if (champFichier) champFichier.value = "";
    rendreBarreFichier();
  }

  function rendreBarreFichier() {
    if (!barreFichier) return;
    barreFichier.textContent = "";
    barreFichier.hidden = !pieceJointe;
    if (!pieceJointe) return;
    const genre = estImage(typeDe(pieceJointe)) ? "Image" : "Fichier";
    barreFichier.appendChild(creer("span", "", genre + " prêt : " + pieceJointe.name));
    const retirer = creer("button", "bouton bouton-contour-clair bouton-petit", "Retirer");
    retirer.type = "button";
    retirer.addEventListener("click", function () {
      viderPieces();
    });
    barreFichier.appendChild(retirer);
  }

  function choisirPiece(fichier) {
    if (!fichier) return;
    const type = typeDe(fichier);
    if (!type) {
      afficher(msgEtat, "Ce type de fichier n'est pas accepté.", true);
      viderPieces();
      return;
    }
    if (!fichier.size || fichier.size > TAILLE_MAX) {
      afficher(msgEtat, "Le fichier doit faire 10 Mo au maximum.", true);
      viderPieces();
      return;
    }
    pieceJointe = fichier;
    afficher(msgEtat, "", false);
    rendreBarreFichier();
  }

  async function entrer(user) {
    moi = await verifierAcces(user);
    montrerMessagerie();
    elNom.textContent = "Bonjour " + moi.nom_affiche;
    elMeta.textContent = moi.courriel + " · messages internes seulement";
    afficher(msgEtat, "", false);
    await chargerMembres();
    await chargerConversations();
    ecouterTempsReel();
    await chargerAppelsEnAttente();
  }

  async function demarrer() {
    const sess = await sb.auth.getSession();
    const user = sess.data && sess.data.session && sess.data.session.user;
    if (!user) {
      montrerConnexion();
      return;
    }
    try {
      await entrer(user);
    } catch (err) {
      await sb.auth.signOut();
      montrerConnexion();
      afficher(msgConnexion, err.message, true);
    }
  }

  formConnexion.addEventListener("submit", async function (e) {
    e.preventDefault();
    afficher(msgConnexion, "", false);
    const mail = String(formConnexion.courriel.value || "").trim().toLowerCase();
    const mdp = String(formConnexion.motdepasse.value || "");
    if (!estCourrielPro(mail)) {
      afficher(msgConnexion, "Seuls les identifiants professionnels @alloreception.ca sont acceptés.", true);
      return;
    }
    const rep = await sb.auth.signInWithPassword({ email: mail, password: mdp });
    if (rep.error) {
      afficher(msgConnexion, "Identifiant @alloreception.ca ou mot de passe incorrect.", true);
      return;
    }
    try {
      await entrer(rep.data.user);
    } catch (err) {
      await sb.auth.signOut();
      montrerConnexion();
      afficher(msgConnexion, err.message, true);
    }
  });

  formNouvelle.addEventListener("submit", async function (e) {
    e.preventDefault();
    const autre = choixMembre.value;
    if (!autre) return;
    afficher(msgEtat, "", false);
    const rep = await sb.rpc("messagerie_ouvrir_duo", { p_autre: autre });
    if (rep.error) {
      afficher(msgEtat, rep.error.message || "Impossible d'ouvrir la conversation.", true);
      return;
    }
    await chargerConversations();
    await ouvrirConversation(rep.data);
  });

  formEnvoi.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (!conversationActive || !moi) return;
    const contenu = String(champMessage.value || "").trim();
    const piece = pieceJointe;
    if (!contenu && !piece) return;
    afficher(msgEtat, "", false);
    btnEnvoyer.disabled = true;
    try {
      const ligne = {
        conversation_id: conversationActive,
        auteur_id: moi.user_id,
        contenu: contenu,
      };
      if (piece) {
        const type = typeDe(piece);
        const ext = extensionDe(piece);
        const chemin = conversationActive + "/" + crypto.randomUUID() + "." + ext;
        const envoi = await sb.storage.from("messagerie").upload(chemin, piece, { contentType: type });
        if (envoi.error) {
          throw new Error("La pièce jointe n'a pas pu être envoyée. Image, photo ou fichier, 10 Mo au maximum.");
        }
        ligne.fichier_chemin = chemin;
        ligne.fichier_nom = String(piece.name || "fichier").slice(0, 200);
        ligne.fichier_type = type;
        ligne.fichier_taille = piece.size;
      }
      const rep = await sb.from("messagerie_messages").insert(ligne).select(CHAMPS_MESSAGE).maybeSingle();
      if (rep.error) {
        afficher(msgEtat, rep.error.message || "Le message n'a pas pu être envoyé.", true);
        return;
      }
      champMessage.value = "";
      viderPieces();
      if (rep.data) {
        messages.push(rep.data);
        rendreMessages();
      } else {
        await chargerMessages();
      }
      await chargerConversations();
    } catch (err) {
      signaler(err);
    } finally {
      btnEnvoyer.disabled = false;
    }
  });

  function brancherChoix(bouton, champ) {
    if (!bouton || !champ) return;
    bouton.addEventListener("click", function () {
      champ.click();
    });
    champ.addEventListener("change", function () {
      const choisi = champ.files && champ.files[0];
      choisirPiece(choisi);
    });
  }

  brancherChoix(btnPhoto, champPhoto);
  brancherChoix(btnImage, champImage);
  brancherChoix(btnFichier, champFichier);

  if (btnAppelAudio) {
    btnAppelAudio.addEventListener("click", function () {
      return demarrerAppel("audio").catch(signaler);
    });
  }
  if (btnAppelVideo) {
    btnAppelVideo.addEventListener("click", function () {
      return demarrerAppel("video").catch(signaler);
    });
  }
  if (btnAccepterAppel) {
    btnAccepterAppel.addEventListener("click", function () {
      return accepterAppel().catch(signaler);
    });
  }
  if (btnRefuserAppel) {
    btnRefuserAppel.addEventListener("click", function () {
      return terminerAppel("refuse").catch(signaler);
    });
  }
  if (btnRaccrocher) {
    btnRaccrocher.addEventListener("click", function () {
      return terminerAppel("termine").catch(signaler);
    });
  }

  btnRetour.addEventListener("click", function () {
    cadre.classList.remove("fil-ouvert");
  });

  btnDeconnexion.addEventListener("click", async function () {
    if (appel && appel.etat !== "termine" && appel.etat !== "refuse") {
      await terminerAppel("termine").catch(function () {});
    }
    await sb.auth.signOut();
    moi = null;
    conversationActive = null;
    viderPieces();
    if (btnAppelAudio) btnAppelAudio.hidden = true;
    if (btnAppelVideo) btnAppelVideo.hidden = true;
    montrerConnexion();
    afficher(msgConnexion, "Vous êtes déconnecté.", false);
  });

  window.MessagerieInterne = {
    recevoirTempsReel: recevoirTempsReel,
    rendreMessages: rendreMessages,
    choisirPiece: choisirPiece,
    demarrerAppel: demarrerAppel,
    recevoirAppel: recevoirAppel,
    accepterAppel: accepterAppel,
    majAppel: majAppel,
    recevoirIce: recevoirIce,
    raccrocher: function () {
      return terminerAppel("termine");
    },
    etat: function () {
      return {
        moi: moi,
        messages: messages,
        conversationActive: conversationActive,
        pieceJointe: pieceJointe,
        appel: appel,
      };
    },
  };

  demarrer();
})();
