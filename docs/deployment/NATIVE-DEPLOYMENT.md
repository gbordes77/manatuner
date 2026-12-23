# Publication par GitHub Actions

Depuis le 23 décembre 2026, un push sur `main` lance `.github/workflows/ci.yml` : GitHub fabrique et contrôle le site une seule fois, puis envoie ces fichiers à Vercel. Vercel ne fabrique plus rien à chaque push. Règles et garanties : [contrat de livraison](../engineering/DELIVERY-CONTRACT.md). Le nom de ce fichier date de l'ancien chemin, conservé pour ne pas casser les liens.

## Règle pour toute personne ou IA qui publie

**Pousser un commit validé sur `main` est la seule façon de publier ManaTuner.** Il faut l'accord du propriétaire pour ce push.

### Quels projets sont concernés

| Projet                                                           | Comment publier                                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| ManaTuner (`gbordes77/manatuner`, projet Vercel `manatuner-pro`) | Par GitHub Actions uniquement, avec la méthode ci-dessous                                  |
| Un projet qui ne passe pas par GitHub                            | Directement, par exemple avec `vercel --prod`, selon les instructions de ce projet         |
| Un autre projet présent sur GitHub                               | Selon ses propres instructions. Ne pas y copier cette méthode sans demande du propriétaire |

Avant de publier, vérifier dans quel dossier on se trouve et lire les instructions de ce projet. Les interdictions ci-dessous ne concernent que ManaTuner.

Pourquoi : Vercel refaisait tout le travail de GitHub sur une machine plus lente (12 min 38, contre 5 min 35 pour la première publication par GitHub). Aujourd'hui, les fichiers testés sont exactement les fichiers publiés.

### Étapes

1. Lancer les contrôles utiles à la modification. `npm run build:vercel` les lance tous, sans rien publier.
2. Vérifier `git status` : plusieurs sessions partagent ce dossier. Ne prendre que ses propres fichiers, sans `git add -A`.
3. Avec l'accord du propriétaire, créer le commit et lancer `git push origin main`.
4. Trouver l'exécution : `gh run list --workflow ci.yml --limit 1`. La suivre jusqu'au bout : `gh run watch <id> --exit-status`. Compter 5 à 6 minutes.
5. La publication est faite quand la tâche `Publish to manatuner.app` est verte. Elle a déjà comparé le site public aux fichiers envoyés.
6. Donner au propriétaire le SHA, le lien de l'exécution et les pages à regarder. Mettre à jour `HANDOFF.md`.

Un push pendant une publication annule la précédente et publie le tout. Un push de documentation publie aussi, sans changer le site.

### À ne pas faire

- `vercel --prod`, `vercel deploy`, ou un déploiement depuis un outil Vercel : ces fichiers n'auraient pas été contrôlés.
- Remettre `git.deploymentEnabled` à `true`, sauf secours ci-dessous : le site serait fabriqué deux fois.
- Ajouter `continue-on-error`, retirer un contrôle ou relancer en boucle un test instable pour obtenir du vert.
- Donner l'accès Vercel (`id-token: write`) à la tâche `build`, qui exécute les paquets npm.
- Ajouter un `environment` GitHub à la tâche `publish`, renommer le dépôt ou publier depuis une autre branche : l'autorisation Vercel `github-release` ne correspondrait plus.
- Augmenter `workers` dans `playwright.delivery.config.js` sans preuve : avec trois parcours à la fois, 1 sur 58 a échoué.

### Si l'exécution est rouge

