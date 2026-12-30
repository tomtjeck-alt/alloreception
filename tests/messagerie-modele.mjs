// Modèle local du schéma de messagerie, pour les tests sans serveur.
export const TAILLE_MAX = 10 * 1024 * 1024;
export const TYPES_AUTORISES = {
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

export function creerBase() {
  return {
    utilisateurs: new Map(),
    conversations: new Map(),
    participants: [],
    messages: [],
    fichiers: new Map(),
  };
}

export function ajouterUtilisateur(base, user) {
  if (!/^[a-z0-9._%+-]+@alloreception\.ca$/i.test(user.courriel)) {
    throw new Error("Courriel professionnel requis.");
  }
  const role = user.role === "admin" ? "admin" : "membre";
  base.utilisateurs.set(user.user_id, {
    user_id: user.user_id,
    courriel: user.courriel,
    nom_affiche: user.nom_affiche,
    actif: user.actif !== false,
    role,
  });
}

export function ajouterMembre(base, moi, user) {
  const admin = base.utilisateurs.get(moi);
  if (!admin || !admin.actif || admin.role !== "admin") {
    throw new Error("Seuls les administrateurs peuvent ajouter un membre.");
  }
  ajouterUtilisateur(base, { ...user, role: "membre" });
  return user.user_id;
}

export function ouvrirDuo(base, moi, autre) {
  const a = base.utilisateurs.get(moi);
  const b = base.utilisateurs.get(autre);
  if (!a || !a.actif) throw new Error("Accès réservé aux membres inscrits.");
  if (!autre || autre === moi) throw new Error("Choisissez un autre membre.");
  if (!b || !b.actif) throw new Error("Ce compte n'est pas autorisé dans la messagerie interne.");

  const vmin = moi < autre ? moi : autre;
  const vmax = moi < autre ? autre : moi;
  for (const conv of base.conversations.values()) {
    if (conv.membre_min === vmin && conv.membre_max === vmax) return conv.id;
  }

  const id = "conv-" + (base.conversations.size + 1);
  base.conversations.set(id, {
    id,
    membre_min: vmin,
    membre_max: vmax,
    cree_par: moi,
    cree_le: new Date().toISOString(),
    dernier_message_le: null,
  });
  base.participants.push({ conversation_id: id, user_id: vmin });
  base.participants.push({ conversation_id: id, user_id: vmax });
  return id;
}

export function envoyerMessage(base, moi, conversationId, contenu, fichier) {
  const texte = String(contenu || "").trim();
  if (texte.length > 4000) {
    throw new Error("Le message doit contenir au plus 4000 caractères.");
  }
  if (!texte && !fichier) {
    throw new Error("Écrivez un message ou joignez une image, une photo ou un fichier.");
  }
  const participe = base.participants.some((p) => p.conversation_id === conversationId && p.user_id === moi);
  if (!participe) throw new Error("Accès réservé aux participants.");

  let piece = null;
  if (fichier) {
    const type = String(fichier.type || "");
    const nom = String(fichier.name || "").trim();
    const taille = Number(fichier.size || 0);
    if (!TYPES_AUTORISES[type]) throw new Error("Ce type de fichier n'est pas accepté.");
    if (!nom) throw new Error("Le fichier doit avoir un nom.");
    if (taille < 1 || taille > TAILLE_MAX) throw new Error("Le fichier doit faire 10 Mo au maximum.");
    const chemin = conversationId + "/msg-" + (base.messages.length + 1) + "." + TYPES_AUTORISES[type];
    piece = {
      fichier_chemin: chemin,
      fichier_nom: nom.slice(0, 200),
      fichier_type: type,
      fichier_taille: taille,
    };
    base.fichiers.set(chemin, { ...piece, conversation_id: conversationId });
  }

  const message = {
    id: "msg-" + (base.messages.length + 1),
    conversation_id: conversationId,
    auteur_id: moi,
    contenu: texte,
    cree_le: new Date().toISOString(),
    lu: false,
    lu_le: null,
    fichier_chemin: piece ? piece.fichier_chemin : null,
    fichier_nom: piece ? piece.fichier_nom : null,
    fichier_type: piece ? piece.fichier_type : null,
    fichier_taille: piece ? piece.fichier_taille : null,
  };
  base.messages.push(message);
  const conv = base.conversations.get(conversationId);
  if (conv) conv.dernier_message_le = message.cree_le;
  return message;
}

export function recevoirMessages(base, moi, conversationId) {
  const participe = base.participants.some((p) => p.conversation_id === conversationId && p.user_id === moi);
  if (!participe) throw new Error("Accès réservé aux participants.");
  return base.messages
    .filter((m) => m.conversation_id === conversationId)
    .slice()
    .sort((a, b) => a.cree_le.localeCompare(b.cree_le));
}

export function compterNonLus(base, moi, conversationId) {
  return base.messages.filter(
    (m) => m.conversation_id === conversationId && m.auteur_id !== moi && m.lu === false
  ).length;
}

export function marquerLu(base, moi, conversationId) {
  const participe = base.participants.some((p) => p.conversation_id === conversationId && p.user_id === moi);
  if (!participe) throw new Error("Accès réservé aux participants.");
  let n = 0;
  const maintenant = new Date().toISOString();
  for (const m of base.messages) {
    if (m.conversation_id === conversationId && m.auteur_id !== moi && m.lu === false) {
      m.lu = true;
      m.lu_le = maintenant;
      n += 1;
    }
  }
  return n;
}
