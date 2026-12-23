# ManaTuner — Instructions permanentes

## 1. Mode de fonctionnement

- Travailler en mono-agent par défaut.
- Ne lancer aucun sous-agent sans autorisation explicite.
- Limiter les investigations au périmètre demandé.
- Réutiliser les preuves et analyses existantes.
- Ne pas relire intégralement le repository sans nécessité.
- Minimiser la consommation de tokens et les appels MCP.
- Privilégier les commandes CLI directes lorsque cela est pertinent.
- Fournir des réponses et comptes rendus concis.

## 2. Modes de travail

### STANDARD — Mode par défaut

- Corrections ciblées et développement courant.
- Tests directement concernés par les modifications.
- Aucun audit exhaustif ni revue par personas pour les corrections purement techniques.
- Pour une modification des probabilités, vérifier le cas concerné dans `tests/math-audit/` et le confronter à l’oracle indépendant `tests/math-audit/oracle.ts` lorsque applicable. Le raccourci `test:mana-calc` ne couvre pas ce dossier.
- Vérifier notamment les seuils dans `regressions.test.ts` et les états zéro, indisponible ou sans exigence dans `ui-probabilities.test.tsx`. Respecter les zones et la population réellement piochable.

### PRODUIT

- Obligatoire pour les nouvelles fonctionnalités et les modifications significatives des parcours, interfaces ou recommandations.
- Évaluer les six personas canoniques définis dans `docs/personas/mtg-player-personas.md`.
- Effectuer cette évaluation en mono-agent par défaut.
- Présenter les six avis distincts et les adaptations pertinentes, sans rapport disproportionné.
- Ne pas répéter cette évaluation sans modification substantielle de la proposition.
- Distinguer les évaluations simulées des études utilisateurs réelles.

### LIVRAISON

- Vérifier le diff Git et l'identité du candidat.
- Réutiliser les validations existantes lorsqu'elles correspondent au candidat.
- Respecter le contrat de livraison et les contrôles CI/Vercel.
- Préparer le rollback.
- Ouvrir le candidat local dans Google Chrome pour validation visuelle lorsque nécessaire.
- Aucun audit supplémentaire sans justification.

### AUDIT APPROFONDI

- Uniquement sur demande explicite du propriétaire.
- Analyse exhaustive, oracles indépendants, revue QA et rapports détaillés.
- Sous-agents uniquement après autorisation.

## 3. Git et production

- Travailler sur `main` par défaut.
- Aucune branche annexe sans autorisation explicite.
- Préserver toutes les modifications existantes.
- Aucun reset destructif ni force-push.
- Aucun commit, push ou déploiement sans autorisation du propriétaire.
- Vérifier les conséquences automatiques d'un push sur main.
- **Une seule façon de publier ManaTuner : pousser sur `main`.** GitHub Actions (`ci.yml`) fabrique et contrôle le site une fois, puis Vercel met en ligne ces mêmes fichiers. Suivre l'exécution jusqu'au vert de `Publish to manatuner.app`.
- Ne jamais lancer `vercel --prod`, `vercel deploy` ou un déploiement depuis un outil Vercel, ni remettre `git.deploymentEnabled` à `true` hors du secours documenté, ni contourner un contrôle en échec.
- Méthode complète, pannes et retour arrière : `docs/deployment/NATIVE-DEPLOYMENT.md`, à lire avant toute publication.
- Cette règle vaut pour ManaTuner seulement. Les projets du propriétaire qui ne passent pas par GitHub peuvent toujours être déployés directement, selon leurs propres instructions.
- Ne jamais versionner de secrets ou de fichiers temporaires.

## 4. Invariants fonctionnels et techniques

- Préserver les calculs client-side.
- Ne jamais inventer de probabilité ni remplacer une donnée inconnue par une valeur arbitraire.
- Distinguer zéro, indisponibilité et absence d'exigence.
- Respecter les zones Magic et les populations réellement piochables.
- Préserver le protocole de partage `#d=`.
- Préserver les sauvegardes, les exports et les résultats mathématiques validés.
- Maintenir le responsive design, les thèmes clair/sombre et l'accessibilité.
- Sentry et compteur d'analyses désactivés sans décision explicite contraire.
- Ne pas introduire de service payant sans autorisation.

## 5. Documentation et continuité

- Consulter `HANDOFF.md` pour connaître l'état courant.
- Consulter les rapports d'audit uniquement selon les anomalies concernées.
- Consulter le contrat de livraison `docs/engineering/DELIVERY-CONTRACT.md` avant publication et l’appliquer au candidat exact.
- Ne jamais considérer un ancien résultat de test comme une validation du candidat actuel sans vérifier sa pertinence.
- Mettre à jour brièvement `HANDOFF.md` après chaque mission significative.
- Archiver l'historique détaillé dans `docs/history/`.
- Ne jamais ajouter de compte rendu de session dans AGENTS.md.

## 6. Priorité des instructions

Les instructions explicites les plus récentes du propriétaire priment sur les documents historiques. Une autorisation donnée lors d'une ancienne mission ne constitue pas une autorisation permanente.
