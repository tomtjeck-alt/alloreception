// Messagerie interne des travailleurs invités d'Allo Réception.
// Conserve les fonctions déjà en ligne (vocaux, réactions, modification, canaux, notifications)
// et les ajouts de cette session (photo, image, fichier, appels signalés dans la base).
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
  const formInviter = $("form-inviter");
  const formEnvoi = $("form-envoi");
  const choixMembre = $("choix-membre");
  const cadre = $("cadre");
  const listeCanaux = $("liste-canaux");
  const listeConversations = $("liste-conversations");
  const listeMessages = $("liste-messages");
  const titreFil = $("titre-fil");
  const statutFil = $("statut-fil");
  const frappeEl = $("frappe");
  const champMessage = $("champ-message");
  const btnEnvoyer = $("btn-envoyer");
  const btnRetour = $("btn-retour");
  const btnPhoto = $("btn-photo");
  const btnImage = $("btn-image");
  const btnFichier = $("btn-fichier");
  const btnVocal = $("btn-vocal");
  const btnNotif = $("btn-notif");
  const champPhoto = $("champ-photo");
  const champImage = $("champ-image");
  const champFichier = $("champ-fichier");
  const barreFichier = $("barre-fichier");
  const barreEdition = $("barre-edition");
  const barreReponse = $("barre-reponse");
  const btnAppelAudio = $("btn-appel-audio");
  const btnAppelVideo = $("btn-appel-video");
  const zoneAppel = $("zone-appel");
  const appelTitre = $("appel-titre");
  const appelStatut = $("appel-statut");
  const videoDistant = $("video-distant") || $("video-distante");
  const videoLocal = $("video-local") || $("video-locale");
  const videoDistante = $("video-distante");
  const videoLocale = $("video-locale");
  const audioDistant = $("audio-distant");
  const btnAccepterAppel = $("btn-accepter-appel") || $("btn-appel-accepter");
  const btnRefuserAppel = $("btn-refuser-appel") || $("btn-appel-refuser");
  const btnRaccrocher = $("btn-raccrocher") || $("btn-appel-raccrocher");
  const btnAppelAccepter = $("btn-appel-accepter");
  const btnAppelRefuser = $("btn-appel-refuser");
  const btnAppelRaccrocher = $("btn-appel-raccrocher");
  const btnAppelMicro = $("btn-appel-micro");
  const btnAppelCamera = $("btn-appel-camera");
  const elNom = $("msg-nom");
  const elMeta = $("msg-meta");
  const RTC_CONFIG = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun.cloudflare.com:3478" },
    ],
  };
  const EMOJIS = ["👍", "✅", "❤️"];
  const ORDRE_CANAUX = ["Général", "Ventes", "Technique", "Étudiants"];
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
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
  };
  const EXT_AUDIO = /\.(webm|ogg|m4a|mp3|wav)$/i;
  const CHAMPS_MESSAGE =
    "id, auteur_id, contenu, cree_le, lu, lu_le, modifie_le, repond_a, fichier_chemin, fichier_nom, fichier_type, fichier_taille";
  const CHAMPS_MESSAGE_BASE = "id, auteur_id, contenu, cree_le, modifie_le, repond_a, fichier_chemin, fichier_nom";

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
  let reactions = [];
  let canal = null;
  let canalPresence = null;
  let minuteur = null;
  let pieceJointe = null;
  let reponseA = null;
  let editionDe = null;
  let appel = null;
  let pc = null;
  let fluxLocal = null;
  let iceVus = new Set();
  let candidatsEnAttente = [];
  let iceLocaux = [];
  let enregistreur = null;
  let fluxVocal = null;
  let morceauxVocaux = [];
  let timerVocal = null;
  let debutVocal = 0;
  let timerSonnerie = null;
  let audioCtx = null;
  let enLigne = new Set();
  const cacheAudio = new Map();
  const brouillons = new Map();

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

  function bouton(classe, texte, action) {
    const b = creer("button", classe, texte);
    b.type = "button";
    b.addEventListener("click", action);
    return b;
  }

  function nomDe(userId) {
    const m = membres.find((x) => x.user_id === userId);
    return m ? m.nom_affiche : "Membre";
  }

  function autreMembre(conv) {
    if (!moi || !conv || conv.type === "canal") return null;
    return conv.membre_min === moi.user_id ? conv.membre_max : conv.membre_min;
  }

  function titreDe(conv) {
    if (!conv) return "Conversation";
    return conv.type === "canal" ? "# " + conv.nom : nomDe(autreMembre(conv));
  }

  function heure(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("fr-CA", { dateStyle: "short", timeStyle: "short" });
  }

  function estImage(type, nom) {
    if (/^image\/(jpeg|png|webp|gif)$/i.test(String(type || ""))) return true;
    return /\.(jpe?g|png|webp|gif)$/i.test(String(nom || ""));
  }

  function extensionDe(fichier) {
    if (fichier && TYPES[fichier.type]) return TYPES[fichier.type];
    const nom = String((fichier && fichier.name) || "").toLowerCase();
    const ext = nom.includes(".") ? nom.split(".").pop() : "";
    const parExt = {
      jpg: "jpg", jpeg: "jpg", png: "png", webp: "webp", gif: "gif",
      pdf: "pdf", txt: "txt", csv: "csv", zip: "zip", doc: "doc", docx: "docx",
      xls: "xls", xlsx: "xlsx", webm: "webm", ogg: "ogg", m4a: "m4a", mp3: "mp3", wav: "wav",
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
    reponseA = null;
    editionDe = null;
    arreterEnregistrementVocal(true);
    if (appel && appel.etat !== "termine" && appel.etat !== "refuse") {
      terminerAppel("termine").catch(function () {});
    }
    blocConnexion.hidden = false;
    blocMessagerie.hidden = true;
    btnDeconnexion.hidden = true;
    if (zoneCompte) zoneCompte.classList.remove("ouverte");
  }

  function montrerMessagerie() {
    blocConnexion.hidden = true;
    blocMessagerie.hidden = false;
    btnDeconnexion.hidden = false;
    if (zoneCompte) zoneCompte.classList.add("ouverte");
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
      throw new Error("Cet espace est réservé aux travailleurs invités. Un compte non inscrit n'y a pas accès.");
    }
    const profil = await sb
      .from("messagerie_utilisateurs")
      .select("user_id, courriel, nom_affiche, actif, role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (profil.error) throw new Error(profil.error.message);
    if (!profil.data || !profil.data.actif) {
      throw new Error("Cet espace est réservé aux travailleurs invités.");
    }
    return profil.data;
  }

  async function chargerMembres() {
    const rep = await sb
      .from("messagerie_utilisateurs")
      .select("user_id, nom_affiche, courriel, actif, role")
      .order("nom_affiche");
    if (rep.error) throw new Error(rep.error.message);
    membres = (rep.data || []).filter((m) => m.actif !== false);
    choixMembre.textContent = "";
    const vide = creer("option", "", "Choisir un travailleur");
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
    let rep = await sb
      .from("messagerie_conversations")
      .select("id, type, nom, membre_min, membre_max, dernier_message_le, cree_le")
      .order("dernier_message_le", { ascending: false, nullsFirst: false });
    if (rep.error) {
      rep = await sb
        .from("messagerie_conversations")
        .select("id, membre_min, membre_max, dernier_message_le, cree_le")
        .order("dernier_message_le", { ascending: false, nullsFirst: false });
    }
    const compte = await sb.rpc("messagerie_non_lus");
    if (rep.error) throw new Error(rep.error.message);
    conversations = rep.data || [];
    nonLus = new Map();
    if (!compte.error) {
      (compte.data || []).forEach((l) => nonLus.set(l.conversation_id, Number(l.nb)));
    }
    rendreConversations();
  }

  function itemConversation(conv) {
    const btn = creer("button", "messagerie-item" + (conversationActive === conv.id ? " actif" : ""));
    btn.type = "button";
    const ligne = creer("span", "messagerie-ligne");
    const autre = autreMembre(conv);
    if (autre) {
      const point = creer("span", "point" + (enLigne.has(autre) ? " en-ligne" : ""));
      point.title = enLigne.has(autre) ? "En ligne" : "Hors ligne";
      ligne.appendChild(point);
    }
    ligne.appendChild(creer("strong", "", titreDe(conv)));
    const nb = nonLus.get(conv.id) || 0;
    if (nb) ligne.appendChild(creer("span", "pastille", String(nb)));
    btn.appendChild(ligne);
    btn.appendChild(
      creer("span", "detail", conv.dernier_message_le ? "Dernier message : " + heure(conv.dernier_message_le) : "Aucun message")
    );
    btn.addEventListener("click", function () {
      return ouvrirConversation(conv.id).catch(signaler);
    });
    return btn;
  }

  function rendreConversations() {
    if (listeCanaux) listeCanaux.textContent = "";
    listeConversations.textContent = "";
    const canaux = conversations.filter((c) => c.type === "canal");
    canaux
      .sort((a, b) => ORDRE_CANAUX.indexOf(a.nom) - ORDRE_CANAUX.indexOf(b.nom))
      .forEach((c) => {
        if (listeCanaux) listeCanaux.appendChild(itemConversation(c));
      });
    const duos = conversations.filter((c) => c.type !== "canal");
    if (!duos.length) {
      listeConversations.appendChild(creer("p", "messagerie-vide", "Aucune conversation pour le moment."));
    }
    duos.forEach((c) => listeConversations.appendChild(itemConversation(c)));
    rendreStatut();
  }

  function rendreStatut() {
    if (!statutFil) return;
    const conv = conversations.find((c) => c.id === conversationActive);
    if (!conv) statutFil.textContent = "";
    else if (conv.type === "canal") statutFil.textContent = enLigne.size + " en ligne";
    else statutFil.textContent = enLigne.has(autreMembre(conv)) ? "En ligne" : "Hors ligne";
  }

  async function chargerMessages() {
    if (!conversationActive) return;
    let rep = await sb
      .from("messagerie_messages")
      .select(CHAMPS_MESSAGE)
      .eq("conversation_id", conversationActive)
      .order("cree_le", { ascending: true });
    if (rep.error) {
      rep = await sb
        .from("messagerie_messages")
        .select(CHAMPS_MESSAGE_BASE)
        .eq("conversation_id", conversationActive)
        .order("cree_le", { ascending: true });
    }
    if (rep.error) throw new Error(rep.error.message);
    messages = rep.data || [];
    const reac = await sb.from("messagerie_reactions").select("message_id, user_id, emoji").eq("conversation_id", conversationActive);
    reactions = reac.error ? [] : reac.data || [];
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

  function extrait(m) {
    const texte = m.contenu || (m.fichier_nom ? "Fichier : " + m.fichier_nom : "");
    return texte.length > 90 ? texte.slice(0, 90) + "…" : texte;
  }

  function rendreMessages() {
    listeMessages.textContent = "";
    if (!messages.length) {
      listeMessages.appendChild(creer("p", "messagerie-vide", "Aucun message encore. Écrivez le premier."));
      return;
    }
    messages.forEach((m) => {
      const bulle = creer("div", "messagerie-bulle" + (m.auteur_id === moi.user_id ? " moi" : ""));
      if (m.repond_a) {
        const cite = messages.find((x) => x.id === m.repond_a);
        bulle.appendChild(
          creer("blockquote", "citation", cite ? nomDe(cite.auteur_id) + " : " + extrait(cite) : "Réponse à un message plus ancien")
        );
      }
      if (m.fichier_chemin && (EXT_AUDIO.test(m.fichier_nom || m.fichier_chemin) || /^audio\//i.test(m.fichier_type || ""))) {
        const lecteur = creer("audio", "vocal-lecteur");
        lecteur.controls = true;
        if (cacheAudio.has(m.fichier_chemin)) {
          lecteur.src = cacheAudio.get(m.fichier_chemin);
        } else {
          const btnEcouter = bouton("piece-jointe", "Écouter le message vocal", function () {
            return sb.storage
              .from("messagerie")
              .download(m.fichier_chemin)
              .then(function (rep) {
                if (rep.error) throw new Error("Impossible de charger le message vocal.");
                const url = URL.createObjectURL(rep.data);
                cacheAudio.set(m.fichier_chemin, url);
                lecteur.src = url;
                if (btnEcouter.remove) btnEcouter.remove();
              })
              .catch(signaler);
          });
          bulle.appendChild(btnEcouter);
        }
        bulle.appendChild(lecteur);
      } else if (m.fichier_chemin && estImage(m.fichier_type, m.fichier_nom)) {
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
        const piece = creer("button", "piece-jointe", "Fichier : " + (m.fichier_nom || "télécharger"));
        piece.type = "button";
        piece.addEventListener("click", function () {
          return telecharger(m).catch(signaler);
        });
        bulle.appendChild(piece);
      }
      if (m.contenu) bulle.appendChild(creer("p", "", m.contenu));
      const statut = m.auteur_id === moi.user_id ? (m.lu ? " · Lu" : " · Non lu") : "";
      bulle.appendChild(creer("small", "", nomDe(m.auteur_id) + " · " + heure(m.cree_le) + (m.modifie_le ? " · modifié" : "") + statut));

      const actions = creer("div", "actions");
      EMOJIS.forEach((emoji) => {
        const qui = reactions.filter((r) => r.message_id === m.id && r.emoji === emoji);
        const mienne = qui.some((r) => r.user_id === moi.user_id);
        const b = bouton("reaction" + (qui.length ? " utilisee" : "") + (mienne ? " mienne" : ""), emoji + (qui.length ? " " + qui.length : ""), function () {
          return basculerReaction(m, emoji, mienne).catch(signaler);
        });
        actions.appendChild(b);
      });
      actions.appendChild(
        bouton("reaction repondre", "Répondre", function () {
          editionDe = null;
          reponseA = m;
          rendreBarres();
        })
      );
      if (m.contenu) {
        actions.appendChild(
          bouton("reaction", "Copier", function () {
            if (!navigator.clipboard || !navigator.clipboard.writeText) {
              signaler(new Error("Copie impossible sur ce navigateur."));
              return;
            }
            return navigator.clipboard.writeText(m.contenu).catch(function () {
              signaler(new Error("Copie impossible sur ce navigateur."));
            });
          })
        );
        if (m.auteur_id === moi.user_id) {
          actions.appendChild(
            bouton("reaction", "Modifier", function () {
              reponseA = null;
              editionDe = m;
              champMessage.value = m.contenu;
              rendreBarres();
            })
          );
        }
      }
      bulle.appendChild(actions);
      listeMessages.appendChild(bulle);
    });
    listeMessages.scrollTop = listeMessages.scrollHeight;
  }

  async function basculerReaction(m, emoji, mienne) {
    const table = sb.from("messagerie_reactions");
    const rep = mienne
      ? await (table.delete().match
          ? table.delete().match({ message_id: m.id, user_id: moi.user_id, emoji: emoji })
          : table.delete().eq("message_id", m.id).eq("user_id", moi.user_id).eq("emoji", emoji))
      : await table.insert({ message_id: m.id, user_id: moi.user_id, conversation_id: conversationActive, emoji: emoji });
    if (rep && rep.error) throw new Error("La réaction n'a pas pu être enregistrée.");
    await chargerMessages();
  }

  async function marquerLu() {
    if (!conversationActive) return;
    const rep = await sb.rpc("messagerie_marquer_lu", { p_conv: conversationActive });
    if (rep.error) return;
    nonLus.delete(conversationActive);
    rendreConversations();
  }

  function rendreBarres() {
    if (barreEdition) {
      barreEdition.textContent = "";
      barreEdition.hidden = !editionDe;
      if (editionDe) {
        barreEdition.appendChild(creer("span", "", "Modification du message : " + extrait(editionDe)));
        barreEdition.appendChild(
          bouton("fermer", "Annuler", function () {
            editionDe = null;
            champMessage.value = "";
            rendreBarres();
          })
        );
      }
      if (btnEnvoyer) btnEnvoyer.textContent = editionDe ? "Enregistrer" : "Envoyer";
    }
    if (barreReponse) {
      barreReponse.textContent = "";
      barreReponse.hidden = !reponseA;
      if (reponseA) {
        barreReponse.appendChild(creer("span", "", "Réponse à " + nomDe(reponseA.auteur_id) + " : " + extrait(reponseA)));
        barreReponse.appendChild(
          bouton("fermer", "Annuler", function () {
            reponseA = null;
            rendreBarres();
          })
        );
      }
    }
    rendreBarreFichier();
  }

  async function ouvrirConversation(id) {
    if (conversationActive && conversationActive !== id) {
      brouillons.set(conversationActive, { texte: champMessage.value, piece: pieceJointe, reponseA: reponseA });
    }
    conversationActive = id;
    cadre.classList.add("fil-ouvert");
    const conv = conversations.find((c) => c.id === id);
    titreFil.textContent = titreDe(conv);
    formEnvoi.hidden = false;
    if (btnAppelAudio) btnAppelAudio.hidden = false;
    if (btnAppelVideo) btnAppelVideo.hidden = false;
    const brouillon = brouillons.get(id) || {};
    champMessage.value = brouillon.texte || "";
    pieceJointe = brouillon.piece || null;
    reponseA = brouillon.reponseA || null;
    editionDe = null;
    rendreBarres();
    if (frappeEl) frappeEl.textContent = "";
    rendreConversations();
    await chargerMessages();
  }

  function arreterEcoute() {
    if (canal) {
      sb.removeChannel(canal);
      canal = null;
    }
    if (canalPresence) {
      sb.removeChannel(canalPresence);
      canalPresence = null;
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
    if (sb.channel) {
      canalPresence = sb.channel("messagerie:presence", { config: { private: true, presence: { key: moi.user_id } } });
      if (canalPresence && canalPresence.on) {
        canalPresence
          .on("presence", { event: "sync" }, function () {
            if (canalPresence.presenceState) {
              enLigne = new Set(Object.keys(canalPresence.presenceState()));
              rendreConversations();
            }
          })
          .subscribe(function (etat) {
            if (etat === "SUBSCRIBED" && canalPresence.track) canalPresence.track({});
          });
      }
    }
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
    } else if (message.auteur_id !== moi.user_id) {
      notifier(message);
    }
  }

  function signaler(err) {
    afficher(msgEtat, (err && err.message) || "Une erreur est survenue.", true);
  }

  function majBoutonNotif() {
    if (!btnNotif) return;
    const dispo = typeof Notification !== "undefined";
    btnNotif.hidden = !dispo || Notification.permission === "granted";
    btnNotif.disabled = dispo && Notification.permission === "denied";
    btnNotif.textContent = btnNotif.disabled ? "Notifications bloquées par le navigateur" : "Activer les notifications";
  }

  function preparerSon() {
    const Contexte = window.AudioContext || window.webkitAudioContext;
    if (!Contexte) return;
    if (!audioCtx) audioCtx = new Contexte();
    if (audioCtx.state === "suspended" && audioCtx.resume) audioCtx.resume().catch(function () {});
  }

  function notifier(m) {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    try {
      const n = new Notification("Nouveau message de " + nomDe(m.auteur_id), {
        body: "Messagerie interne",
        icon: "apple-touch-icon.png",
        tag: m.conversation_id,
      });
      n.onclick = function () {
        if (window.focus) window.focus();
        ouvrirConversation(m.conversation_id).catch(signaler);
        n.close();
      };
    } catch (e) {}
  }

  function montrerAppel(titre, options) {
    if (!zoneAppel) return;
    zoneAppel.hidden = false;
    if (appelTitre) appelTitre.textContent = titre;
    if (appelStatut) appelStatut.textContent = titre;
    const accepter = !!(options && options.accepter);
    const refuser = !!(options && options.refuser);
    const raccrocher = !!(options && options.raccrocher);
    if (btnAccepterAppel) btnAccepterAppel.hidden = !accepter;
    if (btnAppelAccepter) btnAppelAccepter.hidden = !accepter;
    if (btnRefuserAppel) btnRefuserAppel.hidden = !refuser;
    if (btnAppelRefuser) btnAppelRefuser.hidden = !refuser;
    if (btnRaccrocher) btnRaccrocher.hidden = !raccrocher;
    if (btnAppelRaccrocher) btnAppelRaccrocher.hidden = !raccrocher;
    if (btnAppelMicro) btnAppelMicro.hidden = !raccrocher;
    if (btnAppelCamera) btnAppelCamera.hidden = !raccrocher || !(appel && appel.type === "video");
  }

  function cacherAppel() {
    arreterSonnerie();
    if (zoneAppel) zoneAppel.hidden = true;
    if (btnAccepterAppel) btnAccepterAppel.hidden = true;
    if (btnAppelAccepter) btnAppelAccepter.hidden = true;
    if (btnRefuserAppel) btnRefuserAppel.hidden = true;
    if (btnAppelRefuser) btnAppelRefuser.hidden = true;
    if (btnRaccrocher) btnRaccrocher.hidden = true;
    if (btnAppelRaccrocher) btnAppelRaccrocher.hidden = true;
    if (btnAppelMicro) btnAppelMicro.hidden = true;
    if (btnAppelCamera) btnAppelCamera.hidden = true;
    if (videoLocal) videoLocal.srcObject = null;
    if (videoDistant) videoDistant.srcObject = null;
    if (videoLocale) videoLocale.srcObject = null;
    if (videoDistante) videoDistante.srcObject = null;
    if (audioDistant) audioDistant.srcObject = null;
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

  function brancherFluxDistant(flux) {
    if (videoDistant) videoDistant.srcObject = flux;
    if (videoDistante) videoDistante.srcObject = flux;
    if (audioDistant) audioDistant.srcObject = flux;
  }

  async function recupererIceServers() {
    if (!sb.functions || !sb.functions.invoke) return RTC_CONFIG.iceServers;
    try {
      const rep = await sb.functions.invoke("messagerie-turn?forceFunctionRegion=ca-central-1", { body: {} });
      if (rep && rep.data && Array.isArray(rep.data.iceServers) && rep.data.iceServers.length) {
        return rep.data.iceServers;
      }
    } catch (_) {}
    return RTC_CONFIG.iceServers;
  }

  function creerConnexion(iceServers) {
    const Connexion = window.RTCPeerConnection;
    if (!Connexion) throw new Error("Les appels ne sont pas disponibles sur cet appareil.");
    pc = new Connexion({ iceServers: iceServers || RTC_CONFIG.iceServers });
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
      if (ev.streams && ev.streams[0]) brancherFluxDistant(ev.streams[0]);
    };
    if (fluxLocal && fluxLocal.getTracks) {
      fluxLocal.getTracks().forEach(function (piste) {
        pc.addTrack(piste, fluxLocal);
      });
    }
    if (videoLocal) videoLocal.srcObject = fluxLocal;
    if (videoLocale) videoLocale.srcObject = fluxLocal;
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

  function bipSonnerie(entrante) {
    preparerSon();
    if (!audioCtx || audioCtx.state !== "running") return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = entrante ? 880 : 440;
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(t + 0.3);
  }

  function demarrerSonnerie(entrante) {
    arreterSonnerie();
    bipSonnerie(entrante);
    timerSonnerie = setInterval(function () {
      bipSonnerie(entrante);
    }, entrante ? 2200 : 2800);
    if (zoneAppel) zoneAppel.classList.add("sonnerie");
  }

  function arreterSonnerie() {
    if (timerSonnerie) clearInterval(timerSonnerie);
    timerSonnerie = null;
    if (zoneAppel) zoneAppel.classList.remove("sonnerie");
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
    creerConnexion(await recupererIceServers());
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
    demarrerSonnerie(false);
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
    demarrerSonnerie(true);
  }

  async function accepterAppel() {
    if (!appel || !moi || appel.destinataire_id !== moi.user_id) return;
    fluxLocal = await obtenirMedia(appel.type);
    creerConnexion(await recupererIceServers());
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
    const genre = estImage(typeDe(pieceJointe), pieceJointe.name) ? "Image" : "Fichier";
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

  function libererMicroVocal() {
    if (fluxVocal && fluxVocal.getTracks) {
      fluxVocal.getTracks().forEach(function (t) {
        if (t.stop) t.stop();
      });
    }
    fluxVocal = null;
  }

  function arreterEnregistrementVocal(annuler) {
    if (timerVocal) clearInterval(timerVocal);
    timerVocal = null;
    const rec = enregistreur;
    enregistreur = null;
    if (btnVocal) {
      btnVocal.classList.remove("enregistrement");
      btnVocal.textContent = "🎙️";
      btnVocal.title = "Enregistrer un message vocal";
    }
    if (rec && rec.state !== "inactive") {
      if (annuler) rec.onstop = null;
      try {
        rec.stop();
      } catch (e) {}
    }
    if (annuler) libererMicroVocal();
  }

  async function basculerVocal() {
    if (!conversationActive || !moi) return;
    if (enregistreur && enregistreur.state === "recording") {
      arreterEnregistrementVocal(false);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      signaler(new Error("L'enregistrement vocal n'est pas pris en charge par ce navigateur."));
      return;
    }
    try {
      afficher(msgEtat, "", false);
      fluxVocal = await navigator.mediaDevices.getUserMedia({ audio: true });
      const candidats = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"];
      const mimeChoisi = candidats.find(function (m) {
        return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m);
      }) || "";
      morceauxVocaux = [];
      enregistreur = mimeChoisi ? new MediaRecorder(fluxVocal, { mimeType: mimeChoisi }) : new MediaRecorder(fluxVocal);
      enregistreur.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) morceauxVocaux.push(ev.data);
      };
      enregistreur.onstop = function () {
        const mimeBrut = (enregistreur && enregistreur.mimeType) || mimeChoisi || "audio/webm";
        const mimePropre = mimeBrut.split(";")[0] || "audio/webm";
        const blob = new Blob(morceauxVocaux, { type: mimePropre });
        libererMicroVocal();
        if (!blob.size) {
          signaler(new Error("Aucun son capté : parlez au moins 1 seconde avant d'arrêter."));
          return;
        }
        if (blob.size > TAILLE_MAX) {
          signaler(new Error("Message vocal trop long (10 Mo au maximum)."));
          return;
        }
        const ext = TYPES[mimePropre] || "webm";
        const nom = "vocal-" + new Date().toISOString().slice(11, 19).replace(/:/g, "-") + "." + ext;
        pieceJointe = typeof File !== "undefined" ? new File([blob], nom, { type: mimePropre }) : blob;
        if (pieceJointe && !pieceJointe.name) pieceJointe.name = nom;
        rendreBarreFichier();
        afficher(msgEtat, "Message vocal prêt : cliquez sur Envoyer pour l'expédier.", false);
      };
      enregistreur.start(250);
      debutVocal = Date.now();
      btnVocal.classList.add("enregistrement");
      btnVocal.textContent = "⏹ 0:00";
      timerVocal = setInterval(function () {
        const sec = Math.floor((Date.now() - debutVocal) / 1000);
        btnVocal.textContent = "⏹ " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
        if (sec >= 180) arreterEnregistrementVocal(false);
      }, 500);
    } catch (e) {
      arreterEnregistrementVocal(true);
      signaler(new Error("Autorisez l'accès au microphone pour enregistrer un message vocal."));
    }
  }

  async function entrer(user) {
    moi = await verifierAcces(user);
    montrerMessagerie();
    elNom.textContent = "Bonjour " + moi.nom_affiche;
    elMeta.textContent = moi.courriel + " · messages internes seulement";
    afficher(msgEtat, "", false);
    majBoutonNotif();
    if (formInviter) formInviter.hidden = moi.role !== "admin";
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

  if (formInviter) {
    formInviter.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!moi || moi.role !== "admin") {
        signaler(new Error("Seules les personnes autorisées peuvent inviter un travailleur."));
        return;
      }
      const mail = String(($("inviter-courriel") && $("inviter-courriel").value) || "").trim().toLowerCase();
      const nom = String(($("inviter-nom") && $("inviter-nom").value) || "").trim();
      if (!estCourrielPro(mail)) {
        signaler(new Error("Identifiant professionnel @alloreception.ca requis."));
        return;
      }
      const rep = await sb.rpc("messagerie_ajouter_membre", { p_courriel: mail, p_nom_affiche: nom });
      if (rep.error) {
        signaler(new Error(rep.error.message || "L'invitation n'a pas pu être enregistrée."));
        return;
      }
      if ($("inviter-courriel")) $("inviter-courriel").value = "";
      if ($("inviter-nom")) $("inviter-nom").value = "";
      afficher(msgEtat, "Travailleur invité. Il pourra se connecter avec son compte.", false);
      await chargerMembres();
    });
  }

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
    if (editionDe) {
      if (!contenu) {
        afficher(msgEtat, "Le message modifié ne peut pas être vide.", true);
        return;
      }
      const repEdit = await sb
        .from("messagerie_messages")
        .update({ contenu: contenu, modifie_le: new Date().toISOString() })
        .eq("id", editionDe.id)
        .eq("auteur_id", moi.user_id);
      if (repEdit.error) {
        afficher(msgEtat, "La modification n'a pas pu être enregistrée.", true);
        return;
      }
      editionDe = null;
      champMessage.value = "";
      rendreBarres();
      await chargerMessages();
      return;
    }
    if (!contenu && !piece) return;
    afficher(msgEtat, "", false);
    btnEnvoyer.disabled = true;
    try {
      const ligne = {
        conversation_id: conversationActive,
        auteur_id: moi.user_id,
        contenu: contenu,
      };
      if (reponseA) ligne.repond_a = reponseA.id;
      if (piece) {
        const type = typeDe(piece) || piece.type || "application/octet-stream";
        const ext = extensionDe(piece) || "bin";
        const chemin = conversationActive + "/" + crypto.randomUUID() + "." + ext;
        const envoi = await sb.storage.from("messagerie").upload(chemin, piece, { contentType: type });
        if (envoi.error) {
          throw new Error("La pièce jointe n'a pas pu être envoyée. Image, photo, fichier ou vocal, 10 Mo au maximum.");
        }
        ligne.fichier_chemin = chemin;
        ligne.fichier_nom = String(piece.name || "fichier").slice(0, 200);
        ligne.fichier_type = type;
        ligne.fichier_taille = piece.size;
      }
      let rep = await sb.from("messagerie_messages").insert(ligne).select(CHAMPS_MESSAGE).maybeSingle();
      if (rep.error && piece) {
        const simple = {
          conversation_id: ligne.conversation_id,
          auteur_id: ligne.auteur_id,
          contenu: ligne.contenu,
          fichier_chemin: ligne.fichier_chemin,
          fichier_nom: ligne.fichier_nom,
        };
        if (ligne.repond_a) simple.repond_a = ligne.repond_a;
        rep = await sb.from("messagerie_messages").insert(simple).select(CHAMPS_MESSAGE_BASE).maybeSingle();
        if (!rep.error && rep.data) {
          rep.data.fichier_type = ligne.fichier_type;
          rep.data.fichier_taille = ligne.fichier_taille;
        }
      }
      if (rep.error) {
        afficher(msgEtat, rep.error.message || "Le message n'a pas pu être envoyé.", true);
        return;
      }
      champMessage.value = "";
      reponseA = null;
      viderPieces();
      rendreBarres();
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

  function brancherChoix(boutonEl, champ) {
    if (!boutonEl || !champ) return;
    boutonEl.addEventListener("click", function () {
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
  if (champFichier && !btnFichier) {
    champFichier.addEventListener("change", function () {
      choisirPiece(champFichier.files && champFichier.files[0]);
    });
  }
  if (btnVocal) btnVocal.addEventListener("click", function () {
    return basculerVocal();
  });

  function brancherAppel(el, action) {
    if (!el) return;
    el.addEventListener("click", function () {
      return action().catch(signaler);
    });
  }
  brancherAppel(btnAppelAudio, function () { return demarrerAppel("audio"); });
  brancherAppel(btnAppelVideo, function () { return demarrerAppel("video"); });
  brancherAppel(btnAccepterAppel, accepterAppel);
  brancherAppel(btnAppelAccepter, accepterAppel);
  brancherAppel(btnRefuserAppel, function () { return terminerAppel("refuse"); });
  brancherAppel(btnAppelRefuser, function () { return terminerAppel("refuse"); });
  brancherAppel(btnRaccrocher, function () { return terminerAppel("termine"); });
  brancherAppel(btnAppelRaccrocher, function () { return terminerAppel("termine"); });
  if (btnAppelMicro) {
    btnAppelMicro.addEventListener("click", function () {
      if (!fluxLocal || !fluxLocal.getAudioTracks) return;
      const track = fluxLocal.getAudioTracks()[0];
      if (!track) return;
      track.enabled = !track.enabled;
      btnAppelMicro.textContent = track.enabled ? "🎙️ Micro" : "Micro coupé";
    });
  }
  if (btnAppelCamera) {
    btnAppelCamera.addEventListener("click", function () {
      if (!fluxLocal || !fluxLocal.getVideoTracks) return;
      const track = fluxLocal.getVideoTracks()[0];
      if (!track) return;
      track.enabled = !track.enabled;
      btnAppelCamera.textContent = track.enabled ? "📷 Caméra" : "Caméra coupée";
    });
  }

  if (btnRetour) {
    btnRetour.addEventListener("click", function () {
      cadre.classList.remove("fil-ouvert");
    });
  }

  if (btnNotif) {
    btnNotif.addEventListener("click", async function () {
      preparerSon();
      if (typeof Notification !== "undefined") await Notification.requestPermission();
      majBoutonNotif();
    });
  }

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

  if (sb.auth && sb.auth.onAuthStateChange) {
    sb.auth.onAuthStateChange(function (evenement) {
      if (evenement === "SIGNED_OUT" && moi) montrerConnexion();
    });
  }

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
