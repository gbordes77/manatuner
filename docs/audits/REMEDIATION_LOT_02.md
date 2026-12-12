# ManaTuner — ASTRA LOT 2, fiabilité fonctionnelle

Base `9f67e49`, lot 1 publié. Périmètre F02, F03, F04, F06 et F08, dans cet ordre. Les reproductions contrôlées reprennent les listes et hypothèses d’[ASTRA](ASTRA_ARCHITECTURE_AUDIT.md). Les conclusions de livraison figurent à la fin du rapport.

## Revue simulée avant correction

| Persona et point d’entrée | Avis et adaptation demandée |
|---|---|
| Léo, Curieux · lien partagé → premier verdict, sur mobile | Demande que la carte en défaut et l’action suivante apparaissent immédiatement. Un avertissement bref près du verdict suffit, avec conservation de la liste et du nombre saisi. |
| Sarah, Régulière · deck de tournoi → Compare → Post-board | Accepte si un échec réseau est visible sur le build concerné et si un changement de présentation du deck produit exactement la même comparaison. Souhaite garder les quantités vérifiables même en cas d’échec. |
| Karim, Tacticien · deck et réserve → swaps → export | Demande que les zones et quantités restent auditables. Une carte présente dans deux zones doit rester dans deux lignes distinctes, et un import scindé doit donner le même résultat post-board. |
| Natsuki, Grinder · historique → Blueprint → CSV/JSON | Demande que les sauvegardes restent lisibles et que 0, valeur inconnue et absence d’exigence soient discriminables après téléchargement. Les métadonnées de statut et les cellules numériques vides suffisent. |
| David, Architecte · détail des probabilités → mulligan → rapport | Rejette l’interprétation d’un hybride comme deux exigences fixes. Accepte un accès marginal à l’union des sources, documenté par tour, si les coûts mixtes utilisent une source distincte par symbole lors du paiement. |
| Thibault, Capitaine Commander · import 99+1/98+2 → Castability | Demande une bibliothèque réellement piochable et une zone de commandement distincte. Accepte de garder le commandant comme sort évalué avec les sources de bibliothèque, avec un badge de rampe limité aux producteurs piochables. |

Sarah et Karim privilégient la continuité de la comparaison, David exige de retenir les probabilités dépendantes quand les entrées manquent. La solution conserve les quantités établies et indique explicitement l’indisponibilité des autres résultats. La compréhension sur appareils réels et par des joueurs reste à vérifier.

## Corrections et preuves

