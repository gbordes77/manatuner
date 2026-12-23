# ManaTuner · Audit des six profils du 23 décembre 2026

**3,92/5, contre 3,69 le 13 décembre (+0,22).** Version 2.9.1 en ligne, commit `97385f6`. Six simulations, aucun participant humain. [Version illustrée](PERSONA_AUDIT_2026-12-23.html).

Ce document se lit seul. Il reprend la grille, les listes et les parcours de l'[audit du 13 décembre](PERSONA_AUDIT_2026-12-13.md).

**Conclusion.** Le site est plus clair et plus utile. La confiance recule un peu, car Compare utilise encore l'ancien calcul (`pool-v1`) alors que la liste principale utilise le paiement conjoint (`joint-lands-v1`). À corriger avant toute diffusion.

| Profil   | Accessibilité | Pertinence | Profondeur | Utilisabilité | Confiance | Partage | Sur 5    | 13 déc. |
| -------- | ------------- | ---------- | ---------- | ------------- | --------- | ------- | -------- | ------- |
| Léo      | 4             | 3          | 4          | 4             | 4         | 2       | **3,50** | 3,17    |
| Sarah    | 5             | 4          | 4          | 4             | 3         | 5       | **4,17** | 4,17    |
| Karim    | 5             | 4          | 4          | 4             | 3         | 4       | **4,00** | 3,83    |
| Natsuki  | 5             | 3          | 4          | 4             | 4         | 4       | **4,00** | 3,50    |
| David    | 5             | 4          | 4          | 4             | 4         | 4       | **4,17** | 4,00    |
| Thibault | 5             | 4          | 3          | 3             | 3         | 4       | **3,67** | 3,50    |
| Moyenne  | 4,83          | 3,67       | 3,83       | 3,83          | 3,50      | 3,83    | **3,92** | 3,69    |

## Léo, Le Curieux · 3,50/5

22 ans, six mois de jeu · Mono-Red · téléphone

> « C’est bon, je vois un gros bouton, c’est gratuit et pas de compte. Mon deck est « Excellent »… mais Screaming Nemesis, 64 % ? Ah, il me manque des terrains, pas de la chance. » (réaction simulée)

**Parcours.** Accueil, « Paste a deck », collage de sa liste, résultat en 1,3 s. Réglages, puis onglets Analysis, Mulligan et Manabase. Essai de 21 Mountain dans Compare. Il copie l’adresse du navigateur pour un ami.

**Ce qui aide**

- Tout est visible au premier écran : bouton, gratuité, exemple.
- Le tableau répond enfin à sa question. Nemesis : 64 % en réel, 100 % au mieux. Il manque donc des terrains.
- À 21 Mountain, Nemesis passe de 64 à 68 %.

**Ce qui freine**

- L’onglet Analysis affiche « 95.17264993594625% » et commence par un écran entier de texte. Déjà signalé le 13 décembre.
- « Excellent » s’affiche avec un conseil « Consider adding more lands ». Il ne sait pas lequel croire.
- Son ami ouvre une page vide : l’adresse copiée ne contient pas le deck.
- « Karsten target » n’est pas expliqué à cet endroit.

| Critère       | Note | 13 déc. | Pourquoi                                                                     |
| ------------- | ---- | ------- | ---------------------------------------------------------------------------- |
| Accessibilité | 4    | 3       | Action et gratuité au premier écran.                                         |
| Pertinence    | 3    | 3       | Il comprend ses parties ratées, mais ne trouve toujours pas de deck à jouer. |
| Profondeur    | 4    | 4       | Deux chiffres par sort suffisent.                                            |
| Utilisabilité | 4    | 3       | Résultat immédiat ; Compare reste long sur téléphone.                        |
| Confiance     | 4    | 4       | Gratuit, local, sans compte.                                                 |
| Partage       | 2    | 2       | L’adresse brute reste vide.                                                  |

**Retour et recommandation.** Il revient avec le copain qui lui a montré Arena. Il ne cliquera pas sur Share.

**Changements proposés**

- Arrondir les chiffres de l’onglet Analysis.
- Ne plus dire « Excellent » et « ajoutez des terrains » en même temps.
- Mettre le deck dans l’adresse après l’analyse, ou prévenir au moment de copier.

## Sarah, Le Régulier · 4,17/5

28 ans, trois ans de jeu · Dimir Standard · portable, tablette, téléphone

> « Je colle mon Dimir, je vois direct que Curiosity et Kaito coincent. Attends… Cut Down, c’est 65 % ici et 88 % là-bas ? » (réaction simulée)

**Parcours.** Accueil, historique vide, analyse de « Dimir FNM », Recommendations, Compare avec +1 Island et −1 Cut Down. Sauvegarde, reprise sur tablette, image, puis lien rouvert sur un autre téléphone.

