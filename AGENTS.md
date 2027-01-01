# Règles permanentes — Projet Allo Réception

- Toujours répondre au propriétaire en français simple, sans jargon inutile.
- Ne jamais écrire de clé, jeton, mot de passe ou donnée personnelle dans le code, les commits ou la documentation.
- Ne jamais publier de journal interne dans le dépôt public du site (`alloreception`).
- **Journal unique du projet (`PASSATION.md` dans le dépôt privé `alloreception-serveur`) :**
  Après CHAQUE étape importante, et à la fin de chaque tâche, ajoute une entrée en haut de la section `## 8. Journal d'avancement` de `PASSATION.md` (dépôt serveur), mets à jour la ligne « Dernière mise à jour » en haut du fichier, puis commit `"docs(passation): …"` et push.

## Format obligatoire d'une entrée

### AAAA-MM-JJ HH:MM — Titre court (outil : Claude Code ou Antigravity)
- Ce qui a été fait
- Fichiers ou fonctions modifiés
- Tests lancés et résultat
- Publié / déployé, ou « rien de publié »
- Problèmes trouvés et ce qui reste à faire

## Règles de design du site

- Toute nouvelle carte utilise `var(--carte)`, `var(--texte)` et `var(--bordure)`. Aucune couleur de fond écrite directement dans le HTML.
- Chaque changement visuel est testé en mode clair et en mode sombre, sur téléphone et sur ordinateur. Contraste du texte : 4,5 minimum.
- Chaque `<section>` des pages à rubriques (`index.html`, `solution.html`, `forfaits.html`) porte un attribut `data-vue`.
- Carreaux d'une même rangée : même hauteur, même marge intérieure, mêmes coins. Un bloc vide montre une icône, un titre et une phrase.
- Une seule pull request de design à la fois, à partir de `main` à jour.
