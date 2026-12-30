import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  creerBase,
  ajouterUtilisateur,
  ajouterMembre,
  ouvrirDuo,
  envoyerMessage,
  recevoirMessages,
  compterNonLus,
  marquerLu,
} from "./messagerie-modele.mjs";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sql = fs.readFileSync(path.join(racine, "supabase", "messagerie-schema.sql"), "utf8");

test("le schéma décrit les conversations et les messages texte", () => {
  assert.match(sql, /create table if not exists public\.messagerie_conversations/);
  assert.match(sql, /create table if not exists public\.messagerie_messages/);
  assert.match(sql, /auteur_id uuid not null/);
  assert.match(sql, /contenu text not null/);
  assert.match(sql, /cree_le timestamptz not null default now\(\)/);
  assert.match(sql, /lu boolean not null default false/);
  assert.match(sql, /lu_le timestamptz/);
  assert.match(sql, /messagerie_ouvrir_duo/);
  assert.match(sql, /messagerie_marquer_lu/);
  assert.match(sql, /messagerie_non_lus/);
  assert.match(sql, /supabase_realtime add table public\.messagerie_messages/);
  assert.doesNotMatch(sql, /mot de passe\s*[:=]/i);
  assert.doesNotMatch(sql, /service_role/);
  assert.doesNotMatch(sql, /create or replace function public\.messagerie_limite_quatre/);
  assert.doesNotMatch(sql, /limitée à 4 dirigeants/);
  assert.match(sql, /drop function if exists public\.messagerie_limite_quatre/);
  assert.match(sql, /role text not null default 'membre'/);
  assert.match(sql, /role in \('membre', 'admin'\)/);
  assert.match(sql, /messagerie_est_admin/);
  assert.match(sql, /messagerie_ajouter_membre/);
  assert.match(sql, /modifie_le timestamptz/);
  assert.match(sql, /repond_a uuid/);
  assert.match(sql, /create table if not exists public\.messagerie_reactions/);
  assert.match(sql, /type text not null default 'duo'/);
  assert.match(sql, /'Général'/);
  assert.match(sql, /'Ventes'/);
  assert.match(sql, /'Technique'/);
  assert.match(sql, /'Étudiants'/);
  assert.doesNotMatch(sql, /tjeck@alloreception\.ca/);
  assert.doesNotMatch(sql, /dabady@alloreception\.ca/);
  assert.doesNotMatch(sql, /4 dirigeants/);
});

test("seul un administrateur peut ajouter un membre", () => {
  const base = creerBase();
  ajouterUtilisateur(base, {
    user_id: "admin-1",
    courriel: "admin@alloreception.ca",
    nom_affiche: "Admin",
    role: "admin",
  });
  ajouterUtilisateur(base, {
    user_id: "u1",
    courriel: "un@alloreception.ca",
    nom_affiche: "Un",
  });
  assert.equal(base.utilisateurs.get("u1").role, "membre");
  assert.throws(
    () => ajouterMembre(base, "u1", { user_id: "u2", courriel: "deux@alloreception.ca", nom_affiche: "Deux" }),
    /administrateurs/
  );
  ajouterMembre(base, "admin-1", { user_id: "u2", courriel: "deux@alloreception.ca", nom_affiche: "Deux" });
  assert.equal(base.utilisateurs.get("u2").role, "membre");
  const conv = ouvrirDuo(base, "u1", "u2");
  assert.equal(recevoirMessages(base, "u2", conv).length, 0);
});

test("la messagerie accepte plus de 4 membres inscrits", () => {
  const base = creerBase();
  for (let i = 1; i <= 6; i += 1) {
    ajouterUtilisateur(base, {
      user_id: "u" + i,
      courriel: "membre" + i + "@alloreception.ca",
      nom_affiche: "Membre " + i,
    });
  }
  assert.equal(base.utilisateurs.size, 6);
  const conv = ouvrirDuo(base, "u1", "u6");
  const envoye = envoyerMessage(base, "u1", conv, "Bonjour toute l'équipe");
  assert.equal(recevoirMessages(base, "u6", conv)[0].contenu, envoye.contenu);
  assert.throws(() => ouvrirDuo(base, "inconnu", "u1"), /membres inscrits/);
  assert.throws(
    () => ajouterUtilisateur(base, { user_id: "x", courriel: "externe@example.com", nom_affiche: "Externe" }),
    /professionnel/
  );
});

