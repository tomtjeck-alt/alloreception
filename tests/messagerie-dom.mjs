import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function creerElement(doc, balise) {
  const el = {
    tagName: String(balise || "div").toUpperCase(),
    children: [],
    parent: null,
    attrs: {},
    style: {},
    className: "",
    hidden: false,
    disabled: false,
    value: "",
    type: "",
    id: "",
    files: [],
    src: "",
    alt: "",
    href: "",
    download: "",
    srcObject: null,
    scrollTop: 0,
    scrollHeight: 0,
    clientHeight: 0,
    listeners: {},
    classList: {
      add(nom) {
        const parts = new Set(String(el.className || "").split(/\s+/).filter(Boolean));
        parts.add(nom);
        el.className = [...parts].join(" ");
      },
      remove(nom) {
        el.className = String(el.className || "")
          .split(/\s+/)
          .filter((x) => x && x !== nom)
          .join(" ");
      },
    },
    appendChild(enfant) {
      enfant.parent = el;
      el.children.push(enfant);
      return enfant;
    },
    addEventListener(nom, fn) {
      el.listeners[nom] = el.listeners[nom] || [];
      el.listeners[nom].push(fn);
    },
    setAttribute(nom, val) {
      el.attrs[nom] = String(val);
    },
    getAttribute(nom) {
      return el.attrs[nom];
    },
    click() {
      return el.dispatch("click", { preventDefault() {} });
    },
    focus() {},
    remove() {},
    play() { return Promise.resolve(); },
    reset() {},
    requestSubmit() {
      return el.dispatch("submit", { preventDefault() {} });
    },
    async dispatch(nom, event) {
      const fns = el.listeners[nom] || [];
      for (const fn of fns) await fn(event || { preventDefault() {} });
      await new Promise((r) => setTimeout(r, 20));
    },
  };

  Object.defineProperty(el, "textContent", {
    get() {
      if (!el.children.length) return el._text || "";
      return el.children.map((c) => c.textContent).join("");
    },
    set(val) {
      el._text = String(val == null ? "" : val);
      el.children = [];
    },
  });

  return el;
}

export function chargerIds(html) {
  const ids = {};
  const re = /id="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) ids[m[1]] = true;
  return ids;
}

