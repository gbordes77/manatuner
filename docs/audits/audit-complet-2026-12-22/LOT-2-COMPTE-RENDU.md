# ManaTuner · Compte rendu du lot 2 : des chiffres fiables

Date : 23 décembre 2026. Auteur : Claude (Opus 5.6), à la demande du propriétaire.

Ce document se lit seul. Il s'adresse au propriétaire et à tout autre assistant (GPT, Codex, Claude) qui reprendrait le projet sans avoir vu la conversation. Le [lot 1](LOT-1-COMPTE-RENDU.md) décrit le contexte général et les règles du propriétaire.

## 1. L'essentiel

| Chiffre affiché                                 | Avant                              | Maintenant                    |
| ----------------------------------------------- | ---------------------------------- | ----------------------------- |
| Esper Charm, 8 Plains + 8 Island + 8 Swamp      | 65 %                               | **39 %**, comme le mode exact |
| Sundering Growth, coût hybride, exemple Limited | 66 %                               | **95 %** (mode exact : 94 %)  |
| Atraxa, exemple Commander, avec rampe           | 75 %                               | **62 %**                      |
| Health Score d'un deck à 12 terrains            | 85, « Excellent »                  | **62, « Fragile »**           |
| Consigne « Mull if below »                      | Rejetait environ une main sur deux | **Retirée**                   |

- **Rien n'est en ligne.** Ces changements forment un seul commit local sur `main`, juste après `1f6c076` : « fix: show joint mana odds, payable-spell health and no mulligan rule ». Il n'est pas sur GitHub.
- La plupart des pourcentages baissent. Ce n'est pas une régression : les anciens étaient trop optimistes.

## 2. Estimation multicolore et coûts hybrides

**Le défaut.** Pour un coût {W}{U}{B}, le site calculait la chance d'avoir chaque couleur séparément, puis gardait la plus faible. C'est un maximum théorique, pas la chance de payer les trois ensemble. Pour les coûts hybrides, il imposait la même couleur à tous les symboles. Les terrains engagés étaient ignorés.

**La solution.** Un nouveau module, `src/services/castability/jointPayment.ts` :

1. Il regroupe les terrains selon les couleurs produites et leur arrivée, dégagés ou engagés.
2. Il parcourt la loi exacte des tirages (hypergéométrique multivariée).
3. Il vérifie que chaque symbole est payé par un terrain différent.
4. Il écarte un terrain engagé pioché au dernier tour, et exige un terrain dégagé quand tous les terrains posés sont nécessaires.

**Pourquoi l'ordre de pose n'est pas simulé.** Avec un terrain par tour, n terrains (n ≤ T) parmi les cartes vues au tour T peuvent toujours être posés à temps, car chaque tour n'apporte qu'une carte. L'exception du dernier tour est traitée à part.

**Ce qui reste approché.**

- Les terrains conditionnels sont résumés aux tours où ils arrivent dégagés. Exemple : un fastland jusqu'au tour 3, un checkland dès le tour 2.
- Une fetchland compte comme un terrain dégagé des couleurs qu'elle cherche.
- Une Verge compte pour ses deux couleurs sans vérifier sa condition.
- La rampe garde l'ancien mélange de scénarios, avec trois accélérateurs actifs au plus et un exemplaire de chaque. Sans retrait adverse, elle reste sous-estimée, jusqu'à 8 points sur les cas mesurés.

**Précision mesurée.** Sur 34 comparaisons chiffrées sans rampe avec le mode exact, l'écart maximal est de **0,36 point**. Il est nul sans checkland. Dans l'interface, avec rampe et retrait, l'écart atteint 2 points sur l'exemple Limited.

**Vitesse.** De moins d'une milliseconde à une cinquantaine de millisecondes pour les sorts courants. Un sort à cinq couleurs dans une base de 46 terrains très variés demande de 0,3 à 1,1 seconde la première fois, puis le résultat est mis en cache.

**Pistes écartées.** Lancer le mode exact partout : il refuse trop de terrains et dépasse son budget. Tirer au sort : le chiffre bougerait d'un affichage à l'autre. Un élagage des états a été essayé, puis retiré, car il ralentissait le calcul.

## 3. Health Score

**Le défaut.** Il mesurait la chance d'avoir au moins une source de chaque couleur au tour 2. Il ne disait rien du nombre de terrains.

**La nouvelle question.** « En moyenne, quelle est la chance que mes terrains paient un sort au tour égal à sa valeur de mana ? » Chaque exemplaire compte. Hypothèses : terrains seuls, en commençant, sans mulligan, X = 2. Code : `src/services/payableSpells.ts`.

- Les sorts gratuits sont exclus, car ils ne disent rien des terrains.
- Une carte à mana phyrexian est laissée de côté et signalée. Avant, une seule supprimait tout le score.
- Le verdict nomme le sort le plus fragile.

**Paliers.** 80+ Excellent, 70–79 Good, 60–69 Fragile, moins de 60 Needs work. Ils sont **éditoriaux**. Je les ai fixés en regardant onze listes du projet (de 65 à 98, la plupart entre 70 et 88) et deux bases volontairement cassées (59 et 62). Ils ne viennent pas de résultats de tournoi.

**Effet connu.** Un deck Commander à quatre couleurs obtient 66, « Fragile », car la rampe est exclue. Le verdict l'explique.

**Anciennes analyses.** Le champ `healthModel: 'payable-spells-v1'` identifie le nouveau score. Une analyse sauvegardée sans ce champ affiche « Older Health Score », n'est pas triée par score et n'est jamais comparée. Les données de l'utilisateur ne sont pas modifiées.

