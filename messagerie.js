// Messagerie interne de l'équipe d'Allo Réception.
// Version jumelée : base en ligne + ajouts de Kandjiep (types de fichiers, aperçu des images,
// « Lu », appels signalés aussi par la base, formulaire d'invitation).
// La vraie protection est dans la base (RLS) : les contrôles de cette page ne sont que du confort.
(function () {
  "use strict";

  const EMOJIS = ["👍", "✅", "❤️"];
  const ORDRE_CANAUX = ["Général", "Ventes", "Technique", "Étudiants"];
  const COULEURS_AVATAR = ["#1E3A8A", "#0F766E", "#6D28D9", "#B45309", "#BE123C", "#0369A1", "#15803D", "#4338CA"];
  const JOURS_SEMAINE = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juill.", "août", "sept.", "oct.", "nov.", "déc."];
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
    "text/plain": "txt",
    "text/csv": "csv",
    "application/zip": "zip",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.ms-excel": "xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  };
  const EXT_AUDIO = /\.(webm|ogg|m4a|mp3|wav)$/i;
  const EXT_IMAGE = /\.(jpe?g|png|webp|gif)$/i;
  // Invitations : pour les étudiants seulement, jamais pour un collaborateur (seul le propriétaire en ajoute ou en retire).
  // Fermées tant que la base n'a pas les rôles et la fonction d'ajout.
  // La base doit appliquer la même règle : ce réglage ne protège rien à lui seul.
  const INVITATIONS_ACTIVES = false;
  const PEUVENT_INVITER = ["dirigeant", "collaborateur"];
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
  ];
  const DELAI_SONNERIE_MS = 45000; // sans réponse après 45 s : l'appel s'arrête des deux côtés
  const DELAI_CONNEXION_MS = 20000; // sans connexion après 20 s : message clair et raccrochage

  const $ = (id) => document.getElementById(id);
  const cfg = window.ALLO_CONFIG || {};
  const blocConnexion = $("bloc-connexion");
  const blocMessagerie = $("bloc-messagerie");
  const blocAttente = $("bloc-attente"); // affiché tant qu'on ne sait pas si la personne est déjà connectée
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
  const iconeFil = $("icone-fil");
  const statutFil = $("statut-fil");
  const frappeEl = $("frappe");
  const champMessage = $("champ-message");
  const champFichier = $("champ-fichier");
  const champPhoto = $("champ-photo");
  const champImage = $("champ-image");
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
  const btnAppelEcran = $("btn-appel-ecran");
  const appelPartage = $("appel-partage");
  if ($("zone-appel")) window.AlloBulle.installer($("zone-appel"), "Appel");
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
  let derniersMessages = new Map();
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
  let timerRappelNonLus = null;
  let totalNonLusActuel = 0;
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
  let iceEnAttente = [];
  let modeVideoAppel = false;
  let voieEcran = null; // petit canal entre les deux appareils : « je partage mon écran »
  let pisteEcran = null; // mon écran, quand je le partage
  let ecranDistant = false; // l'autre personne partage le sien
  let timerConnexion = null;
  let timerDuree = null;
  let debutAppel = 0;
  let appelEtabli = false;
  const appelDuree = $("appel-duree");
  let timerSonnerie = null;
  const cacheAudio = new Map();
  const cacheImages = new Map();
  // Appels signalés aussi dans la base : ça sonne même si une autre conversation est ouverte.
  let canalAppels = null;
  let appelId = null;
  let appelConv = null;
  let reponseRecue = false;
  let timerSansReponse = null;
  const appelsClos = new Set();
  let annonceAppel = null; // appel de groupe : caméra, écran, main levée (canal de présence)
  let jetonAcces = ""; // pour quitter proprement un appel de groupe quand l'onglet se ferme
  let envoisPresence = []; // Supabase n'accepte que 5 annonces de présence par 30 s et par personne
  let timerPresence = null;
  let imagesAnnoncees = ""; // caméra et écran déjà annoncés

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
    return m ? m.nom_affiche : "Personne inconnue";
  }

  function autreMembre(conv) {
    if (!moi || !conv || conv.type === "canal") return null;
    return conv.membre_min === moi.user_id ? conv.membre_max : conv.membre_min;
  }

  function titreDe(conv) {
    if (!conv) return "Conversation";
    return conv.type === "canal" ? conv.nom : nomDe(autreMembre(conv));
  }

  function heure(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("fr-CA", { dateStyle: "short", timeStyle: "short" });
  }

  function dateCourte(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    const debutAuj = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const debutMsg = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffJours = Math.round((debutAuj - debutMsg) / 86400000);
    if (diffJours === 0) return d.getHours() + " h " + String(d.getMinutes()).padStart(2, "0");
    if (diffJours === 1) return "Hier";
    if (diffJours > 1 && diffJours < 7) return JOURS_SEMAINE[d.getDay()];
    return d.getDate() + " " + MOIS_COURTS[d.getMonth()];
  }

  function couleurAvatar(cle) {
    const s = String(cle || "");
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return COULEURS_AVATAR[h % COULEURS_AVATAR.length];
  }

  function initialeDe(nom) {
    const propre = String(nom || "").trim();
    return propre ? propre[0].toUpperCase() : "?";
  }

  function prenomDe(userId) {
    const nom = String(nomDe(userId) || "").trim();
    return nom.split(/\s+/)[0] || "Quelqu'un";
  }

  function iconeEquipeDe(nom) {
    const n = String(nom || "").toLowerCase();
    if (n.includes("vente")) return "equipe-ventes";
    if (n.includes("tech")) return "equipe-technique";
    if (n.includes("étud") || n.includes("etud")) return "equipe-etudiants";
    return "equipe-general";
  }

  // Certains navigateurs ne donnent pas le type du fichier : on le déduit alors de l'extension.
  function typeDe(f) {
    const mime = String(f.type || "").split(";")[0];
    if (/\.csv$/i.test(f.name || "")) return "text/csv";
    if (TYPES[mime]) return mime;
    const ext = String(f.name || "").toLowerCase().split(".").pop().replace("jpeg", "jpg");
    return Object.keys(TYPES).find((t) => TYPES[t] === ext) || "";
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
    if (blocAttente) blocAttente.hidden = true;
    blocConnexion.hidden = false;
    blocMessagerie.hidden = true;
    btnDeconnexion.hidden = true;
    zoneCompte.classList.remove("ouverte");
  }

  function montrerMessagerie() {
    if (blocAttente) blocAttente.hidden = true;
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
    derniersMessages = new Map();
    messages = [];
    reactions = [];
    signature = "";
    reponseA = null;
    editionDe = null;
    fichier = null;
    arreterEnregistrementVocal(true);
    raccrocherAppel(false);
    if (window.AlloGroupe) window.AlloGroupe.arreter();
    annonceAppel = null;
    clearTimeout(timerPresence);
    if (btnAppelAudio) btnAppelAudio.hidden = true;
    if (btnAppelVideo) btnAppelVideo.hidden = true;
    brouillons.clear();
    nonLus = new Map();
    enLigne = new Set();
    canalGlobal = canalPresence = canalConv = canalAppels = null;
    [cacheAudio, cacheImages].forEach((cache) => {
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    });
    if (formInviter) formInviter.hidden = true;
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
    if (iconeFil) {
      iconeFil.hidden = true;
      iconeFil.innerHTML = "";
    }
    statutFil.textContent = "";
    frappeEl.textContent = "";
    formEnvoi.hidden = true;
    cadre.classList.remove("fil-ouvert");
    rendreBarres();
    document.title = titrePage;
    majRappelNonLus(0);
  }

  async function verifierAcces(user) {
    if (!user || !estCourrielPro(user.email)) {
      throw new Error("Accès refusé : utilisez un identifiant @alloreception.ca.");
    }
    const authz = await sb.rpc("messagerie_est_autorise");
    if (authz.error) throw new Error("Impossible de vérifier l'accès.");
    if (!authz.data) {
      throw new Error("Cet espace est réservé aux personnes inscrites de l'équipe.");
    }
    const profil = await sb
      .from("messagerie_utilisateurs")
      .select("user_id, nom_affiche, actif, role") // jamais les courriels : la base les refuse au navigateur
      .eq("user_id", user.id)
      .maybeSingle();
    if (profil.error) throw new Error(profil.error.message);
    if (!profil.data || !profil.data.actif) throw new Error("Cet espace est réservé aux personnes inscrites de l'équipe.");
    return profil.data;
  }

  // ---------- Listes ----------
  async function chargerMembres() {
    const rep = await sb
      .from("messagerie_utilisateurs")
      .select("user_id, nom_affiche, actif, role")
      .order("nom_affiche");
    if (rep.error) throw new Error(rep.error.message);
    membres = rep.data || [];
    choixMembre.textContent = "";
    const vide = creer("option", "", "Choisir une personne");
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
    const [rep, compte, recents] = await Promise.all([
      sb
        .from("messagerie_conversations")
        .select("id, type, nom, membre_min, membre_max, dernier_message_le, cree_le")
        .order("dernier_message_le", { ascending: false, nullsFirst: false }),
      sb.rpc("messagerie_non_lus"),
      sb
        .from("messagerie_messages")
        .select("conversation_id, auteur_id, contenu, fichier_nom, fichier_chemin, cree_le, supprime_le")
        .order("cree_le", { ascending: false })
        .limit(150),
    ]);
    if (session !== moi) return;
    if (rep.error || compte.error) throw new Error("La messagerie n'est pas à jour sur le serveur. Réessayez plus tard.");
    conversations = rep.data || [];
    nonLus = new Map((compte.data || []).map((l) => [l.conversation_id, Number(l.nb)]));
    if (!recents.error && Array.isArray(recents.data)) {
      const carte = new Map();
      recents.data.forEach((m) => {
        if (m && m.conversation_id && !carte.has(m.conversation_id)) carte.set(m.conversation_id, m);
      });
      const manquantes = conversations.filter((c) => c.dernier_message_le && !carte.has(c.id));
      if (manquantes.length) {
        await Promise.all(
          manquantes.map((c) =>
            sb
              .from("messagerie_messages")
              .select("conversation_id, auteur_id, contenu, fichier_nom, fichier_chemin, cree_le, supprime_le")
              .eq("conversation_id", c.id)
              .order("cree_le", { ascending: false })
              .limit(1)
              .then((r) => {
                if (r && !r.error && r.data && r.data[0]) carte.set(c.id, r.data[0]);
              })
              .catch(() => {})
          )
        );
      }
      if (session !== moi) return;
      derniersMessages = carte;
    }
    rendreConversations();
  }

  function construireApercu(conv, m) {
    const el = creer("span", "detail msg-item-apercu");
    if (!m) {
      el.textContent = "Aucun message";
      el.classList.add("msg-item-vide");
      return el;
    }
    if (m.supprime_le) {
      el.textContent = "Message supprimé";
      el.classList.add("msg-item-vide");
      return el;
    }
    let prefixe = "";
    if (moi && m.auteur_id === moi.user_id) prefixe = "Vous : ";
    else if (conv.type === "canal") prefixe = prenomDe(m.auteur_id) + " : ";

    const texte = String(m.contenu || "").replace(/\s+/g, " ").trim();
    const piece = m.fichier_nom || m.fichier_chemin || "";
    if (texte) {
      el.textContent = prefixe + texte;
      return el;
    }
    if (piece) {
      let nomSvg = "trombone";
      let lib = "Fichier";
      if (EXT_AUDIO.test(piece)) {
        nomSvg = "micro";
        lib = "Message vocal";
      } else if (EXT_IMAGE.test(piece)) {
        nomSvg = "photo";
        lib = "Photo";
      }
      if (prefixe) el.appendChild(document.createTextNode(prefixe));
      if (window.AlloBulle && window.AlloBulle.iconeSvg) {
        const ico = creer("span", "msg-apercu-ico");
        ico.setAttribute("aria-hidden", "true");
        ico.innerHTML = window.AlloBulle.iconeSvg(nomSvg);
        el.appendChild(ico);
      }
      el.appendChild(document.createTextNode(lib));
      return el;
    }
    el.textContent = "Aucun message";
    el.classList.add("msg-item-vide");
    return el;
  }

  function itemConversation(conv) {
    const nb = nonLus.get(conv.id) || 0;
    const classes = ["messagerie-item"];
    if (conversationActive === conv.id) classes.push("actif");
    if (nb > 0) classes.push("non-lu");
    const btn = bouton(classes.join(" "), undefined, function () {
      ouvrirConversation(conv.id).catch(signaler);
    });

    // 1. Rond de 40 px à gauche (initiale colorée pour une personne, icône SVG pour une équipe)
    const avatarWrap = creer("span", "msg-avatar-wrap");
    const autre = autreMembre(conv);
    const avatar = creer("span", "msg-avatar" + (conv.type === "canal" ? " msg-avatar-equipe" : ""));
    avatar.setAttribute("aria-hidden", "true");
    if (conv.type === "canal") {
      if (window.AlloBulle && window.AlloBulle.iconeSvg) {
        avatar.innerHTML = window.AlloBulle.iconeSvg(iconeEquipeDe(conv.nom));
      } else {
        avatar.textContent = "#";
      }
    } else {
      const nomPers = nomDe(autre);
      avatar.style.backgroundColor = couleurAvatar(autre || nomPers);
      avatar.textContent = initialeDe(nomPers);
    }
    avatarWrap.appendChild(avatar);

    if (autre) {
      const estEnLigne = enLigne.has(autre);
      const point = creer("span", "msg-avatar-statut" + (estEnLigne ? " en-ligne" : ""));
      point.title = estEnLigne ? "En ligne" : "Hors ligne";
      point.setAttribute("aria-hidden", "true");
      avatarWrap.appendChild(point);
      const sr = creer("span", "sr-only", estEnLigne ? "En ligne" : "Hors ligne");
      avatarWrap.appendChild(sr);
    }

    // 2. Centre : nom + début du dernier message sur une seule ligne
    const corps = creer("span", "msg-item-corps");
    const nomEl = creer("strong", "msg-item-nom", conv.type === "canal" ? conv.nom : nomDe(autre));
    const dernier = derniersMessages.get(conv.id) || null;
    corps.append(nomEl, construireApercu(conv, dernier));

    // 3. Droite : date courte (date complète au survol) + rond des non-lus dessous
    const meta = creer("span", "msg-item-meta");
    const dateIso = (dernier && dernier.cree_le) || conv.dernier_message_le;
    if (dateIso) {
      const heureEl = creer("span", "msg-item-heure", dateCourte(dateIso));
      heureEl.title = heure(dateIso);
      meta.appendChild(heureEl);
    }
    if (nb > 0) {
      const pastille = creer("span", "pastille", nb > 99 ? "99+" : String(nb));
      pastille.setAttribute("aria-label", nb + " non lu(s)");
      meta.appendChild(pastille);
    }

    btn.append(avatarWrap, corps, meta);
    return btn;
  }

  function trierParRecence(a, b, secours) {
    const da = (derniersMessages.get(a.id) && derniersMessages.get(a.id).cree_le) || a.dernier_message_le || "";
    const db = (derniersMessages.get(b.id) && derniersMessages.get(b.id).cree_le) || b.dernier_message_le || "";
    if (da && db && da !== db) return db.localeCompare(da);
    if (da && !db) return -1;
    if (!da && db) return 1;
    return secours(a, b);
  }

  function rendreConversations() {
    listeCanaux.textContent = "";
    listeConversations.textContent = "";
    conversations
      .filter((c) => c.type === "canal")
      .sort((a, b) => trierParRecence(a, b, (x, y) => ORDRE_CANAUX.indexOf(x.nom) - ORDRE_CANAUX.indexOf(y.nom)))
      .forEach((c) => listeCanaux.appendChild(itemConversation(c)));
    const duos = conversations
      .filter((c) => c.type !== "canal")
      .sort((a, b) => trierParRecence(a, b, (x, y) => String(y.cree_le || "").localeCompare(String(x.cree_le || ""))));
    if (!duos.length) listeConversations.appendChild(creer("p", "messagerie-vide", "Aucune conversation pour le moment."));
    duos.forEach((c) => listeConversations.appendChild(itemConversation(c)));
    let total = 0;
    nonLus.forEach((n) => (total += n));
    document.title = (total ? "(" + total + ") " : "") + titrePage;
    majRappelNonLus(total);
    rendreStatut();
  }

  function rendreStatut() {
    const conv = conversations.find((c) => c.id === conversationActive);
    if (!conv) {
      statutFil.textContent = "";
      delete statutFil.dataset.enLigne;
    } else if (conv.type === "canal") {
      statutFil.textContent = enLigne.size + " en ligne";
      statutFil.dataset.enLigne = enLigne.size > 0 ? "1" : "0";
    } else {
      const present = enLigne.has(autreMembre(conv));
      statutFil.textContent = present ? "En ligne" : "Hors ligne";
      statutFil.dataset.enLigne = present ? "1" : "0";
    }
  }

  // ---------- Fil de messages ----------
  async function chargerMessages() {
    const id = conversationActive;
    const moment = jeton;
    if (!id) return;
    const [rep, reac, caches] = await Promise.all([
      sb
        .from("messagerie_messages")
        .select("id, auteur_id, contenu, cree_le, modifie_le, repond_a, fichier_chemin, fichier_nom, lu, supprime_le")
        .eq("conversation_id", id)
        .order("cree_le", { ascending: false })
        .limit(200),
      sb.from("messagerie_reactions").select("message_id, user_id, emoji").eq("conversation_id", id),
      // Messages supprimés « pour moi » : les autres les voient encore.
      sb.from("messagerie_masques").select("message_id").eq("conversation_id", id).order("masque_le", { ascending: false }).limit(1000),
    ]);
    // La personne a changé de conversation pendant l'attente : on jette la réponse.
    if (moment !== jeton || id !== conversationActive) return;
    if (rep.error || reac.error || caches.error) throw new Error("Les messages n'ont pas pu être chargés.");
    const masques = new Set((caches.data || []).map((l) => l.message_id));
    messages = (rep.data || []).reverse().filter((m) => !masques.has(m.id));
    reactions = reac.data || [];
    // Le message en cours de modification ou de réponse vient d'être supprimé.
    const disparu = (m) => m && (masques.has(m.id) || messages.some((x) => x.id === m.id && x.supprime_le));
    if (disparu(editionDe)) {
      editionDe = null;
      champMessage.value = "";
      rendreBarres();
    }
    if (disparu(reponseA)) {
      reponseA = null;
      rendreBarres();
    }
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
    messages.forEach((m) => listeMessages.appendChild(bulleDe(m, enBas)));
    if (enBas) listeMessages.scrollTop = listeMessages.scrollHeight;
  }

  function extrait(m) {
    const texte = m.contenu || (m.fichier_nom ? "📎 " + m.fichier_nom : "");
    return texte.length > 90 ? texte.slice(0, 90) + "…" : texte;
  }

  // Aperçu d'une image ; un clic la télécharge. En cas d'échec, le bouton de téléchargement reste.
  function apercuImage(m, suivreBas) {
    const b = bouton("apercu-image", m.fichier_nom, () => telecharger(m).catch(signaler));
    if (window.AlloIcones) window.AlloIcones.definirBouton(b, "trombone", m.fichier_nom, "B");
    b.title = "Télécharger " + m.fichier_nom;
    const montrer = (url) => {
      const img = creer("img", "messagerie-image");
      img.alt = m.fichier_nom;
      img.onload = () => {
        if (suivreBas) listeMessages.scrollTop = listeMessages.scrollHeight;
      };
      img.src = url;
      b.textContent = "";
      b.appendChild(img);
    };
    if (cacheImages.has(m.fichier_chemin)) {
      montrer(cacheImages.get(m.fichier_chemin));
      return b;
    }
    const session = moi;
    sb.storage
      .from("messagerie")
      .download(m.fichier_chemin)
      .then((rep) => {
        if (rep.error || session !== moi) return;
        const url = cacheImages.get(m.fichier_chemin) || URL.createObjectURL(rep.data);
        cacheImages.set(m.fichier_chemin, url);
        montrer(url);
      })
      .catch(() => {});
    return b;
  }

  function bulleDe(m, suivreBas) {
    const bulle = creer("div", "messagerie-bulle" + (m.auteur_id === moi.user_id ? " moi" : ""));
    if (m && m.id != null) bulle.dataset.msgId = String(m.id);
    if (m.supprime_le) {
      bulle.classList.add("supprime");
      bulle.appendChild(creer("p", "", "🚫 Message supprimé"));
      bulle.appendChild(creer("small", "", nomDe(m.auteur_id) + " · " + heure(m.cree_le)));
      return bulle;
    }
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
          const btnEcouter = bouton("piece-jointe", "Écouter le message vocal", async () => {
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
              if (window.AlloIcones) window.AlloIcones.definirBouton(btnEcouter, "micro", "Écouter le message vocal", "B");
              else btnEcouter.textContent = "Écouter le message vocal";
              signaler(err);
            }
          });
          if (window.AlloIcones) window.AlloIcones.definirBouton(btnEcouter, "micro", "Écouter le message vocal", "B");
          lecteur.hidden = true;
          bulle.appendChild(btnEcouter);
        }
        bulle.appendChild(lecteur);
      } else if (EXT_IMAGE.test(m.fichier_nom || m.fichier_chemin)) {
        bulle.appendChild(apercuImage(m, suivreBas));
      } else {
        const bPj = bouton("piece-jointe", m.fichier_nom, () => telecharger(m).catch(signaler));
        if (window.AlloIcones) window.AlloIcones.definirBouton(bPj, "trombone", m.fichier_nom, "B");
        bulle.appendChild(bPj);
      }
    }
    // « Lu » seulement à deux : dans un canal, il suffirait qu'une seule personne ait lu.
    const conv = conversations.find((c) => c.id === conversationActive);
    const aDeux = conv && conv.type !== "canal";
    const etatLecture = aDeux && m.auteur_id === moi.user_id ? (m.lu ? " · Lu" : " · Non lu") : "";

    const pied = creer("div", "messagerie-pied");
    pied.appendChild(creer("small", "", nomDe(m.auteur_id) + " · " + heure(m.cree_le) + (m.modifie_le ? " · modifié" : "") + etatLecture));

    // Menu à 3 points (⋮) : regroupe réactions, répondre, copier, modifier et supprimer.
    const enveloppeMenu = creer("div", "messagerie-menu-enveloppe");
    const btnMenu = bouton("messagerie-menu-btn", "⋮", (ev) => {
      ev.stopPropagation();
      const dejaOuvert = enveloppeMenu.classList.contains("ouvert");
      fermerMenusMessage();
      if (!dejaOuvert) {
        const rect = btnMenu.getBoundingClientRect();
        const zone = listeMessages.getBoundingClientRect();
        enveloppeMenu.classList.toggle("vers-le-bas", rect.top - zone.top < 210);
        enveloppeMenu.classList.add("ouvert");
        btnMenu.setAttribute("aria-expanded", "true");
      }
    });
    btnMenu.title = "Actions du message";
    btnMenu.setAttribute("aria-label", "Actions du message");
    btnMenu.setAttribute("aria-haspopup", "menu");
    btnMenu.setAttribute("aria-expanded", "false");

    const menu = creer("div", "messagerie-menu");
    menu.setAttribute("role", "menu");
    menu.addEventListener("click", (ev) => ev.stopPropagation());

    const ligneEmojis = creer("div", "messagerie-menu-emojis");
    EMOJIS.forEach((emoji) => {
      const qui = reactions.filter((r) => r.message_id === m.id && r.emoji === emoji);
      const mienne = qui.some((r) => r.user_id === moi.user_id);
      const b = bouton("messagerie-menu-emoji" + (mienne ? " mienne" : ""), emoji, () => {
        fermerMenusMessage();
        basculerReaction(m, emoji, mienne).catch(signaler);
      });
      b.title = "Réagir avec " + emoji;
      b.setAttribute("aria-pressed", String(mienne));
      ligneEmojis.appendChild(b);
    });
    menu.appendChild(ligneEmojis);

    const ajoutItem = (classe, libelle, action) => {
      const item = bouton("messagerie-menu-item" + (classe ? " " + classe : ""), libelle, action);
      item.setAttribute("role", "menuitem");
      menu.appendChild(item);
      return item;
    };

    ajoutItem("repondre", "↩️ Répondre", () => {
      fermerMenusMessage();
      editionDe = null;
      reponseA = m;
      rendreBarres();
      champMessage.focus();
    });
    if (m.contenu) {
      ajoutItem("copier", "📋 Copier", async (ev) => {
        const btnCop = ev.currentTarget;
        try {
          await navigator.clipboard.writeText(m.contenu);
          btnCop.textContent = "✓ Copié";
          setTimeout(() => {
            btnCop.textContent = "📋 Copier";
            fermerMenusMessage();
          }, 700);
        } catch (_) {
          fermerMenusMessage();
          signaler(new Error("Copie impossible sur ce navigateur."));
        }
      });
      if (m.auteur_id === moi.user_id) {
        ajoutItem("modifier", "✏️ Modifier", () => {
          fermerMenusMessage();
          reponseA = null;
          editionDe = m;
          champMessage.value = m.contenu;
          rendreBarres();
          champMessage.focus();
        });
      }
    }
    if (m.auteur_id === moi.user_id) {
      ajoutItem("supprimer danger", "🗑️ Supprimer", () => {
        fermerMenusMessage();
        demanderSuppression(m);
      });
    }

    enveloppeMenu.appendChild(btnMenu);
    enveloppeMenu.appendChild(menu);
    pied.appendChild(enveloppeMenu);
    bulle.appendChild(pied);

    // N'afficher sous la bulle que les réactions déjà utilisées (pour garder l'interface légère).
    const actions = creer("div", "actions");
    EMOJIS.forEach((emoji) => {
      const qui = reactions.filter((r) => r.message_id === m.id && r.emoji === emoji);
      if (!qui.length) return;
      const mienne = qui.some((r) => r.user_id === moi.user_id);
      const b = bouton("reaction utilisee" + (mienne ? " mienne" : ""), emoji + " " + qui.length, () =>
        basculerReaction(m, emoji, mienne).catch(signaler)
      );
      b.title = qui.map((r) => nomDe(r.user_id)).join(", ");
      b.setAttribute("aria-pressed", String(mienne));
      actions.appendChild(b);
    });
    if (actions.childNodes.length) bulle.appendChild(actions);
    return bulle;
  }

  function fermerMenusMessage() {
    document.querySelectorAll(".messagerie-menu-enveloppe.ouvert").forEach((el) => {
      el.classList.remove("ouvert");
      const btn = el.querySelector(".messagerie-menu-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", fermerMenusMessage);
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") fermerMenusMessage();
  });

  // ---------- Supprimer un message ----------
  function demanderSuppression(m) {
    const conv = conversationActive;
    const boite = creer("dialog", "messagerie-suppression");
    boite.setAttribute("aria-label", "Supprimer ce message");
    boite.appendChild(creer("h3", "", "Supprimer ce message ?"));
    boite.appendChild(creer("p", "citation", extrait(m)));
    boite.appendChild(creer("p", "", "Pour tous : il est effacé pour tout le monde, sans retour possible. Pour moi : les autres le voient encore."));
    const choix = creer("div", "choix");
    const lancer = (action) => async () => {
      choix.querySelectorAll("button").forEach((b) => (b.disabled = true));
      try {
        await action(m, conv);
      } catch (err) {
        signaler(err);
      } finally {
        boite.close();
      }
    };
    choix.appendChild(bouton("bouton bouton-petit pour-tous", "Supprimer pour tous", lancer(supprimerPourTous)));
    choix.appendChild(bouton("bouton bouton-petit pour-moi", "Supprimer pour moi", lancer(supprimerPourMoi)));
    choix.appendChild(bouton("bouton bouton-petit annuler", "Annuler", () => boite.close()));
    boite.appendChild(choix);
    boite.addEventListener("close", () => boite.remove());
    document.body.appendChild(boite);
    boite.showModal();
  }

  async function supprimerPourTous(m, conv) {
    const rep = await sb.rpc("messagerie_supprimer_pour_tous", { p_message: m.id });
    if (rep.error) throw new Error("Le message n'a pas pu être supprimé.");
    if (conv === conversationActive) {
      diffuser("edition"); // les autres écrans relisent la conversation
      await chargerMessages();
    }
    if (rep.data) {
      const f = await sb.storage.from("messagerie").remove([rep.data]);
      [cacheImages, cacheAudio].forEach((cache) => {
        if (cache.has(rep.data)) URL.revokeObjectURL(cache.get(rep.data));
        cache.delete(rep.data);
      });
      if (f.error || !(f.data || []).length) throw new Error("Le message est supprimé, mais sa pièce jointe n'a pas pu être effacée du serveur.");
    }
  }

  async function supprimerPourMoi(m, conv) {
    const rep = await sb.from("messagerie_masques").insert({ user_id: moi.user_id, message_id: m.id, conversation_id: conv });
    if (rep.error && rep.error.code !== "23505") throw new Error("Le message n'a pas pu être supprimé.");
    if (conv === conversationActive) await chargerMessages();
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
    // Un PDF s'ouvre dans un nouvel onglet. L'onglet est ouvert au moment du clic, sinon le navigateur le bloque.
    const estPdf = /\.pdf$/i.test(m.fichier_nom || "");
    const onglet = estPdf ? window.open("", "_blank") : null;
    if (onglet) {
      onglet.opener = null;
      onglet.document.title = m.fichier_nom;
      onglet.document.body.textContent = "Ouverture du PDF…";
    }
    let rep;
    try {
      rep = await sb.storage.from("messagerie").download(m.fichier_chemin);
    } catch (_) {
      rep = { error: true };
    }
    if (rep.error) {
      if (onglet) onglet.close();
      throw new Error("Le fichier n'a pas pu être ouvert. Vérifiez votre connexion, puis réessayez.");
    }
    if (onglet && !onglet.closed) {
      onglet.location.replace(URL.createObjectURL(new Blob([rep.data], { type: "application/pdf" })));
      return;
    }
    afficher(msgEtat, "« " + m.fichier_nom + " » est téléchargé. Il est dans le dossier Téléchargements de votre appareil.", false);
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
  let urlApercuFichier = null;

  function libererApercuFichier() {
    if (urlApercuFichier) {
      URL.revokeObjectURL(urlApercuFichier);
      urlApercuFichier = null;
    }
  }

  function formaterTaille(octets) {
    if (!octets) return "";
    if (octets < 1024) return octets + " o";
    if (octets < 1024 * 1024) return Math.round(octets / 1024) + " Ko";
    return (octets / (1024 * 1024)).toFixed(1).replace(".", ",") + " Mo";
  }

  function ajusterHauteurSaisie() {
    if (!champMessage) return;
    champMessage.style.height = "auto";
    const st = window.getComputedStyle(champMessage);
    const lh = parseFloat(st.lineHeight) || 21;
    const pad = (parseFloat(st.paddingTop) || 0) + (parseFloat(st.paddingBottom) || 0);
    const maxH = Math.round(lh * 5 + pad);
    const h = Math.min(champMessage.scrollHeight, maxH);
    if (h > 0) champMessage.style.height = h + "px";
    champMessage.style.overflowY = champMessage.scrollHeight > maxH ? "auto" : "hidden";
  }

  function majBoutonDroit() {
    const enRec = !!(enregistreur && enregistreur.state === "recording");
    const aContenu = !!(champMessage && champMessage.value.trim()) || !!fichier || !!editionDe;
    if (btnVocal && btnEnvoyer) {
      if (enRec) {
        btnVocal.hidden = false;
        btnEnvoyer.hidden = true;
      } else if (aContenu) {
        btnVocal.hidden = true;
        btnEnvoyer.hidden = false;
        if (window.AlloBulle && window.AlloBulle.styliserBoutonEnvoyer) {
          window.AlloBulle.styliserBoutonEnvoyer(btnEnvoyer, !!editionDe);
        }
      } else {
        btnVocal.hidden = false;
        btnEnvoyer.hidden = true;
        if (window.AlloBulle && window.AlloBulle.styliserVocal) {
          window.AlloBulle.styliserVocal(btnVocal, false);
        }
      }
    }
  }

  function boutonCroixBarre(libelle, action) {
    const b = bouton("fermer barre-fermer", "", action);
    b.setAttribute("aria-label", libelle);
    b.title = libelle;
    if (window.AlloBulle && window.AlloBulle.iconeSvg) {
      b.innerHTML = window.AlloBulle.iconeSvg("fermer");
    } else {
      b.textContent = "×";
    }
    return b;
  }

  function rendreBarres() {
    if (barreEdition) {
      barreEdition.textContent = "";
      barreEdition.hidden = !editionDe;
      if (editionDe) {
        barreEdition.appendChild(creer("span", "barre-texte", "Modification : " + extrait(editionDe)));
        barreEdition.appendChild(
          boutonCroixBarre("Annuler la modification", () => {
            editionDe = null;
            champMessage.value = "";
            rendreBarres();
          })
        );
      }
    }
    barreReponse.textContent = "";
    barreReponse.hidden = !reponseA;
    if (reponseA) {
      barreReponse.appendChild(creer("span", "barre-texte", "Réponse à " + nomDe(reponseA.auteur_id) + " : " + extrait(reponseA)));
      barreReponse.appendChild(
        boutonCroixBarre("Annuler la réponse", () => {
          reponseA = null;
          rendreBarres();
        })
      );
    }
    libererApercuFichier();
    barreFichier.textContent = "";
    barreFichier.hidden = !fichier;
    if (fichier) {
      const infos = creer("span", "barre-fichier-infos");
      const estImg = EXT_IMAGE.test(fichier.name) || /^image\//.test(fichier.type || "");
      const estAud = EXT_AUDIO.test(fichier.name) || /^audio\//.test(fichier.type || "");
      if (estImg) {
        try {
          urlApercuFichier = URL.createObjectURL(fichier);
          const minia = document.createElement("img");
          minia.className = "barre-fichier-miniature";
          minia.src = urlApercuFichier;
          minia.alt = fichier.name;
          infos.appendChild(minia);
        } catch (_) {}
      } else if (window.AlloBulle && window.AlloBulle.iconeSvg) {
        const ico = creer("span", "barre-fichier-ico");
        ico.setAttribute("aria-hidden", "true");
        ico.innerHTML = window.AlloBulle.iconeSvg(estAud ? "micro" : "trombone");
        infos.appendChild(ico);
      }
      const metaNom = creer("span", "barre-fichier-meta");
      metaNom.appendChild(creer("strong", "barre-fichier-nom", fichier.name));
      const tStr = formaterTaille(fichier.size);
      if (tStr) metaNom.appendChild(creer("small", "barre-fichier-taille", tStr));
      infos.appendChild(metaNom);
      barreFichier.appendChild(infos);
      barreFichier.appendChild(
        boutonCroixBarre("Retirer le fichier", () => {
          fichier = null;
          champFichier.value = "";
          if (champPhoto) champPhoto.value = "";
          if (champImage) champImage.value = "";
          rendreBarres();
        })
      );
    }
    majBoutonDroit();
    ajusterHauteurSaisie();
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
    const conv = conversations.find((c) => c.id === id);
    titreFil.textContent = titreDe(conv);
    if (iconeFil) {
      if (conv && conv.type === "canal" && window.AlloBulle && window.AlloBulle.iconeSvg) {
        iconeFil.innerHTML = window.AlloBulle.iconeSvg(iconeEquipeDe(conv.nom));
        iconeFil.hidden = false;
      } else {
        iconeFil.hidden = true;
        iconeFil.innerHTML = "";
      }
    }
    formEnvoi.hidden = false;
    if (btnAppelAudio) btnAppelAudio.hidden = false;
    if (btnAppelVideo) btnAppelVideo.hidden = false;
    rendreConversations();
    if (window.AlloGroupe) window.AlloGroupe.conversation(id);
    if (window.AlloLiens) {
      window.AlloLiens.conversation(id, {
        sb,
        nomDe,
        messages: () => messages,
        recharger: () => chargerMessages(),
      });
    }
    window.AlloBulle.replacer();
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
      .on("broadcast", { event: "appel-offre" }, ({ payload }) => {
        if (id !== conversationActive || !payload || payload.de === moi.user_id) return;
        recevoirOffreAppel(Object.assign({}, payload, { conv: id }));
      })
      .on("broadcast", { event: "appel-reponse" }, ({ payload }) => {
        if (id !== conversationActive || !payload || payload.de === moi.user_id) return;
        recevoirReponseAppel(payload).catch(signaler);
      })
      .on("broadcast", { event: "appel-ice" }, ({ payload }) => {
        if (id !== conversationActive || !payload || payload.de === moi.user_id || !payload.candidate) return;
        if (pc && pc.remoteDescription) {
          pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
        } else {
          iceEnAttente.push(payload.candidate);
        }
      })
      .on("broadcast", { event: "appel-fin" }, ({ payload }) => {
        if (id !== conversationActive || !payload || payload.de === moi.user_id) return;
        if (payload.id && payload.id !== appelId) return; // fin d'un autre appel
        raccrocherAppel(false, nomDe(payload.de) + " a terminé l'appel.", { dejaClos: true });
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
      .subscribe();
    canalPresence = sb.channel("messagerie:presence", { config: { private: true, presence: { key: moi.user_id } } });
    canalPresence
      .on("presence", { event: "sync" }, () => {
        enLigne = new Set(Object.keys(canalPresence.presenceState()));
        rendreConversations();
        if (window.AlloGroupe) window.AlloGroupe.presence(canalPresence.presenceState());
      })
      .subscribe((etat) => {
        if (etat !== "SUBSCRIBED") return;
        imagesAnnoncees = null; // canal neuf : l'état doit repartir tout de suite
        envoyerPresence();
      });
    // Canal à part : s'il échoue, les messages continuent d'arriver.
    canalAppels = sb
      .channel("messagerie-appels")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messagerie_appels", filter: "destinataire_id=eq." + moi.user_id },
        ({ new: ligne }) => sonnerDepuisBase(ligne)
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messagerie_appels" }, ({ new: ligne }) =>
        suivreAppelEnBase(ligne)
      )
      .subscribe();
    // Filet de sécurité si le temps réel coupe.
    minuteur = setInterval(() => {
      chargerConversations().then(chargerMessages).catch(() => {});
      if (window.AlloGroupe) window.AlloGroupe.rafraichir();
    }, 10000);
  }

  async function nouveauMessage(m) {
    if (!moi) return;
    if (m && m.conversation_id) derniersMessages.set(m.conversation_id, m);
    if (window.AlloLiens) window.AlloLiens.majMessage(m);
    if (m.conversation_id === conversationActive && m.auteur_id !== moi.user_id) frappeEl.textContent = "";
    await chargerConversations();
    if (m.auteur_id !== moi.user_id && !ongletActif()) notifier(m);
    if (m.conversation_id === conversationActive) await chargerMessages();
  }

  // ---------- Notifications ----------
  const bulleNotifAide = $("msg-notif-aide");
  const btnProfil = $("btn-msg-profil");

  function fermerBullesEntete(sauf) {
    if (elMeta && elMeta !== sauf && btnProfil) {
      elMeta.hidden = true;
      btnProfil.setAttribute("aria-expanded", "false");
    }
    if (bulleNotifAide && bulleNotifAide !== sauf) {
      bulleNotifAide.hidden = true;
    }
  }

  // Choix gardé sur cet appareil : couper les avis de messages. Les appels, eux, sonnent toujours.
  const CLE_NOTIF = "allo_notif_coupees";
  let notifCoupees = false;
  try { notifCoupees = localStorage.getItem(CLE_NOTIF) === "1"; } catch (_) {}

  function choisirNotif(coupees) {
    notifCoupees = coupees;
    try {
      if (coupees) localStorage.setItem(CLE_NOTIF, "1");
      else localStorage.removeItem(CLE_NOTIF);
    } catch (_) {}
    majBoutonNotif();
  }
  // Un changement fait dans un autre onglet s'applique aussi ici.
  window.addEventListener("storage", (e) => {
    if (e.key !== CLE_NOTIF) return;
    notifCoupees = e.newValue === "1";
    majBoutonNotif();
  });

  function majBoutonNotif() {
    if (!btnNotif) return;
    if (window.AlloBulle && window.AlloBulle.majClocheNotif) {
      window.AlloBulle.majClocheNotif(btnNotif, undefined, notifCoupees);
      return;
    }
    btnNotif.hidden = !("Notification" in window);
    btnNotif.textContent = "Notification" in window && Notification.permission === "denied"
      ? "Notifications bloquées par le navigateur"
      : "Activer les notifications";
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

  function majRappelNonLus(total) {
    totalNonLusActuel = total;
    if (!total) {
      if (timerRappelNonLus) { clearInterval(timerRappelNonLus); timerRappelNonLus = null; }
      return;
    }
    if (timerRappelNonLus) return;
    // Rappel sonore doux toutes les 90 s tant qu'il reste au moins un message non lu (jamais pendant un appel).
    timerRappelNonLus = setInterval(() => {
      if (!totalNonLusActuel) return majRappelNonLus(0);
      const enAppel = !!(appelConv || appelEtabli || (window.AlloGroupe && window.AlloGroupe.enAppel && window.AlloGroupe.enAppel()));
      if (enAppel || notifCoupees) return;
      son();
      if ("Notification" in window && Notification.permission === "granted" && !ongletActif()) {
        try {
          const n = new Notification("Allo Réception — Messagerie", {
            body: totalNonLusActuel + (totalNonLusActuel > 1 ? " messages non lus" : " message non lu"),
            tag: "allo-rappel-non-lu",
          });
          n.onclick = () => { window.focus(); n.close(); };
        } catch (_) {}
      }
    }, 90000);
  }

  function notifier(m) {
    if (notifCoupees) return;
    son();
    if (!("Notification" in window) || Notification.permission !== "granted") return;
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
    // Un étudiant a sa propre page. Le rôle vient de la base, jamais de l'adresse courriel.
    if (moi.role === "etudiant" && document.body.dataset.page !== "etudiants-messagerie") {
      moi = null;
      window.location.replace("etudiants-messagerie.html");
      return;
    }
    montrerMessagerie();
    elNom.textContent = "Bonjour " + moi.nom_affiche;
    elMeta.textContent = user.email + " · messages internes seulement";
    afficher(msgEtat, "", false);
    majBoutonNotif();
    await chargerMembres();
    await chargerConversations();
    await ecouterTout();
    preparerInvitation();
    await demarrerGroupe();
    await reprendreAppelEnAttente();
  }

  // ---------- Appels de groupe (messagerie-groupe.js) ----------
  async function demarrerGroupe() {
    if (!window.AlloGroupe || !moi) return;
    const sess = await sb.auth.getSession();
    jetonAcces = (sess.data && sess.data.session && sess.data.session.access_token) || "";
    window.AlloGroupe.demarrer({
      sb: sb,
      moi: moi,
      membres: () => membres,
      nom: (id) => nomDe(id),
      conversation: (id) => conversations.find((c) => c.id === id),
      conversationActive: () => conversationActive,
      titre: (id) => titreDe(conversations.find((c) => c.id === id)),
      signaler: signaler,
      informer: (texte) => afficher(msgEtat, texte, false),
      annoncer: (donnees) => {
        annonceAppel = donnees;
        envoyerPresence();
      },
      relais: recupererIceServers,
      sonner: (oui) => {
        preparerSon();
        if (oui) demarrerSonnerie(true);
        else arreterSonnerie();
      },
      appelDeux: () => {
        const conv = appelEtabli && conversations.find((c) => c.id === appelConv);
        return conv && conv.type !== "canal" ? { conv: appelConv, pair: autreMembre(conv), video: modeVideoAppel, camera: cameraAllumee() } : null;
      },
      raccrocherDeux: () => raccrocherAppel(true),
      quitterEnPartant: (corps) => {
        fetch(cfg.supabaseUrl + "/functions/v1/messagerie-sfu", {
          method: "POST",
          keepalive: true,
          headers: { "Content-Type": "application/json", apikey: cfg.supabaseCleAnon, Authorization: "Bearer " + jetonAcces },
          body: JSON.stringify(corps),
        }).catch(() => {});
      },
    });
  }

  // Au-delà de la limite, seul le dernier état part, un peu plus tard. Deux places sont gardées pour la caméra et l'écran.
  function envoyerPresence() {
    clearTimeout(timerPresence);
    if (!canalPresence) return;
    const maintenant = Date.now();
    envoisPresence = envoisPresence.filter((t) => maintenant - t < 30000);
    const images = annonceAppel ? annonceAppel.v + ":" + annonceAppel.e : "";
    const maximum = images === imagesAnnoncees ? 3 : 5;
    if (envoisPresence.length >= maximum) {
      timerPresence = setTimeout(envoyerPresence, envoisPresence[envoisPresence.length - maximum] + 30050 - maintenant);
      return;
    }
    envoisPresence.push(maintenant);
    imagesAnnoncees = images;
    canalPresence.track(annonceAppel ? { appel: annonceAppel } : {});
  }

  // ---------- Invitations ----------
  function peutInviter() {
    return INVITATIONS_ACTIVES && !!moi && PEUVENT_INVITER.includes(moi.role);
  }

  function preparerInvitation() {
    if (!formInviter || !moi) return;
    formInviter.hidden = !peutInviter();
  }

  if (formInviter) {
    formInviter.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!peutInviter()) return;
      const rep = await sb.rpc("messagerie_ajouter_membre", {
        p_courriel: formInviter.courriel.value.trim().toLowerCase(),
        p_nom_affiche: formInviter.nom.value.trim(),
        p_role: "etudiant",
      });
      if (rep.error) return signaler(new Error("L'invitation n'a pas pu être enregistrée."));
      formInviter.reset();
      afficher(msgEtat, "Étudiant invité.", false);
      await chargerMembres().catch(signaler);
    });
  }

  async function refuser(err) {
    await sb.auth.signOut();
    montrerConnexion();
    afficher(msgConnexion, err.message, true);
  }

  async function demarrer() {
    let user = null;
    try {
      const sess = await sb.auth.getSession();
      user = sess.data && sess.data.session && sess.data.session.user;
    } catch (err) {
      /* session illisible : la page de connexion s'affiche */
    }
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
        const mime = typeDe(piece) || "audio/webm";
        const ext = TYPES[mime] || "webm";
        const chemin = id + "/" + crypto.randomUUID() + "." + ext;
        const envoi = await sb.storage.from("messagerie").upload(chemin, piece, { contentType: mime });
        if (envoi.error) throw new Error("Le fichier ou message vocal n'a pas pu être envoyé (10 Mo max).");
        ligne.fichier_chemin = chemin;
        ligne.fichier_nom = piece.name.slice(-200);
        ligne.fichier_type = mime;
        ligne.fichier_taille = piece.size; // exigé par la base : sans la taille, l'envoi est refusé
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
      if (window.AlloBulle && window.AlloBulle.styliserVocal) {
        window.AlloBulle.styliserVocal(btnVocal, false);
      } else {
        btnVocal.classList.remove("enregistrement");
        btnVocal.setAttribute("aria-label", "Enregistrer un message vocal");
      }
    }
    majBoutonDroit();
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
          afficher(msgEtat, "Message vocal prêt : cliquez sur Envoyer pour l'expédier.", false);
        };
        enregistreur.start(250);
        debutVocal = Date.now();
        if (window.AlloBulle && window.AlloBulle.styliserVocal) {
          window.AlloBulle.styliserVocal(btnVocal, true, "0:00");
        } else {
          btnVocal.classList.add("enregistrement");
        }
        majBoutonDroit();
        timerVocal = setInterval(() => {
          const sec = Math.floor((Date.now() - debutVocal) / 1000);
          const txt = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
          if (window.AlloBulle && window.AlloBulle.styliserVocal) {
            window.AlloBulle.styliserVocal(btnVocal, true, txt);
          }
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
    majPartage(etat === "actif");
    if (window.AlloGroupe) window.AlloGroupe.appelDeux(etat === "actif" && appelEtabli);
    if (etat === "actif" || etat === "inactif") arreterSonnerie();
  }

  // ---------- Partage d'écran dans un appel à deux ----------
  // La place de l'image est réservée dès le début de l'appel : partager ne demande aucune nouvelle connexion.
  function emetteurImage() {
    const t = pc && pc.getTransceivers().find((x) => x.receiver.track.kind === "video");
    return t && t.currentDirection && t.currentDirection.includes("send") ? t.sender : null;
  }

  function reserverImage(c) {
    let t = c.getTransceivers().find((x) => x.receiver.track.kind === "video");
    if (!t && c.signalingState === "stable") t = c.addTransceiver("video", { direction: "sendrecv", streams: [fluxLocal] });
    if (!t) return; // l'autre page est plus ancienne : pas de partage dans cet appel audio
    t.direction = "sendrecv";
    if (t.sender.setStreams) t.sender.setStreams(fluxLocal);
  }

  function suivreVoieEcran(voie) {
    voieEcran = voie;
    voie.onopen = () => {
      if (pisteEcran) annoncerEcran();
      majPartage(true);
    };
    voie.onmessage = ({ data }) => {
      if (voie !== voieEcran) return;
      ecranDistant = data === "ecran:1";
      majPartage(true);
    };
  }

  function annoncerEcran() {
    if (voieEcran && voieEcran.readyState === "open") voieEcran.send(pisteEcran ? "ecran:1" : "ecran:0");
  }

  function majPartage(actif) {
    appelVideos.hidden = !(actif && (modeVideoAppel || ecranDistant));
    appelVideos.classList.toggle("ecran-distant", ecranDistant);
    if (ecranDistant) appelVideos.classList.remove("local-grand");
    appelVideos.classList.toggle("sans-camera", !modeVideoAppel);
    if (appelPartage) {
      appelPartage.textContent = [pisteEcran && "🖥️ Vous partagez votre écran.", ecranDistant && "🖥️ Écran partagé avec vous."].filter(Boolean).join(" ");
      appelPartage.hidden = !actif || !appelPartage.textContent;
    }
    btnAppelCamera.disabled = !!pisteEcran; // l'écran prend la place de la caméra pendant le partage
    if (!btnAppelEcran) return;
    const possible = window.AlloBulle.partagePossible() && voieEcran && voieEcran.readyState === "open" && emetteurImage();
    btnAppelEcran.hidden = !actif || !possible;
    window.AlloBulle.icone(btnAppelEcran, pisteEcran ? "Arrêter le partage" : "Partager l'écran", false, {
      type: "ecran",
      partageActif: !!pisteEcran,
    });
  }

  function majBoutonsImage() {
    const son = fluxLocal && fluxLocal.getAudioTracks()[0];
    const image = fluxLocal && fluxLocal.getVideoTracks()[0];
    const parle = !son || son.enabled;
    const filme = !image || image.enabled;
    window.AlloBulle.icone(btnAppelMicro, parle ? "Micro" : "Micro coupé", !parle, { type: "micro" });
    window.AlloBulle.icone(btnAppelCamera, filme ? "Caméra" : "Caméra coupée", !filme, { type: "camera" });
  }

  async function arreterPartage() {
    const piste = pisteEcran;
    if (!piste) return;
    pisteEcran = null;
    piste.stop();
    const envoi = emetteurImage();
    const camera = fluxLocal && fluxLocal.getVideoTracks()[0];
    annoncerEcran();
    majPartage(true);
    if (envoi) await envoi.replaceTrack(camera || null).catch(() => {});
  }

  async function basculerPartage() {
    if (pisteEcran) return arreterPartage();
    const c = pc;
    const envoi = emetteurImage();
    if (!envoi) return;
    let piste;
    try {
      piste = (await navigator.mediaDevices.getDisplayMedia({
        video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
        audio: false,
      })).getVideoTracks()[0];
    } catch (_) {
      return; // annulé dans la fenêtre du navigateur
    }
    if (pc !== c || pisteEcran) return piste.stop(); // raccroché entre-temps
    try {
      await envoi.replaceTrack(piste);
    } catch (_) {
      piste.stop();
      return signaler(new Error("Le partage d'écran n'a pas démarré. Réessayez."));
    }
    if (pc !== c) return piste.stop();
    pisteEcran = piste;
    piste.onended = () => pisteEcran === piste && arreterPartage(); // « Arrêter le partage » du navigateur
    annoncerEcran();
    majPartage(true);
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

  // ---------- Appels signalés par la base (idée de Kandjiep) ----------
  // Conversations à deux seulement. Le canal direct reste la voie principale : si la base échoue, l'appel continue.
  async function inscrireAppel(id, conv, destinataire, sdp, video) {
    if (!destinataire) return false;
    const rep = await sb.from("messagerie_appels").insert({
      id: id,
      conversation_id: conv,
      appelant_id: moi.user_id,
      destinataire_id: destinataire,
      type: video ? "video" : "audio",
      etat: "sonnerie",
      offre: sdp,
    });
    if (rep.error) console.warn("[appel] sonnerie par la base indisponible");
    return !rep.error;
  }

  async function repondreEnBase(id, sdp) {
    if (!id) return false;
    const rep = await sb.from("messagerie_appels").update({ etat: "accepte", reponse: sdp }).eq("id", id).select("id");
    return !rep.error && !!(rep.data && rep.data.length);
  }

  async function cloreAppel(id, etat) {
    try {
      await sb.from("messagerie_appels").update({ etat: etat, termine_le: new Date().toISOString() }).eq("id", id);
    } catch (_) {}
  }

  function sonnerDepuisBase(ligne) {
    if (!moi || !ligne || ligne.destinataire_id !== moi.user_id || ligne.etat !== "sonnerie" || !ligne.offre) return;
    if (pc || offreEntrante || appelId) return; // déjà en appel, ou déjà prévenu par le canal direct
    recevoirOffreAppel({
      id: ligne.id,
      de: ligne.appelant_id,
      conv: ligne.conversation_id,
      sdp: ligne.offre,
      video: ligne.type === "video",
    });
  }

  function suivreAppelEnBase(ligne) {
    if (!moi || !ligne) return;
    const fini = ligne.etat === "refuse" || ligne.etat === "termine";
    if (fini) appelsClos.add(ligne.id);
    if (ligne.id !== appelId) return;
    const autre = ligne.appelant_id === moi.user_id ? ligne.destinataire_id : ligne.appelant_id;
    if (fini) {
      raccrocherAppel(false, nomDe(autre) + (ligne.etat === "refuse" ? " a refusé l'appel." : " a terminé l'appel."), { dejaClos: true });
    } else if (ligne.etat === "accepte" && ligne.appelant_id === moi.user_id) {
      recevoirReponseAppel({ id: ligne.id, sdp: ligne.reponse }).catch(signaler);
    } else if (ligne.etat === "accepte" && offreEntrante) {
      raccrocherAppel(false, "Appel pris sur un autre de vos appareils.", { dejaClos: true });
    }
  }

  // Appel qui sonnait déjà au moment de la connexion.
  async function reprendreAppelEnAttente() {
    const rep = await sb
      .from("messagerie_appels")
      .select("*")
      .eq("destinataire_id", moi.user_id)
      .eq("etat", "sonnerie")
      .gte("cree_le", new Date(Date.now() - DELAI_SONNERIE_MS).toISOString())
      .order("cree_le", { ascending: false })
      .limit(1);
    if (!rep.error && rep.data && rep.data.length) sonnerDepuisBase(rep.data[0]);
  }

  function surveillerSonnerie(message) {
    if (timerSansReponse) clearTimeout(timerSansReponse);
    timerSansReponse = setTimeout(() => {
      timerSansReponse = null;
      raccrocherAppel(true, message);
    }, DELAI_SONNERIE_MS);
  }

  function formaterDuree(sec) {
    return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  }

  function arreterMinuteries() {
    if (timerSansReponse) clearTimeout(timerSansReponse);
    timerSansReponse = null;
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
    if (window.AlloGroupe) window.AlloGroupe.appelDeux(true);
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
      if (ev.candidate) {
        // Les candidats voyagent dans l'offre / la réponse (un seul message par sens), plus un par message.
        console.info("[appel] candidat local :", ev.candidate.type || "?");
      }
    };
    c.ontrack = (ev) => {
      if (!modeVideoAppel && ev.track.kind === "video") {
        // Appel audio : cette image ne sert qu'à un écran partagé, le son passe déjà par la balise audio.
        videoDistante.srcObject = new MediaStream([ev.track]);
        videoDistante.muted = true;
        videoDistante.play().catch(() => {});
        return;
      }
      const stream = (ev.streams && ev.streams[0]) || new MediaStream([ev.track]);
      // Un seul élément joue le son (sinon écho) : la vidéo en appel vidéo, la balise audio sinon.
      const cible = modeVideoAppel ? videoDistante : audioDistant;
      cible.srcObject = stream;
      cible.muted = false;
      cible.play().catch(() => {});
    };
    c.ondatachannel = (ev) => ev.channel.label === "ecran" && suivreVoieEcran(ev.channel);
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

  // Ma caméra dans l'appel à deux : allumée ou coupée.
  function cameraAllumee() {
    const piste = fluxLocal && fluxLocal.getVideoTracks()[0];
    return !!piste && piste.readyState === "live" && piste.enabled;
  }

  async function demarrerAppel(avecVideo) {
    if (!conversationActive || !moi) return;
    if (window.AlloGroupe) {
      const conv = conversations.find((x) => x.id === conversationActive);
      if (conv && conv.type === "canal") return window.AlloGroupe.lancer(!!avecVideo);
      if (window.AlloGroupe.enAppel()) return signaler(new Error("Quittez d'abord l'appel de groupe."));
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      signaler(new Error("Les appels audio/vidéo ne sont pas pris en charge par ce navigateur."));
      return;
    }
    try {
      preparerSon();
      raccrocherAppel(false);
      const convAppel = conversationActive;
      const destinataire = autreMembre(conversations.find((x) => x.id === convAppel));
      modeVideoAppel = !!avecVideo;
      const icePromesse = recupererIceServers();
      fluxLocal = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: modeVideoAppel ? { width: { ideal: 1280, min: 640 }, height: { ideal: 720, min: 360 }, frameRate: { ideal: 30, max: 30 }, facingMode: "user" } : false,
      });
      if (modeVideoAppel) {
        videoLocale.srcObject = fluxLocal;
        videoLocale.play().catch(() => {});
      }
      pc = creerConnexionWebRTC(await icePromesse);
      fluxLocal.getTracks().forEach((t) => pc.addTrack(t, fluxLocal));
      reserverImage(pc);
      suivreVoieEcran(pc.createDataChannel("ecran"));
      majBoutonsImage();
      appelStatut.textContent = "Préparation de l'appel…";
      majControlesAppel("sortant");
      if (modeVideoAppel) appelVideos.hidden = false;
      const offre = await pc.createOffer();
      await pc.setLocalDescription(offre);
      if (!(await attendreCanalPret())) throw new ErreurAppel("La messagerie n'est pas encore connectée : patientez quelques secondes et réessayez.");
      await attendreCollecteIce(pc);
      if (!pc) return; // raccroché pendant l'attente
      const sdp = pc.localDescription;
      if (conversationActive !== convAppel) throw new ErreurAppel("Appel annulé : vous avez changé de conversation.");
      accuseOffre = false;
      reponseRecue = false;
      const id = crypto.randomUUID();
      appelId = id;
      appelConv = convAppel;
      const offreSdp = { type: sdp.type, sdp: sdp.sdp };
      const direct = diffuserControle("appel-offre", { id: id, sdp: offreSdp, video: modeVideoAppel }).then(() => null, (e) => e);
      const enBase = await inscrireAppel(id, convAppel, destinataire, offreSdp, modeVideoAppel);
      const erreurDirecte = await direct;
      if (appelId !== id) {
        if (enBase) cloreAppel(id, "termine"); // raccroché pendant l'envoi
        return;
      }
      if (erreurDirecte && !enBase) throw erreurDirecte;
      if (reponseRecue) return; // déjà accepté
      surveillerSonnerie("Pas de réponse.");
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

  function recevoirOffreAppel(payload) {
    if (pc || (payload.id && (payload.id === appelId || appelsClos.has(payload.id)))) return;
    if (window.AlloGroupe && window.AlloGroupe.enAppel()) {
      afficher(msgEtat, nomDe(payload.de) + " vous appelle : vous êtes déjà dans un appel de groupe.", false);
      return;
    }
    offreEntrante = payload;
    appelId = payload.id || null;
    appelConv = payload.conv || conversationActive;
    if (appelConv === conversationActive) diffuser("appel-recu");
    surveillerSonnerie("Appel manqué de " + nomDe(payload.de) + ".");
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
      const conv = appelConv;
      offreEntrante = null;
      arreterSonnerie();
      if (timerSansReponse) clearTimeout(timerSansReponse);
      timerSansReponse = null;
      if (conv && conv !== conversationActive) {
        // L'appel vient d'une autre conversation : on l'ouvre (le brouillon en cours est gardé).
        arreterEnregistrementVocal(true);
        if (!conversations.some((c) => c.id === conv)) await chargerConversations();
        await ouvrirConversation(conv).catch(signaler);
      }
      modeVideoAppel = !!payload.video;
      const icePromesse = recupererIceServers();
      fluxLocal = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: modeVideoAppel ? { width: { ideal: 1280, min: 640 }, height: { ideal: 720, min: 360 }, frameRate: { ideal: 30, max: 30 }, facingMode: "user" } : false,
      });
      if (modeVideoAppel) {
        videoLocale.srcObject = fluxLocal;
        videoLocale.play().catch(() => {});
      }
      const relais = await icePromesse;
      if (payload.id && appelId !== payload.id) {
        // l'appel s'est terminé pendant la préparation
        fluxLocal && fluxLocal.getTracks().forEach((t) => t.stop());
        fluxLocal = null;
        return;
      }
      pc = creerConnexionWebRTC(relais);
      fluxLocal.getTracks().forEach((t) => pc.addTrack(t, fluxLocal));
      await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      await viderIceEnAttente();
      reserverImage(pc);
      majBoutonsImage();
      const reponse = await pc.createAnswer();
      await pc.setLocalDescription(reponse);
      appelStatut.textContent = modeVideoAppel ? "🎥 Connexion vidéo en cours…" : "📞 Connexion audio en cours…";
      majControlesAppel("actif");
      surveillerConnexion();
      await attendreCollecteIce(pc);
      if (!pc) return; // raccroché pendant l'attente
      const reponseSdp = { type: pc.localDescription.type, sdp: pc.localDescription.sdp };
      const enBase = await repondreEnBase(payload.id, reponseSdp);
      if (!pc) {
        if (enBase) cloreAppel(payload.id, "termine");
        return;
      }
      try {
        if (!(await attendreCanalPret())) throw new ErreurAppel("La messagerie n'est pas encore connectée : patientez quelques secondes et réessayez.");
        if (conversationActive === conv) await diffuserControle("appel-reponse", { id: payload.id, sdp: reponseSdp });
      } catch (e) {
        if (!enBase) throw e;
      }
    } catch (err) {
      raccrocherAppel(true);
      signaler(err instanceof ErreurAppel ? err : (err && /^envoi /.test(err.message || "")
        ? new Error("La réponse à l'appel n'a pas pu être envoyée (connexion à la messagerie). Réessayez.")
        : new Error("Impossible d'accepter l'appel : vérifiez les autorisations micro/caméra.")));
    }
  }

  async function recevoirReponseAppel(payload) {
    // La réponse peut arriver par le canal direct et par la base : on n'en garde qu'une.
    if (!pc || !payload.sdp || reponseRecue || (payload.id && payload.id !== appelId)) return;
    if (pc.signalingState !== "have-local-offer") return;
    reponseRecue = true;
    if (timerSansReponse) clearTimeout(timerSansReponse);
    timerSansReponse = null;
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

  function raccrocherAppel(notifierPair, infoFin, options) {
    const opt = options || {};
    const id = appelId;
    // Le message de fin ne part que dans la conversation de l'appel.
    if (notifierPair && (!appelConv || appelConv === conversationActive)) diffuser("appel-fin", id ? { id: id } : {});
    appelId = null;
    appelConv = null;
    let cloture = Promise.resolve();
    if (id) {
      appelsClos.add(id);
      if (!opt.dejaClos) cloture = cloreAppel(id, opt.etat || "termine");
    }
    arreterMinuteries();
    if (pc) {
      try { pc.close(); } catch (_) {}
      pc = null;
    }
    if (pisteEcran) pisteEcran.stop();
    pisteEcran = null;
    voieEcran = null;
    ecranDistant = false;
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
    return cloture;
  }

  if (btnAppelAudio) btnAppelAudio.addEventListener("click", () => demarrerAppel(false));
  if (btnAppelVideo) btnAppelVideo.addEventListener("click", () => demarrerAppel(true));
  if (btnAppelAccepter) btnAppelAccepter.addEventListener("click", () => accepterAppel());
  if (btnAppelRefuser) btnAppelRefuser.addEventListener("click", () => raccrocherAppel(true, "", { etat: "refuse" }));
  if (btnAppelRaccrocher) btnAppelRaccrocher.addEventListener("click", () => raccrocherAppel(true));
  if (btnAppelMicro) {
    btnAppelMicro.addEventListener("click", () => {
      if (!fluxLocal) return;
      const track = fluxLocal.getAudioTracks()[0];
      if (!track) return;
      track.enabled = !track.enabled;
      majBoutonsImage();
    });
  }
  if (btnAppelCamera) {
    btnAppelCamera.addEventListener("click", () => {
      if (!fluxLocal) return;
      const track = fluxLocal.getVideoTracks()[0];
      if (!track) return;
      track.enabled = !track.enabled;
      majBoutonsImage();
    });
  }

  if (btnAppelEcran) btnAppelEcran.addEventListener("click", () => basculerPartage());

  function selectionnerFichier(inputEl) {
    const choisi = inputEl.files && inputEl.files[0];
    if (!choisi) return;
    const mime = typeDe(choisi);
    if (!mime || !choisi.size || choisi.size > TAILLE_MAX) {
      inputEl.value = "";
      signaler(new Error("Fichier refusé : image, PDF, Word, Excel, texte, CSV, ZIP ou audio (10 Mo au maximum)."));
      return;
    }
    afficher(msgEtat, "", false);
    fichier = choisi.type === mime ? choisi : new File([choisi], choisi.name, { type: mime });
    rendreBarres();
  }

  champFichier.addEventListener("change", () => selectionnerFichier(champFichier));
  if (champPhoto) champPhoto.addEventListener("change", () => selectionnerFichier(champPhoto));
  if (champImage) champImage.addEventListener("change", () => selectionnerFichier(champImage));

  const btnSaisiePlus = $("btn-saisie-plus");
  const menuSaisiePlus = $("saisie-menu-plus");
  function fermerMenuSaisiePlus() {
    if (!menuSaisiePlus || !btnSaisiePlus) return;
    menuSaisiePlus.hidden = true;
    btnSaisiePlus.setAttribute("aria-expanded", "false");
  }
  if (btnSaisiePlus && menuSaisiePlus) {
    btnSaisiePlus.addEventListener("click", (e) => {
      e.stopPropagation();
      const ouvrir = menuSaisiePlus.hidden;
      menuSaisiePlus.hidden = !ouvrir;
      btnSaisiePlus.setAttribute("aria-expanded", String(ouvrir));
    });
    menuSaisiePlus.querySelectorAll(".saisie-menu-item").forEach((el) => {
      el.addEventListener("click", () => setTimeout(fermerMenuSaisiePlus, 0));
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest || !e.target.closest(".saisie-plus-enveloppe")) fermerMenuSaisiePlus();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") fermerMenuSaisiePlus();
    });
  }

  champMessage.addEventListener("input", function () {
    ajusterHauteurSaisie();
    majBoutonDroit();
    const maintenant = Date.now();
    if (maintenant - dernierEnvoiFrappe < 2000) return;
    dernierEnvoiFrappe = maintenant;
    diffuser("frappe");
  });
  champMessage.addEventListener("focus", function () {
    if (window.innerWidth <= 800) {
      setTimeout(() => formEnvoi.scrollIntoView({ block: "nearest", behavior: "smooth" }), 180);
    }
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => {
      if (document.activeElement === champMessage && window.innerWidth <= 800) {
        formEnvoi.scrollIntoView({ block: "nearest" });
      }
    });
  }

  champMessage.addEventListener("keydown", function (e) {
    // Sur ordinateur : Entrée envoie, Maj+Entrée va à la ligne. Sur téléphone, Entrée va à la ligne.
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && window.matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      formEnvoi.requestSubmit();
    }
  });

  if (btnProfil && elMeta) {
    btnProfil.addEventListener("click", (e) => {
      e.stopPropagation();
      const ouvrir = elMeta.hidden;
      fermerBullesEntete(elMeta);
      elMeta.hidden = !ouvrir;
      btnProfil.setAttribute("aria-expanded", String(ouvrir));
    });
  }

  btnNotif.addEventListener("click", async function (e) {
    e.stopPropagation();
    preparerSon();
    if (!("Notification" in window)) return;
    if (Notification.permission === "denied") {
      if (bulleNotifAide) {
        const ouvrir = bulleNotifAide.hidden;
        fermerBullesEntete(bulleNotifAide);
        bulleNotifAide.textContent = "Les notifications sont bloquées par votre navigateur. Cliquez sur le cadenas dans la barre d'adresse, autorisez les notifications, puis rechargez la page.";
        bulleNotifAide.hidden = !ouvrir;
      }
      return;
    }
    if (Notification.permission === "granted") {
      choisirNotif(!notifCoupees);
      if (bulleNotifAide) {
        fermerBullesEntete(bulleNotifAide);
        bulleNotifAide.textContent = notifCoupees
          ? "Notifications des messages coupées sur cet appareil. Les appels sonnent toujours. Cliquez encore sur la cloche pour les remettre."
          : "Notifications des messages activées. Cliquez encore sur la cloche pour les couper.";
        bulleNotifAide.hidden = false;
      }
      if (!notifCoupees) son();
      return;
    }
    fermerBullesEntete();
    await Notification.requestPermission();
    if (Notification.permission === "granted") choisirNotif(false);
    majBoutonNotif();
    if (Notification.permission === "granted") son();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest(".msg-profil-enveloppe, .msg-notif-enveloppe")) {
      fermerBullesEntete();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fermerBullesEntete();
  });

  if (window.AlloBulle && window.AlloBulle.styliserEntetes) {
    window.AlloBulle.styliserEntetes();
  }

  btnRetour.addEventListener("click", () => cadre.classList.remove("fil-ouvert"));
  const btnSidebar = document.getElementById("btn-sidebar-toggle");
  if (btnSidebar) {
    const majSidebar = (cachee) => {
      cadre.classList.toggle("sidebar-cachee", cachee);
      btnSidebar.setAttribute("aria-expanded", String(!cachee));
      const lib = cachee ? "Afficher la liste des conversations" : "Masquer la liste des conversations";
      btnSidebar.setAttribute("aria-label", lib);
      btnSidebar.setAttribute("data-tip", cachee ? "Afficher la liste" : "Masquer la liste");
      btnSidebar.removeAttribute("title");
    };
    try { if (localStorage.getItem("allo-msg-sidebar") === "0") majSidebar(true); } catch (_) {}
    btnSidebar.addEventListener("click", () => {
      const cachee = !cadre.classList.contains("sidebar-cachee");
      majSidebar(cachee);
      try { localStorage.setItem("allo-msg-sidebar", cachee ? "0" : "1"); } catch (_) {}
    });
  }
  document.addEventListener("pointerdown", preparerSon);
  window.addEventListener("focus", () => marquerLu().catch(() => {}));
  document.addEventListener("visibilitychange", () => marquerLu().catch(() => {}));

  btnDeconnexion.addEventListener("click", async function () {
    await raccrocherAppel(true); // l'autre personne est prévenue avant la déconnexion
    await sb.auth.signOut();
    montrerConnexion();
    afficher(msgConnexion, "Vous êtes déconnecté.", false);
  });

  // Déconnexion faite dans un autre onglet.
  sb.auth.onAuthStateChange((evenement, session) => {
    if (session && session.access_token) jetonAcces = session.access_token;
    if (evenement === "SIGNED_OUT" && moi) montrerConnexion();
  });

  window.AlloMessagerieRecherche = {
    async chercherPartout(terme) {
      if (!moi || !terme) return [];
      const propre = String(terme).trim().replace(/[%_\\]/g, "");
      if (propre.length < 2) return [];
      const rep = await sb
        .from("messagerie_messages")
        .select("id, conversation_id, auteur_id, contenu, cree_le")
        .is("supprime_le", null)
        .ilike("contenu", "%" + propre + "%")
        .order("cree_le", { ascending: false })
        .limit(25);
      if (rep.error || !Array.isArray(rep.data)) return [];
      const convParId = new Map(conversations.map((c) => [c.id, c]));
      return rep.data
        .filter((m) => convParId.has(m.conversation_id))
        .map((m) => ({
          id: m.id,
          conversation_id: m.conversation_id,
          titre: titreDe(convParId.get(m.conversation_id)),
          auteur: nomDe(m.auteur_id),
          contenu: m.contenu || "",
          cree_le: m.cree_le || "",
        }));
    },
    async allerAuMessage(convId, msgId) {
      if (!moi || !convId) return;
      await ouvrirConversation(convId);
      const el = document.querySelector('#liste-messages .messagerie-bulle[data-msg-id="' + CSS.escape(String(msgId)) + '"]');
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.remove("msg-surligne");
        void el.offsetWidth;
        el.classList.add("msg-surligne");
        setTimeout(() => el.classList.remove("msg-surligne"), 2200);
      }
    },
  };

  demarrer();
})();
