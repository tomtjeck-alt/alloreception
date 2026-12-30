import test from "node:test";
import assert from "node:assert/strict";
import { demarrerPage } from "./messagerie-dom.mjs";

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
    fichiers: {},
  };
}

async function pageConnectee() {
  const page = await demarrerPage({
    store: magasin(),
    session: { user: { id: "u1", email: "un@alloreception.ca" } },
    userId: "u1",
  });
  await page.document.getElementById("liste-conversations").children[0].click();
  return page;
}

test("la page propose photo, image et fichier", async () => {
  const page = await pageConnectee();
  assert.ok(page.document.getElementById("btn-photo"));
  assert.ok(page.document.getElementById("champ-photo"));
  assert.ok(page.document.getElementById("btn-image"));
  assert.ok(page.document.getElementById("btn-vocal"));
  assert.ok(page.document.getElementById("champ-fichier"));
});

test("l'envoi d'une image l'affiche dans le fil", async () => {
  const page = await pageConnectee();
  const image = { name: "plan.png", type: "image/png", size: 2048 };
  page.document.getElementById("champ-image").files = [image];
  await page.document.getElementById("champ-image").dispatch("change");
  assert.match(page.document.getElementById("barre-fichier").textContent, /plan\.png/);

  await page.document.getElementById("form-envoi").dispatch("submit", { preventDefault() {} });
  await new Promise((r) => setTimeout(r, 30));

  assert.equal(page.uploads.length, 1);
  assert.equal(page.inserts.length, 1);
  assert.equal(page.inserts[0].fichier_nom, "plan.png");
  assert.equal(page.inserts[0].fichier_type, "image/png");
  function trouverImage(el) {
    if (!el) return null;
    if (el.className === "messagerie-image" || el.alt === "plan.png") return el;
    for (const enfant of el.children || []) {
      const trouve = trouverImage(enfant);
      if (trouve) return trouve;
    }
    return null;
  }
  assert.ok(trouverImage(page.document.getElementById("liste-messages")));
});

test("l'envoi d'une photo avec légende fonctionne", async () => {
  const page = await pageConnectee();
  const photo = { name: "bureau.jpg", type: "image/jpeg", size: 4096 };
  page.document.getElementById("champ-photo").files = [photo];
  await page.document.getElementById("champ-photo").dispatch("change");
  page.document.getElementById("champ-message").value = "Photo du bureau";
  await page.document.getElementById("form-envoi").dispatch("submit", { preventDefault() {} });

  assert.equal(page.inserts[0].contenu, "Photo du bureau");
  assert.equal(page.inserts[0].fichier_nom, "bureau.jpg");
  assert.match(page.document.getElementById("liste-messages").textContent, /Photo du bureau/);
});

test("l'envoi d'un fichier PDF apparaît comme pièce jointe", async () => {
  const page = await pageConnectee();
  const fichier = { name: "note.pdf", type: "application/pdf", size: 8192 };
  page.document.getElementById("champ-fichier").files = [fichier];
  await page.document.getElementById("champ-fichier").dispatch("change");
  await page.document.getElementById("form-envoi").dispatch("submit", { preventDefault() {} });

  assert.equal(page.uploads[0].nom, "note.pdf");
  assert.equal(page.inserts[0].fichier_nom, "note.pdf");
  assert.match(page.document.getElementById("liste-messages").textContent, /note\.pdf/);
});

test("un fichier trop gros ou d'un type interdit est refusé", async () => {
  const page = await pageConnectee();
  page.document.getElementById("champ-fichier").files = [
    { name: "virus.exe", type: "application/x-msdownload", size: 100 },
  ];
  await page.document.getElementById("champ-fichier").dispatch("change");
  assert.match(page.document.getElementById("msg-etat").textContent, /Fichier refusé|pas accepté/);
  assert.equal(page.inserts.length, 0);

  page.document.getElementById("champ-fichier").files = [
    { name: "gros.pdf", type: "application/pdf", size: 11 * 1024 * 1024 },
  ];
  await page.document.getElementById("champ-fichier").dispatch("change");
  assert.match(page.document.getElementById("msg-etat").textContent, /10 Mo|Fichier refusé/);
  assert.equal(page.inserts.length, 0);
});
