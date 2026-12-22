# ManaTuner · Compte rendu du lot 1

Date : 22 décembre 2026. Auteur : Claude (Opus 5.6), à la demande du propriétaire.

Ce document se lit seul. Il s'adresse au propriétaire et à tout autre assistant (GPT, Codex, Claude) qui reprendrait le projet sans avoir vu la conversation.

## 1. L'essentiel

- Le travail du 15 décembre, qui n'était pas dans Git, est enregistré sur `main` en local.
- Deux decks d'exemple contenaient des cartes hors couleurs. Ils sont corrigés, et un test empêche que cela revienne.
- La mise en ligne était bloquée par une faille signalée dans un outil de test. Elle est débloquée.
- Les contrôles nocturnes étaient en échec 60 fois sur les 60 dernières. Leurs trois causes sont traitées en local.
- **Rien n'est en ligne.** Aucun push ni déploiement n'a été fait. La production reste en 2.8.0, commit `2342ecd`.
- **Les erreurs de calcul relevées par l'audit ne sont pas corrigées.** Elles font l'objet du lot 2.

## 2. Contexte pour un lecteur qui découvre le projet

ManaTuner (https://www.manatuner.app) analyse un deck Magic: The Gathering et estime la chance d'avoir le mana nécessaire pour jouer chaque sort à temps. Tout est calculé dans le navigateur. Technologies : React 18, TypeScript, Vite, MUI, Vitest, Playwright, hébergement Vercel.

Un audit complet a précédé ce lot : [index.html](index.html), dans le même dossier. Il classe les actions en sept étapes. Le lot 1 correspond à l'étape 1, « Protéger ».

Règles du propriétaire, détaillées dans `AGENTS.md` :

- travailler sur `main`, sans branche annexe non autorisée ;
- aucun commit, push ou déploiement sans son accord explicite ;
- ne jamais inventer de probabilité, et distinguer zéro, indisponible et sans objet ;
- calculs dans le navigateur, partage par `#d=`, compteur d'analyses et Sentry désactivés.

L'accord donné pour ce lot couvre des commits **locaux**. Il ne couvre ni push ni mise en ligne.

## 3. Ce qui a changé et pourquoi

### 3.1 Travail du 15 décembre enregistré

**Problème.** 69 fichiers applicatifs n'étaient ni dans Git ni en ligne. Une fausse manipulation pouvait les perdre.

**Action.** Un commit local les regroupe. Il contient :

- trois calculateurs de tirage en français et en anglais (terrains, sources de mana, Commander), dans `src/pages/calculators/` ;
- une question de satisfaction facultative après analyse (`src/components/feedback/`, `api/feedback.mjs`, `scripts/feedback/`) ;
- un accès direct à la courbe de mana ;
- les métadonnées, aperçus sociaux et liens entre langues.

**Ce que j'ai fait dessus.** Relecture des changements, recherche de secrets (aucun trouvé), mise en forme automatique. Je n'en ai pas modifié le comportement.

**À savoir avant publication.** En production, la question de satisfaction s'active seule si la variable `BLOB_READ_WRITE_TOKEN` existe dans Vercel (`vite.config.ts`). D'après `HANDOFF.md`, elle est déjà configurée. Mettre ce commit en ligne ouvrirait donc aussi la collecte des avis.

### 3.2 Decks d'exemple corrigés

**Problème.** « Mono-Red Aggro » jouait 4 Lightning Helix ({R}{W}) sans source blanche. « Azorius Control », blanc-bleu, jouait 2 Siphon Insight ({U}{B}) avec 2 sources noires. Un visiteur voyait donc des résultats absurdes sur les vitrines du produit.

**Action**, dans `src/data/sampleDecks.ts` :

| Deck            | Retiré            | Ajouté                             | Sort concerné | Health Score |
| --------------- | ----------------- | ---------------------------------- | ------------- | ------------ |
| Mono-Red Aggro  | 4 Lightning Helix | 4 Lightning Strike ({1}{R})        | 0 % → 89 %    | 48 → 96      |
| Azorius Control | 2 Siphon Insight  | 2 Consult the Star Charts ({1}{U}) | 35 % → 97 %   | 78 → 99      |

Valeurs « avant » relevées en production, « après » relevées sur le build local. Les coûts viennent de Scryfall. Ces listes restent des démonstrations : leur légalité en tournoi n'est pas garantie.

**Protection.** `src/data/__tests__/sampleDecks.colors.test.ts` vérifie les six exemples. Un sort est refusé si l'une de ses couleurs est produite par moins de 10 % des cartes de la bibliothèque. Les coûts de référence sont figés dans `sampleDeckCosts.json`. Si un exemple change, il faut y ajouter la nouvelle carte.

**Choix écarté.** L'audit proposait de refuser tout sort sous 50 %. J'ai essayé ce type de seuil : il rejette Archdruid's Charm ({G}{G}{G}), une carte de la bonne couleur mais exigeante. Le critère « hors couleur » vise le vrai défaut.

### 3.3 Mise en ligne débloquée

**Problème.** `npm run build:vercel`, utilisé par la CI et Vercel, s'arrête sur toute faille de niveau élevé. Une alerte sur `parse5` (GHSA-wp8c-jm64-5g84), utilisé par `jsdom`, faisait échouer cette étape. Le site public n'était pas exposé : `jsdom` sert seulement aux tests et à la vérification du build.

**Action.** `jsdom` passe de 26 à 27.4, ce qui installe `parse5` 8.1.1. J'ai choisi la plus petite montée de version qui corrige la faille plutôt que la 31, proposée par défaut. Il reste des alertes modérées dans les outils de développement.

### 3.4 Contrôles nocturnes réparés

**Problème.** Les 60 derniers passages étaient en échec, le dernier succès datant du 6 septembre. Une alarme toujours rouge ne signale plus rien.

| Test en échec                              | Cause réelle                                                                    | Correction                                                                                 |
| ------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Parcours de l'analyseur                    | Il attendait « Engine v2.7 », alors que le site est en 2.8.0                    | Le test et le libellé lisent tous deux la version de `package.json`                        |
| Carte à deux faces                         | Il cherchait « Cost: {2}{W} », devenu « Cost: {2}{W} · Target T3 »              | Texte attendu mis à jour, aucun défaut du produit                                          |
| Contraste de la bibliothèque, thème sombre | Vrai défaut : titre d'article gris foncé sur fond noir (1,33 pour 4,5 attendus) | Déjà corrigé par le travail du 15 décembre (`ArticleCard.tsx`), donc maintenant enregistré |

Le numéro de version affiché dans l'analyseur était écrit à la main dans `AnalyzerPage.tsx`. Il suit désormais `package.json`, ce qui évite la même panne à la prochaine version.

## 4. Preuves

Contrôles exécutés en local le 22 décembre 2026, sous macOS et Node 26. La CI utilise Node 22 : elle n'a pas encore tourné sur ces commits.

| Contrôle                                                   | Résultat                                                                                                                                |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Parcours principaux nocturnes, Chromium                    | 107 réussis                                                                                                                             |
| Accessibilité nocturne                                     | 13 réussis                                                                                                                              |
| Contrôles visuels, chaque test joué deux fois sans relance | 16 réussis                                                                                                                              |
| Contrôle de livraison complet (`npm run build:vercel`)     | Réussi : style, types, 1 037 tests unitaires, 13 tests de scripts, audit de dépendances, budget de taille, 107 pages, 51 tests Chromium |

Pour revérifier :

```bash
npm ci
npm run build:vercel
```

```bash
npm run build && PLAYWRIGHT_USE_PREVIEW=1 npx playwright test tests/e2e/core-flows/ --project=chromium
```

## 5. État dans Git

Trois commits locaux sur `main`, absents de GitHub :

- `171e800` : travail du 15 décembre (section 3.1) ;
- `b4790be` : corrections 3.2 à 3.4 ;
- le suivant, « docs: record the December audit and project status » : ce rapport, l'audit et les documents déjà modifiés.

Pour annuler un point sans toucher aux autres, utiliser `git revert <commit>`.

Fichiers de `b4790be` : `package.json`, `package-lock.json`, `src/data/sampleDecks.ts`, `src/data/__tests__/sampleDecks.colors.test.ts`, `src/data/__tests__/sampleDeckCosts.json`, `src/pages/AnalyzerPage.tsx`, `tests/e2e/core-flows/audit-wave-c-verify.spec.js`, `tests/e2e/core-flows/probability-recovery.spec.js`.

Les contrôles de la section 4 ont porté sur l'ensemble : le commit et ces corrections.

## 6. Ce qui n'a pas été enregistré

Ces fichiers n'avaient jamais été suivis par Git. Ils restent sur le disque seulement :

- environ 2 500 fichiers de preuves d'anciens audits, dans `docs/engineering/` et `docs/quality/` ;
- d'anciens rapports et consignes dans `docs/audits/`, `docs/product/`, `docs/handoff/` et `docs/history/`. Certains liens de `HANDOFF.md` pointent vers eux et ne marcheront donc pas depuis GitHub ;
- la copie de travail `.claude/worktrees/`.

Raison : le dépôt GitHub est public et `HANDOFF.md` demande de ne pas faire d'ajout global. Le propriétaire doit choisir ce qui devient public.

## 7. Limites

- Le succès nocturne sur GitHub reste à constater après un push.
- Safari, Firefox et un vrai téléphone n'ont pas été testés.
- Aucun avis de vrai joueur n'a été recueilli.

## 8. Suite : lot 2, fiabiliser les chiffres

C'est la priorité avant de faire venir des visiteurs. Vérifier les numéros de ligne avant de modifier.

| Sujet                  | Défaut mesuré                                                                                                                                         | Où                                                                              | Terminé quand                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Estimation multicolore | Le code prend le minimum des chances par couleur au lieu du paiement conjoint. Esper Charm avec 8/8/8 terrains de base : 65 % affichés, 39 % en exact | `src/services/castability/acceleratedAnalyticEngine.ts`, `colorsOkGivenLands`   | Écart de moins de 2 points avec le mode exact, sur les cas qu'il prend en charge            |
| Coûts hybrides         | Tous les symboles hybrides sont affectés à une seule couleur. Sundering Growth : 66 % affichés, 94 % en exact                                         | `src/components/manaCostHooks.ts`, `useAcceleratedCastability`                  | Même critère                                                                                |
| Mulligan               | Une carte perdue ne coûte rien, donc environ une main de 7 sur deux est renvoyée                                                                      | `src/services/mulliganSimulatorAdvanced.ts`, `src/services/mulliganStopping.ts` | Consigne « Mull if below » retirée tant que le coût n'est pas calibré sur de vraies parties |
| Health Score           | Il mesure une seule source par couleur au tour 2. 12 terrains sur 60 : 85, « Excellent »                                                              | `src/services/deckAnalyzer.ts`, `accessAtTurn`                                  | Score fondé sur la chance de payer les sorts, et 12 terrains ne sont plus « Excellent »     |

Points d'attention :

- le mode exact (`physicalManaEngine.ts`) contient déjà un paiement conjoint correct, à réutiliser ;
- comparer tout nouveau calcul à l'oracle indépendant `tests/math-audit/oracle.ts` ;
- ne pas choisir un coût de mulligan arbitraire et le présenter comme établi ;
- les captures, exports et analyses déjà sauvegardées contiennent les anciens scores : prévoir leur affichage.

## 9. Vocabulaire

- **Castability** : chance d'avoir le mana pour jouer un sort à un tour donné.
- **Mode exact** : calcul de toutes les pioches possibles, limité aux terrains que le modèle connaît.
- **Estimation** : calcul rapide affiché par défaut, aujourd'hui trop optimiste en multicolore.
- **Paiement conjoint** : toutes les couleurs payées en même temps, chaque terrain ne servant qu'une fois.
- **Health Score** : note globale de 0 à 100 affichée en tête des résultats.
- **Mulligan** : refaire sa main de départ en gardant une carte de moins.
