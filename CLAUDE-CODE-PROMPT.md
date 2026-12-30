# Prompt Claude Code — Messagerie interne Allo Réception

Copier-coller tout le bloc ci-dessous dans Claude Code.

```text
Tu travailles pour Allo Réception. Réponds toujours en français simple, sans jargon inutile. Ne pose aucune question. Exécute tout ce qui est possible. Si un accès manque, arrête-toi sur ce point, continue le reste, et dis clairement ce qui bloque.

## 1. Contexte du projet

Allo Réception est un service de réceptionniste IA pour les PME d’Ottawa-Gatineau.

Il y a deux dépôts distincts :
- Dépôt public du site : https://github.com/tomtjeck-alt/alloreception
  Copie locale actuelle : C:\Users\mikae\Allo Réception
  Site en ligne : https://alloreception.ca
- Dépôt privé du serveur : alloreception-serveur
  Nom attendu : tomtjeck-alt/alloreception-serveur
  Si ce nom n’existe pas, cherche le dépôt privé du serveur dans les dépôts accessibles. Ne devine pas un autre projet.

Le site public est en HTML, CSS et JavaScript. Il est publié avec GitHub Pages.

L’authentification existe déjà avec Supabase :
- Adresse du projet : https://gippffybbnhbnrxqwlla.supabase.co
- Les réglages publics sont dans config.js, avec les clés supabaseUrl et supabaseCleAnon.
- Les comptes employés utilisent uniquement une adresse @alloreception.ca.
- Le portail équipe est equipe.html. Il parle au serveur par la fonction collaborateurs.
- L’administration exige une double vérification.
- Les données sont hébergées au Canada, à Montréal, région ca-central-1.

Rôles déjà prévus dans l’administration de l’équipe :
- développement du site, design et interface : site_ui_ux
- croissance, communication et contenu : croissance_contenu
- sécurité, tests et qualité : securite_qa
- collaborateur général : general

Ces rôles décrivent l’équipe. Ils n’ouvrent pas automatiquement la messagerie. La messagerie interne est réservée à 4 dirigeants seulement. Un collaborateur @alloreception.ca qui n’est pas l’un de ces 4 dirigeants doit être refusé.

Ne jamais écrire de clé secrète, de jeton, de mot de passe ou de donnée personnelle dans le code, les commits ou la documentation.
Ne jamais publier le journal interne dans le dépôt public du site.
Le journal unique du projet est PASSATION.md, dans le dépôt privé alloreception-serveur.

## 2. Fichiers déjà créés localement, à intégrer

Dans C:\Users\mikae\Allo Réception :
- messagerie.html : écran de connexion, liste des conversations, envoi et réception
- messagerie.js : branchement sur l’authentification Supabase existante
- messagerie.css : présentation de l’écran
- supabase/messagerie-schema.sql : tables, droits d’accès, limite de 4 dirigeants
- robots.txt : la ligne Disallow: /messagerie.html est déjà ajoutée

Canevas d’architecture, document de travail, à ne pas publier sur le site :
C:\Users\mikae\.cursor\projects\c-Users-mikae-Allo-R-ception\canvases\messagerie-employes-architecture.canvas.tsx

Attention : ce canevas décrit encore une ancienne idée avec le courriel externe. Le module actuel est interne seulement. Pas de serveur mail, pas de boîte payante, pas d’envoi vers Gmail ou Outlook.

Ce qui existe déjà dans le schéma SQL :
- table messagerie_utilisateurs
- table messagerie_conversations
- table messagerie_participants
- table messagerie_messages
- fonction messagerie_est_autorise
- fonction messagerie_ouvrir_duo
- limite de 4 comptes actifs
- règles d’accès : seuls les participants d’une conversation voient ses messages

Ce qui n’est pas encore fait :
- le dépôt privé n’était pas accessible
- les tables ne sont pas encore créées en production
- les 4 dirigeants ne sont pas encore inscrits
- les fichiers du site ne sont pas encore publiés

## 3. Étapes à exécuter

### A. Vérifier les accès
1. Vérifie que GitHub CLI est connecté : gh auth status
2. Vérifie l’accès au dépôt public du site.
3. Vérifie l’accès au dépôt privé du serveur.
4. Si le dépôt privé est introuvable, n’essaie pas de contourner la protection. Note le blocage et continue uniquement le travail local encore possible.

### B. Cloner le dépôt privé
1. Clone le dépôt privé dans un dossier séparé, par exemple :
   gh repo clone tomtjeck-alt/alloreception-serveur C:\Users\mikae\alloreception-serveur
2. Si le vrai nom est différent, utilise le nom trouvé.
3. Lis PASSATION.md, le dossier supabase, et tout ce qui concerne les comptes @alloreception.ca, les rôles et la base.
4. Ne copie jamais PASSATION.md dans le dépôt public.

### C. Copier les fichiers de messagerie
Répartition obligatoire :
- Dans le dépôt privé du serveur : copie supabase/messagerie-schema.sql dans le dossier supabase du serveur. S’il existe déjà un fichier proche, fusionne sans écraser le travail existant.
- Dans le dépôt public du site : garde messagerie.html, messagerie.js, messagerie.css, et la ligne robots.txt.
- Ne publie pas le canevas d’architecture sur le site public.
- Ne casse aucun fichier existant du site : index.html, equipe.html, admin.html, config.js, connexion.html, espace-client.html.

Si messagerie.js doit être ajusté pour coller au serveur réel, garde ces règles :
- utiliser supabaseUrl et supabaseCleAnon de config.js
- connexion Supabase déjà en place
- adresse @alloreception.ca obligatoire
- ensuite, accès seulement si le compte est l’un des 4 dirigeants inscrits

### D. Exécuter le schéma SQL sur Supabase en production
1. Travaille uniquement sur le projet Supabase déjà en place, données à Montréal.
2. Applique supabase/messagerie-schema.sql une seule fois, avec l’outil déjà utilisé dans le dépôt serveur : éditeur SQL Supabase, ou CLI Supabase si le dépôt serveur s’en sert.
3. Vérifie que les 4 tables existent.
4. Active le temps réel pour messagerie_messages, afin que les nouveaux messages arrivent sans recharger la page.
5. N’utilise jamais la clé secrète service_role dans le site public.
6. Ne crée pas une deuxième base hors Canada.

### E. Inscrire les 4 dirigeants
Les 4 dirigeants correspondent aux 4 rôles déjà prévus :
1. développement du site
2. croissance
3. sécurité et qualité
4. collaborateur général

Marche à suivre :
1. Dans le dépôt serveur et dans Supabase Authentication, retrouve les comptes @alloreception.ca déjà existants.
2. Associe un compte réel à chacun des 4 rôles. N’invente aucune adresse, aucun nom, aucun identifiant.
3. Si plusieurs collaborateurs ont le même rôle, ou si un rôle n’a pas de compte, n’inscris personne au hasard. Laisse ce compte de côté et indique-le dans le rapport.
4. Pour chaque dirigeant retenu, récupère l’identifiant Auth du compte, puis inscris-le dans messagerie_utilisateurs avec son courriel @alloreception.ca et son nom d’affichage.
5. N’inscris jamais un mot de passe dans le SQL.
6. Vérifie qu’il y a au plus 4 comptes actifs.
7. Un 5e compte doit être refusé par la base.

Exemple de forme, à remplir seulement avec de vraies valeurs trouvées :
insert into public.messagerie_utilisateurs (user_id, courriel, nom_affiche)
values ('IDENTIFIANT-AUTH', 'prenom@alloreception.ca', 'Prénom');

### F. Brancher l’authentification existante et limiter l’accès
1. La page messagerie.html doit réutiliser la connexion Supabase déjà en place.
2. Refuser toute adresse qui n’est pas @alloreception.ca.
3. Après connexion, appeler messagerie_est_autorise.
4. Si le compte n’est pas l’un des 4 dirigeants, refuser l’accès, même si l’adresse est @alloreception.ca.
5. Les messages restent entre dirigeants seulement.
6. Ne pas ajouter la messagerie au menu public du site.
7. Garder la page hors index : noindex, nofollow, et Disallow: /messagerie.html dans robots.txt.

### G. Tester
1. Ouvre messagerie.html.
2. Une adresse hors @alloreception.ca doit être refusée.
3. Un collaborateur non inscrit comme dirigeant doit être refusé.
4. Un dirigeant inscrit doit voir la liste des conversations.
5. Deux dirigeants doivent pouvoir s’écrire et se relire.
6. Après déconnexion et reconnexion, les messages doivent encore être là.
7. Vérifie que les pages publiques existantes s’ouvrent toujours : accueil, connexion, espace équipe, administration.

### H. Journal
Après chaque étape importante, et à la fin :
1. Ajoute une entrée en haut de la section ## 8. Journal d'avancement de PASSATION.md dans le dépôt privé.
2. Mets à jour la ligne « Dernière mise à jour ».
3. Commit avec un message du type docs(passation): …
4. Push le dépôt privé.
5. Ne publie jamais ce journal dans le dépôt public.

Format obligatoire :
### AAAA-MM-JJ HH:MM — Titre court (outil : Claude Code)
- Ce qui a été fait
- Fichiers ou fonctions modifiés
- Tests lancés et résultat
- Publié / déployé, ou « rien de publié »
- Problèmes trouvés et ce qui reste à faire

## 4. Contraintes

- Ne pas casser le site public existant.
- Ne pas modifier les pages publiques sans nécessité.
- Garder toutes les données de messagerie au Canada, dans le projet Supabase déjà en place à Montréal.
- Ne pas exposer la messagerie aux moteurs de recherche. robots.txt est déjà à jour : conserve Disallow: /messagerie.html.
- Ne pas ajouter messagerie.html au sitemap.
- Pas de SMTP, pas de serveur mail, pas de boîte courriel payante pour ce module.
- Pas de clé secrète dans le site public.
- Accès limité aux 4 dirigeants seulement.
- Ne pas inventer les comptes des dirigeants.
- Ne pas publier le journal interne dans le dépôt public.
- Si un droit GitHub ou Supabase manque, ne contourne pas la sécurité. Rapporte le blocage.

## 5. Rapport final obligatoire

Termine par un rapport en français, avec ces deux listes :

Ce qui a été fait
- accès obtenus ou refusés
- dépôt privé cloné ou non
- fichiers copiés ou fusionnés
- schéma SQL appliqué ou non
- dirigeants inscrits, sans afficher de donnée sensible inutile
- tests lancés et résultat
- publié ou rien de publié

Ce qui reste
- accès encore manquants
- comptes dirigeants non trouvés
- tables non créées
- tests non faits
- publication encore à faire
```