**Ce qui aide**

- Les 10 sorts se comparent en un clic. En décembre, aucun.
- L’image avant/après est prête pour Discord : +1 Island, −1 Cut Down, Curiosity 60,0 → 64,7 %.
- Le lien a rouvert la bonne liste, avec son nom.

**Ce qui freine**

- **Deux chiffres pour la même carte.** Cut Down au tour 1 : 65 % dans la liste, 88 % dans Compare. L’ancien calcul de Compare oublie la condition de Gloomlake Verge.
- Compare s’ouvre sur « Exact 0/10 » et dix lignes « Unavailable ». Il faut trouver le bouton d’estimation.
- Son deck Standard est réglé d’office sur « Modern / Pioneer ».

| Critère       | Note | 13 déc. | Pourquoi                                                               |
| ------------- | ---- | ------- | ---------------------------------------------------------------------- |
| Accessibilité | 5    | 5       | Format et action clairs dès l’accueil.                                 |
| Pertinence    | 4    | 4       | L’arbitrage 24 ou 25 terrains est chiffré. Pas de méta ni de matchups. |
| Profondeur    | 4    | 4       | Vue par sort et comparaison complètes.                                 |
| Utilisabilité | 4    | 3       | Une seule liste, comparaison en un clic de plus.                       |
| Confiance     | 3    | 4       | Deux écrans se contredisent de 23 points.                              |
| Partage       | 5    | 5       | Image, lien et historique fonctionnent.                                |

**Retour et recommandation.** Elle revient chaque semaine et poste l’image sur le Discord de sa boutique. Mais cette image porte les chiffres trop optimistes.

**Changements proposés**

- Donner à Compare le même calcul que la liste.
- Ouvrir Compare sur les estimations quand l’exact ne couvre rien.
- Proposer « Standard » quand la liste le permet.

## Karim, Le Tacticien · 4,00/5

31 ans, sept ans de jeu · Rakdos Pioneer, 75 cartes · grand écran

> « Mes 75 sont reconnus. Un Swamp contre un Mountain, ça me coûte quoi ? −0,8 sur Thoughtseize. OK, mais pourquoi 92 d’un côté et 96 de l’autre ? » (réaction simulée)

**Parcours.** Collage au clavier, réserve reconnue (60 + 15), Mathematics dans un autre onglet, exports CSV et JSON, Compare avec −1 Swamp et +1 Mountain, glossaire.

**Ce qui aide**

- 9 sorts sur 11 donnent un écart. En décembre, aucun.
- CSV et JSON portent la version 2.9.1, le modèle et les définitions.
- Sheoldred à 74 % en réel et 99 % au mieux : il sait que le noir suffit et que seul le nombre de terrains compte.

**Ce qui freine**

- Thoughtseize au tour 1 : 92 % dans la liste, 96 % dans Compare. Même cause que chez Sarah.
- Bonecrusher Giant et Unholy Annex n’ont aucun chiffre : les cartes à deux moitiés ne sont pas calculées. Ce sont huit cartes de son deck.
- Compare affiche Unholy Annex à « 8 CMC », la somme des deux moitiés.

| Critère       | Note | 13 déc. | Pourquoi                                                        |
| ------------- | ---- | ------- | --------------------------------------------------------------- |
| Accessibilité | 5    | 5       | Outil et code repérés tout de suite.                            |
| Pertinence    | 4    | 4       | Répond à sa question de dernière case, sans données de tournoi. |
| Profondeur    | 4    | 3       | Écarts au dixième sur presque tout le deck.                     |
| Utilisabilité | 4    | 3       | Copier-coller, exports et comparaison sans détour.              |
| Confiance     | 3    | 4       | Il recoupe tout, donc il voit la contradiction.                 |
| Partage       | 4    | 4       | CSV exploitable en équipe, en plusieurs tableaux.               |

**Retour et recommandation.** Il revient pour préparer ses RCQ et partage un tableau à son équipe. Il attend un chiffre unique avant de recommander l’outil.

**Changements proposés**

- Un seul calcul partout.
- Prendre la première moitié des cartes doubles.
- Afficher l’écart de modèle là où il existe.

## Natsuki, Le Grinder · 4,00/5

26 ans, dix ans de jeu · Burn Modern · 1440 × 900

> « Changelog à jour, version dans le fichier, il reconnaît s’être trompé et explique pourquoi. Bien. L’API ? Toujours pas. » (réaction simulée)

**Parcours.** Recherche d’une API et du changelog, Burn 60 + 15, plan de réserve avec deux Roiling Vortex pour deux Searing Blaze, export de la recette, Compare avec −1 Mountain et +1 Lightning Strike.

**Ce qui aide**

