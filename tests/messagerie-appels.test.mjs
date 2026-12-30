import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { demarrerPage } from "./messagerie-dom.mjs";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function magasin() {
  return {
    messagerie_utilisateurs: [
      { user_id: "u1", courriel: "un@alloreception.ca", nom_affiche: "Un", actif: true },
      { user_id: "u2", courriel: "deux@alloreception.ca", nom_affiche: "Deux", actif: true },
    ],
    messagerie_conversations: [
      { id: "conv-1", membre_min: "u1", membre_max: "u2", dernier_message_le: null, cree_le: "2026-12-23T12:00:00Z" },
    ],
    messagerie_messages: [],
    messagerie_appels: [],
    messagerie_appels_ice: [],
    fichiers: {},
  };
}

async function pageConnectee(userId = "u1", email = "un@alloreception.ca") {
  const page = await demarrerPage({
    store: magasin(),
    session: { user: { id: userId, email } },
    userId,
  });
  await page.document.getElementById("liste-conversations").children[0].click();
  return page;
}

test("la page propose un appel vocal et un appel vidéo", async () => {
  const html = fs.readFileSync(path.join(racine, "messagerie.html"), "utf8");
  const js = fs.readFileSync(path.join(racine, "messagerie.js"), "utf8");
  assert.match(html, /id="btn-appel-audio"/);
  assert.match(html, /id="btn-appel-video"/);
  assert.match(html, /id="btn-appel-accepter"/);
  assert.match(html, /id="btn-appel-raccrocher"/);
  assert.match(js, /getUserMedia/);
  assert.match(js, /createOffer/);
  assert.match(js, /createAnswer/);
  assert.match(js, /messagerie_appels_ice/);
  assert.match(js, /messagerie-turn/);

  const page = await pageConnectee();
  assert.equal(page.document.getElementById("btn-appel-audio").hidden, false);
  assert.equal(page.document.getElementById("btn-appel-video").hidden, false);
});

test("un appel vocal envoie l'offre par Supabase", async () => {
  const page = await pageConnectee();
  await page.document.getElementById("btn-appel-audio").click();

  assert.equal(page.medias.length, 1);
  assert.equal(page.medias[0].contraintes.video, false);
  assert.equal(page.store.messagerie_appels.length, 1);
  assert.equal(page.store.messagerie_appels[0].type, "audio");
  assert.equal(page.store.messagerie_appels[0].etat, "sonnerie");
  assert.equal(page.store.messagerie_appels[0].offre.type, "offer");
  assert.equal(page.store.messagerie_appels[0].destinataire_id, "u2");
  assert.equal(page.document.getElementById("zone-appel").hidden, false);
  assert.match(page.document.getElementById("appel-statut").textContent, /vocal|Appel/i);
});

test("un appel vidéo demande la caméra", async () => {
  const page = await pageConnectee();
  await page.document.getElementById("btn-appel-video").click();

  assert.equal(page.medias[0].contraintes.video, true);
  assert.equal(page.store.messagerie_appels[0].type, "video");
  assert.match(page.document.getElementById("appel-statut").textContent, /vidéo|Appel/);
});

test("un appel entrant peut être accepté, puis raccroché", async () => {
  const page = await pageConnectee("u2", "deux@alloreception.ca");
  await page.window.MessagerieInterne.recevoirAppel({
    id: "appel-entrant",
    conversation_id: "conv-1",
    appelant_id: "u1",
    destinataire_id: "u2",
    type: "audio",
    etat: "sonnerie",
    offre: { type: "offer", sdp: "v=0 offre-distante" },
    reponse: null,
  });

  assert.equal(page.document.getElementById("btn-appel-accepter").hidden, false);
  assert.match(page.document.getElementById("appel-statut").textContent, /Un/);

  page.store.messagerie_appels.push({
    id: "appel-entrant",
    conversation_id: "conv-1",
    appelant_id: "u1",
    destinataire_id: "u2",
    type: "audio",
    etat: "sonnerie",
    offre: { type: "offer", sdp: "v=0 offre-distante" },
  });

  await page.document.getElementById("btn-appel-accepter").click();
  const appel = page.store.messagerie_appels.find((a) => a.id === "appel-entrant");
  assert.equal(appel.etat, "accepte");
  assert.equal(appel.reponse.type, "answer");
  assert.equal(page.connexions[0].remoteDescription.sdp, "v=0 offre-distante");

  await page.document.getElementById("btn-appel-raccrocher").click();
  assert.equal(appel.etat, "termine");
  assert.equal(page.document.getElementById("zone-appel").hidden, true);
  assert.equal(page.connexions[0].ferme, true);
});

test("un candidat réseau reçu est ajouté à la connexion", async () => {
  const page = await pageConnectee();
  await page.window.MessagerieInterne.demarrerAppel("audio");
  const appel = page.window.MessagerieInterne.etat().appel;
  await page.window.MessagerieInterne.majAppel({
    id: appel.id,
    etat: "accepte",
    appelant_id: "u1",
    destinataire_id: "u2",
    reponse: { type: "answer", sdp: "v=0 reponse-distante" },
  });
  await page.window.MessagerieInterne.recevoirIce({
    id: "ice-distant",
    appel_id: appel.id,
    auteur_id: "u2",
    candidat: { candidate: "candidate:remote", sdpMid: "0", sdpMLineIndex: 0 },
  });
  assert.equal(page.connexions[0].remoteDescription.sdp, "v=0 reponse-distante");
  assert.equal(page.connexions[0].candidats.length, 1);
});