**Stabilité du Blueprint.** Elle utilise le nouveau score pour 40 %. Le reste de sa formule n'a pas changé.

## 4. Mulligan

**Le défaut.** La main de 6 était la meilleure sélection parmi 7 cartes, et la carte perdue ne coûtait rien. Elle paraissait donc souvent meilleure que 7 cartes au hasard.

**La décision.** Retirer la consigne plutôt que d'inventer un coût. L'audit a testé plusieurs valeurs : le taux de mulligan varie de 10 à 60 % selon le choix. Aucune n'est défendable sans données de vraies parties.

**À la place.** L'onglet décrit les mains de départ : part de mains à 0–1, 2–4 et 5 terrains ou plus, et part de mains dans chaque palier de qualité. Il dit clairement qu'il ne donne pas de règle.

**Ce qui est conservé.** Le moteur calcule toujours les seuils, pour pouvoir les étudier, avec un avertissement dans le code. Ils ne sont ni affichés ni exportés. L'export JSON indique `keepThresholds: null` et la raison. Les anciens fichiers restent importables, car seuls leurs réglages sont lus.

**Accessibilité.** L'onglet Mulligan comptait une trentaine de défauts automatiques de contraste et un bouton sans nom. Il n'en a plus aucun, en thème clair comme en sombre.

**Condition de retour.** Un coût de carte mesuré sur des données de parties, puis un taux de mulligan comparé à celui de joueurs réels.

## 5. Avis des six profils (simulés)

Aucun vrai joueur n'a été interrogé.

| Profil              | Avis                                                                                                        | Suite donnée                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Léo, débutant       | Comprend « 62 % du temps » et le nom du sort fragile. Regrette qu'on ne lui dise plus quoi faire de sa main | Accepté : mieux vaut pas de conseil qu'un mauvais |
| Sarah, boutique     | Peut comparer 24 et 25 terrains avec un score qui bouge enfin                                               | Aucune                                            |
| Karim, compétiteur  | Retrouve des chiffres crédibles en trois couleurs. Le mode exact refuse toujours ses terrains               | Lot « étendre »                                   |
| Natsuki, intensive  | Approuve le retrait des seuils. Demande la formule et la version                                            | Version dans les exports, formule ici             |
| David, théoricien   | Valide le paiement conjoint et l'oracle. Juge les paliers arbitraires                                       | Paliers déclarés éditoriaux                       |
| Thibault, Commander | Craint que « Fragile » le pousse à acheter des terrains inutiles                                            | Note ajoutée : la rampe est exclue                |

## 6. Preuves

| Contrôle                                                                                       | Résultat                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Comparaison à l'oracle indépendant et au mode exact (`tests/math-audit/joint-payment.test.ts`) | Réussi, dont dix cas identiques à neuf décimales                                                                                        |
| Nouveau score (`payableSpells.test.ts`) et mains de départ (`openingHands.test.ts`)            | Réussi, valeurs attendues calculées à part                                                                                              |
| Parcours complets, Chromium                                                                    | 107 réussis, dont un après relance (délai dépassé sous forte charge, puis 8 réussites sur 8 joué seul), et 13 contrôles d'accessibilité |
| Contrôle de livraison (`npm run build:vercel`)                                                 | Réussi : style, types, 1 066 tests unitaires, 13 tests de scripts, dépendances, taille, 107 pages, 51 tests Chromium                    |

**Tests modifiés.** Une vingtaine d'attentes décrivaient l'ancien comportement. Exemple : Path to Exile à 89 % dans l'exemple Limited. L'oracle déjà écrit dans ce même test donnait 82 % en mode exact, valeur désormais affichée. Aucun contrôle n'a été supprimé sans remplacement, sauf ceux des seuils de mulligan retirés.

Pour revérifier :

```bash
npm ci
npm run build:vercel
```

```bash
npx vitest run tests/math-audit/joint-payment.test.ts src/services/__tests__/payableSpells.test.ts
```

## 7. Fichiers principaux

- Nouveaux : `src/services/castability/jointPayment.ts`, `src/services/payableSpells.ts` et trois fichiers de tests.
- Calcul : `acceleratedAnalyticEngine.ts`, `manaCostHooks.ts`, `deckAnalyzer.ts`, `mulliganSimulatorAdvanced.ts`.
- Écrans : `MulliganTab.tsx`, `QuickVerdict.tsx`, `CastabilityTab.tsx`, `CompareView.tsx`, `MyAnalysesPage.tsx`.
- Textes : pages Guide, Mathematics et Home, glossaire, `llms.txt`, `llms-full.txt`, `index.html`, `manifest.json`.

Le moteur garde l'ancienne formule comme repli si les terrains ne sont pas identifiés. L'interface ne l'utilise pas.

## 8. Limites

- Safari, Firefox et un vrai téléphone n'ont pas été testés. La CI GitHub n'a pas tourné.
- `EnhancedRecommendations` affiche encore un second score, « Heuristic Manabase Score ». Il est à fusionner lors du lot 3.
- Le journal des versions n'est pas mis à jour. Avant publication, il faudra expliquer aux habitués pourquoi leurs chiffres baissent.

## 9. Suite : lot 3, montrer la réponse

1. Placer le verdict et les sorts fragiles en premier, visibles sans défiler, même sur téléphone.
2. Afficher un exemple en un clic, sans visite guidée bloquante.
3. Réunir les avertissements dans un seul lien « Comment c'est calculé ».
4. Retirer les symboles flottants qui passent sur le texte.
5. Ne garder qu'un score.
