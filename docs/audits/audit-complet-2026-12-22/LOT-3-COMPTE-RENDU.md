# ManaTuner · Compte rendu du lot 3 : montrer la réponse

Date : 23 décembre 2026. Auteur : Claude (Opus 5.6), à la demande du propriétaire.

Ce document se lit seul. Il s'adresse au propriétaire et à tout autre assistant (GPT, Codex, Claude) qui reprendrait le projet sans avoir vu la conversation. Le [lot 1](LOT-1-COMPTE-RENDU.md) donne le contexte et les règles. Le [lot 2](LOT-2-COMPTE-RENDU.md) explique les calculs.

## 1. L'essentiel

| Mesure                                                    | Avant                            | Maintenant                    |
| --------------------------------------------------------- | -------------------------------- | ----------------------------- |
| Premier pourcentage par sort, ordinateur                  | à 2,1 écrans de défilement       | **visible d'emblée, 5 sorts** |
| Premier pourcentage par sort, téléphone                   | à 3,9 écrans de défilement       | **visible d'emblée, 4 sorts** |
| Clics depuis l'accueil pour voir un exemple               | 3                                | **1**                         |
| Scores de deck affichés                                   | 3, avec des échelles différentes | **1**                         |
| Défauts automatiques d'accessibilité sur les cinq onglets | plusieurs dizaines               | **0**, en clair et en sombre  |

« Avant » vient de l'audit du 22 décembre, en production. « Maintenant » vient du build local, sur écrans simulés de 390 × 844 et 1280 × 800.

Au moment d'écrire ces lignes, ce lot est enregistré dans Git mais pas encore en ligne. La publication fait l'objet du [lot 4](LOT-4-COMPTE-RENDU.md).

## 2. Ce que voit maintenant le joueur

1. **Le verdict.** Une note, une phrase, puis la couleur qui manque le plus. Exemple : « Health Score 71% · Good. Green needs the most help: 16 sources for a Karsten target of 23. »
2. **Les sorts qui font le plus baisser la note.** Cinq lignes, avec coût, tour, barre et pourcentage. Un bouton montre toute la liste.
3. **Les actions.** Comparer un changement, revoir les sources, voir la courbe, partager.
4. **Les onglets**, pour approfondir.

## 3. Décisions et raisons

### L'ordre des sorts

La liste suit « nombre d'exemplaires × chance de ne pas pouvoir payer ». C'est exactement ce que chaque sort coûte au Health Score. Un tri par simple pourcentage plaçait en tête Craterhoof Behemoth, en un exemplaire au tour 8. Un joueur n'agit pas sur cette carte. Code : `payableSpells.ts`, champ `spells`, et `SpellOdds.tsx`.

### Des barres d'une seule couleur

Un premier essai colorait les barres selon les paliers. Cinq barres rouges sous un verdict « Good » se contredisaient. La longueur et le chiffre suffisent.

### Les avertissements

Ils étaient répétés sous chaque carte et occupaient plusieurs encadrés. Il reste une ligne d'hypothèses au-dessus des chiffres, et un bloc dépliable « How this is calculated » dans le verdict et dans Castability. Aucune limite n'a été supprimée. Elles sont rangées.

### Un seul score

- « Blueprint Stability » est retiré. C'était un mélange pondéré de notes déjà affichées ailleurs. Le Blueprint montre maintenant le Health Score.
- « Heuristic Manabase Score », dans Recommendations, est retiré pour la même raison.
- L'export JSON du Blueprint passe en `manatuner.blueprint/v2` : `healthScore` remplace `stabilityScore`. Aucun code du site ne relit ce fichier.
- La note des mains de départ reste, car elle décrit une main et non le deck.

### L'exemple en un clic

`?sample=…`, `?format=commander` et le bouton « Try Example » lancent l'analyse immédiatement. Un lien de partage `#d=` demande toujours de cliquer sur Analyze : ce comportement n'a pas été changé.

### La visite guidée

Elle s'ouvrait seule et ajoutait un clic. Elle se lance maintenant par « Show me how ». Son code passe de 288 à 49 lignes, et sa bibliothèque ne se charge que sur demande.

### Les symboles flottants

