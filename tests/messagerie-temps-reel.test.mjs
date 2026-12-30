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
  };
}

test("le schéma publie les messages en temps réel", () => {
  const sql = fs.readFileSync(path.join(racine, "supabase", "messagerie-schema.sql"), "utf8");
  const js = fs.readFileSync(path.join(racine, "messagerie.js"), "utf8");
  assert.match(sql, /supabase_realtime add table public\.messagerie_messages/);
  assert.match(js, /postgres_changes/);
  assert.match(js, /event:\s*"INSERT"/);
  assert.match(js, /table:\s*"messagerie_messages"/);
  assert.match(js, /table:\s*"messagerie_appels"/);
});

test("un message reçu en temps réel s'affiche dans le fil ouvert", async () => {
  const store = magasin();
  const page = await demarrerPage({
    store,
    session: { user: { id: "u1", email: "un@alloreception.ca" } },
    userId: "u1",
  });

  await page.document.getElementById("liste-conversations").children[0].click();
  assert.ok(page.canalHandlers.length >= 1, "l'écoute temps réel doit être branchée");

  const recu = {
    id: "msg-rt-1",
    conversation_id: "conv-1",
    auteur_id: "u2",
    contenu: "Message en direct",
    cree_le: "2026-12-23T18:00:00Z",
    lu: false,
    lu_le: null,
  };
  store.messagerie_messages.push(recu);
  await page.canalHandlers[0]({ new: recu });

  const fil = page.document.getElementById("liste-messages").textContent;
  assert.match(fil, /Message en direct/);
  assert.equal(page.window.MessagerieInterne.etat().messages.length, 1);
});

test("un même message temps réel n'est pas affiché deux fois", async () => {
  const store = magasin();
  const page = await demarrerPage({
    store,
    session: { user: { id: "u1", email: "un@alloreception.ca" } },
    userId: "u1",
  });

  await page.document.getElementById("liste-conversations").children[0].click();

  const recu = {
    id: "msg-rt-2",
    conversation_id: "conv-1",
    auteur_id: "u2",
    contenu: "Une seule fois",
    cree_le: "2026-12-23T18:01:00Z",
    lu: false,
    lu_le: null,
  };
  store.messagerie_messages.push(recu);
  await page.canalHandlers[0]({ new: recu });
  await page.canalHandlers[0]({ new: recu });

  const etat = page.window.MessagerieInterne.etat();
  assert.equal(etat.messages.filter((m) => m.id === "msg-rt-2").length, 1);
  const occurrences = page.document.getElementById("liste-messages").textContent.split("Une seule fois").length - 1;
  assert.equal(occurrences, 1);
});

test("une mise à jour lu en temps réel recharge le fil", async () => {
  const store = magasin();
  store.messagerie_messages.push({
    id: "msg-lu-1",
    conversation_id: "conv-1",
    auteur_id: "u1",
    contenu: "À lire",
    cree_le: "2026-12-23T18:02:00Z",
    lu: false,
    lu_le: null,
  });
  const page = await demarrerPage({
    store,
    session: { user: { id: "u1", email: "un@alloreception.ca" } },
    userId: "u1",
  });

  await page.document.getElementById("liste-conversations").children[0].click();
  await new Promise((r) => setTimeout(r, 30));
  assert.match(page.document.getElementById("liste-messages").textContent, /À lire/);

  store.messagerie_messages[0].contenu = "À lire, modifié";
  store.messagerie_messages[0].modifie_le = "2026-12-23T18:03:00Z";
  await page.canalMajHandlers[0]({ new: store.messagerie_messages[0] });
  await new Promise((r) => setTimeout(r, 30));

  assert.match(page.document.getElementById("liste-messages").textContent, /À lire, modifié/);
});
