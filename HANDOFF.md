# ManaTuner — Continuité au 13 décembre 2026

## Production

- LOTS 1 et 2 en production au SHA `3914039c4fbb2760f408c339ca57b2887367d398`, déploiement Vercel `dpl_ysyWVLcBL5rcP4KKeq25f5NF8WjY`. Cette référence sert au repli du candidat final. [Procédure](docs/deployment/NATIVE-DEPLOYMENT.md)
- Compteur d’analyses désactivé. S02 reste différée sur décision du propriétaire.

## Candidat local

- Les LOTS 3A et 3B couvrent le nom de deck à 1 000 caractères et la récupération après démarrage bloqué. La remédiation finale couvre la réserve au clavier, les scores de mulligan, les graphiques accessibles, le worker exact, la résolution mutualisée, le budget cumulé, les flux éditoriaux et la chaîne de livraison.
- Installation depuis un export propre sous Node 22.23.5, lint, TypeScript, 954 tests Vitest, 7 tests Node, 45 scénarios Chromium et prérendu de 101 routes validés. [Rapport final et résultats](docs/audits/REMEDIATION_FINALE.md)
- [Candidat ouvert dans Chrome](http://127.0.0.1:4189/analyzer). GO technique. Audit complet avec 17 avis modérés, zéro élevé ou critique. Aucun avis hors développement. F01 confirmé, la courbe fictive reste supprimée.
- Commit préparé dans l’index sous le titre `Complete ASTRA remediation`. Après autorisation, créer le commit sur `main`, relever son SHA, pousser `main` et vérifier CI, Vercel et l’alias public selon la [procédure](docs/deployment/NATIVE-DEPLOYMENT.md).

[Handoff avant la mission](docs/history/HANDOFF-2026-12-13-AVANT-REMEDIATION.md)
