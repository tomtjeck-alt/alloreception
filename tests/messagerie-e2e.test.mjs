import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { demarrerPage } from "./messagerie-dom.mjs";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function servir() {
  const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".png": "image/png",
  };
  const serveur = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    let relatif = decodeURIComponent(url.pathname);
    if (relatif === "/") relatif = "/index.html";
    const fichier = path.normalize(path.join(racine, relatif.replace(/^\/+/, "")));
    if (!fichier.startsWith(racine)) {
      res.writeHead(403);
      res.end("interdit");
      return;
    }
    fs.readFile(fichier, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end("introuvable");
        return;
      }
      res.writeHead(200, { "Content-Type": types[path.extname(fichier)] || "application/octet-stream" });
      res.end(data);
    });
  });
  return new Promise((resolve) => {
    serveur.listen(0, "127.0.0.1", () => {
      const { port } = serveur.address();
      resolve({ serveur, base: "http://127.0.0.1:" + port });
    });
  });
}

async function lire(base, chemin) {
  const rep = await fetch(base + chemin);
  const texte = await rep.text();
  return { statut: rep.status, texte, type: rep.headers.get("content-type") || "" };
}

test("la page locale messagerie.html se charge avec ses fichiers", async () => {
  const { serveur, base } = await servir();
  try {
    const page = await lire(base, "/messagerie.html");
    const js = await lire(base, "/messagerie.js?v=9");
    const css = await lire(base, "/messagerie.css?v=9");
    const robots = await lire(base, "/robots.txt");

    assert.equal(page.statut, 200);
    assert.match(page.texte, /Messagerie interne/);
    assert.match(page.texte, /id="liste-conversations"/);
    assert.match(page.texte, /id="liste-messages"/);
    assert.match(page.texte, /id="form-envoi"/);
    assert.match(page.texte, /id="champ-message"/);
    assert.match(page.texte, /@alloreception\.ca/);
    assert.match(page.texte, /id="champ-fichier"/);
    assert.match(page.texte, /id="champ-photo"/);
    assert.match(page.texte, /id="btn-vocal"/);
    assert.match(page.texte, /Travailleurs invités/);
    assert.doesNotMatch(page.texte, /Dirigeants seulement/);
    assert.match(page.texte, /type="file"/);
    assert.match(page.texte, /id="btn-appel-audio"/);
    assert.match(page.texte, /id="btn-appel-video"/);
    assert.match(page.texte, /id="zone-appel"/);

    assert.equal(js.statut, 200);
    assert.match(js.texte, /recevoirTempsReel/);
    assert.match(js.texte, /storage\.from\("messagerie"\)/);
    assert.match(js.texte, /RTCPeerConnection/);
    assert.match(js.texte, /messagerie_appels/);
    assert.match(js.texte, /messagerie-turn/);
    assert.match(js.texte, /travailleurs invités/);
    assert.doesNotMatch(js.texte, /4 dirigeants/);
    assert.match(js.texte, /@alloreception\\.ca/);

    assert.equal(css.statut, 200);
    assert.match(css.texte, /grid-template-columns:\s*minmax\(260px,\s*320px\)/);
    assert.match(css.texte, /\.messagerie-envoi/);

    assert.equal(robots.statut, 200);
    assert.match(robots.texte, /Disallow:\s*\/messagerie\.html/);
  } finally {
    await new Promise((r) => serveur.close(r));
  }
});

test("un identifiant hors @alloreception.ca est refusé sur la page", async () => {
  const page = await demarrerPage({
    store: {
      messagerie_utilisateurs: [],
      messagerie_conversations: [],
      messagerie_messages: [],
    },
    session: null,
    courriel: "quelquun@gmail.com",
    motdepasse: "secret-test",
  });

  assert.equal(page.document.getElementById("bloc-connexion").hidden, false);
  assert.equal(page.document.getElementById("bloc-messagerie").hidden, true);

  page.document.getElementById("form-connexion").courriel.value = "quelquun@gmail.com";
  page.document.getElementById("form-connexion").motdepasse.value = "secret-test";
  await page.document.getElementById("form-connexion").dispatch("submit", { preventDefault() {} });

  const message = page.document.getElementById("message").textContent;
  assert.match(message, /@alloreception\.ca/);
  assert.equal(page.document.getElementById("bloc-messagerie").hidden, true);
});

test("après connexion, on ouvre une conversation, on envoie et on reçoit", async () => {
  const store = {
    messagerie_utilisateurs: [
      { user_id: "u1", courriel: "un@alloreception.ca", nom_affiche: "Un", actif: true },
      { user_id: "u2", courriel: "deux@alloreception.ca", nom_affiche: "Deux", actif: true },
    ],
    messagerie_conversations: [
      { id: "conv-1", membre_min: "u1", membre_max: "u2", dernier_message_le: null, cree_le: "2026-12-23T12:00:00Z" },
    ],
    messagerie_messages: [],
  };
  const page = await demarrerPage({
    store,
    session: { user: { id: "u1", email: "un@alloreception.ca" } },
    userId: "u1",
  });

  assert.equal(page.document.getElementById("bloc-connexion").hidden, true);
  assert.equal(page.document.getElementById("bloc-messagerie").hidden, false);
  assert.match(page.document.getElementById("liste-conversations").textContent, /Deux/);

  await page.document.getElementById("liste-conversations").children[0].click();
  assert.equal(page.document.getElementById("form-envoi").hidden, false);
  assert.match(page.document.getElementById("titre-fil").textContent, /Deux/);

  page.document.getElementById("champ-message").value = "Bonjour depuis le test";
  await page.document.getElementById("form-envoi").dispatch("submit", { preventDefault() {} });
  assert.match(page.document.getElementById("liste-messages").textContent, /Bonjour depuis le test/);

  const recu = {
    id: "msg-e2e-2",
    conversation_id: "conv-1",
    auteur_id: "u2",
    contenu: "Réponse reçue",
    cree_le: "2026-12-23T19:00:00Z",
    lu: false,
    lu_le: null,
  };
  store.messagerie_messages.push(recu);
  await page.canalHandlers[0]({ new: recu });
  assert.match(page.document.getElementById("liste-messages").textContent, /Réponse reçue/);
});
