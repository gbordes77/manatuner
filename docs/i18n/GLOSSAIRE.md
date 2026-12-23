# Glossaire français de ManaTuner

Fixé le 23 décembre 2026. Une notion, un mot, partout. Ton : un joueur qui explique à un autre, en vouvoyant.

## Écran et fonctions

| Anglais                        | Français                          | Remarque                                      |
| ------------------------------ | --------------------------------- | --------------------------------------------- |
| Analyzer                       | Analyseur                         |                                               |
| Library (section du site)      | Bibliothèque                      |                                               |
| Castability (onglet)           | Chances de lancer                 | « Castabilité » perd les débutants            |
| Analysis / Mulligan / Manabase | Analyse / Mulligan / Base de mana |                                               |
| Blueprint                      | Fiche                             | « Exporter la fiche »                         |
| Health Score                   | Note de mana                      | Bandes : Excellente, Bonne, Fragile, À revoir |
| Realistic / Best case          | Réaliste / Au mieux               |                                               |
| Karsten target                 | Objectif Karsten                  |                                               |
| Mana estimates / Exact         | Estimations / Exact               |                                               |
| Compare a change               | Comparer un changement            |                                               |
| My Analyses                    | Mes analyses                      |                                               |
| Seed                           | Graine                            |                                               |

## Termes officiels des cartes

| Anglais                                              | Français                                                  |
| ---------------------------------------------------- | --------------------------------------------------------- |
| tapped / untapped, enters tapped                     | engagé / dégagé, arrive engagé                            |
| spell, creature, artifact, enchantment               | sort, créature, artefact, enchantement                    |
| instant, sorcery                                     | éphémère, rituel                                          |
| library (zone)                                       | bibliothèque                                              |
| mana value (MV), CMC                                 | valeur de mana (VM)                                       |
| generic / colorless / hybrid / Phyrexian / snow mana | mana générique / incolore / hybride / phyrexian / neigeux |
| basic land, land type                                | terrain de base, type de terrain                          |
| commander, command zone, color identity              | commandant, zone de commandement, identité couleur        |
| Treasure, ability, life                              | Trésor, capacité, points de vie                           |

## Ce que l'on dit autour d'une table

| Anglais                      | Français                                                   |
| ---------------------------- | ---------------------------------------------------------- |
| manabase, mana base          | base de mana                                               |
| on the play / on the draw    | en premier / en second                                     |
| land drop                    | pose de terrain (« poser son troisième terrain à temps »)  |
| opening hand                 | main de départ                                             |
| on curve                     | sur courbe                                                 |
| pip                          | symbole de couleur                                         |
| mana rock / mana dork        | caillou / dork (« créature à mana » à la première mention) |
| pod, multiplayer             | table, multijoueur                                         |
| main deck / post-board       | deck principal / après side                                |
| decklist                     | liste                                                      |
| Sealed, Constructed, Limited | Paquet scellé, Construit, Limité                           |

## Gardé en anglais, parce que les joueurs le disent

deck, sideboard, side, mulligan, ramp, fixing, removal, finisher, dork, draft, goldfish, flood, aggro, midrange, combo, tempo, playset,
fetchland, shockland, fastland, checkland, painland, triome, bounceland, pathway, FNM, RCQ, Pro Tour, Commander,
Standard, Pioneer, Modern, Legacy, Pauper.

## Noms de cartes

- Dans nos textes : nom français officiel, vérifié sur Scryfall (Contresort, Foudre, Anneau solaire, Elfes de Llanowar).
- Dans les résultats : le nom anglais renvoyé par Scryfall, qui identifie la carte dans tous les outils.
- Les titres des articles de la bibliothèque restent dans leur langue d'origine.

## Typographie et nombres

`src/i18n/core.ts` pose les espaces insécables, les apostrophes et les guillemets au chargement du catalogue. Écrire
simplement `'`, `« texte »`, ` :`, ` ?`, ` %`. Décimales avec une virgule, dates au format 23/12/2026.

Accord avec un nombre : `{n} {n|couleur|couleurs}` donne « 1 couleur » et « 2 couleurs ». Le singulier vaut pour 0 et 1.