| Étape en échec                                  | Effet                                                 | Que faire                                                                                                                                        |
| ----------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Build and run the whole delivery gate`         | Rien n'est publié, le site reste en place             | Lire `gh run view <id> --log-failed`, corriger, pousser                                                                                          |
| `authenticate-cli-action`                       | Rien n'est publié                                     | Vérifier dans Vercel, _Settings, Build and Deployment, OIDC Policies_, que `github-release` existe. La modifier demande l'accord du propriétaire |
| `Publish the checked files`                     | Le plus souvent, rien n'est publié                    | Vérifier l'état de Vercel, puis `gh run rerun <id> --failed` : les fichiers contrôlés sont renvoyés sans refaire les tests                       |
| `Check that the public site serves these files` | Le déploiement existe, mais le domaine ne le sert pas | Voir si un _Instant Rollback_ est actif (section suivante)                                                                                       |

`npm run deploy` rappelle ce parcours sans rien publier. Le CLI Vercel n'est pas une dépendance du dépôt : sa version est fixée dans `ci.yml`.

## Revenir en arrière

- **Version précédente, immédiat :** _Instant Rollback_ dans Vercel. Le forfait Hobby ne propose que la publication précédente.
- **Version plus ancienne :** `git revert`, puis push. Ou, pendant 30 jours, relancer la tâche `publish` de l'exécution voulue dans GitHub Actions : elle renvoie les mêmes fichiers.
- **Après un _Instant Rollback_, Vercel ne relie plus les nouvelles versions au domaine.** La tâche `publish` le signale en échouant. Promouvoir la version voulue dans Vercel rétablit l'automatisme ([documentation](https://vercel.com/docs/instant-rollback)).

## Si GitHub Actions est indisponible

Remettre l'ancien chemin : dans `vercel.json`, remplacer `"deploymentEnabled": false` par `true`, puis pousser. Vercel refait alors le contrôle complet et publie en 10 à 13 minutes. Annuler ce changement ensuite, sinon les deux chemins publient chaque push. `installCommand` et `scripts/setup-build-browser.mjs` sont conservés pour ce cas.

## Chemin de secours : bibliothèques Chromium dans le build Vercel

Le build du commit e14f329 a reproduit le manque de `libnspr4.so` après téléchargement réussi de Chromium. L'image Amazon Linux2023 de Vercel permet l'installation de paquets système avec `dnf` dans Install Command ([documentation officielle](https://vercel.com/docs/builds/build-image)).

`node scripts/setup-build-browser.mjs && npm ci` installe les bibliothèques natives manquantes seulement sur Linux avec `VERCEL=1` ou `true`, puis installe les dépendances verrouillées. Toute erreur ou interruption bloque l'installation. Le binaire Chromium verrouillé par Playwright, ses options, le gate `build:vercel`, le prerender complet et les contrôles d'accessibilité restent identiques. Aucun déploiement CLI supplémentaire.

Validation ciblée : `node --test scripts/setup-build-browser.node-test.mjs scripts/delivery-gate.node-test.mjs`. Le test natif de l'image réelle appartient au déploiement Vercel du nouveau commit ; un succès sur macOS ne le remplace pas.

## Signal de démarrage et retour arrière

Avant publication, consigner le SHA de production, l’identifiant du déploiement Vercel, ses alias et la référence du candidat. Pour la remédiation ASTRA, le repli de référence est le LOT 2, SHA `3914039c4fbb2760f408c339ca57b2887367d398`, déploiement `dpl_ysyWVLcBL5rcP4KKeq25f5NF8WjY`, alias `www.manatuner.app`. Vérifier ces valeurs dans le tableau de bord au moment de publier.

En cas d’erreur de démarrage reproductible ou de hausse des HTTP 5xx, relever la fenêtre UTC, le nombre de requêtes et d’erreurs, le statut HTTP et l’identifiant du déploiement. Regrouper les signalements par étape de démarrage. Le navigateur expose localement `performance.getEntriesByType('mark')` avec les marques fixes `watching`, `ready`, `slow`, `failed` et `retry` sous le préfixe `manatuner:boot:`. Consigner uniquement la catégorie et le temps relatif, en excluant les URL complètes, noms de cartes et contenus des decks. Les 5xx et la disponibilité sont à contrôler avec les outils déjà disponibles et les recettes HTTP. Le compteur d’analyses et Sentry sont désactivés.

1. Le propriétaire tranche sur le repli. Dans Vercel, ouvrir _Instant Rollback_, sélectionner le déploiement précédemment vérifié et confirmer les alias avant d’appliquer.
2. Confirmer l’identifiant actif et le SHA après la restauration. Contrôler HTTP 200 pour `/` et `/analyzer`, HTTP 404 avec `noindex` pour une route inconnue et HTTP 200 pour les JS référencés.
3. Vérifier Analyzer dans Chrome avec un deck de recette, le brouillon après rechargement, un partage `#d=` et une comparaison. Vérifier dans le journal réseau l’absence de POST vers `/api/metrics/analysis-completed`.
4. Consigner les heures UTC de décision, restauration et fin de vérification, puis le résultat des contrôles. Avant de reprendre les publications automatiques après un rollback, vérifier l’état d’affectation des domaines dans Vercel.

Le simulateur local de pannes de démarrage est `tests/e2e/delivery/boot-watchdog.spec.js`. Les contrôles d’identité et la restauration distante requièrent un déploiement autorisé. [Procédure et état des alias Vercel](https://vercel.com/docs/instant-rollback)

## Historique : publication du candidat ASTRA final

1. Après accord, contrôler `git diff --cached --check` et créer le commit `Complete ASTRA remediation` sur `main`. Relever `git rev-parse HEAD`. Vérifier le diff du commit, notamment si les hooks ont modifié des fichiers.
2. Confirmer dans Vercel que le déploiement de repli LOT 2 est disponible et que le compteur est désactivé. Pousser avec `git push origin main`. L’intégration native, retirée depuis, déclenchait la publication.
3. Vérifier la réussite de GitHub Actions et le déploiement Vercel READY pour ce SHA, puis l’alias `www.manatuner.app`. Vérifier Analyzer, Compare et l’absence de POST vers le compteur. Appliquer le repli documenté si une régression bloque la publication.
