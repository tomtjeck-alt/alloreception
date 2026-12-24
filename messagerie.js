// Messagerie interne des travailleurs invités d'Allo Réception.
// La vraie protection est dans la base (RLS) : les contrôles de cette page ne sont que du confort.
(function () {
  "use strict";

  const EMOJIS = ["👍", "✅", "❤️"];
  const ORDRE_CANAUX = ["Général", "Ventes", "Technique", "Étudiants"];
  const TAILLE_MAX = 10 * 1024 * 1024;
  const TYPES = {
    "application/pdf": "pdf",
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
  };
  const EXT_AUDIO = /\.(webm|ogg|m4a|mp3|wav)$/i;
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
  ];
  const DELAI_CONNEXION_MS = 20000; // sans connexion après 20 s : message clair et raccrochage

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
  const champFichier = $("champ-fichier");
  const champPhoto = $("champ-photo");
  const barreEdition = $("barre-edition");
  const barreReponse = $("barre-reponse");
  const barreFichier = $("barre-fichier");
  const btnVocal = $("btn-vocal");
  const btnEnvoyer = $("btn-envoyer");
  const btnNotif = $("btn-notif");
  const btnRetour = $("btn-retour");
  const btnAppelAudio = $("btn-appel-audio");
  const btnAppelVideo = $("btn-appel-video");
  const zoneAppel = $("zone-appel");
  const appelStatut = $("appel-statut");
  const btnAppelAccepter = $("btn-appel-accepter");
  const btnAppelRefuser = $("btn-appel-refuser");
  const btnAppelMicro = $("btn-appel-micro");
  const btnAppelCamera = $("btn-appel-camera");
  const btnAppelRaccrocher = $("btn-appel-raccrocher");
  const appelVideos = $("appel-videos");
  const videoDistante = $("video-distante");
  const videoLocale = $("video-locale");
  const audioDistant = $("audio-distant");
  const elNom = $("msg-nom");
  const elMeta = $("msg-meta");
  const titrePage = document.title;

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
  let jeton = 0; // change à chaque ouverture : une réponse en retard est ignorée
  let messages = [];
  let reactions = [];
  let signature = "";
  let reponseA = null;
  let editionDe = null;
  let fichier = null;
  const brouillons = new Map();
  let enLigne = new Set();
  let canalGlobal = null;
  let canalPresence = null;
  let canalConv = null;
  let canalPret = false; // vrai seulement quand le canal de la conversation est « SUBSCRIBED »
  let accuseOffre = false;
  let timerAccuse = null;
  let minuteur = null;
  let dernierEnvoiFrappe = 0;
  let finFrappe = null;
  let audio = null;
  // v3 : vocal & appels WebRTC
  let enregistreur = null;
  let fluxVocal = null;
  let morceauxVocaux = [];
  let timerVocal = null;
  let debutVocal = 0;
  let pc = null;
  let fluxLocal = null;
  let offreEntrante = null;
  let appelCourant = null;
  let iceEnAttente = [];
  let iceVus = new Set();
  let modeVideoAppel = false;
  let timerConnexion = null;
  let timerDuree = null;
  let debutAppel = 0;
  let appelEtabli = false;
  const appelDuree = $("appel-duree");
  let timerSonnerie = null;
  const cacheAudio = new Map();

  // ---------- Petits outils ----------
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
    return m ? m.nom_affiche : "Travailleur";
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

  function ongletActif() {
    return !document.hidden && document.hasFocus();
  }

  function visible() {
    // sur téléphone, le fil peut être masqué derrière la liste
    return ongletActif() && listeMessages.offsetParent !== null;
  }

  // ---------- Accès ----------
  function montrerConnexion() {
    arreterTout();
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

  function arreterTout() {
    jeton++;
    moi = null;
    conversationActive = null;
    membres = [];
    conversations = [];
    messages = [];
    reactions = [];
    signature = "";
    reponseA = null;
    editionDe = null;
    fichier = null;
    arreterEnregistrementVocal(true);
    raccrocherAppel(false);
    if (btnAppelAudio) btnAppelAudio.hidden = true;
    if (btnAppelVideo) btnAppelVideo.hidden = true;
    brouillons.clear();
    nonLus = new Map();
    enLigne = new Set();
    canalGlobal = canalPresence = canalConv = null;
    canalPret = false;
    sb.removeAllChannels();
    if (minuteur) clearInterval(minuteur);
    minuteur = null;
    champMessage.value = "";
    champFichier.value = "";
    listeCanaux.textContent = "";
    listeConversations.textContent = "";
    listeMessages.textContent = "";
    titreFil.textContent = "Choisissez une conversation";
    statutFil.textContent = "";
    frappeEl.textContent = "";
    formEnvoi.hidden = true;
    cadre.classList.remove("fil-ouvert");
    rendreBarres();
    document.title = titrePage;
  }

  async function verifierAcces(user) {
    if (!user || !estCourrielPro(user.email)) {
      throw new Error("Accès refusé : utilisez un identifiant @alloreception.ca.");
    }
    const authz = await sb.rpc("messagerie_est_autorise");
    if (authz.error) throw new Error("Impossible de vérifier l'accès.");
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

  // ---------- Listes ----------
  async function chargerMembres() {
    const rep = await sb
      .from("messagerie_utilisateurs")
      .select("user_id, nom_affiche, courriel, actif, role")
      .order("nom_affiche");
    if (rep.error) throw new Error(rep.error.message);
    membres = rep.data || [];
    choixMembre.textContent = "";
    const vide = creer("option", "", "Choisir un travailleur");
    vide.value = "";
    choixMembre.appendChild(vide);
    membres
      .filter((m) => m.actif && m.user_id !== moi.user_id)
      .forEach((m) => {
        const opt = creer("option", "", m.nom_affiche);
        opt.value = m.user_id;
        choixMembre.appendChild(opt);
      });
  }

  async function chargerConversations() {
    const session = moi;
    const [rep, compte] = await Promise.all([
      sb
        .from("messagerie_conversations")
        .select("id, type, nom, membre_min, membre_max, dernier_message_le, cree_le")
        .order("dernier_message_le", { ascending: false, nullsFirst: false }),
      sb.rpc("messagerie_non_lus"),
    ]);
    if (session !== moi) return;
    if (rep.error || compte.error) throw new Error("La messagerie n'est pas à jour sur le serveur. Réessayez plus tard.");
    conversations = rep.data || [];
    nonLus = new Map((compte.data || []).map((l) => [l.conversation_id, Number(l.nb)]));
    rendreConversations();
  }

  function itemConversation(conv) {
    const btn = bouton("messagerie-item" + (conversationActive === conv.id ? " actif" : ""), undefined, function () {
      ouvrirConversation(conv.id).catch(signaler);
    });
    const ligne = creer("span", "messagerie-ligne");
    const autre = autreMembre(conv);
    if (autre) {
      const point = creer("span", "point" + (enLigne.has(autre) ? " en-ligne" : ""));
      point.title = enLigne.has(autre) ? "En ligne" : "Hors ligne";
      ligne.appendChild(point);
    }
    ligne.appendChild(creer("strong", "", titreDe(conv)));
    const nb = nonLus.get(conv.id) || 0;
    if (nb) {
      const pastille = creer("span", "pastille", nb > 99 ? "99+" : String(nb));
      pastille.setAttribute("aria-label", nb + " non lu(s)");
      ligne.appendChild(pastille);
    }
    btn.appendChild(ligne);
    btn.appendChild(
      creer("span", "detail", conv.dernier_message_le ? "Dernier message : " + heure(conv.dernier_message_le) : "Aucun message")
    );
    return btn;
  }

  function rendreConversations() {
    listeCanaux.textContent = "";
    listeConversations.textContent = "";
    conversations
      .filter((c) => c.type === "canal")
      .sort((a, b) => ORDRE_CANAUX.indexOf(a.nom) - ORDRE_CANAUX.indexOf(b.nom))
      .forEach((c) => listeCanaux.appendChild(itemConversation(c)));
    const duos = conversations.filter((c) => c.type !== "canal");
    if (!duos.length) listeConversations.appendChild(creer("p", "messagerie-vide", "Aucune conversation pour le moment."));
    duos.forEach((c) => listeConversations.appendChild(itemConversation(c)));
    let total = 0;
    nonLus.forEach((n) => (total += n));
    document.title = (total ? "(" + total + ") " : "") + titrePage;
    rendreStatut();
  }

  function rendreStatut() {
    const conv = conversations.find((c) => c.id === conversationActive);
    if (!conv) {
      statutFil.textContent = "";
    } else if (conv.type === "canal") {
      statutFil.textContent = enLigne.size + " en ligne";
    } else {
      statutFil.textContent = enLigne.has(autreMembre(conv)) ? "En ligne" : "Hors ligne";
    }
  }

  // ---------- Fil de messages ----------
  async function chargerMessages() {
    const id = conversationActive;
    const moment = jeton;
    if (!id) return;
    const [rep, reac] = await Promise.all([
      sb
        .from("messagerie_messages")
        .select("id, auteur_id, contenu, cree_le, modifie_le, repond_a, fichier_chemin, fichier_nom")
        .eq("conversation_id", id)
        .order("cree_le", { ascending: false })
        .limit(200),
      sb.from("messagerie_reactions").select("message_id, user_id, emoji").eq("conversation_id", id),
    ]);
    // La personne a changé de conversation pendant l'attente : on jette la réponse.
    if (moment !== jeton || id !== conversationActive) return;
    if (rep.error || reac.error) throw new Error("Les messages n'ont pas pu être chargés.");
    messages = (rep.data || []).reverse();
    reactions = reac.data || [];
    rendreMessages();
    await marquerLu();
  }

  async function marquerLu() {
    const id = conversationActive;
    if (!id || !nonLus.get(id) || !visible()) return;
    const rep = await sb.rpc("messagerie_marquer_lu", { p_conv: id });
    if (rep.error) return;
    nonLus.delete(id);
    rendreConversations();
  }

  function rendreMessages() {
    const nouvelle = JSON.stringify([conversationActive, messages, reactions]);
    if (nouvelle === signature) return;
    const enBas = !signature || listeMessages.scrollHeight - listeMessages.scrollTop - listeMessages.clientHeight < 80;
    signature = nouvelle;
    listeMessages.textContent = "";
    if (!messages.length) {
      listeMessages.appendChild(creer("p", "messagerie-vide", "Aucun message encore. Écrivez le premier."));
      return;
    }
    messages.forEach((m) => listeMessages.appendChild(bulleDe(m)));
    if (enBas) listeMessages.scrollTop = listeMessages.scrollHeight;
  }

  function extrait(m) {
    const texte = m.contenu || (m.fichier_nom ? "📎 " + m.fichier_nom : "");
    return texte.length > 90 ? texte.slice(0, 90) + "…" : texte;
  }

  function bulleDe(m) {
    const bulle = creer("div", "messagerie-bulle" + (m.auteur_id === moi.user_id ? " moi" : ""));
    if (m.repond_a) {
      const cite = messages.find((x) => x.id === m.repond_a);
      bulle.appendChild(
        creer("blockquote", "citation", cite ? nomDe(cite.auteur_id) + " : " + extrait(cite) : "Réponse à un message plus ancien")
      );
    }
    if (m.contenu) bulle.appendChild(creer("p", "", m.contenu));
    if (m.fichier_chemin) {
      if (EXT_AUDIO.test(m.fichier_nom || m.fichier_chemin)) {
        const lecteur = creer("audio", "vocal-lecteur");
        lecteur.controls = true;
        lecteur.preload = "none";
        if (cacheAudio.has(m.fichier_chemin)) {
          lecteur.src = cacheAudio.get(m.fichier_chemin);
        } else {
          const btnEcouter = bouton("piece-jointe", "🎙️ Écouter le message vocal", async () => {
            btnEcouter.disabled = true;
            btnEcouter.textContent = "Chargement du vocal…";
            try {
              const rep = await sb.storage.from("messagerie").download(m.fichier_chemin);
              if (rep.error) throw new Error("Impossible de charger le message vocal.");
              const url = URL.createObjectURL(rep.data);
              cacheAudio.set(m.fichier_chemin, url);
              lecteur.src = url;
              lecteur.hidden = false;
              btnEcouter.remove();
              lecteur.play().catch(() => {});
            } catch (err) {
              btnEcouter.disabled = false;
              btnEcouter.textContent = "🎙️ Écouter le message vocal";
              signaler(err);
            }
          });
          lecteur.hidden = true;
          bulle.appendChild(btnEcouter);
        }
        bulle.appendChild(lecteur);
      } else {
        bulle.appendChild(bouton("piece-jointe", "📎 " + m.fichier_nom, () => telecharger(m).catch(signaler)));
      }
    }
    bulle.appendChild(creer("small", "", nomDe(m.auteur_id) + " · " + heure(m.cree_le) + (m.modifie_le ? " · modifié" : "")));

    const actions = creer("div", "actions");
    EMOJIS.forEach((emoji) => {
      const qui = reactions.filter((r) => r.message_id === m.id && r.emoji === emoji);
      const mienne = qui.some((r) => r.user_id === moi.user_id);
      const b = bouton("reaction" + (qui.length ? " utilisee" : "") + (mienne ? " mienne" : ""), emoji + (qui.length ? " " + qui.length : ""), () =>
        basculerReaction(m, emoji, mienne).catch(signaler)
      );
      b.title = qui.length ? qui.map((r) => nomDe(r.user_id)).join(", ") : "Réagir";
      b.setAttribute("aria-pressed", String(mienne));
      actions.appendChild(b);
    });
    actions.appendChild(
      bouton("reaction repondre", "Répondre", () => {
        editionDe = null;
        reponseA = m;
        rendreBarres();
        champMessage.focus();
      })
    );
    if (m.contenu) {
      actions.appendChild(
        bouton("reaction", "📋 Copier", async (ev) => {
          const btnCop = ev.currentTarget;
          try {
            await navigator.clipboard.writeText(m.contenu);
            btnCop.textContent = "✓ Copié";
            setTimeout(() => (btnCop.textContent = "📋 Copier"), 1600);
          } catch (_) {
            signaler(new Error("Copie impossible sur ce navigateur."));
          }
        })
      );
      if (m.auteur_id === moi.user_id) {
        actions.appendChild(
          bouton("reaction", "✏️ Modifier", () => {
            reponseA = null;
            editionDe = m;
            champMessage.value = m.contenu;
            rendreBarres();
            champMessage.focus();
          })
        );
      }
    }
    bulle.appendChild(actions);
    return bulle;
  }

  async function basculerReaction(m, emoji, mienne) {
    const id = conversationActive;
    const rep = mienne
      ? await sb.from("messagerie_reactions").delete().match({ message_id: m.id, user_id: moi.user_id, emoji: emoji })
      : await sb.from("messagerie_reactions").insert({ message_id: m.id, user_id: moi.user_id, conversation_id: id, emoji: emoji });
    if (rep.error) throw new Error("La réaction n'a pas pu être enregistrée.");
    diffuser("reaction");
    await chargerMessages();
  }

  async function telecharger(m) {
    const rep = await sb.storage.from("messagerie").download(m.fichier_chemin);
    if (rep.error) throw new Error("Le fichier n'a pas pu être téléchargé.");
    const url = URL.createObjectURL(rep.data);
    const lien = creer("a");
    lien.href = url;
    lien.download = m.fichier_nom;
    document.body.appendChild(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // ---------- Ouvrir une conversation ----------
  function rendreBarres() {
    if (barreEdition) {
      barreEdition.textContent = "";
      barreEdition.hidden = !editionDe;
      if (editionDe) {
        barreEdition.appendChild(creer("span", "", "✏️ Modification du message : " + extrait(editionDe)));
        barreEdition.appendChild(
          bouton("fermer", "Annuler", () => {
            editionDe = null;
            champMessage.value = "";
            rendreBarres();
          })
        );
      }
      btnEnvoyer.textContent = editionDe ? "Enregistrer" : "Envoyer";
    }
    barreReponse.textContent = "";
    barreReponse.hidden = !reponseA;
    if (reponseA) {
      barreReponse.appendChild(creer("span", "", "Réponse à " + nomDe(reponseA.auteur_id) + " : " + extrait(reponseA)));
      barreReponse.appendChild(
        bouton("fermer", "✕", () => {
          reponseA = null;
          rendreBarres();
        })
      );
    }
    barreFichier.textContent = "";
    barreFichier.hidden = !fichier;
    if (fichier) {
      barreFichier.appendChild(creer("span", "", "📎 " + fichier.name));
      barreFichier.appendChild(
        bouton("fermer", "✕", () => {
          fichier = null;
          champFichier.value = "";
          rendreBarres();
        })
      );
    }
  }

  async function ouvrirConversation(id) {
    cadre.classList.add("fil-ouvert");
    if (id === conversationActive) {
      await marquerLu();
      return;
    }
    // Chaque conversation garde son propre brouillon : rien ne part au mauvais destinataire.
    if (conversationActive) {
      brouillons.set(conversationActive, { texte: champMessage.value, fichier: fichier, reponseA: reponseA });
    }
    conversationActive = id;
    jeton++;
    const b = brouillons.get(id) || {};
    champMessage.value = b.texte || "";
    fichier = b.fichier || null;
    reponseA = b.reponseA || null;
    editionDe = null;
    champFichier.value = "";
    rendreBarres();
    messages = [];
    reactions = [];
    signature = "";
    listeMessages.textContent = "";
    listeMessages.appendChild(creer("p", "messagerie-vide", "Chargement…"));
    frappeEl.textContent = "";
    titreFil.textContent = titreDe(conversations.find((c) => c.id === id));
    formEnvoi.hidden = false;
    if (btnAppelAudio) btnAppelAudio.hidden = false;
    if (btnAppelVideo) btnAppelVideo.hidden = false;
    rendreConversations();
    ecouterConversation(id);
    await chargerMessages();
  }

  // ---------- Temps réel ----------
  function ecouterConversation(id) {
    if (canalConv) sb.removeChannel(canalConv);
    canalPret = false;
    const canalCree = sb.channel("messagerie:conv:" + id, { config: { private: true } });
    canalConv = canalCree;
    canalCree
      .on("broadcast", { event: "frappe" }, ({ payload }) => {
        if (id !== conversationActive || !payload || payload.de === moi.user_id) return;
        frappeEl.textContent = nomDe(payload.de) + " est en train d'écrire…";
        clearTimeout(finFrappe);
        finFrappe = setTimeout(() => (frappeEl.textContent = ""), 3500);
      })
      .on("broadcast", { event: "reaction" }, () => {
        if (id === conversationActive) chargerMessages().catch(signaler);
      })
      .on("broadcast", { event: "edition" }, () => {
        if (id === conversationActive) chargerMessages().catch(signaler);
      })
      .on("broadcast", { event: "appel-recu" }, ({ payload }) => {
        if (id !== conversationActive || !payload || payload.de === moi.user_id) return;
        accuseOffre = true;
        console.info("[appel] l'autre appareil a bien reçu l'offre");
      })
      .subscribe((statut) => {
        console.info("[appel] canal de la conversation :", statut);
        if (canalConv === canalCree) canalPret = statut === "SUBSCRIBED";
      });
  }

  // Attend que le canal soit « SUBSCRIBED » (3 s au maximum).
  async function attendreCanalPret() {
    const fin = Date.now() + 3000;
    while (!canalPret && Date.now() < fin) await new Promise((r) => setTimeout(r, 100));
    return canalPret;
  }

  // Envoi d'un message d'appel avec contrôle du résultat (offre et réponse).
  async function diffuserControle(evenement, extra) {
    if (!canalConv || !moi) throw new Error("canal absent");
    const res = await canalConv.send({ type: "broadcast", event: evenement, payload: Object.assign({ de: moi.user_id }, extra || {}) });
    console.info("[appel] envoi", evenement, ":", res);
    if (res !== "ok") throw new Error("envoi " + res);
  }

  // Attend la fin de la collecte des candidats ICE (2 s au maximum) : tous les candidats sont alors dans le SDP.
  function attendreCollecteIce(connexion) {
    return new Promise((resoudre) => {
      if (connexion.iceGatheringState === "complete") return resoudre();
      const fin = () => {
        clearTimeout(minuterie);
        connexion.removeEventListener("icegatheringstatechange", surChangement);
        resoudre();
      };
      const surChangement = () => {
        console.info("[appel] collecte ICE :", connexion.iceGatheringState);
        if (connexion.iceGatheringState === "complete") fin();
      };
      const minuterie = setTimeout(() => {
        console.warn("[appel] collecte ICE incomplète après 2 s : envoi avec les candidats déjà trouvés");
        fin();
      }, 2000);
      connexion.addEventListener("icegatheringstatechange", surChangement);
    });
  }

  function diffuser(evenement, extra) {
    if (canalConv && moi) {
      canalConv.send({ type: "broadcast", event: evenement, payload: Object.assign({ de: moi.user_id }, extra || {}) });
    }
  }

  async function ecouterTout() {
    await sb.realtime.setAuth();
    if (!moi) return;
    canalGlobal = sb
      .channel("messagerie-nouveaux")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messagerie_messages" }, ({ new: m }) =>
        nouveauMessage(m).catch(signaler)
      )
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messagerie_appels" }, ({ new: ligne }) =>
        recevoirAppelTable(ligne).catch(signaler)
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messagerie_appels" }, ({ new: ligne }) =>
        majAppelTable(ligne).catch(signaler)
      )
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messagerie_appels_ice" }, ({ new: ligne }) =>
        recevoirIceTable(ligne).catch(() => {})
      )
      .subscribe();
    canalPresence = sb.channel("messagerie:presence", { config: { private: true, presence: { key: moi.user_id } } });
    canalPresence
      .on("presence", { event: "sync" }, () => {
        enLigne = new Set(Object.keys(canalPresence.presenceState()));
        rendreConversations();
      })
      .subscribe((etat) => {
        if (etat === "SUBSCRIBED") canalPresence.track({});
      });
    // Filet de sécurité si le temps réel coupe.
    minuteur = setInterval(() => {
      chargerConversations().then(chargerMessages).catch(() => {});
    }, 10000);
  }

  async function nouveauMessage(m) {
    if (!moi) return;
    if (m.conversation_id === conversationActive && m.auteur_id !== moi.user_id) frappeEl.textContent = "";
    await chargerConversations();
    if (m.auteur_id !== moi.user_id && !ongletActif()) notifier(m);
    if (m.conversation_id === conversationActive) await chargerMessages();
  }

  // ---------- Notifications ----------
  function majBoutonNotif() {
    btnNotif.hidden = !("Notification" in window) || Notification.permission === "granted";
    btnNotif.disabled = "Notification" in window && Notification.permission === "denied";
    btnNotif.textContent = btnNotif.disabled ? "🔕 Notifications bloquées par le navigateur" : "🔔 Activer les notifications";
  }

  function preparerSon() {
    const Contexte = window.AudioContext || window.webkitAudioContext;
    if (!Contexte) return;
    if (!audio) audio = new Contexte();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  }

  function son() {
    if (!audio || audio.state !== "running") return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.25);
  }

  function notifier(m) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    son();
    try {
      const conv = conversations.find((c) => c.id === m.conversation_id);
      // Le contenu du message n'est pas affiché : un écran verrouillé peut être vu par d'autres.
      const n = new Notification("Nouveau message de " + nomDe(m.auteur_id), {
        body: conv && conv.type === "canal" ? titreDe(conv) : "Messagerie interne",
        icon: "apple-touch-icon.png",
        tag: m.conversation_id,
      });
      n.onclick = () => {
        window.focus();
        ouvrirConversation(m.conversation_id).catch(signaler);
        n.close();
      };
    } catch (e) {
      /* certains téléphones n'autorisent pas ce type de notification : le son suffit */
    }
  }

  function signaler(err) {
    afficher(msgEtat, (err && err.message) || "Une erreur est survenue.", true);
  }

  // ---------- Entrée ----------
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
    await ecouterTout();
    await chargerAppelsEnAttente();
  }

  async function refuser(err) {
    await sb.auth.signOut();
    montrerConnexion();
    afficher(msgConnexion, err.message, true);
  }

  async function demarrer() {
    const sess = await sb.auth.getSession();
    const user = sess.data && sess.data.session && sess.data.session.user;
    if (!user) return montrerConnexion();
    try {
      await entrer(user);
    } catch (err) {
      await refuser(err);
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
    formConnexion.reset();
    try {
      await entrer(rep.data.user);
    } catch (err) {
      await refuser(err);
    }
  });

  if (formInviter) {
    formInviter.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!moi || moi.role !== "admin") {
        signaler(new Error("Seuls les dirigeants administrateurs peuvent inviter un travailleur."));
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
    if (rep.error) return signaler(new Error("Impossible d'ouvrir la conversation."));
    try {
      await chargerConversations();
      await ouvrirConversation(rep.data);
    } catch (err) {
      signaler(err);
    }
  });

  formEnvoi.addEventListener("submit", async function (e) {
    e.preventDefault();
    // Tout est figé au moment de l'envoi, même si la personne change de conversation ensuite.
    const id = conversationActive;
    const texte = champMessage.value.trim();
    const piece = fichier;
    const citation = reponseA;
    const enEdition = editionDe;
    if (!id || !moi || (!texte && !piece) || btnEnvoyer.disabled) return;
    afficher(msgEtat, "", false);
    btnEnvoyer.disabled = true;
    try {
      if (enEdition) {
        if (!texte) throw new Error("Le message modifié ne peut pas être vide.");
        const rep = await sb
          .from("messagerie_messages")
          .update({ contenu: texte, modifie_le: new Date().toISOString() })
          .eq("id", enEdition.id)
          .eq("auteur_id", moi.user_id);
        if (rep.error) throw new Error("La modification n'a pas pu être enregistrée.");
        diffuser("edition");
        if (id === conversationActive) {
          editionDe = null;
          champMessage.value = "";
          rendreBarres();
          await chargerMessages();
        }
        return;
      }
      const ligne = { conversation_id: id, auteur_id: moi.user_id, contenu: texte, repond_a: citation ? citation.id : null };
      if (piece) {
        const mime = (piece.type || "audio/webm").split(";")[0];
        const ext = TYPES[mime] || "webm";
        const chemin = id + "/" + crypto.randomUUID() + "." + ext;
        const envoi = await sb.storage.from("messagerie").upload(chemin, piece, { contentType: mime });
        if (envoi.error) throw new Error("Le fichier ou message vocal n'a pas pu être envoyé (10 Mo max).");
        ligne.fichier_chemin = chemin;
        ligne.fichier_nom = piece.name.slice(-200);
        ligne.fichier_type = mime;
        ligne.fichier_taille = piece.size;
      }
      const rep = await sb.from("messagerie_messages").insert(ligne);
      if (rep.error) throw new Error("Le message n'a pas pu être envoyé.");
      brouillons.delete(id);
      if (id === conversationActive) {
        champMessage.value = "";
        champFichier.value = "";
        fichier = null;
        reponseA = null;
        rendreBarres();
        await chargerMessages();
        listeMessages.scrollTop = listeMessages.scrollHeight;
      }
      await chargerConversations();
    } catch (err) {
      signaler(err);
    } finally {
      btnEnvoyer.disabled = false;
    }
  });

  // ---------- Enregistrement vocal (v3.1) ----------
  function libererMicroVocal() {
    if (fluxVocal) {
      fluxVocal.getTracks().forEach((t) => t.stop());
      fluxVocal = null;
    }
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
      if (annuler) {
        rec.onstop = null;
        try { rec.stop(); } catch (_) {}
        libererMicroVocal();
      } else {
        try { rec.stop(); } catch (_) { libererMicroVocal(); }
      }
    } else {
      libererMicroVocal();
    }
  }

  if (btnVocal) {
    btnVocal.addEventListener("click", async function () {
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
        const mimeChoisi = candidats.find((m) => MediaRecorder.isTypeSupported(m)) || "";
        morceauxVocaux = [];
        enregistreur = mimeChoisi ? new MediaRecorder(fluxVocal, { mimeType: mimeChoisi }) : new MediaRecorder(fluxVocal);
        enregistreur.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) morceauxVocaux.push(ev.data);
        };
        enregistreur.onstop = () => {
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
          fichier = new File([blob], "vocal-" + new Date().toISOString().slice(11, 19).replace(/:/g, "-") + "." + ext, { type: mimePropre });
          rendreBarres();
          afficher(msgEtat, "🎙️ Message vocal prêt : cliquez sur « Envoyer » pour l'expédier.", false);
        };
        enregistreur.start(250);
        debutVocal = Date.now();
        btnVocal.classList.add("enregistrement");
        btnVocal.textContent = "⏹ 0:00";
        btnVocal.title = "Cliquez pour arrêter l'enregistrement";
        timerVocal = setInterval(() => {
          const sec = Math.floor((Date.now() - debutVocal) / 1000);
          btnVocal.textContent = "⏹ " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
          if (sec >= 180) arreterEnregistrementVocal(false);
        }, 500);
      } catch (_) {
        arreterEnregistrementVocal(true);
        signaler(new Error("Autorisez l'accès au microphone pour enregistrer un message vocal."));
      }
    });
  }

  // ---------- Sonnerie d'appel (v3.1) ----------
  function bipSonnerie(entrante) {
    preparerSon();
    if (!audio || audio.state !== "running") return;
    const t = audio.currentTime;
    const jouerNote = (freq, debut, duree, vol) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t + debut);
      gain.gain.setValueAtTime(0.001, t + debut);
      gain.gain.linearRampToValueAtTime(vol, t + debut + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + debut + duree);
      osc.connect(gain).connect(audio.destination);
      osc.start(t + debut);
      osc.stop(t + debut + duree + 0.02);
    };
    if (entrante) {
      jouerNote(659, 0, 0.22, 0.16);
      jouerNote(880, 0.24, 0.32, 0.16);
      jouerNote(659, 0.65, 0.22, 0.14);
      jouerNote(880, 0.89, 0.32, 0.14);
    } else {
      jouerNote(440, 0, 0.7, 0.07);
    }
  }

  function demarrerSonnerie(entrante) {
    arreterSonnerie();
    bipSonnerie(entrante);
    timerSonnerie = setInterval(() => bipSonnerie(entrante), entrante ? 2200 : 2800);
    if (zoneAppel) zoneAppel.classList.add("sonnerie");
  }

  function arreterSonnerie() {
    if (timerSonnerie) clearInterval(timerSonnerie);
    timerSonnerie = null;
    if (zoneAppel) zoneAppel.classList.remove("sonnerie");
  }

  // ---------- Appels audio & vidéo WebRTC (v3) ----------
  function majControlesAppel(etat) {
    if (!zoneAppel) return;
    zoneAppel.hidden = etat === "inactif";
    btnAppelAccepter.hidden = etat !== "entrant";
    btnAppelRefuser.hidden = etat !== "entrant";
    btnAppelMicro.hidden = etat !== "actif";
    btnAppelCamera.hidden = etat !== "actif" || !modeVideoAppel;
    btnAppelRaccrocher.hidden = etat !== "actif" && etat !== "sortant";
    appelVideos.hidden = !(etat === "actif" && modeVideoAppel);
    if (etat === "actif" || etat === "inactif") arreterSonnerie();
  }

  async function viderIceEnAttente() {
    if (!pc || !pc.remoteDescription) return;
    const liste = iceEnAttente.splice(0);
    for (const cand of liste) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (_) {}
    }
  }

  // Demande au serveur des identifiants TURN temporaires (1 h). En cas d'échec : on garde les STUN actuels.
  async function recupererIceServers() {
    try {
      const rep = await Promise.race([
        sb.functions.invoke("messagerie-turn?forceFunctionRegion=ca-central-1", { body: {} }),
        new Promise((_, rejeter) => setTimeout(() => rejeter(new Error("délai")), 4000)),
      ]);
      const liste = rep && !rep.error && rep.data && rep.data.iceServers;
      if (Array.isArray(liste) && liste.length) {
        console.info("[appel] relais TURN obtenu");
        return liste.concat(ICE_SERVERS);
      }
      console.warn("[appel] relais TURN indisponible, STUN seulement");
    } catch (_) {
      console.warn("[appel] relais TURN non joignable, STUN seulement");
    }
    return ICE_SERVERS;
  }

  class ErreurAppel extends Error {}

  function formaterDuree(sec) {
    return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  }

  function arreterMinuteries() {
    if (timerAccuse) clearTimeout(timerAccuse);
    timerAccuse = null;
    if (timerConnexion) clearTimeout(timerConnexion);
    timerConnexion = null;
    if (timerDuree) clearInterval(timerDuree);
    timerDuree = null;
    appelEtabli = false;
    if (appelDuree) {
      appelDuree.textContent = "";
      appelDuree.hidden = true;
    }
  }

  // Compteur de durée : démarre une seule fois, quand la connexion est vraiment établie.
  function appelConnecte() {
    appelStatut.textContent = modeVideoAppel ? "🎥 Appel vidéo connecté" : "📞 Appel audio connecté";
    majControlesAppel("actif");
    if (timerConnexion) clearTimeout(timerConnexion);
    timerConnexion = null;
    if (appelEtabli) return;
    appelEtabli = true;
    debutAppel = Date.now();
    if (appelDuree) {
      appelDuree.hidden = false;
      appelDuree.textContent = formaterDuree(0);
      timerDuree = setInterval(() => {
        appelDuree.textContent = formaterDuree(Math.floor((Date.now() - debutAppel) / 1000));
      }, 1000);
    }
  }

  // Après 20 s sans connexion : message clair et raccrochage.
  function surveillerConnexion() {
    if (timerConnexion) clearTimeout(timerConnexion);
    timerConnexion = setTimeout(() => {
      timerConnexion = null;
      if (pc && !appelEtabli) {
        console.warn("[appel] pas de connexion après 20 s, état ICE :", pc.iceConnectionState);
        raccrocherAppel(true, "La connexion n'a pas pu s'établir en 20 secondes (réseau ou pare-feu). L'appel est terminé : réessayez, ou changez de réseau.");
      }
    }, DELAI_CONNEXION_MS);
  }

  function creerConnexionWebRTC(iceServers) {
    const c = new RTCPeerConnection({ iceServers: iceServers || ICE_SERVERS });
    c.onicecandidate = (ev) => {
      if (!ev.candidate) return;
      console.info("[appel] candidat local :", ev.candidate.type || "?");
      const candidat = ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate;
      if (!appelCourant || !appelCourant.id || !moi) return;
      sb.from("messagerie_appels_ice").insert({
        appel_id: appelCourant.id,
        auteur_id: moi.user_id,
        candidat: candidat,
      });
    };
    c.ontrack = (ev) => {
      const stream = (ev.streams && ev.streams[0]) || new MediaStream([ev.track]);
      // Un seul élément joue le son (sinon écho) : la vidéo en appel vidéo, la balise audio sinon.
      const cible = modeVideoAppel ? videoDistante : audioDistant;
      cible.srcObject = stream;
      cible.muted = false;
      cible.play().catch(() => {});
    };
    c.oniceconnectionstatechange = () => {
      console.info("[appel] état ICE :", c.iceConnectionState);
      if (c.iceConnectionState === "connected" || c.iceConnectionState === "completed") {
        appelConnecte();
      } else if (c.iceConnectionState === "disconnected" && appelEtabli) {
        appelStatut.textContent = "⚠ Connexion instable…";
      } else if (c.iceConnectionState === "failed") {
        raccrocherAppel(false, "Connexion réseau bloquée entre les deux appareils (pare-feu / 4G).");
      }
    };
    c.onconnectionstatechange = () => {
      if (c.connectionState === "failed" || c.connectionState === "closed") {
        raccrocherAppel(false);
      }
    };
    return c;
  }

  async function demarrerAppel(avecVideo) {
    if (!conversationActive || !moi) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      signaler(new Error("Les appels audio/vidéo ne sont pas pris en charge par ce navigateur."));
      return;
    }
    try {
      preparerSon();
      raccrocherAppel(false);
      modeVideoAppel = !!avecVideo;
      const icePromesse = recupererIceServers();
      fluxLocal = await navigator.mediaDevices.getUserMedia({ audio: true, video: modeVideoAppel });
      if (modeVideoAppel) {
        videoLocale.srcObject = fluxLocal;
        videoLocale.play().catch(() => {});
      }
      pc = creerConnexionWebRTC(await icePromesse);
      fluxLocal.getTracks().forEach((t) => pc.addTrack(t, fluxLocal));
      appelStatut.textContent = "Préparation de l'appel…";
      majControlesAppel("sortant");
      if (modeVideoAppel) appelVideos.hidden = false;
      const offre = await pc.createOffer();
      await pc.setLocalDescription(offre);
      await attendreCollecteIce(pc);
      if (!pc) return; // raccroché pendant l'attente
      const conv = conversations.find((c) => c.id === conversationActive);
      const destinataire = autreMembre(conv);
      if (!destinataire) throw new ErreurAppel("Choisissez une conversation à deux pour appeler.");
      const sdp = pc.localDescription;
      const cree = await sb
        .from("messagerie_appels")
        .insert({
          conversation_id: conversationActive,
          appelant_id: moi.user_id,
          destinataire_id: destinataire,
          type: modeVideoAppel ? "video" : "audio",
          etat: "sonnerie",
          offre: { type: sdp.type, sdp: sdp.sdp },
        })
        .select("id, conversation_id, appelant_id, destinataire_id, type, etat, offre, reponse")
        .maybeSingle();
      if (cree.error) throw new ErreurAppel(cree.error.message || "L'appel n'a pas pu être envoyé.");
      appelCourant = cree.data;
      accuseOffre = false;
      appelStatut.textContent = modeVideoAppel ? "🎥 Appel vidéo en cours… (ça sonne)" : "📞 Appel audio en cours… (ça sonne)";
      demarrerSonnerie(false);
      // Diagnostic : l'autre appareil doit confirmer la réception de l'offre (sans raccrocher si ce n'est pas le cas).
      if (timerAccuse) clearTimeout(timerAccuse);
      timerAccuse = setTimeout(() => {
        timerAccuse = null;
        if (pc && !accuseOffre && !appelEtabli) {
          console.warn("[appel] pas d'accusé de réception de l'offre après 6 s");
          appelStatut.textContent = (modeVideoAppel ? "🎥 " : "📞 ") + "Appel en cours… (l'autre appareil ne confirme pas encore)";
        }
      }, 6000);
    } catch (err) {
      raccrocherAppel(false);
      signaler(err instanceof ErreurAppel ? err : (err && /^envoi /.test(err.message || "")
        ? new Error("L'appel n'a pas pu être envoyé (connexion à la messagerie). Réessayez.")
        : new Error("Autorisez le micro (et la caméra pour la vidéo) pour lancer l'appel.")));
    }
  }

  async function recevoirAppelTable(ligne) {
    if (!ligne || !moi || ligne.destinataire_id !== moi.user_id || ligne.etat !== "sonnerie") return;
    if (appelCourant && appelCourant.id !== ligne.id && appelCourant.etat !== "termine" && appelCourant.etat !== "refuse") return;
    if (ligne.conversation_id && ligne.conversation_id !== conversationActive) {
      await ouvrirConversation(ligne.conversation_id);
    }
    recevoirOffreAppel({
      de: ligne.appelant_id,
      sdp: ligne.offre,
      video: ligne.type === "video",
      appel: ligne,
    });
  }

  async function chargerAppelsEnAttente() {
    if (!moi) return;
    const rep = await sb
      .from("messagerie_appels")
      .select("id, conversation_id, appelant_id, destinataire_id, type, etat, offre, reponse")
      .eq("destinataire_id", moi.user_id)
      .eq("etat", "sonnerie");
    if (rep.error || !rep.data || !rep.data.length) return;
    await recevoirAppelTable(rep.data[0]);
  }

  async function majAppelTable(ligne) {
    if (!ligne || !moi) return;
    if (appelCourant && ligne.id === appelCourant.id) appelCourant = Object.assign({}, appelCourant, ligne);
    if (ligne.etat === "accepte" && ligne.reponse && appelCourant && appelCourant.appelant_id === moi.user_id) {
      await recevoirReponseAppel({ sdp: ligne.reponse });
    }
    if ((ligne.etat === "refuse" || ligne.etat === "termine") && appelCourant && ligne.id === appelCourant.id) {
      raccrocherAppel(false, nomDe(ligne.appelant_id === moi.user_id ? ligne.destinataire_id : ligne.appelant_id) + " a terminé l'appel.");
    }
  }

  async function recevoirIceTable(ligne) {
    if (!ligne || !appelCourant || ligne.appel_id !== appelCourant.id || !moi) return;
    if (ligne.auteur_id === moi.user_id) return;
    if (iceVus.has(ligne.id)) return;
    iceVus.add(ligne.id);
    if (pc && pc.remoteDescription) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(ligne.candidat));
      } catch (_) {}
    } else {
      iceEnAttente.push(ligne.candidat);
    }
  }

  function recevoirOffreAppel(payload) {
    if (pc) return;
    offreEntrante = payload;
    if (payload.appel) appelCourant = payload.appel;
    diffuser("appel-recu");
    modeVideoAppel = !!payload.video;
    appelStatut.textContent = (modeVideoAppel ? "🎥 Appel vidéo entrant de " : "📞 Appel audio entrant de ") + nomDe(payload.de);
    majControlesAppel("entrant");
    demarrerSonnerie(true);
    if ("Notification" in window && Notification.permission === "granted" && !ongletActif()) {
      try {
        new Notification((modeVideoAppel ? "Appel vidéo de " : "Appel audio de ") + nomDe(payload.de), {
          body: "Cliquez pour répondre dans la messagerie.",
          icon: "apple-touch-icon.png",
        });
      } catch (_) {}
    }
  }

  async function accepterAppel() {
    if (!offreEntrante) return;
    try {
      preparerSon();
      const payload = offreEntrante;
      offreEntrante = null;
      modeVideoAppel = !!payload.video;
      const icePromesse = recupererIceServers();
      fluxLocal = await navigator.mediaDevices.getUserMedia({ audio: true, video: modeVideoAppel });
      if (modeVideoAppel) {
        videoLocale.srcObject = fluxLocal;
        videoLocale.play().catch(() => {});
      }
      pc = creerConnexionWebRTC(await icePromesse);
      fluxLocal.getTracks().forEach((t) => pc.addTrack(t, fluxLocal));
      await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      await viderIceEnAttente();
      const reponse = await pc.createAnswer();
      await pc.setLocalDescription(reponse);
      appelStatut.textContent = modeVideoAppel ? "🎥 Connexion vidéo en cours…" : "📞 Connexion audio en cours…";
      majControlesAppel("actif");
      surveillerConnexion();
      await attendreCollecteIce(pc);
      if (!pc) return; // raccroché pendant l'attente
      const sdp = pc.localDescription;
      if (!appelCourant || !appelCourant.id) throw new ErreurAppel("L'appel n'a pas pu être retrouvé.");
      const maj = await sb
        .from("messagerie_appels")
        .update({
          etat: "accepte",
          reponse: { type: sdp.type, sdp: sdp.sdp },
        })
        .eq("id", appelCourant.id)
        .select("id, conversation_id, appelant_id, destinataire_id, type, etat, offre, reponse")
        .maybeSingle();
      if (maj.error) throw new ErreurAppel(maj.error.message || "La réponse à l'appel n'a pas pu être envoyée.");
      appelCourant = maj.data || Object.assign({}, appelCourant, { etat: "accepte", reponse: sdp });
    } catch (err) {
      raccrocherAppel(true);
      signaler(err instanceof ErreurAppel ? err : (err && /^envoi /.test(err.message || "")
        ? new Error("La réponse à l'appel n'a pas pu être envoyée (connexion à la messagerie). Réessayez.")
        : new Error("Impossible d'accepter l'appel : vérifiez les autorisations micro/caméra.")));
    }
  }

  async function recevoirReponseAppel(payload) {
    if (!pc || !payload.sdp) return;
    await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
    await viderIceEnAttente();
    arreterSonnerie();
    majControlesAppel("actif");
    // La connexion peut déjà être établie pendant les attentes ci-dessus : ne pas écraser « connecté ».
    if (!appelEtabli) {
      appelStatut.textContent = modeVideoAppel ? "🎥 Connexion vidéo en cours…" : "📞 Connexion audio en cours…";
      surveillerConnexion();
    }
  }

  function raccrocherAppel(notifierPair, infoFin) {
    if (notifierPair && appelCourant && appelCourant.id) {
      const etat = appelCourant.etat === "sonnerie" && appelCourant.destinataire_id === (moi && moi.user_id) ? "refuse" : "termine";
      const idAppel = appelCourant.id;
      sb.from("messagerie_appels").update({ etat: etat, termine_le: new Date().toISOString() }).eq("id", idAppel).then(function () {});
    }
    appelCourant = null;
    iceVus = new Set();
    arreterMinuteries();
    if (pc) {
      try { pc.close(); } catch (_) {}
      pc = null;
    }
    if (fluxLocal) {
      fluxLocal.getTracks().forEach((t) => t.stop());
      fluxLocal = null;
    }
    offreEntrante = null;
    iceEnAttente = [];
    if (videoDistante) videoDistante.srcObject = null;
    if (videoLocale) videoLocale.srcObject = null;
    if (audioDistant) audioDistant.srcObject = null;
    majControlesAppel("inactif");
    if (infoFin) afficher(msgEtat, infoFin, false);
  }

  if (btnAppelAudio) btnAppelAudio.addEventListener("click", () => demarrerAppel(false));
  if (btnAppelVideo) btnAppelVideo.addEventListener("click", () => demarrerAppel(true));
  if (btnAppelAccepter) btnAppelAccepter.addEventListener("click", () => accepterAppel());
  if (btnAppelRefuser) btnAppelRefuser.addEventListener("click", () => raccrocherAppel(true));
  if (btnAppelRaccrocher) btnAppelRaccrocher.addEventListener("click", () => raccrocherAppel(true));
  if (btnAppelMicro) {
    btnAppelMicro.addEventListener("click", () => {
      if (!fluxLocal) return;
      const track = fluxLocal.getAudioTracks()[0];
      if (!track) return;
      track.enabled = !track.enabled;
      btnAppelMicro.textContent = track.enabled ? "🎙️ Micro" : "🔇 Micro coupé";
    });
  }
  if (btnAppelCamera) {
    btnAppelCamera.addEventListener("click", () => {
      if (!fluxLocal) return;
      const track = fluxLocal.getVideoTracks()[0];
      if (!track) return;
      track.enabled = !track.enabled;
      btnAppelCamera.textContent = track.enabled ? "📷 Caméra" : "🚫 Caméra coupée";
    });
  }

  function selectionnerFichier(inputEl) {
    const choisi = inputEl.files && inputEl.files[0];
    if (!choisi) return;
    const mime = (choisi.type || "").split(";")[0];
    if (!TYPES[mime] || choisi.size > TAILLE_MAX) {
      inputEl.value = "";
      signaler(new Error("Fichier refusé : photo, image, PDF ou audio (10 Mo au maximum)."));
      return;
    }
    afficher(msgEtat, "", false);
    fichier = choisi;
    rendreBarres();
  }

  champFichier.addEventListener("change", () => selectionnerFichier(champFichier));
  if (champPhoto) champPhoto.addEventListener("change", () => selectionnerFichier(champPhoto));

  champMessage.addEventListener("input", function () {
    const maintenant = Date.now();
    if (maintenant - dernierEnvoiFrappe < 2000) return;
    dernierEnvoiFrappe = maintenant;
    diffuser("frappe");
  });

  champMessage.addEventListener("keydown", function (e) {
    // Sur ordinateur : Entrée envoie, Maj+Entrée va à la ligne. Sur téléphone, Entrée va à la ligne.
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      formEnvoi.requestSubmit();
    }
  });

  btnNotif.addEventListener("click", async function () {
    preparerSon();
    await Notification.requestPermission();
    majBoutonNotif();
    if (Notification.permission === "granted") son();
  });

  btnRetour.addEventListener("click", () => cadre.classList.remove("fil-ouvert"));
  document.addEventListener("pointerdown", preparerSon);
  window.addEventListener("focus", () => marquerLu().catch(() => {}));
  document.addEventListener("visibilitychange", () => marquerLu().catch(() => {}));

  btnDeconnexion.addEventListener("click", async function () {
    await sb.auth.signOut();
    montrerConnexion();
    afficher(msgConnexion, "Vous êtes déconnecté.", false);
  });

  // Déconnexion faite dans un autre onglet.
  sb.auth.onAuthStateChange((evenement) => {
    if (evenement === "SIGNED_OUT" && moi) montrerConnexion();
  });

  window.MessagerieInterne = {
    recevoirAppelTable: recevoirAppelTable,
    majAppelTable: majAppelTable,
    recevoirIceTable: recevoirIceTable,
    demarrerAppel: demarrerAppel,
    etat: function () {
      return { moi: moi, messages: messages, conversationActive: conversationActive, appel: appelCourant };
    },
  };

  demarrer();
})();
