# ManaTuner — Continuité au 13 décembre 2026

## Production

- [Production READY](https://www.manatuner.app) au SHA `95849dffe7209f77860dad2347c0c57d72dcdb3e`, déploiement Vercel `dpl_4t9ZdEBRan9uzkWG6JXiDmpVaAfm`. Statut Vercel associé au SHA et alias public vérifiés.
- Recette publique réussie sur Analyzer, Compare et Library. Le Web Worker a affiché 100 % en mode exact sur le deck de recette. Zéro requête vers le compteur d’analyses, qui reste désactivé. S02 reste différée.
- Repli disponible vers le LOT 2, SHA `3914039c4fbb2760f408c339ca57b2887367d398`, déploiement `dpl_ysyWVLcBL5rcP4KKeq25f5NF8WjY`. [Procédure](docs/deployment/NATIVE-DEPLOYMENT.md)

## Qualification de la version publiée

- Les LOTS 3A et 3B couvrent le nom de deck à 1 000 caractères et la récupération après démarrage bloqué. La remédiation finale couvre la réserve au clavier, les scores de mulligan, les graphiques accessibles, le worker exact, la résolution mutualisée, le budget cumulé, les flux éditoriaux et la chaîne de livraison.
- Installation depuis un export propre sous Node 22.23.5, lint, TypeScript, 954 tests Vitest, 7 tests Node, 45 scénarios Chromium et prérendu de 101 routes validés. [Rapport final et résultats](docs/audits/REMEDIATION_FINALE.md)
- GO production lors de la qualification initiale. Audit complet avec 17 avis modérés, zéro élevé ou critique. Aucun avis hors développement. F01 confirmé, la courbe fictive reste supprimée.

## Remédiation post-audit locale

- N01, N02, N03, F05 et N04 corrigés dans le candidat local basé sur `95849df`. Révision commune aux résultats et aux exports, continuité en mémoire sans stockage, lien de partage sélectionnable et suffixe de variante borné.
- GO technique local. Performance Chromium **16/16**, livraison **45/45**, audit et Compare **58/58 cumulés**, WebKit ciblé **6/6**, Vitest **955/955**, prérendu **101 routes**. [Rapport de qualification](docs/audits/REMEDIATION_POST_AUDIT.md)
- [Candidat ouvert dans Google Chrome](http://127.0.0.1:4196/analyzer). Validation du propriétaire attendue avant toute décision de publication.

[Handoff avant la mission](docs/history/HANDOFF-2026-12-13-AVANT-REMEDIATION.md)
