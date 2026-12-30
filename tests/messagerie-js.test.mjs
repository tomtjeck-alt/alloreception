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

test("la page a la liste à gauche, le fil à droite et la saisie en bas", () => {
  const html = fs.readFileSync(path.join(racine, "messagerie.html"), "utf8");
  const css = fs.readFileSync(path.join(racine, "messagerie.css"), "utf8");
  assert.match(html, /id="liste-conversations"/);
  assert.match(html, /id="liste-messages"/);
  assert.match(html, /id="form-envoi"/);
  assert.match(html, /id="champ-message"/);
  assert.match(html, /id="champ-fichier"/);
  assert.match(html, /id="champ-photo"/);
  assert.match(html, /id="btn-vocal"/);
  assert.match(html, /Travailleurs invités/);
  assert.doesNotMatch(html, /Dirigeants seulement/);
  assert.match(css, /grid-template-columns:\s*minmax\(260px,\s*320px\)/);
  assert.match(css, /\.messagerie-envoi/);
});

test("l'envoi d'un message l'affiche dans le fil", async () => {
  const page = await demarrerPage({
    store: magasin(),
    session: { user: { id: "u1", email: "un@alloreception.ca" } },
    userId: "u1",
  });

  const liste = page.document.getElementById("liste-conversations");
  assert.ok(liste.children.length >= 1);
  await liste.children[0].click();

  page.document.getElementById("champ-message").value = "Bonjour Deux";
  await page.document.getElementById("form-envoi").dispatch("submit", { preventDefault() {} });

  const fil = page.document.getElementById("liste-messages").textContent;
  assert.match(fil, /Bonjour Deux/);
  assert.equal(page.inserts.length, 1);
  assert.equal(page.inserts[0].contenu, "Bonjour Deux");
});