export async function demarrerPage(options = {}) {
  const html = fs.readFileSync(path.join(racine, "messagerie.html"), "utf8");
  const js = fs.readFileSync(path.join(racine, "messagerie.js"), "utf8");
  const ids = chargerIds(html);
  const elements = {};
  const document = {
    hidden: false,
    title: "Messagerie",
    hasFocus() { return true; },
    getElementById(id) {
      if (!ids[id] && !elements[id]) return null;
      if (!elements[id]) {
        elements[id] = creerElement(document, "div");
        elements[id].id = id;
      }
      return elements[id];
    },
    createElement(balise) {
      return creerElement(document, balise);
    },
    addEventListener() {},
  };

  [
    "bloc-connexion",
    "bloc-messagerie",
    "zone-compte",
    "btn-deconnexion",
    "message",
    "msg-etat",
    "form-connexion",
    "form-nouvelle",
    "form-envoi",
    "choix-membre",
    "cadre",
    "liste-canaux",
    "liste-conversations",
    "liste-messages",
    "statut-fil",
    "frappe",
    "barre-edition",
    "barre-reponse",
    "btn-vocal",
    "btn-notif",
    "form-inviter",
    "inviter-courriel",
    "inviter-nom",
    "appel-statut",
    "appel-duree",
    "btn-appel-accepter",
    "btn-appel-refuser",
    "btn-appel-micro",
    "btn-appel-camera",
    "btn-appel-raccrocher",
    "appel-videos",
    "video-distante",
    "video-locale",
    "audio-distant",
    "titre-fil",
    "champ-message",
    "btn-envoyer",
    "btn-retour",
    "btn-photo",
    "btn-image",
    "btn-fichier",
    "champ-photo",
    "champ-image",
    "champ-fichier",
    "barre-fichier",
    "btn-appel-audio",
    "btn-appel-video",
    "zone-appel",
    "appel-titre",
    "video-distant",
    "video-local",
    "btn-accepter-appel",
    "btn-refuser-appel",
    "btn-raccrocher",
    "msg-nom",
    "msg-meta",
  ].forEach((id) => document.getElementById(id));

  document.getElementById("bloc-messagerie").hidden = true;
  document.getElementById("btn-deconnexion").hidden = true;
  document.getElementById("form-envoi").hidden = true;
  document.getElementById("barre-fichier").hidden = true;
  document.getElementById("btn-appel-audio").hidden = true;
  document.getElementById("btn-appel-video").hidden = true;
  document.getElementById("zone-appel").hidden = true;
  document.getElementById("btn-appel-accepter").hidden = true;
  document.getElementById("btn-appel-refuser").hidden = true;
  document.getElementById("btn-appel-raccrocher").hidden = true;
  document.getElementById("form-inviter").hidden = true;
  document.getElementById("liste-messages").offsetParent = document.body || {};
  document.getElementById("champ-photo").files = [];
  document.getElementById("champ-image").files = [];
  document.getElementById("champ-fichier").files = [];
  document.body = creerElement(document, "body");
  document.getElementById("form-connexion").courriel = { value: options.courriel || "un@alloreception.ca" };
  document.getElementById("form-connexion").motdepasse = { value: options.motdepasse || "x" };

  const store = options.store;
  if (!store.fichiers) store.fichiers = {};
  if (!store.messagerie_appels) store.messagerie_appels = [];
  if (!store.messagerie_appels_ice) store.messagerie_appels_ice = [];
  const inserts = [];
  const uploads = [];
  const medias = [];
  const connexions = [];
  const canalHandlers = [];
  const canalMajHandlers = [];
  const canalBroadcasts = [];
  const diffusions = [];

  function requete(table) {
    const etat = { table, filtres: {}, ordre: null };
    const api = {
      select() { return api; },
      eq(champ, val) { etat.filtres[champ] = val; return api; },
      order() { return api; },
      limit() { return api; },
      maybeSingle: async () => {
        const rows = lire(table, etat.filtres);
        return { data: rows[0] || null, error: null };
      },
      then(resolve, reject) {
        return Promise.resolve({ data: lire(table, etat.filtres), error: null }).then(resolve, reject);
      },
    };
    return api;
  }

  function lire(table, filtres) {
    let rows = store[table] || [];
    Object.entries(filtres).forEach(([k, v]) => {
      rows = rows.filter((r) => r[k] === v);
    });
    return rows;
  }

  const sb = {
    auth: {
      async getSession() {
        return { data: { session: options.session || null } };
      },
      async signInWithPassword({ email }) {
        return {
          data: { user: { id: options.userId || "u1", email } },
          error: null,
        };
      },
      async signOut() {},
      onAuthStateChange() {},
    },
    from(table) {
      return {
        select() { return requete(table); },
        insert(ligne) {
          if (!store[table]) store[table] = [];
          const prefix =
            table === "messagerie_appels" ? "appel-" : table === "messagerie_appels_ice" ? "ice-" : "msg-";
          const row = {
            id: prefix + (store[table].length + 1),
            cree_le: new Date().toISOString(),
            ...ligne,
          };
          if (table === "messagerie_messages") {
            row.lu = false;
            row.lu_le = null;
          }
          store[table].push(row);
          inserts.push(row);
          const resultat = {
            select() {
              return {
                async maybeSingle() {
                  return { data: row, error: null };
                },
              };
            },
            then(resolve, reject) {
              return Promise.resolve({ data: row, error: null }).then(resolve, reject);
            },
          };
          return resultat;
        },
        delete() {
          const etatDel = { filtres: {} };
          const apiDel = {
            match(filtres) {
              Object.assign(etatDel.filtres, filtres);
              return apiDel;
            },
            eq(champ, val) {
              etatDel.filtres[champ] = val;
              return apiDel;
            },
            then(resolve, reject) {
              const avant = (store[table] || []).slice();
              store[table] = avant.filter((r) => !Object.entries(etatDel.filtres).every(([k, v]) => r[k] === v));
              return Promise.resolve({ data: null, error: null }).then(resolve, reject);
            },
          };
          return apiDel;
        },
        update(patch) {
          const etatMaj = { filtres: {} };
          const apiMaj = {
            eq(champ, val) {
              etatMaj.filtres[champ] = val;
              const rows = lire(table, etatMaj.filtres);
              rows.forEach((r) => Object.assign(r, patch));
              return apiMaj;
            },
            select() {
              return apiMaj;
            },
            async maybeSingle() {
              const rows = lire(table, etatMaj.filtres);
              rows.forEach((r) => Object.assign(r, patch));
              return { data: rows[0] || null, error: null };
            },
            then(resolve, reject) {
              const rows = lire(table, etatMaj.filtres);
              rows.forEach((r) => Object.assign(r, patch));
              return Promise.resolve({ data: rows, error: null }).then(resolve, reject);
            },
          };
          return apiMaj;
        },
      };
    },
    async rpc(nom, args) {
      if (nom === "messagerie_est_autorise") return { data: true, error: null };
      if (nom === "messagerie_non_lus") {
        const moi = options.userId || "u1";
        const map = {};
        store.messagerie_messages.forEach((m) => {
          if (m.auteur_id !== moi && !m.lu) map[m.conversation_id] = (map[m.conversation_id] || 0) + 1;
        });
        return {
          data: Object.entries(map).map(([conversation_id, nb]) => ({ conversation_id, nb })),
          error: null,
        };
      }
      if (nom === "messagerie_ouvrir_duo") return { data: "conv-1", error: null };
      if (nom === "messagerie_ajouter_membre") {
        return { data: "u-invite", error: options.role === "admin" ? null : { message: "Seuls les administrateurs peuvent ajouter un membre." } };
      }
      if (nom === "messagerie_marquer_lu") {
        const moi = options.userId || "u1";
        store.messagerie_messages.forEach((m) => {
          if (m.conversation_id === args.p_conv && m.auteur_id !== moi) {
            m.lu = true;
            m.lu_le = new Date().toISOString();
          }
        });
        return { data: 1, error: null };
      }
      return { data: null, error: { message: "rpc inconnue" } };
    },
    channel() {
      const canal = {
        on(type, filtre, fn) {
          if (type === "postgres_changes" && filtre && filtre.table === "messagerie_messages" && filtre.event === "INSERT") {
            canalHandlers.push(fn);
          }
          if (type === "postgres_changes" && filtre && filtre.table === "messagerie_messages" && filtre.event === "UPDATE") {
            canalMajHandlers.push(fn);
          }
          if (type === "broadcast") {
            canalBroadcasts.push({ event: filtre && filtre.event, fn });
          }
          return canal;
        },
        subscribe(cb) {
          if (typeof cb === "function") cb("SUBSCRIBED");
          return canal;
        },
        send(msg) {
          diffusions.push(msg);
          return Promise.resolve("ok");
        },
        presenceState() { return {}; },
        track() {},
      };
      return canal;
    },
    removeChannel() {},
    removeAllChannels() {},
    realtime: { async setAuth() {} },
    functions: { async invoke() { return { data: { iceServers: [] }, error: null }; } },
    storage: {
      from(bucket) {
        return {
          async upload(chemin, fichier, opts) {
            if (options.echecUpload) return { data: null, error: { message: "upload refuse" } };
            store.fichiers[chemin] = { bucket, fichier, opts };
            uploads.push({ chemin, nom: fichier && fichier.name, type: opts && opts.contentType });
            return { data: { path: chemin }, error: null };
          },
          async download(chemin) {
            const piece = store.fichiers[chemin];
            if (!piece) return { data: null, error: { message: "introuvable" } };
            return { data: piece.fichier || { size: 1, type: "application/octet-stream" }, error: null };
          },
        };
      },
    },
  };

  function creerFlux(contraintes) {
    const pistes = [{ kind: "audio", stop() { this.arretee = true; }, arretee: false }];
    if (contraintes && contraintes.video) {
      pistes.push({ kind: "video", stop() { this.arretee = true; }, arretee: false });
    }
    return {
      contraintes,
      getTracks() { return pistes; },
      getAudioTracks() { return pistes.filter((p) => p.kind === "audio"); },
      getVideoTracks() { return pistes.filter((p) => p.kind === "video"); },
    };
  }

  function ConnexionPeer() {
    const pc = {
      localDescription: null,
      remoteDescription: null,
      iceGatheringState: "complete",
      iceConnectionState: "new",
      connectionState: "new",
      onicecandidate: null,
      ontrack: null,
      addEventListener() {},
      removeEventListener() {},
      pistes: [],
      candidats: [],
      ferme: false,
      addTrack(piste) { pc.pistes.push(piste); },
      async createOffer() { return { type: "offer", sdp: "v=0 offre-test" }; },
      async createAnswer() { return { type: "answer", sdp: "v=0 reponse-test" }; },
      async setLocalDescription(desc) {
        pc.localDescription = desc;
        if (pc.onicecandidate) {
          pc.onicecandidate({
            candidate: {
              candidate: "candidate:1 1 UDP 1 127.0.0.1 9 typ host",
              sdpMid: "0",
              sdpMLineIndex: 0,
              toJSON() {
                return { candidate: this.candidate, sdpMid: this.sdpMid, sdpMLineIndex: this.sdpMLineIndex };
              },
            },
          });
        }
      },
      async setRemoteDescription(desc) { pc.remoteDescription = desc; },
      async addIceCandidate(candidat) { pc.candidats.push(candidat); },
      close() { pc.ferme = true; },
    };
    connexions.push(pc);
    return pc;
  }

  const navigator = {
    mediaDevices: {
      async getUserMedia(contraintes) {
        if (options.echecMedia) throw new Error("micro refuse");
        const flux = creerFlux(contraintes);
        medias.push(flux);
        return flux;
      },
    },
  };

  function Notification() {}
  Notification.permission = "default";
  Notification.requestPermission = async () => "default";
  const window = {
    ALLO_CONFIG: { supabaseUrl: "https://example.supabase.co", supabaseCleAnon: "anon-test" },
    supabase: { createClient: () => sb },
    MessagerieInterne: null,
    RTCPeerConnection: ConnexionPeer,
    RTCIceCandidate: function RTCIceCandidate(c) { this.candidat = c; },
    RTCSessionDescription: function RTCSessionDescription(d) { this.type = d && d.type; this.sdp = d && d.sdp; },
    MediaStream: function MediaStream(pistes) { this.pistes = pistes || []; },
    Notification,
    navigator,
    focus() {},
    addEventListener() {},
    matchMedia() { return { matches: false }; },
  };

  let blobNo = 0;
  const context = {
    window,
    document,
    navigator,
    Notification,
    RTCPeerConnection: window.RTCPeerConnection,
    RTCIceCandidate: window.RTCIceCandidate,
    RTCSessionDescription: window.RTCSessionDescription,
    MediaStream: window.MediaStream,
    console,
    setInterval: () => 1,
    clearInterval() {},
    setTimeout: (fn, ms) => {
      if (!ms || ms < 50) fn();
      return 1;
    },
    clearTimeout() {},
    Date,
    crypto: { randomUUID: () => "uuid-test-" + (uploads.length + 1) },
    URL: {
      createObjectURL() {
        blobNo += 1;
        return "blob:test-" + blobNo;
      },
      revokeObjectURL() {},
    },
  };
  context.window = window;
  vm.createContext(context);
  vm.runInContext(js, context);
  await new Promise((r) => setTimeout(r, 20));

  return { document, window, store, inserts, uploads, medias, connexions, canalHandlers, canalMajHandlers, canalBroadcasts, diffusions, html };
}
