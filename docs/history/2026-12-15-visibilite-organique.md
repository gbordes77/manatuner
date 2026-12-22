# Visibilité organique · 14 et 15 décembre 2026

Environ une heure de recherche, développement et recette locale. Base `main` à `2342ecdc7aefd58cca089e6fbd5886be757ab20b`. La production 2.8.0 reste inchangée. Les modifications documentaires antérieures sont conservées.

## Produit

- Trois paires de pages de comparaison pour les terrains, les sources d’une couleur et les terrains en Commander. Les routes et leurs langues sont dans [routes.ts](../../src/pages/calculators/routes.ts).
- Les calculs comparent K et K+1 à population piochable constante avant mulligan. Le code réutilise le moteur hypergéométrique sans modifier les services de calcul. Le fragment volontaire `#odds=` contient taille, effectif, tour, objectif de sources et première pioche. Il ne contient aucune liste et reste indépendant de `#d=`.
- Raccourci vers la courbe existante pour une analyse complète. Liens HTML depuis l’accueil, le guide, le glossaire et la bibliothèque. Canoniques, langues, fils d’Ariane, historique hors index, fichiers pour les robots et sept images de partage.
- Relecture simulée des six profils canoniques. Les retours de joueurs restent à recueillir après accord. Aucun instrument de suivi ajouté, aucun contact, achat, commit, push ni déploiement.

## Recette

Node 22, destination de construction isolée via `PRERENDER_DIST`, compteur et Sentry désactivés.

| Contrôle                                                                                      | Résultat                                                                                                    |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run lint` et `npm run type-check`                                                        | Réussis                                                                                                     |
| `npm run test:delivery-scripts`                                                               | 7/7                                                                                                         |
| `npm run test:unit -- --configLoader runner --no-cache --maxWorkers=3`                        | 1 021/1 021, dont comparaison à des combinaisons entières pour 2 560 scénarios                              |
| `npm run build:prerender`                                                                     | 107 routes dont 106 dans le sitemap. Contrats HTML et poids validés                                         |
| `node_modules/.bin/playwright test --config=playwright.delivery.config.js --project=chromium` | 51/51 sur le dernier artefact                                                                               |
| Google Chrome isolé, tiers bloqués                                                            | 46 affichages sur 15 pages à 390 et 1 440 px, six retours depuis la bibliothèque et une erreur 404 attendue |

La génération des visuels utilise `node scripts/render-social-cards.mjs`. La construction conserve l’avertissement de la version de référence sur la dépendance circulaire entre les lots MUI et Redux.

Le HTML de l’accueil et le sitemap de la version de référence reconstruite correspondaient aux réponses de production. Pour le candidat, les 106 URL du sitemap sont accessibles en au plus deux liens HTML depuis l’accueil. Les six variantes linguistiques se référencent réciproquement. Le maximum de JavaScript initial passe de 1 158 407 à 1 160 611 octets bruts, sous le seuil de 1 600 000 octets.

La recette a conduit à conserver les options sélectionnées dans le HTML statique, préserver les ancres de lecture, rétablir le focus dans le conteneur défilant de l’application, corriger la lisibilité en sombre et élargir les menus. L’écran d’historique permet le retour à la ligne des actions sur mobile sans changement du stockage. Un essai avec Vite a dépassé le délai de cinq secondes sur une page chargée à la demande. Les contrôles de référence portent sur le candidat statique.

Lors d’une passe concurrente avec Chrome, un test de reprise du calcul de mulligan a dépassé son délai de cinq secondes. La suite intégrale relancée seule a réussi en 39,39 s, avec les mêmes seuils et assertions. Prettier signale deux zones préexistantes de `MyAnalysesPage.tsx` en dehors des lignes modifiées. Les nouveaux fichiers de code passent Prettier et le contrôle Git des espaces est propre sur le périmètre.

Empreinte SHA-256 du HTML d’accueil de l’artefact statique contrôlé localement, `28d9025e86f72906adedec05134440561dd709bc414d902a6eb050ac61580e02`. Le prérendu peut sélectionner des préchargements différents selon la construction.

## Suite

Le rapport HTML autonome contenant les mesures privées est conservé séparément du dépôt. Les visites, l’indexation et les citations futures restent à mesurer après publication autorisée. Le candidat ne dispose pas de vérification CI ou Vercel. Avant toute livraison, isoler le diff, suivre le contrat du projet et conserver la version 2.8.0 comme référence de repli.