| Anomalie | Reproduction avant correction | Résultat et oracle après correction |
|---|---|---|
| F02 | 56 Plains + 4 Opt, erreur Scryfall injectée sur Opt. Astra avait obtenu 100 % et une valeur de mana moyenne de 2. Le nouveau test échoue sur `consistencyUnavailable=false`. La recette supplémentaire reproduit un terrain marqué à tort `ok` quand son type est connu et que sa fiche de production manque. | 60 cartes saisies, 56 terrains confirmés. Score, moyenne, courbe, probabilités dépendantes et recommandations indisponibles. L’échec temporaire propose de relancer, un 404 définitif invite à corriger le nom. Le réessai restaure une moyenne de 1 et **0 %** pour Opt avec zéro source bleue. Un sort résolu à paiement nul conserve son potentiel de 100 %. Historique et Compare masquent les valeurs devinées sans réécrire les anciennes sauvegardes. |
| F03 | 52 Plains, 4 Lions et 4 Bolt. Les lignes `2 + 2` donnent **33,33 %** de copies à risque contre 50 % sur une ligne. Le dernier enregistrement remplaçait le précédent. | **50 % = 4/8** dans les deux cas, y compris variantes de casse, d’ordre et d’impression. Le nom canonique est agrégé séparément par zone. Compare retrouve les mêmes valeurs et Post-board conserve le nombre de cartes et les quantités après échange. |
| F04 | 99 Forest et Selvala en zone de commandement affichent **1 ramp · 7 %**. Le test 98+2 injecte aussi un producteur dans la zone de commandement et un Sol Ring en bibliothèque. | **Aucune rampe** pour la bibliothèque de 99 Forest. En 98+2, un seul producteur piochable, Sol Ring. Sa probabilité d’ouverture est **7/98 ≈ 7,14 %** (badge arrondi). Les lignes de lancement, y compris celles des commandants, utilisent respectivement 99 et 98 cartes piochables. Fixture 98+2 synthétique pour les zones, sans validation de légalité des partenaires. [Règles Commander](https://magic.wizards.com/en/formats/commander) |
| F06 | 20 Forest + 40 coûts `{W/U}`, aggro, 1 000 itérations, graine 1. Les seuils de garde 54/53/52 diffèrent de 39/38/37 pour `{W}` également impayable. | Accès **0 %**, efficacité **0 %**, note 39 sur les mains testées à deux terrains et seuils 39/38/37 comme pour `{W}`. Un symbole hybride compte une fois et peut être réglé par l’une ou l’autre couleur. Les coûts mixtes exigent des sources distinctes et un seul terrain bicolore ne peut payer deux symboles. [Règles Magic 107.4e](https://media.wizards.com/2026/downloads/MagicCompRules%2020260619.pdf#page=16) |
| F08 | 1 Plains, 55 Forest, 4 Opt. Le bleu requis ne figure pas sur la matrice visuelle. Le TXT répète les valeurs conventionnelles de 100 % pour le blanc et le vert. | **Bleu requis, zéro source, 0 % aux quatre tours.** Blanc et vert produits sans exigence fixe portent un statut distinct et aucune probabilité. Avec une seule source blanche et un coût `{W/U}`, l’accès T1 sur le play vaut **7/60 = 11,67 %**. Avec 24 sources uniques, dont 12 terrains bicolores, l’accès à l’alternative vaut **97,84 %** par l’événement complémentaire `1 − C(36,7) / C(60,7)`. Les exports utilisent les lignes et statuts de la même matrice. |

Les probabilités de Blueprint mesurent la présence d’au moins une source compatible. Le paiement simultané, la disponibilité effective de la source au tour et le potentiel de lancement restent des événements distincts. Les coûts contenant des symboles hors du modèle conservent leur note de limite, et les symboles analysables de ces coûts restent visibles.

## Fichiers modifiés

- Résolution, agrégation et mulligan — `src/services/{deckAnalyzer,deckCardAggregation,mulliganSimulatorAdvanced}.ts`.
- Parcours Analyzer — `src/components/analyzer/{AnalysisTab,CastabilityTab,CompareView,ManabaseFullTab,QuickVerdict}.tsx`, `src/components/analyzer/karstenDeltas.ts`, `src/pages/AnalyzerPage.tsx`.
- Historique et restitution — `src/lib/privacy.ts`, `src/pages/MyAnalysesPage.tsx`, `src/components/export/{ManaBlueprint.tsx,manaStability.ts}`, `src/utils/{analysisText,blueprintSourceAccess,comparison,manaAssessment}.ts`.
- Régressions — `tests/math-audit/{resolution,aggregation,hybrid-mulligan,blueprint}-lot-02.test.ts`, `tests/component/lot-02-castability.test.jsx`, `tests/e2e/delivery/{resolution,functional}-lot-02.spec.js`.

## Qualification du candidat local

Export propre de `9f67e49` complété par le diff du lot, Node 22.24.0, npm 10.9.9, compteurs désactivés pendant la recette. `npm ci --no-audit --no-fund` a installé 540 paquets depuis le lockfile publié. Les 25 fichiers sources et tests modifiés ont été comparés octet pour octet au candidat.

| Contrôle | Résultat |
|---|---|
| Lint, TypeScript, contrôle Git du diff | Réussis. |
| Vitest | **928/928** dans **95 fichiers**, dont 907 dans le gate et 21 dans les deux suites détectées hors de son périmètre. Aucun test existant supprimé. |
| Build Vite, budgets et contrat de livraison | Build et budgets réussis. 3/3 tests Node du pipeline, audit npm au seuil élevé réussi, **101/101 routes prérendues**, contrôle Chromium du HTML, des assets et de la 404 réussi. |
| Livraison Chromium | **35/35** sur le même build en deux étapes. Le premier gate s’est arrêté à 33/35. Les deux reprises passent après correction des tests. Compare désactive à juste titre la variante identique, la recette ajoute donc ensuite une carte de réserve. Le test Blueprint contrôle le défilement dans la région prévue pour le mobile et l’absence de débordement de page. |
| Compare, historique et contrat d’import Chromium | **36/36** scénarios complémentaires. Le run de revue contenait également la reprise F03 et l’assertion F08 de largeur encore incorrecte. |
| WebKit | **3/3** scénarios du lot, dont reprise après panne, Compare/Post-board et les cinq exports. |
| Exports F08 | TXT, CSV et JSON vérifiés selon les valeurs attendues. OCR du PNG téléchargé et des images extraites du PDF confirme les quatre zéros du bleu, le vert non requis et le 11,67 % de l’alternative au T1. |
| Responsive et thèmes | Blueprint contrôlé à 390 px en sombre et exporté à 1 280 px. Les régressions LOT 1 et Compare couvrent le clair/sombre et des largeurs de 320 à 1 440 px selon le parcours. |

Preuves sous `/tmp/manatuner-lot02.qd5VOc/`. Le dossier `logs` contient les reproductions avant/après, `gate-01.log`, `vitest-other.log`, `review-chromium.log`, `blueprint-chromium.log`, `review-webkit.log` et les relevés OCR. L’empreinte SHA-256 du manifeste des 157 fichiers du build est `be34b099e0e1323b94c341c1cbfdfc23852ec3a7f3918db9270005df200f546b`. [Candidat local](http://127.0.0.1:4194/analyzer)

## Risques résiduels et verdict

- Les pannes et reprises Scryfall sont déterministes avec transport simulé. Le résultat réel dépend de la disponibilité des métadonnées. Une ancienne sauvegarde dépourvue de tout indicateur de résolution requiert une nouvelle analyse pour établir sa complétude.
- Les symboles hors du modèle actuel, dont les hybrides monocolores comme `{2/B}`, demeurent hors du calcul de paiement. La matrice montre les exigences représentables et signale les limites.
- L’audit npm remonte 17 avis modérés. La recette mobile repose sur des viewports simulés. Aucune validation humaine ni mesure de performance terrain n’a été effectuée.

**GO technique pour le candidat local. NO-GO pour une publication immédiate sans validation visuelle du propriétaire et autorisation explicite.** Aucun commit, push, merge ou déploiement. La production reste sur le LOT 1 publié.

## Recette et rollback de production

Le propriétaire a validé le candidat dans Chrome. La Preview est livrée sur `recette/astra-lot-2` avec les deux interrupteurs du compteur absents de cette branche. La publication sur `main` attend une autorisation distincte.

Le repli vérifié avant la recette est le LOT 1 sur `9f67e49976b742a5b34b6bcf359ef84b7aa6d718`, déploiement Vercel `dpl_7jLzAkaPQQd7FpJ8xShH3Pq354Vu` READY et actif sur `www.manatuner.app`. Juste avant publication, confirmer que cette référence est toujours active. En cas de régression bloquante après publication et après accord, sélectionner ce déploiement dans Instant Rollback. Sur Hobby, il doit être le précédent déploiement de production. Vérifier ensuite l’alias et le SHA, les statuts 200 et 404, Analyzer, Compare et l’absence de POST métrique. [Procédure Vercel](https://vercel.com/docs/deployments/rollback-production-deployment)
