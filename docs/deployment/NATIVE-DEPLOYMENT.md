# Publication native unique

La branche `main` est publiée par l'intégration GitHub native de Vercel. Valider le code, pousser le commit, puis vérifier le contrôle Vercel associé à ce SHA et l'alias `www.manatuner.app`. GitHub Actions qualifie le candidat et publie le dossier dist en artefact de CI. `npm run deploy` rappelle ce parcours sans déclencher de build distant.

Le CLI Vercel n'est plus une dépendance du dépôt : ses builders serveur n'interviennent ni dans Vite ni dans l'intégration native. Il n'est pas déplacé dans un autre groupe de dépendances. Les anciennes commandes `npm run rollback` et `npm run rollback:list` sont retirées ; consulter l'historique et déclencher un rollback, si nécessaire, dans le tableau de bord Vercel. Aucun rollback n'est automatique.

La compilation Vercel reste `npm run build:vercel`. Ce retrait ne corrige pas les dépendances internes du service Vercel ou d'un CLI installé séparément ; l'audit npm décrit uniquement le graphe effectivement installé par ce dépôt.

Sources : [intégration GitHub](https://vercel.com/docs/git/vercel-for-github), [rollback de production](https://vercel.com/docs/deployments/rollback-production-deployment).

## Bibliothèques Chromium dans le build Vercel

Le build du commit e14f329 a reproduit le manque de `libnspr4.so` après téléchargement réussi de Chromium. L'image Amazon Linux2023 de Vercel permet l'installation de paquets système avec `dnf` dans Install Command ([documentation officielle](https://vercel.com/docs/builds/build-image)).

`node scripts/setup-build-browser.mjs && npm ci` installe les bibliothèques natives manquantes seulement sur Linux avec `VERCEL=1` ou `true`, puis installe les dépendances verrouillées. Toute erreur ou interruption bloque l'installation. Le binaire Chromium verrouillé par Playwright, ses options, le gate `build:vercel`, le prerender complet et les contrôles d'accessibilité restent identiques. Aucun déploiement CLI supplémentaire.

Validation ciblée : `node --test scripts/setup-build-browser.node-test.mjs scripts/delivery-gate.node-test.mjs`. Le test natif de l'image réelle appartient au déploiement Vercel du nouveau commit ; un succès sur macOS ne le remplace pas.


## Signal de démarrage et retour arrière

Avant publication, consigner le SHA de production, l’identifiant du déploiement Vercel, ses alias et la référence du candidat. Pour la remédiation ASTRA, le repli de référence est le LOT 2, SHA `3914039c4fbb2760f408c339ca57b2887367d398`, déploiement `dpl_ysyWVLcBL5rcP4KKeq25f5NF8WjY`, alias `www.manatuner.app`. Vérifier ces valeurs dans le tableau de bord au moment de publier.

En cas d’erreur de démarrage reproductible ou de hausse des HTTP 5xx, relever la fenêtre UTC, le nombre de requêtes et d’erreurs, le statut HTTP et l’identifiant du déploiement. Regrouper les signalements par étape de démarrage. Le navigateur expose localement `performance.getEntriesByType('mark')` avec les marques fixes `watching`, `ready`, `slow`, `failed` et `retry` sous le préfixe `manatuner:boot:`. Consigner uniquement la catégorie et le temps relatif, en excluant les URL complètes, noms de cartes et contenus des decks. Les 5xx et la disponibilité sont à contrôler avec les outils déjà disponibles et les recettes HTTP. Le compteur d’analyses et Sentry sont désactivés.

1. Le propriétaire tranche sur le repli. Dans Vercel, ouvrir *Instant Rollback*, sélectionner le déploiement précédemment vérifié et confirmer les alias avant d’appliquer.
2. Confirmer l’identifiant actif et le SHA après la restauration. Contrôler HTTP 200 pour `/` et `/analyzer`, HTTP 404 avec `noindex` pour une route inconnue et HTTP 200 pour les JS référencés.
3. Vérifier Analyzer dans Chrome avec un deck de recette, le brouillon après rechargement, un partage `#d=` et une comparaison. Vérifier dans le journal réseau l’absence de POST vers `/api/metrics/analysis-completed`.
4. Consigner les heures UTC de décision, restauration et fin de vérification, puis le résultat des contrôles. Avant de reprendre les publications automatiques après un rollback, vérifier l’état d’affectation des domaines dans Vercel.

Le simulateur local de pannes de démarrage est `tests/e2e/delivery/boot-watchdog.spec.js`. Les contrôles d’identité et la restauration distante requièrent un déploiement autorisé. [Procédure et état des alias Vercel](https://vercel.com/docs/instant-rollback)


## Publication du candidat ASTRA final

1. Après accord, contrôler `git diff --cached --check` et créer le commit `Complete ASTRA remediation` sur `main`. Relever `git rev-parse HEAD`. Vérifier le diff du commit, notamment si les hooks ont modifié des fichiers.
2. Confirmer dans Vercel que le déploiement de repli LOT 2 est disponible et que le compteur est désactivé. Pousser avec `git push origin main`. L’intégration native déclenche la publication.
3. Vérifier la réussite de GitHub Actions et le déploiement Vercel READY pour ce SHA, puis l’alias `www.manatuner.app`. Vérifier Analyzer, Compare et l’absence de POST vers le compteur. Appliquer le repli documenté si une régression bloque la publication.