- Les 10 sorts sont calculés en exact. Eidolon : 82,4 → 79,6 %, soit −2,9 points, comme en décembre.
- La recette JSON garde les échanges, les réglages, la version et les résultats complets. C’était son reproche principal.
- Le journal public est à jour et décrit les erreurs corrigées.

**Ce qui freine**

- Pas d’API : elle doit passer par l’interface pour chaque liste.
- Rift Bolt et Skewer sortent en tête à 64 %, alors qu’elle ne paie presque jamais leur coût imprimé.
- Aucune donnée de ligue ni de draft.

| Critère       | Note | 13 déc. | Pourquoi                                              |
| ------------- | ---- | ------- | ----------------------------------------------------- |
| Accessibilité | 5    | 5       | Promesse lisible en diagonale.                        |
| Pertinence    | 3    | 3       | Utile pour le dernier terrain, rien pour le métagame. |
| Profondeur    | 4    | 3       | Plan de réserve et écarts exacts.                     |
| Utilisabilité | 4    | 4       | Rapide, même si la recette est en bas de page.        |
| Confiance     | 4    | 3       | Version, journal et code publics.                     |
| Partage       | 4    | 3       | Un fichier suffit à rejouer l’essai.                  |

**Retour et recommandation.** Elle revient pour un réglage précis et met le JSON dans le Notion de son équipe. Sans API, l’outil n’entre pas dans sa routine.

**Changements proposés**

- Permettre d’indiquer le coût réellement payé, ou d’écarter un sort.
- Rapprocher la recette de la liste.
- Documenter le format du fichier, à défaut d’une API.

## David, L’Architecte · 4,17/5

35 ans, dix-huit ans de jeu · mono-bleu Legacy · 1600 × 970

> « Le paiement conjoint est enfin écrit noir sur blanc, et Counterspell tombe juste. En revanche, Tolarian Terror à 8 % en tête de mon deck, c’est absurde. » (réaction simulée)

**Parcours.** Dépôt GitHub, Mathematics, Privacy, liste à 20 Island, mode exact au premier puis au second joueur, Mulligan, export JSON, article de Karsten.

**Ce qui aide**

- Counterspell : 82 % en premier, 88 % en second. Le calcul à la main donne 82,42 % et 87,75 %.
- Mulligan affiche sa graine, 10 000 mains et une marge de ±0,98 point.
- La consigne de mulligan sans preuve a été retirée, et la raison est donnée.

**Ce qui freine**

- Tolarian Terror et Cryptic Serpent arrivent premiers à 8 %. Leur réduction de coût est ignorée, et la note du deck en souffre (75 %).
- En mode exact, la colonne s’appelle encore « Realistic », alors qu’elle suppose de connaître les pioches futures.
- Une phrase de méthode dit encore « listed first », ce qui n’est plus vrai depuis la 2.9.1.

| Critère       | Note | 13 déc. | Pourquoi                                                           |
| ------------- | ---- | ------- | ------------------------------------------------------------------ |
| Accessibilité | 5    | 5       | Code et méthode accessibles immédiatement.                         |
| Pertinence    | 4    | 4       | Vérifie une contrainte de construction, sans données de recherche. |
| Profondeur    | 4    | 4       | Modèle décrit, hypothèses comprises.                               |
| Utilisabilité | 4    | 4       | Aller-retour rapide entre calcul et méthode.                       |
| Confiance     | 4    | 4       | Résultats recoupés ; les limites restent écrites.                  |
| Partage       | 4    | 3       | La recette transporte désormais les réglages.                      |

**Retour et recommandation.** Il cite un cas simple avec ses hypothèses. Il ne citerait pas la note d’un deck à réduction de coût.

**Changements proposés**

- Écarter ou signaler les sorts à coût réduit.
- Renommer la colonne en mode exact.
- Corriger la phrase périmée.

## Thibault, Le Capitaine de Table · 3,67/5

33 ans, cinq ans de Commander · Atraxa puis partenaires · ordinateur et tablette

> « Atraxa sur la page d’accueil, un clic et c’est mon format. Par contre, mon Lightning Bolt interdit, et le site me dit d’ajouter du rouge ? » (réaction simulée)

**Parcours.** « Try Commander · Atraxa », avec et sans rampe, règles de pod, Manabase, Mulligan. Puis sa liste à deux commandants, partage vers la tablette, et un Lightning Bolt hors identité pour voir.

**Ce qui aide**

- Commander est à un clic de l’accueil. Atraxa : 62 % avec la rampe, 48 % avec les terrains seuls.
- Un bouton règle tout pour le pod : pioche au tour 1 et mulligan gratuit. Atraxa monte à 71 %.
- Deux commandants bien isolés : 98 cartes, Thrasios et Tymna en tête.

**Ce qui freine**

