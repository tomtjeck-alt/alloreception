# Prestation — Alignement Jira de la plateforme Allo Réception

Date : 29 décembre 2026

Ce document récapitule le travail d’alignement sur le modèle Jira réalisé aujourd’hui sur la plateforme de tâches Allo Réception. Le travail est fait en local. Rien n’a été publié sur le site.

## 1. Séparation par projet

Les tâches sont séparées par projet. Un sélecteur permet de choisir le projet, et un formulaire permet d’en créer un. Toutes les vues (liste, tableau, backlog, chronologie, calendrier) n’affichent que les tâches du projet choisi. Une personne ne voit que les projets auxquels elle est liée, sauf un responsable.

Fichiers concernés : `taches.html`, `taches-a-approuver.html`, `taches-approuvees.html`, `taches.js`, `taches.css`.

## 2. Colonnes sprint et étiquettes dans la liste

La vue liste affiche deux colonnes supplémentaires : Sprint et Étiquettes. Le sprint apparaît sous forme courte, par exemple S1. Les étiquettes apparaissent séparément du sprint et de la priorité. Si une valeur manque, la liste affiche un tiret.

## 3. Glisser-déposer entre colonnes de statut

Dans la vue tableau, une tâche peut être glissée d’une colonne de statut à une autre : À faire, En cours, Revue en cours, Approuvées. Les mêmes règles que les boutons s’appliquent. Une tâche bloquée par un prérequis ne peut pas être déplacée. Seule la personne assignée peut avancer le travail. Seul le responsable peut approuver. Un second sprint actif n’est pas concerné ici : le déplacement suit le statut de la tâche.

## 4. Commentaires sous chaque tâche

Chaque tâche ouverte a un fil de commentaires, sur le modèle Jira. On peut lire les commentaires existants et en ajouter un. Un commentaire vide est refusé. Les commentaires s’affichent dans l’ordre, du plus ancien au plus récent.

## 5. Pièces jointes

Sous chaque tâche, on peut ajouter, afficher et retirer une pièce jointe. Le nom doit être simple, sans barre oblique, et faire au plus 180 caractères. La taille maximale est de 10 Mo. Un fichier sans nom ou trop lourd est refusé. Le type du fichier est enregistré pour l’affichage. Il n’y a pas de liste fermée de formats autorisés.

## 6. Sprints planifiés

Une vue Sprints permet de créer un sprint avec un nom, une date de début et une date de fin. On peut assigner une tâche à un sprint. Un seul sprint peut être actif à la fois. La vue du sprint actif montre les dates, les tâches et la progression. À la clôture, les tâches non terminées reviennent au backlog. Les tâches déjà terminées restent liées au sprint clos.

## Tests

Les tests de `tests/taches-vues.test.mjs` ont été relancés le 29 décembre 2026.

Résultat : 44 tests, 44 réussis, 0 échec.

## Publication et base de données

Rien n’a été publié sur le web.

Les scripts SQL suivants n’ont pas été exécutés :

- `supabase/taches-projets.sql`
- `supabase/taches-colonnes.sql`
- `supabase/taches-commentaires.sql`
- `supabase/taches-pieces.sql`
- `supabase/taches-sprints.sql`
- `supabase/taches-schema.sql`

Aucun message n’a été envoyé via Jira.
