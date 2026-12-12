# ManaTuner — Remédiation ASTRA, LOT 1

12 décembre 2026 · F01, F09, S01

## Verdict

**GO technique pour le candidat local du LOT 1. NO-GO pour une publication immédiate.** Le candidat passe la qualification Node 22 et le seuil npm. La revue visuelle du propriétaire reste attendue. La branche de départ contient aussi le compteur et la Preview historique a servi à sa recette. Le verdict technique vaut pour le build local avec les deux interrupteurs désactivés. Une publication devra viser un SHA approuvé dont l’environnement de build et d’exécution maintient le compteur désactivé. L’audit ASTRA réserve les autres P1 fonctionnelles à la prochaine version concernée, notamment F02 sur les verdicts sous résolution incomplète.

Le candidat se consulte sur [Analyzer local](http://127.0.0.1:4193/analyzer). Aucun commit, push, merge, déploiement ou changement d’infrastructure effectué. Le travail s’arrête au LOT 1.

## Point de départ et identité du candidat

| Référence                                                         | SHA ou empreinte                                                                       |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Checkout et référence distante `feat/analysis-completion-metrics` | `5d48dc1ec9b58133b56f0184ab8c8d431feca9f9`                                             |
| `main` local et distant                                           | `4158053c41f88156a112c84e3f31f60543545e7f`                                             |
| Premier des deux commits depuis `main`                            | `f59ded3c284698ced112bc9b521551d6ad8a84c1` ajoute le compteur et ses tests et notices  |
| Second commit                                                     | `5d48dc1` met à jour les dépendances et adapte les validations et l’historique à Zod 4 |
| Lockfile du candidat                                              | `55e75ecb6feada3701b9742f9e19a1e6139fb0bc2348a87bf80c1fca75fb9a39`                     |
| SHA-256 du manifeste des 269 fichiers `src` et `tests` qualifiés  | `a72d7027c15c7b3128bc57a5a2d56dd52b57a77b31b5200b56226fbe967eccdb`                     |
| SHA-256 du manifeste des 157 fichiers du build pré-rendu          | `75e348a88143e5e4794e07d26510161b1dd617b40a11d329095eca2b2a91affd`                     |

Les deux commits représentent 25 fichiers, 650 ajouts et 177 suppressions par rapport à `main`. Les références ont été vérifiées par `git ls-remote` à l’entrée et après les tests. La recette est restée en place sur ce checkout. L’installation et les sorties de tests utilisent un export temporaire de HEAD sans fichier `.env` local, complété par les seuls changements applicatifs et tests. Les 269 fichiers qualifiés correspondent au checkout de travail par empreinte. Les six modifications suivies à l’entrée étaient documentaires. Les blocs de suivi de session sont ajoutés en fin de fichier et les archives locales ont été préservées.

L’audit ASTRA a été lu intégralement. La revalidation préalable porte sur F01, F09 et S01. La lecture Vercel a retrouvé la production READY sur `4158053` (`dpl_JDbxg5bZZNNDv1KdR5qJvxuUBxdA`) et la Preview READY sur `5d48dc1` (`dpl_3L3Qja4xbb7aEzqUpqJ2TRCV7eje`). Un GET sans cookie sur cette dernière a renvoyé 302 vers la connexion Vercel.

## F01 — série de probabilités fixe

**Confirmé avant modification.** La série `85, 78, 72, 68, 65, 62, 60 %` était passée directement à Recharts. À 390 px, les deux listes opposées donnent les mêmes ordonnées SVG `45,65 / 64,62 / 80,88 / 91,72 / 99,85 / 107,98 / 113,40`. Les 60 Plains donnent également ces sept points.

**Correction.** Le panneau et sa série ont été retirés. La distribution des sources, la courbe des valeurs de mana et le ratio de terrains demeurent consultables. Le score applicable reste intitulé « Health Score », et la carte « Overall Score » qui dupliquait la valeur a été retirée. Le build ne contient plus le titre de la série ni son identifiant de gradient. Les cas classiques conservent leurs valeurs affichées et sauvegardées par sort.

## F09 — cas sans sort et paiements nuls

| Liste principale                          |                   Avant, moyenne affichée | Avant, Health Score | Après, moyenne affichée | Après, Health Score | Potentiel par sort après      |
| ----------------------------------------- | ----------------------------------------: | ------------------- | ----------------------: | ------------------- | ----------------------------- |
| 56 Plains + 4 Savannah Lions              |                                      1,00 | 100 % · Excellent   |                    1,00 | 100 % · Excellent   | 100 %, 4/4 copies attendues   |
| 56 Plains + 4 Lightning Bolt              |                                      1,00 | 0 % · Needs work    |                    1,00 | 0 % · Needs work    | 0 %, 0/4 copie attendue       |
| 60 Plains                                 |                                      2,80 | 100 % · Excellent   |              Sans objet | Sans objet          | Aucun sort                    |
| 56 Plains + 4 Ornithopter                 |                                      2,80 | 100 % · Excellent   |                    0,00 | Sans objet          | 100 %, 4/4 copies attendues   |
| 60 Ornithopter                            |                                      2,80 | 0 % · Needs work    |                    0,00 | Sans objet          | 100 %, 60/60 copies attendues |
| 56 Plains + 1 Ornithopter + 3 Gingerbrute | Valeurs vérifiées par le test du candidat | —                   |                    0,75 | 100 % · Excellent   | 100 % sur les deux paiements  |
| 60 Gingerbrute                            | Valeurs vérifiées par le test du candidat | —                   |                    1,00 | 0 % · Needs work    | 0 %, 0/60 copie attendue      |

Les deux premières listes utilisent 1 Opt en réserve. La bibliothèque analysée contient toujours 60 cartes. Avec quatre Lions et 56 Plains, la main de sept contient nécessairement un Plains. Avec Bolt dans cette même base, aucune source ne peut fournir le rouge. Le potentiel lands-only est mesuré sans condition de présence de la carte cible en main. Les réponses Scryfall sont déterministes dans ces scénarios. Le test vérifie les valeurs sur l’écran et les analyses réellement sauvegardées.

La moyenne est sans objet quand la bibliothèque contient zéro sort. Pour les paiements effectivement nuls, la moyenne reste zéro et les mesures de potentiel de lancement restent disponibles. Les coûts génériques positifs continuent de demander du mana. Un coût `{X}` avec valeur de mana imprimée nulle est traité selon le modèle existant, qui fixe X à 2 pour cette analyse. Un coût absent ou non reconnu reste dans son chemin d’indisponibilité. Les formules hypergéométriques, les moteurs de lancement, de paiement et de mulligan sont inchangés.

Le résultat porte un motif explicite `no-spells` ou `zero-mana-costs`, `consistencyUnavailable: true`, et un verdict `rating: null`. Le nombre historique `consistency: 0` demeure une valeur de sérialisation. De même, `averageCMC: 0` demeure dans la sauvegarde JSON quand la moyenne est sans objet. Les lecteurs doivent tenir compte du motif. L’écran, les recommandations, l’historique et Compare masquent les notes et les deltas concernés. Une ancienne analyse de 60 Plains a été relue sans réécriture du stockage. Un instantané ancien à paiements nuls est reconnu si les cartes enregistrées couvrent la population et leurs paiements sont résolus. Avec 99 Plains, un commandant et 1 Opt en réserve, la revue QA retrouve le verdict sans objet sur la bibliothèque.

Dans Blueprint, le statut sans objet n’a plus de barre numérique. Le rapport TXT affiche « Not applicable » ou `0.00`. Le champ CSV de moyenne est vide ou `0`. L’export JSON conserve le motif et `stabilityScore: null`. Ces valeurs ont été vérifiées dans les téléchargements.

## S01 — versions présentes sur la Preview

| Graphe du lockfile |                         `main` à `4158053` | Preview et candidat à partir de `5d48dc1` |
| ------------------ | -----------------------------------------: | ----------------------------------------: |
| Complet            | 27 dont 1 critique, 7 élevées, 19 modérées |         17 modérées, 0 élevée, 0 critique |
| Hors développement |                4 dont 3 élevées, 1 modérée |                                         0 |

Les contrôles ont confirmé React Router et React Router DOM 7.18.2 → 7.18.7, Zod 3.25.76 → 4.6.7 et Vite 7.3.6 → 7.3.8. Les versions transitives comprennent cross-spawn 7.0.6 → 7.1.2, DOMPurify 3.4.14 → 3.5.1, ainsi que brace-expansion, set-cookie-parser, source-map-js et ws. Terser et sa chaîne de dépendances ont été retirés par le commit déjà présent. Les 606 entrées résolues du lockfile Preview disposent d’un champ d’intégrité. Le lockfile local final est identique à celui de la Preview.

L’audit sur lockfile seul a été répété sur l’installation du candidat. Le seuil `--audit-level=high` passe sur le graphe complet et hors développement. Le code de sortie de l’audit par défaut correspond aux 17 avis modérés, que le seuil élevé laisse visibles. [Documentation npm sur le seuil de sortie](https://docs.npmjs.com/cli/v10/commands/npm-audit/).

Les interrupteurs `VITE_ANALYSIS_METRICS_ENABLED` et `ANALYSIS_METRICS_ENABLED` sont à `false` pendant la qualification. Le bundle ne contient pas la route de comptage. Le navigateur a exécuté Analyzer puis Compare sans requête métrique. Appelée directement en local avec interrupteur absent puis `false`, la Function renvoie `404` avec `Cache-Control: no-store` et zéro appel réseau dans les deux cas. Aucun POST n’a été envoyé vers la Preview. Le test n’établit pas l’état actuel de ses variables distantes.

## Recette du candidat final

macOS arm64, Node **22.24.0**, npm **10.9.9**, registre public npm. Audit indépendant des deux lockfiles réalisé aussi sous Node 22.16.0 et npm 10.9.2. Playwright 1.63.0 a servi pour les navigateurs de recette. Le skill de test frontend a été utilisé avec Playwright, le skill Browser dédié étant absent du catalogue.

| Contrôle                                                     | Résultat et preuve                                                                                                                                                   |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci --no-audit --no-fund` en dossier sans `node_modules` | 540 paquets installés, code 0. `HUSKY=0` pour l’export sans dépôt Git. Audit répété explicitement ensuite.                                                           |
| `npm run lint` et `npm run type-check`                       | Codes 0 dans le gate.                                                                                                                                                |
| `npm run test:unit -- --configLoader runner --no-cache`      | **915/915** dans 90 fichiers, dont 7 nouveaux tests de détermination du statut.                                                                                      |
| `npm run build:vercel` local                                 | **894/894** Vitest dans 88 fichiers, sous-ensemble des 915. **3/3** tests Node du pipeline, Vite et budgets de bundle réussis. Audit bloquant au seuil élevé réussi. |
| `node --test scripts/setup-build-browser.node-test.mjs`      | **3/3** hors gate.                                                                                                                                                   |
| Pré-rendu et contrat HTML                                    | **101/101** routes, métadonnées uniques, assets locaux et 404 noindex.                                                                                               |
| Playwright Chromium de livraison                             | **32/32**, dont **16** nouveaux scénarios LOT 1 et les 16 existants.                                                                                                 |
| Playwright WebKit et Firefox sur le même build               | **16/16** dans chaque navigateur pour le LOT 1.                                                                                                                      |
| Audit Chromium existant                                      | **33/33**, avec import/récupération d’historique, stockage, partage, navigation et synthèse.                                                                         |
| Compare Chromium existant                                    | **15/15**, dont comparaison de valeurs et clair/sombre de 320 à 1 440 px.                                                                                            |
| Suivi personas existant, sélection Chromium                  | **7/7**, dont example exact et oracle, largeurs 360/390/768/1 440 en clair/sombre, exports CSV/JSON et zones Commander réelles.                                      |

Les nouveaux scénarios font exécuter Analyzer, les onglets d’analyse, l’historique, Compare et les exports sur le build pré-rendu. Aux largeurs 390, 768 et 1 440 px, chaque thème est vérifié avec la couleur effective du fond, des contrôles de débordement et des captures. Les données visibles incluent le 0,00 d’Ornithopter et le statut du score. Les erreurs de page ont été surveillées pendant les scénarios fonctionnels. Les tests de livraison couvrent également l’identité de la page, le contenu initial et son montage après accès direct.

Le premier passage a détecté deux régressions de contrat de titre causées par une modification de niveau de titre pour les recommandations. Le niveau `h2` a été rétabli avec un style adapté au statut. La revue QA indépendante a relevé ensuite une barre Blueprint annonçant 0 à un lecteur d’écran malgré le statut sans objet. La barre et son échelle sont désormais conditionnées à une valeur numérique. Les chiffres ci-dessus proviennent de la dernière exécution après cette correction.

## Revue simulée par les six personas

| Persona et parcours                                               | Avis sur le LOT 1                                                                                                                                                           |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Léo, Curieux · exemple → verdict → Probabilities sur téléphone    | Demande un motif immédiat en langage simple. Le verdict distingue bibliothèque sans sort et paiements nuls, et la courbe de mana garde un repère concret.                   |
| Sarah, Régulière · collage → probabilités → capture d’écran       | Accepte si les valeurs indépendantes restent visibles et si 0,00 se distingue de « Not applicable ». Les deux états ont été vérifiés à 768 px.                              |
| Karim, Tacticien · liste avec réserve → Spells & Tempo → Compare  | Accepte si les probabilités par sort restent contrôlables et si la réserve ne modifie pas la population. Vérifié sur le couple blanc/rouge.                                 |
| Natsuki, Grinder · analyses répétées → historique → export        | Accepte le retrait sans calcul additionnel d’un substitut. Demande une lecture correcte des sauvegardes et des exports existants, couverte par la recette.                  |
| David, Architecte · hypothèses → valeurs → TXT/JSON               | Refuse un substitut à la série fixe. Accepte les motifs explicites et la distinction entre zéro réel et valeur sans objet, sous réserve de documenter les sentinelles JSON. |
| Thibault, Capitaine Commander · import 99+1 → verdict → Blueprint | Demande que le commandant reste hors bibliothèque pour ce verdict. Vérifié avec un commandant et une réserve.                                                               |

La demande d’un repère lisible de Léo est satisfaite par la courbe de mana et le ratio existants, ce qui respecte la réserve de David sur une courbe de substitution. Ces avis proviennent des profils canoniques et la compréhension par de vrais joueurs reste à vérifier.

## Fichiers modifiés pour le LOT 1

| Fichier                                                                                                                               | Modification                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/services/deckAnalyzer.ts`, `src/utils/manaAssessment.ts`                                                                         | Détermination et propagation du caractère sans objet avant le score, sans changement des moteurs.             |
| `src/components/EnhancedCharts.tsx`, `src/components/analyzer/AnalysisTab.tsx`                                                        | Suppression de la série fixe et du score dupliqué. Valeur de mana réelle et états vides.                      |
| `src/components/analyzer/QuickVerdict.tsx`, `src/components/analyzer/ManabaseStats.tsx`, `src/components/EnhancedRecommendations.tsx` | Motifs, moyennes et verdicts cohérents.                                                                       |
| `src/lib/privacy.ts`, `src/pages/MyAnalysesPage.tsx`, `src/components/analyzer/CompareView.tsx`                                       | Lecture du motif dans les sauvegardes. Masquage des scores et deltas sans objet dans l’historique et Compare. |
| `src/components/export/ManaBlueprint.tsx`, `src/utils/analysisText.ts`                                                                | Moyenne et indice cohérents à l’écran et dans les exports.                                                    |
| `tests/math-audit/mana-assessment-lot-01.test.ts`, `tests/e2e/delivery/remediation-lot-01.spec.js`                                    | Couverture de régression ajoutée, intégrée à la découverte existante.                                         |
| `docs/audits/REMEDIATION_LOT_01.md`, `AGENTS.md`, `HANDOFF.md`, `README.md`, `SESSION_NOTES.md`                                       | Rapport et suivi de session.                                                                                  |

## Risques résiduels et conservation des preuves

- L’audit npm reste daté et contient 17 avis modérés dans le graphe de développement. Une installation Linux native de ce candidat, le déploiement en production et ses paramètres effectifs restent à vérifier à la publication.
- Le faible contraste de la tranche claire de la distribution des couleurs est une réserve O03 déjà identifiée. La validation automatisée du lot ne couvre pas un lecteur d’écran physique, des appareils réels ou une étude utilisateurs.
- F02 et les autres constats ASTRA relèvent des lots suivants. S02 et l’incrément distant du compteur restent hors de cette recette.
- Les preuves brutes, captures, scripts de reproduction, sorties d’audit npm, journaux Playwright et manifestes restent dans `/tmp/manatuner-lot01.eGY5HzfL/logs`. Les relevés principaux sont `before-browser.json`, `after-static-browser.json`, `delivery-gate.log`, `full-vitest.log`, `final-audit-full.json`, `final-audit-production.json` et `qa-review-blueprint-final.jsonl`. Les tests du dépôt permettent de les rejouer sur une nouvelle copie.

## Livraison du LOT 1, compteur suspendu

Le propriétaire a suspendu la recette du compteur. Le candidat sur `main` conserve le compteur dormant et le lot qualifié. L’unique écart au manifeste source concerne le test S01, étendu à deux modes. Son scénario désactivé passe sur les 157 fichiers du build qualifié, revérifiés par empreinte. La Function locale désactivée renvoie `404` et `Cache-Control: no-store`, sans appel réseau.

### Reproduire le candidat

Utiliser un export propre du commit LOT 1 sur `main` avec Node 22.24.0 et npm 10.9.9. Le lockfile et les dépendances sont ceux de la qualification. Sur macOS, installer Chromium puis exécuter le gate du dépôt avec les deux interrupteurs à `false`.

```sh
HUSKY=0 npm ci --no-audit --no-fund
npx playwright install chromium
VITE_ANALYSIS_METRICS_ENABLED=false ANALYSIS_METRICS_ENABLED=false npm run build:vercel
```

Après accord du propriétaire, vérifier que `origin/main` et l’alias Vercel pointent encore vers la référence de repli ci-dessous, et que les deux variables sont absentes de Production ou valent explicitement `false`. Au contrôle de préparation, les deux variables étaient limitées à Preview. Pousser uniquement `main` vers `origin/main`, puis attendre le gate natif Vercel et vérifier le SHA servi. Contrôler Analyzer et Compare avec un deck connu, l’ouverture d’un lien partagé, une route 404 et l’absence de POST métrique dans le navigateur.

### Repli Vercel

Si le nouveau déploiement sert une régression bloquante après publication, demander au propriétaire de rétablir le précédent déploiement Vercel `dpl_JDbxg5bZZNNDv1KdR5qJvxuUBxdA` via Instant Rollback. Il a été vérifié READY et actif sur `www.manatuner.app` au SHA `4158053c41f88156a112c84e3f31f60543545e7f`. Sur Hobby, vérifier qu’il est bien le précédent déploiement de production. Après retour, vérifier l’alias et le SHA, les réponses 200/404 et le chargement du JS, puis rejouer Analyzer, Compare et un lien partagé. Ce repli temporaire rétablit aussi les dépendances antérieures à S01. Le retour arrière n’a pas été exécuté. [Procédure Vercel](https://vercel.com/docs/deployments/rollback-production-deployment)
