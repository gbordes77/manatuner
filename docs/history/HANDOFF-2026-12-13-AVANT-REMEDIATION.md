# ManaTuner — Continuité au 12 décembre 2026

## Production

- [ManaTuner](https://www.manatuner.app) et `origin/main` sont au SHA publié `3914039c4fbb2760f408c339ca57b2887367d398`. Déploiement Vercel actif `dpl_ysyWVLcBL5rcP4KKeq25f5NF8WjY`. Recette publique Analyzer et Compare réussie, zéro requête métrique.
- LOTS 1 et 2 terminés et en production. Repli immédiat vers le LOT 1 `9f67e49` (`dpl_7jLzAkaPQQd7FpJ8xShH3Pq354Vu)). [Procédure de rollback](docs/audits/REMEDIATION_LOT_02.md)

## Corrections livrées

- LOT 1 — Courbe de lancement calculée pour le deck (F01), valeur de mana moyenne et verdict traités pour les decks sans sort (F09), contrôle de livraison qualifié avec compteur désactivé (S01). [Rapport LOT 1](docs/audits/REMEDIATION_LOT_01.md)
- LOT 2 — Verdict suspendu si la résolution est incomplète (F02), quantités cumulées sur les lignes répétées (F03), commandants exclus des sources à piocher (F04), accès couleur à zéro pour les hybrides impayables (F06), couleurs requises sans source visibles dans Blueprint et ses exports (F08). [Rapport LOT 2](docs/audits/REMEDIATION_LOT_02.md)
- Compteur d’analyses désactivé en production via ses deux interrupteurs. Travaux suspendus, y compris la qualification de la limitation de débit authentifiée et de la base permanente. [LOT 1 bis](docs/audits/REMEDIATION_LOT_01_BIS.md) · [Recette Preview](docs/audits/REMEDIATION_LOT_01_BIS_PREVIEW.md) · [Guide du compteur](docs/privacy/ANALYSIS-METRICS.md)

## Risques résiduels

- Résolution dépendante de Scryfall. Une sauvegarde ancienne sans indicateur de résolution requiert une nouvelle analyse pour établir sa complétude.
- Certains coûts, dont les hybrides monocolores comme `{2/B}`, restent hors du modèle de paiement.
- 17 avis npm modérés à la dernière qualification. Recette mobile sur viewports simulés, sans mesure de performance terrain ni validation humaine de ces scénarios.
- Le premier build du LOT 2 a échoué au prérendu de `/library`. La relance du même SHA est active.

## Candidat local

- **LOT 3A — F05.** Borne commune de 1 000 pour la saisie, le brouillon, l’historique et le partage. Un nom invalide est ignoré lors de la restauration et la liste est récupérée. 82 tests ciblés, typage et lint réussis. Seuils 200/201 et 1 000/1 001 vérifiés après rechargement dans Chrome. Validation visuelle propriétaire en attente.
- **LOT 3B — O01.** Signal React après montage de la route et reprise manuelle si le démarrage échoue. Six scénarios Chromium réussis, avec conservation du brouillon de 201 caractères et de l’historique. Typage et lint réussis. Candidat pré-rendu ouvert dans Chrome, validation visuelle propriétaire en attente.

## Prochaines missions

- **LOT 3 — prochaine mission.** Mesurer les appels et le travail CPU, puis traiter R02, R01 et R03.
- LOT 4 — Exploitation du compteur (S02, O05), suspendue.
- LOT 5 — Fiabilisation (F07, O03, O04, S03), puis extractions ciblées (A02).
- LOT 6 — Entretien (A03, A04, S04).
- Restes du plan ASTRA hors périmètre des corrections ci-dessus (O02, A01). [Plan ASTRA](docs/audits/ASTRA_ARCHITECTURE_AUDIT.md)

[Historique intégral du HANDOFF précédent](docs/history/HANDOFF-2026-12-12.md)
