# Refaire la comparaison des terrains

Rien ici n'est chargé par l'application ni par ses tests. Les scripts lisent le vrai code du projet, sans le modifier.

```bash
node docs/audits/audit-terrains-2026-12-23/scripts/fetch.mjs /tmp/terrains
```

Télécharge une fois tous les terrains depuis Scryfall (26 requêtes espacées). Créer le dossier avant.

```bash
node docs/audits/audit-terrains-2026-12-23/scripts/compare.mjs "$PWD" /tmp/terrains
```

Compare le site à la référence en 30 secondes environ. Écrit `result.json` et affiche les totaux.

```bash
node docs/audits/audit-terrains-2026-12-23/scripts/unit.mjs "$PWD" /tmp/terrains
```

Quinze cas calculables de tête, avec le chiffre du site en face.

| Fichier               | Rôle                                                                       |
| --------------------- | -------------------------------------------------------------------------- |
| `reference.mjs`       | Lecteur de cartes indépendant. Signale toute phrase qu'il ne sait pas lire |
| `oracle.mjs`          | Calculateur indépendant : joue les terrains tour par tour                  |
| `validate-oracle.mjs` | Accord avec le mode exact du site et avec les deux repères de Counterspell |
| `mechanics.mjs`       | Range chaque terrain par mécanique, d'après son texte                      |
| `project.mjs`         | Charge le vrai code du projet, hors ligne                                  |
| `compare.mjs`         | Terrain par terrain : attendu, obtenu, écart en points                     |
| `doubt.mjs`           | Détecteur simple de terrains mal compris, base du lot 3                    |
| `prototype.mjs`       | Fiches corrigées, pour mesurer le gain de chaque lot                       |
| `content.mjs`         | Textes et exemples du rapport                                              |
| `build.mjs`           | Construit `index.html`, `RAPPORT.md` et `terrains.csv`                     |

`build.mjs` et la mesure de `prototype.mjs` demandent aussi les listes de tournoi et les chiffres EDHREC du 23 décembre 2026. Ils ne sont pas dans le dépôt. Les deux autres commandes n'en ont pas besoin.

Les scripts ont été corrigés après le rapport : un terrain peut servir avant d'être rendu ou sacrifié. Sur le code de la 2.10.1, ils trouvent 379 terrains faux au lieu de 375. `index.html`, `RAPPORT.md` et `terrains.csv` gardent les chiffres d'origine.
