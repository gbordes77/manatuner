# Résultats · les terrains sont mieux lus · 23 décembre 2026

Suite de l'[audit](RAPPORT.md). Trois lots livrés en 2.11.0 (`12052ad`) et 2.11.1 (`6b2a609`). La même chose en page web : [resultats.html](resultats.html).

## Avant et après

Même outil, corrigé, sur les 1 228 terrains imprimés.

| État                  | 2.10.1 | 2.11.1 |
| --------------------- | ------ | ------ |
| Juste                 | 689    | 944    |
| Approximatif, annoncé | 114    | 147    |
| Approximatif, caché   | 46     | 70     |
| Faux                  | 379    | 67     |

L'audit annonçait 375 faux. Son calculateur oubliait qu'un terrain peut servir avant d'être rendu ou sacrifié. Aucun terrain n'est devenu faux.

## Listes de tournoi

Écart moyen par sort avec le calculateur indépendant, en points.

| Listes                                            | 2.10.1 | 2.11.1 |
| ------------------------------------------------- | ------ | ------ |
| 60 listes de l'audit                              | 3,66   | 0,40   |
| 50 listes qui ont révélé les défauts de la 2.11.0 | 4,29   | 0,49   |
| 50 listes jamais utilisées pour régler le code    | 3,27   | 0,29   |

Le troisième lot est le seul jugement sans biais. L'objectif était 0,4.

## Objectif manqué

Trois terrains Standard restent faux au lieu de zéro : Arid Archway (6,4 points), Command Bridge et Public Thoroughfare (2,6 points).

## Ce qui reste faux

Terrains de rebond (12), à filtre (10), à révéler (10), cinq couleurs avec un prix (9), cycles anciens qui rendent ou sacrifient un terrain (12), couleur contre sacrifice (5), trois autres du même type (5), cas uniques (4). Tron est annoncé mais reste 11 points trop sévère.

## Refaire la mesure

`scripts/compare.mjs` et `scripts/unit.mjs`, voir [scripts](scripts/README.md). Pour une nouvelle extension : `npm run lands:check -- trk`.
