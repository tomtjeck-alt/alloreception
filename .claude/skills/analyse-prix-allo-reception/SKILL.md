---
name: analyse-prix-allo-reception
description: Analyser les réponses au sondage de prix d'Allo Réception et proposer des ajustements de prix. Utiliser quand je parle du sondage, des réponses, des prix ou des forfaits.
---

# Analyse des prix Allo Réception

## Contexte
- Forfaits : Essentiel 199 $, Pro 399 $, Premium 699 $ par mois ; annuel 1 990 $, 3 990 $, 6 990 $.
- Les réponses sont dans la table Supabase du sondage.
- Toujours me répondre en français, simplement.

## Analyse
1. Compter les réponses (total et depuis la dernière analyse).
2. Pour chaque forfait : % trop bas, correct, un peu cher, beaucoup trop cher.
3. Prix maximum moyen et médian que les gens accepteraient.
4. Résultats par type d'entreprise (garage, clinique, restaurant, autre).
5. Principales hésitations (prix, confiance envers l'IA, voix, autre).

## Recommandations
- Moins de 30 réponses : dire clairement que ce n'est pas encore fiable, ne recommander aucun changement.
- Plus de 50 % de « trop cher » sur un forfait : proposer une piste (baisse, forfait plus petit, promotion de lancement, essai plus long).
- Si la confiance envers l'IA est la première hésitation : proposer des actions de confiance plutôt qu'une baisse de prix.
- Toujours donner le pour et le contre de chaque proposition.

## Règles
- Ne JAMAIS modifier un prix sur le site ni dans Stripe sans ma confirmation écrite.
- Ne jamais afficher les courriels des répondants dans le rapport.

## Où sont les données et comment elles sont calculées
- Table `public.sondages_prix` (dépôt serveur : `C:\Users\tomtj\alloreception-serveur\supabase`). Ne jamais lire la colonne `courriel`.
- Le calcul complet est fait par la fonction SQL `public.analyse_sondage_prix(depuis)`. Pour une analyse à la demande :
  `npx --no-install supabase db query --remote --read-only "select public.analyse_sondage_prix((select max(cree_le) from public.analyses_sondage))"`
  (à lancer dans le dépôt serveur). La table `analyses_sondage` garde la date de chaque rapport hebdomadaire.
- Rapport automatique : Edge Function `analyse-sondage`, lancée par pg_cron chaque lundi à 8 h (heure d'Ottawa), courriel Resend à contact@alloreception.ca. Résultats aussi dans admin.html → onglet « Sondage ».

## Limites du sondage actuel (à dire dans chaque rapport)
Le sondage ne pose pas toutes les questions de l'analyse. Ce qui est déduit :
- Point 2 : la personne choisit UN forfait et le prix qu'elle juge juste (79-99 $, 149 $, 199 $, 299-399 $, 499 $ et plus). On compare ce prix au prix réel du forfait : dans la fourchette = correct ; au-dessus = trop bas ; en dessous d'au moins 60 % du prix = un peu cher ; plus bas encore = beaucoup trop cher.
- Point 3 : c'est le prix *jugé juste* (milieu de la fourchette ; « 499 $ et plus » compte pour 499 $), pas un prix maximum.
- Point 4 : il n'y a pas de choix « restaurant » ; on montre les vrais secteurs (garage, clinique, salon, artisan, immobilier, autre).
- Point 5 : il n'y a pas de question sur les hésitations ; on classe les commentaires libres par mots-clés (prix, confiance envers l'IA, voix, autre). Peu de gens laissent un commentaire : à interpréter avec prudence.
Si je veux des résultats plus précis, proposer d'ajouter au sondage une question « Qu'est-ce qui vous fait hésiter ? » et une question de prix maximum, mais seulement avec mon accord.