Ils passaient sur le texte. Ils sont retirés de toutes les pages sauf l'accueil, où ils restent dans les marges et participent à l'identité.

### Trouvé en chemin

- Quatre boutons ne faisaient **rien** : Optimize Lands, Fix Curve, Add Fixing et Export List. Ils sont retirés.
- Un « conseil de Karsten » affirmait qu'une fetchland compte pour 0,5 source. Le reste du site, conformément à Karsten, la compte pour une source entière. Le conseil est retiré.
- Un texte laissé par erreur dans le lot 2 décrivait encore l'ancien calcul des coûts hybrides. Il est retiré.
- La page Mathematics et le Guide décrivaient encore plusieurs scores. Leur texte est corrigé.
- La ligne d'un sort à quatre couleurs débordait de sa colonne sur ordinateur. C'est corrigé.
- Les terrains de l'onglet Manabase n'étaient cliquables qu'à la souris. Ce sont maintenant de vrais liens, utilisables au clavier.

## 4. Avis des six profils (simulés)

Aucun vrai joueur n'a été interrogé. Ces avis ont servi à corriger la première version.

| Profil              | Réaction à la première version                                        | Correction                                    |
| ------------------- | --------------------------------------------------------------------- | --------------------------------------------- |
| Léo, débutant       | « Good » au-dessus de cinq barres rouges : il ne sait pas quoi croire | Barres d'une seule couleur                    |
| Sarah, boutique     | Une carte en un exemplaire passait devant quatre exemplaires          | Tri selon le coût réel pour la note           |
| Karim, compétiteur  | Garde tous ses réglages. La ligne d'Atraxa déborde                    | Colonne corrigée                              |
| Natsuki, intensive  | Veut la version et les hypothèses                                     | Conservées en bas de page et dans les exports |
| David, théoricien   | Accepte le repli des limites si rien ne disparaît                     | Vérifié bloc par bloc                         |
| Thibault, Commander | Le bandeau Commander repoussait la réponse sur téléphone              | Déplacé au-dessus des onglets                 |

## 5. Preuves

| Contrôle                                       | Résultat                                                                                                                                                                                                                     |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrôle de livraison (`npm run build:vercel`) | Réussi : 1 066 tests unitaires, 13 tests Node, 107 pages, 51 tests Chromium                                                                                                                                                  |
| Parcours complets, Chromium                    | 113 parcours et 51 contrôles d'accessibilité, d'onglets et de mise en page. Au premier passage, 2 parcours sur 113 ont échoué sur la pastille « X=2 », trop pâle. Corrigée, puis les 6 tests du fichier concerné sont passés |

Le nouveau fichier `tests/e2e/core-flows/result-first.spec.js` protège le résultat : un clic depuis l'accueil, trois sorts entièrement visibles sans défiler sur téléphone et ordinateur, aucune visite automatique, et zéro défaut automatique d'accessibilité sur les cinq onglets, en clair et en sombre.

**Tests modifiés.** Les parcours qui ouvraient un exemple puis cliquaient sur Analyze suivent le nouveau chemin. Les tests de l'indice retiré vérifient à la place que le Health Score est identique partout. Les tests de l'ancienne visite automatique sont remplacés par celui de la visite sur demande.

## 6. Limites

- Mesures faites dans Chromium, sur écrans simulés. Safari, Firefox et un vrai téléphone restent à essayer.
- Un contrôle automatique d'accessibilité ne remplace pas un essai avec un lecteur d'écran.
- La liste du verdict compte les terrains seuls. Castability ajoute la rampe : un même sort peut donc afficher deux chiffres. Les deux écrans le précisent.
- L'analyseur reste en anglais.

## 7. Suite

**Avant publication (lot 4)**

1. Écrire la note de version : pourquoi les pourcentages baissent, et ce qui a changé à l'écran.
2. Changer le numéro de version.
3. Décider pour la question de satisfaction, qui s'active si `BLOB_READ_WRITE_TOKEN` existe dans Vercel.
4. Valider à l'écran, envoyer sur `main`, surveiller la CI, puis vérifier le site public.
5. Faire essayer cinq vrais joueurs.

**Ensuite**, dans l'ordre de l'audit : faire connaître le site, puis étendre le mode exact aux terrains manquants et créer le conseiller de terrains.