test("le schéma accepte les images, photos et fichiers", () => {
  assert.match(sql, /fichier_chemin text/);
  assert.match(sql, /fichier_nom text/);
  assert.match(sql, /fichier_type text/);
  assert.match(sql, /fichier_taille integer/);
  assert.match(sql, /insert into storage\.buckets/);
  assert.match(sql, /'messagerie'/);
  assert.match(sql, /messagerie_fichiers_lecture/);
  assert.match(sql, /messagerie_fichiers_envoi/);
  assert.match(sql, /10485760/);
  assert.match(sql, /image\/jpeg/);
  assert.match(sql, /application\/pdf/);
});

test("le schéma décrit la signalisation des appels", () => {
  assert.match(sql, /create table if not exists public\.messagerie_appels/);
  assert.match(sql, /create table if not exists public\.messagerie_appels_ice/);
  assert.match(sql, /offre jsonb/);
  assert.match(sql, /reponse jsonb/);
  assert.match(sql, /type in \('audio', 'video'\)/);
  assert.match(sql, /messagerie_participe_appel/);
  assert.match(sql, /supabase_realtime add table public\.messagerie_appels/);
  assert.match(sql, /supabase_realtime add table public\.messagerie_appels_ice/);
});

test("création de conversation, envoi, réception, lu et non lu", () => {
  const base = creerBase();
  ajouterUtilisateur(base, { user_id: "u1", courriel: "un@alloreception.ca", nom_affiche: "Un" });
  ajouterUtilisateur(base, { user_id: "u2", courriel: "deux@alloreception.ca", nom_affiche: "Deux" });

  const conv = ouvrirDuo(base, "u1", "u2");
  assert.equal(ouvrirDuo(base, "u2", "u1"), conv);

  const envoye = envoyerMessage(base, "u1", conv, "Bonjour");
  assert.equal(envoye.auteur_id, "u1");
  assert.equal(envoye.contenu, "Bonjour");
  assert.equal(envoye.lu, false);
  assert.ok(envoye.cree_le);

  const recus = recevoirMessages(base, "u2", conv);
  assert.equal(recus.length, 1);
  assert.equal(recus[0].contenu, "Bonjour");
  assert.equal(compterNonLus(base, "u2", conv), 1);
  assert.equal(compterNonLus(base, "u1", conv), 0);

  const marques = marquerLu(base, "u2", conv);
  assert.equal(marques, 1);
  assert.equal(compterNonLus(base, "u2", conv), 0);
  assert.equal(recevoirMessages(base, "u2", conv)[0].lu, true);
  assert.ok(recevoirMessages(base, "u2", conv)[0].lu_le);
});

test("envoi d'une image, d'une photo et d'un fichier", () => {
  const base = creerBase();
  ajouterUtilisateur(base, { user_id: "u1", courriel: "un@alloreception.ca", nom_affiche: "Un" });
  ajouterUtilisateur(base, { user_id: "u2", courriel: "deux@alloreception.ca", nom_affiche: "Deux" });
  const conv = ouvrirDuo(base, "u1", "u2");

  const image = envoyerMessage(base, "u1", conv, "", {
    name: "plan.png",
    type: "image/png",
    size: 2048,
  });
  assert.equal(image.fichier_nom, "plan.png");
  assert.equal(image.fichier_type, "image/png");
  assert.equal(image.contenu, "");

  const photo = envoyerMessage(base, "u1", conv, "Photo du bureau", {
    name: "bureau.jpg",
    type: "image/jpeg",
    size: 4096,
  });
  assert.equal(photo.fichier_nom, "bureau.jpg");
  assert.equal(photo.contenu, "Photo du bureau");

  const fichier = envoyerMessage(base, "u2", conv, "", {
    name: "note.pdf",
    type: "application/pdf",
    size: 8192,
  });
  assert.equal(fichier.fichier_nom, "note.pdf");
  assert.equal(recevoirMessages(base, "u1", conv).length, 3);
  assert.equal(compterNonLus(base, "u1", conv), 1);

  assert.throws(
    () => envoyerMessage(base, "u1", conv, "", { name: "virus.exe", type: "application/x-msdownload", size: 100 }),
    /pas accepté/
  );
  assert.throws(
    () => envoyerMessage(base, "u1", conv, "", { name: "gros.pdf", type: "application/pdf", size: 11 * 1024 * 1024 }),
    /10 Mo/
  );
});
