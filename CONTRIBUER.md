# Comment proposer une modification

Dépôt : https://github.com/tomtjeck-alt/alloreception
La branche `main` est le site en ligne. Tu proposes, le propriétaire approuve.

## Étape 0 : signer l'entente d'abord (obligatoire)
Signe l'entente de confidentialité sur alloreception.ca avant de commencer. Tant que le propriétaire n'a pas ajouté ton compte à la liste des signataires, le contrôle « signataire » échoue et ta pull request ne peut pas être fusionnée.

## Une seule fois
Accepte l'invitation : https://github.com/tomtjeck-alt/alloreception/invitations

    git clone https://github.com/tomtjeck-alt/alloreception.git
    cd alloreception

## Pour chaque changement : ta propre branche
Tu ne pousses jamais directement sur `main`. Chaque changement a sa branche, qui porte ton prénom.

    git switch main
    git pull
    git switch -c ton-prenom/sujet-du-changement
    git add NOM-DU-FICHIER
    git commit -m "Ce que le changement fait"
    git push -u origin ton-prenom/sujet-du-changement

Exemple de nom de branche : `dabady/corriger-titre-accueil`.

## Ouvrir une pull request vers main
Sur GitHub, clique sur **Compare & pull request** et écris :
- ton nom ;
- ce que tu as changé et pourquoi ;
- les fichiers touchés et comment tu as testé.

Le propriétaire relit, approuve et fusionne. Le contrôle « signataire » doit être vert. Il reporte ton nom et ton changement dans son journal PASSATION.md.

## Petites pull requests, toujours à jour
- **Une pull request = un seul sujet**, avec peu de fichiers. Une petite pull request se relit vite et se défait facilement.
- **Pars toujours de la dernière version de `main`.** Avant de créer ta branche, fais `git switch main` puis `git pull`. Si `main` a changé pendant que tu travaillais, remets ta branche à jour (`git merge main`) avant de demander la relecture.
- Ne mélange pas du texte, du design et du code dans la même pull request.

## La base de données : tu n'y touches jamais
- **Ne lance jamais de SQL dans Supabase** (ni dans l'éditeur SQL, ni ailleurs), même pour « tester » ou « réparer ». Un seul SQL lancé directement a déjà bloqué la messagerie.
- Si ton travail demande un changement de base, **envoie le fichier SQL en privé au propriétaire** (pas dans une pull request, pas dans un message public). Le propriétaire le compare avec l'existant, le teste sans rien enregistrer, puis décide.
- Dans ta pull request, dis seulement « la base est touchée : oui » et ce qu'il te faut. Rien d'autre.

## Règles
- Ne mets **jamais** de clé, de jeton ou de mot de passe dans le code.
- N'ajoute aucun renseignement sur un client : ce dépôt est public.
- Ne modifie pas les releases ni les fichiers téléchargeables (APK).
- Ne lance aucun SQL en production et ne demande jamais d'accès à la base : envoie tes fichiers SQL en privé au propriétaire.