- Avec un Bolt interdit, le verdict dit « Red needs the most help ». Le contrôle d’identité existe et fonctionne, mais il faut le lancer soi-même, tout en bas de page.
- Le rappel Commander se trouve à 4 800 pixels du haut, sous 57 sorts. C’est un effet de ma réorganisation.
- Farseek, Nature’s Lore et Three Visits ne comptent pas dans la rampe.
- Tout le monde est « Fragile » : la note ignore la rampe et le commandant.

| Critère       | Note | 13 déc. | Pourquoi                                                  |
| ------------- | ---- | ------- | --------------------------------------------------------- |
| Accessibilité | 5    | 4       | Son format est proposé dès l’accueil.                     |
| Pertinence    | 4    | 4       | Zones, rampe et tour 4 à 8 pris en compte.                |
| Profondeur    | 3    | 3       | Rampe partielle ; aucun gain par carte ni par euro.       |
| Utilisabilité | 3    | 3       | Le bon réglage est facile, les rappels sont introuvables. |
| Confiance     | 3    | 3       | Le conseil rouge hors identité persiste.                  |
| Partage       | 4    | 4       | Le lien rouvre sur tablette, commandants compris.         |

**Retour et recommandation.** Il montre l’écran à son pod et revient à chaque changement de terrains. Il ne suit pas les conseils de couleur les yeux fermés.

**Changements proposés**

- Contrôler l’identité automatiquement avant tout conseil de couleur.
- Remonter le rappel Commander près du verdict.
- Compter Farseek et les sorts voisins.

## Cinq freins, par ordre de coût

| Frein                                               | Profils                  | Constat                                                                                                                          | Effort        |
| --------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Deux calculs différents pour le même sort           | Sarah, Karim, David      | Compare garde l’ancien calcul. Écart de 23 points sur Cut Down, 4 sur Thoughtseize. L’image à partager porte le mauvais chiffre. | Petit à moyen |
| Des sorts jamais payés plein tarif plombent la note | Natsuki, David, Thibault | Tolarian Terror 8 %, Rift Bolt 64 %, The Great Henge 33 % arrivent en tête.                                                      | Moyen         |
| Conseil de couleur contraire à l’identité Commander | Thibault                 | « Red needs the most help » dans un deck sans rouge. Rappel Commander enterré en bas de page.                                    | Petit         |
| Cartes à deux moitiés sans chiffre                  | Karim                    | Bonecrusher Giant et Unholy Annex : « Calculation unavailable ».                                                                 | Petit à moyen |
| Onglet Analysis illisible                           | Léo                      | Quatorze décimales et un écran de texte avant le premier graphique.                                                              | Petit         |

## Cinq forces à préserver

- Le premier écran : verdict, puis les sorts qui coincent.
- Cas réel et meilleur cas sur la même ligne : les six profils savent s’il manque une couleur ou des terrains.
- Gratuit, sans compte, calculé dans le navigateur. Aucun envoi observé pendant les six parcours.
- Le partage : lien, image, CSV et recette rejouable.
- L’honnêteté : limites écrites, erreurs reconnues dans le journal.

## Demandes du 13 décembre

| Demande                                   | État                                 |
| ----------------------------------------- | ------------------------------------ |
| Voir l’action dès l’accueil               | Fait                                 |
| Relier la note à un sort précis           | Fait                                 |
| Annoncer la couverture avant de comparer  | Fait                                 |
| Résumé Commander exact (98 + 2)           | Fait, mais désormais trop bas        |
| Partager le changement en image           | Fait, avec l’ancien calcul           |
| Comparer deux estimations                 | Fait, avec l’ancien calcul           |
| Garder le plan de réserve et les réglages | Fait                                 |
| Versionner les exports                    | Fait                                 |
| Détailler la rampe comptée                | Fait ; Farseek et voisins manquent   |
| Montrer la marge du mulligan              | Fait                                 |
| Contrôler l’identité de couleur           | Fait, à lancer à la main             |
| Expliquer quelle adresse copier           | Partiel, le texte est en bas de page |

## Méthode et limites

- Site public en version 2.9.1, commit 97385f6, le 23 décembre 2026.
- Mêmes six listes, mêmes tailles d’écran et mêmes étapes que l’audit du 13 décembre. Un navigateur Chromium vierge par profil.
- Aucune erreur de page ni envoi non demandé pendant les parcours.
- Les citations et les notes sont **simulées par moi**. Aucun vrai joueur n’a été interrogé.
- **Biais à connaître :** j’ai construit une partie de ce que je note, et je connaissais les notes précédentes. En décembre, elles avaient été masquées. Traitez une différence de 0,2 comme une tendance, pas comme une preuve.
- Non testé : téléphone réel, Safari, Firefox, lecteur d’écran.

Aucun de ces points n’a été corrigé pendant l’audit.
