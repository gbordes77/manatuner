# ManaTuner · 23 décembre 2026

## État courant · 2.14.0

- **2.14.0, visites de pages, 24 décembre :** Vercel Web Analytics compte les pages ouvertes, sur www.manatuner.app seulement (`src/services/pageViews.ts`, `@vercel/analytics` 2.0.1). Seuls le domaine et le chemin partent : ni `#d=`, ni `?d=`, ni `?q=`, y compris dans l'en-tête `Referer`, que `beforeSend` ne voit pas. Case de refus sur la page Confidentialité (`manatuner-visits-refused`), effacée par la réinitialisation. Le prérendu refuse une page contenant le script. Chiffres : [tableau de bord Vercel](https://vercel.com/gbordes77s-projects/manatuner-pro/analytics), un mois d'historique, 50 000 événements par mois pour l'équipe. [Détails](docs/privacy/DATA-FLOWS.md#page-visits). Validé : 1 627 Vitest, 16 Node, 208 pages, 66 parcours de livraison. Repli : désactiver Web Analytics dans Vercel, puis `git revert` et push ; version précédente 2.13.3, `87beab8`.
- **2.13.3, decks en français, 24 décembre :** une liste française sans numéros de carte passait carte par carte et dépassait la limite de Scryfall (2 requêtes par seconde, puis 30 s de blocage) : 19 s, ou échec à 30 s. Noms français lus par groupes (`batchFetchFrenchNames` dans `cardResolver.ts`), requêtes espacées de 550 ms (`http.ts`). Dans une liste française, un nom qui existe aussi en anglais est lu en français (`readFrenchNames` : « Contemplation » = Ponder) ; si plusieurs cartes partagent ce nom, la plus jouée est prise et le joueur est averti. Rubriques « Créatures », « Terrains », « Éphémères », « Side » et « 4 x Choc » acceptées. Fichier de comparaison avec échanges de side réparé (`englishPlan`). Validé : 13 vrais decks traduits, 39 lectures sur 39 identiques à l'anglais avec le vrai Scryfall ; 400 cartes françaises tirées au hasard, 400 trouvées ; 1 610 Vitest, 16 Node, 208 pages, 65 parcours de livraison plus le nouveau. Trois parcours de `core-flows` échouent comme sur la 2.13.2 : `result-first` (deux largeurs) et `mulligan-worker-recovery`. Reste : les résultats affichent les noms anglais ; un nom inconnu en français et absent de Scryfall est signalé. Repli : 2.13.2, `5dfd72c`, ou `git revert` puis push. [Bilan](https://claude.ai/artifact/PWgqt5pqtDKjsJH5CUJksc) (privé).
- **2.13.2, Spree et conseil de couleur, 23 décembre :** quatre points de l'[audit de la 2.13.1](docs/product/PERSONA_AUDIT_2.13.1.md) corrigés. Sorts Spree comptés avec leur mode le moins cher (`cheapestModeCost` dans `spellCost.ts`, `cheapestMode` sur la carte), note `payable-spells-v4` : les anciennes analyses sont signalées. Plusieurs couleurs en manque jugées ensemble (`colorAdvice`, cas `together`). Compare défile jusqu'au résultat. « Lire en français » proposé aux navigateurs français (`LanguageSwitch.tsx`). Validé : 1 605 Vitest, 16 Node, 65 parcours de livraison, 167 parcours sur 169 (les deux échecs de `result-first` existaient avant). Publiée le 23 décembre, commit `5dfd72c`, [exécution 51431549024](https://github.com/gbordes77/manatuner/actions/runs/51431549024), contrôlée en ligne. Reste : suggestions contraires d'Atraxa, contrastes du glossaire. Repli : 2.13.1, `7a3c08c`, ou `git revert` puis push.
- **2.13.1, pages stables, 23 décembre :** bandeau d'avis présent dès le premier affichage (`BetaBanner.tsx`) et polices de secours à la même largeur (`index.css`) : instabilité de 0 sur huit pages en 4G lente, contre 0,25 sur les calculateurs. Cinq épisodes du Podcaster Mage marqués perdus : flux et fichiers audio supprimés par l'hébergeur. Repli : 2.13.0, `0a691ee`, ou `git revert` puis push.
- **2.13.0, conseils et rampe, 23 décembre :** suite de l'[étude complète de la 2.12.0](https://claude.ai/artifact/8v8hqfqPXZTfnxZ3aL8htC) (privée), points 1 à 6 autorisés par le propriétaire. Conseil de couleur toujours réalisable (`colorAdvice` dans `karstenDeltas.ts`) : 74 conseils impossibles sur 229 listes MTGO avant, 4 après. Une carte ne compte comme rampe que si elle rend seule un mana de plus (`rampRules.ts`), les autres sont listées « Non comptées » avec la raison. Lien partagé ouvert sur le résultat. Exemples légaux en Standard, contrôlés chaque nuit (`npm run examples:check`). Panne Scryfall annoncée en 0,1 à 12,5 s (`cardResolver.ts`). Page gardée à l'écran pendant le chargement (`lazyPages.ts`). Note de mana inchangée. Publiée le 23 décembre, commit `0a691ee`, [exécution 51407005879](https://github.com/gbordes77/manatuner/actions/runs/51407005879), contrôlée en ligne. Reste de l'étude : adjectif de la note en Legacy et Pauper, comptage des visites à décider, essai avec cinq joueurs. Repli : 2.12.0, `7cdfb55`, ou `git revert` puis push.
- **Publication par GitHub Actions, active depuis le 23 décembre :** pousser sur `main` est la seule façon de publier ManaTuner (`174c025`). GitHub fabrique et contrôle une fois, Vercel met en ligne ces mêmes fichiers. Première publication : [exécution 51387542153](https://github.com/gbordes77/manatuner/actions/runs/51387542153), Vercel `dpl_Fu2PWZ6D3DqF8q98pgaYqAGJjCxL`, 5 min 35 du push au site, 265 fichiers en ligne identiques aux fichiers testés. Avant : 12 min 38. [Méthode, pannes et retour arrière](docs/deployment/NATIVE-DEPLOYMENT.md). Règle propre à ManaTuner : les projets hors GitHub peuvent toujours être déployés directement. Reste : essayer un retour arrière. [Rapport](https://claude.ai/artifact/VvEYZ4TRQLHu8BUWyMVXhg).
- **2.12.0, site bilingue EN/FR, 23 décembre :** demande du propriétaire, interdiction « i18n FR » levée. Bouton EN/FR dans l'en-tête, choix gardé sur l'appareil, adresses `/fr/…` (`src/i18n/routes.ts`), textes dans `src/i18n/fr/*.json`, [glossaire](docs/i18n/GLOSSAIRE.md). La phrase anglaise du code sert de clé : une phrase modifiée doit être retraduite. Contrôle : `npm run i18n:check`, `completeness.test.js` et `tests/e2e/delivery/french.spec.js`. Le prérendu passe de 104 à 208 pages. Menu tiroir sous 1 200 px. Validé : 1 546 Vitest, 16 Node, 208 pages, 58 parcours de livraison, anglais identique à la 2.11.2 sur 25 écrans. Trois parcours de `core-flows` échouent, comme sur la 2.11.2 : `probability-recovery` (Selesnya, 86 %) et `result-first` (deux largeurs). Publiée le 23 décembre, commit `5a590b8`, Vercel `dpl_DbmdE4GrsscBetCNPRokZU1qeqFo`, build de 12 min 53, contrôlée en ligne (bascule, neuf pages françaises sur ordinateur et mobile, lien partagé). Pour accélérer les publications : [prompt pour un expert](docs/prompts/PROMPT-ACCELERER-VERCEL.md). Repli : 2.11.2, `3999704`, ou `git revert` puis push.
- **Première communication, 23 décembre :** étude d'une communauté francophone faite, dossier gardé en local. Rien n'a été posté.
- **2.11.2, import Arena en français, 23 décembre :** Terrains de base traduits, titres « Réserve », « Commandant » et « Compagnon » lus, cartes trouvées par extension et numéro (`batchFetchPrintings`), fiche vérifiée pour les terrains traduits. Tests : `frenchImport.test.ts`. Reste : une liste française sans numéro passe encore carte par carte. Repli : 2.11.1, `6b2a609`, ou `git revert` puis push.
- **Terrains, 23 décembre :** trois lots livrés, 2.11.0 (`12052ad`) puis 2.11.1 (`6b2a609`). [Résultats](docs/audits/audit-terrains-2026-12-23/RESULTATS.md) ([page](docs/audits/audit-terrains-2026-12-23/resultats.html)) : 379 terrains faux avant, 67 après. Écart moyen de 3,27 à 0,29 point sur 50 listes neuves. Restent 3 terrains Standard, les filtres et Tron. [Audit](docs/audits/audit-terrains-2026-12-23/RAPPORT.md).
- Page en ligne pour le propriétaire : artefact « Résultats terrains ManaTuner ». Chaque terrain est lu dans son texte par `landReader.ts`, et `landSeed.ts` est contrôlé contre les cartes dans les tests. Nouvelle extension : `npm run lands:check -- <code>`. Modèle de note `payable-spells-v3` : les anciennes analyses sont signalées et non comparées.
- Repli : 2.10.1, `38700ec`, Vercel `GjgqSx5etcJ28DdGWN3NQ3tUn2Pt`, ou `git revert 6b2a609 12052ad` puis push.
- **Reprise :** [du 22 au 23 décembre, de la 2.8.0 à la 2.10.0](docs/history/2026-12-22-23-de-2.8.0-a-2.10.0.md) donne le fil, les commits, le contrôle public et ce qui reste.
- 2.10.1 : « ? » sur « Karsten target » (`HelpHint`) et choix automatique de « Standard » (`standardLegal`). Repli : 2.10.0, `90c73d6`, Vercel `3iXzbcbM6TZ7sEXRffJxMJxqzC1P`.
- Un seul chiffre par sort : Compare, la liste et le Health Score appellent `landsOnlyOdds` (`joint-lands-v1`). [Compte rendu](docs/product/LOT-2.10.0-COMPTE-RENDU.md) · [Six profils](docs/product/PERSONA_AUDIT_2.10.0.html) ([texte](docs/product/PERSONA_AUDIT_2.10.0.md)) : 4,03/5 contre 3,92.
- Repli : production 2.9.1 `97385f6` (Vercel `DVjs8VFyzqG6rEsouRzSCP8UYo1p`), ou `git revert` puis push. Jamais de force-push.
- Notes `payable-spells-v2` : les anciennes sont signalées et non comparées. Seuils inchangés.
- À faire par le propriétaire : [essai avec cinq joueurs](docs/product/TEST-CINQ-JOUEURS.md). Refaire les images 1 et 2 du [kit](docs/launch/KIT-2.9.0.md) avant de publier.
- 2.9.1 : `97385f6`. [Audit des six profils](docs/product/PERSONA_AUDIT_2026-12-23.md), 3,92/5.
- 2.9.0 : `61d727c`. Repli : `dpl_2ZLBmfc5B5yxUJ6VSEiM7AvC1pHJ` (2.8.0, `2342ecd`).
- [Second audit](docs/audits/audit-complet-2026-12-23/index.html). À traiter d'abord (étape 6) : note « Fragile » de decks vainqueurs, contenu qui saute au chargement (0,31 à 0,50 en 4G lente), en-tête de 900 à 1 200 px, message trompeur quand Scryfall refuse.
- Lots [4](docs/audits/audit-complet-2026-12-22/LOT-4-COMPTE-RENDU.md) et [5](docs/audits/audit-complet-2026-12-22/LOT-5-COMPTE-RENDU.md). Attendent le propriétaire : [essai avec cinq joueurs](docs/product/TEST-CINQ-JOUEURS.md) et publication du [kit](docs/launch/KIT-2.9.0.md). Rien n'a été posté.
- Vercel construit avec la question de satisfaction activée. Pour reproduire en local : `VERCEL_ENV=production BLOB_READ_WRITE_TOKEN=dummy npm run build:vercel`.

## Lot 3 · 23 décembre 2026 · écran de résultat

- [Compte rendu autonome](docs/audits/audit-complet-2026-12-22/LOT-3-COMPTE-RENDU.md). Verdict et sorts les plus coûteux visibles sans défiler (`QuickVerdict`, `SpellOdds`), exemple en un clic, visite guidée sur demande, un seul score. Export Blueprint `manatuner.blueprint/v2` avec `healthScore`.
- `build:vercel` réussi (1 066 Vitest, 13 Node, 107 pages, 51 Chromium). `tests/e2e/core-flows/result-first.spec.js` protège le premier écran et les contrastes.

## Lot 2 · 23 décembre 2026 · publié en 2.9.0

- [Compte rendu autonome](docs/audits/audit-complet-2026-12-22/LOT-2-COMPTE-RENDU.md), à lire en premier. Estimation par paiement conjoint (`jointPayment.ts`), Health Score fondé sur les sorts payables (`payableSpells.ts`, `healthModel`), seuils de mulligan retirés de l'interface et des exports.
- `build:vercel` réussi (1 066 Vitest, 13 Node, 107 pages, 51 Chromium), 107 parcours et 13 contrôles d'accessibilité en local. Validation visuelle du propriétaire attendue. Mettre à jour le journal des versions avant publication, car la plupart des pourcentages baissent.
- Suite · lot 3, écran de résultat.

## Lot 1 · 22 décembre 2026 · publié en 2.9.0

- [Compte rendu autonome](docs/audits/audit-complet-2026-12-22/LOT-1-COMPTE-RENDU.md), à lire en premier pour reprendre. Commits locaux `171e800` (travail du 15 décembre) et `b4790be` (exemples, `jsdom`, tests nocturnes).
- `build:vercel` réussi (1 037 Vitest, 13 Node, 107 pages, 51 Chromium) et batterie nocturne réussie en local. CI non lancée. Publier ce commit activerait aussi la question de satisfaction si `BLOB_READ_WRITE_TOKEN` est présent.

## Audit complet · 22 décembre 2026

- [Compte rendu web](docs/audits/audit-complet-2026-12-22/index.html). Moteurs exact et tempo recoupés par un simulateur indépendant. 1 024 tests réussis. Aucun changement applicatif, commit ni déploiement.
- Priorités · estimation multicolore par défaut trop haute (Esper Charm 65 % contre 39 % en exact), seuil de mulligan sans coût de carte perdue (environ une main sur deux), Health Score « Excellent » à 12 terrains, exemples Mono-Red et Azorius avec sorts hors couleurs.
- Contrôles nocturnes en échec 60 fois sur 60, dernier succès le 6 septembre. Point traité dans le lot 1.

## Satisfaction · publiée en 2.9.0 (texte ci-dessous historique)

- Question facultative après analyse et tableau local [Retours ManaTuner](Retours%20ManaTuner.command). [Décisions, six profils et recette](docs/history/2026-12-15-satisfaction.md). Blob privé à Paris configuré pour le prochain déploiement autorisé. Quatre essais synthétiques en recette, aucune réponse de production.
- 1 024 Vitest, 13 Node, 51 Chromium, 107 routes et contrôle Chrome clair/sombre. Compteur et Sentry désactivés. Aucun commit, push ni déploiement. Conserver les changements SEO et documentaires antérieurs.
- Attendre la validation visuelle et une autorisation distincte pour publier. Le candidat actuel intègre aussi les travaux de visibilité organique. Vérifier la fonction sur le domaine public seulement après publication autorisée.

## Visibilité organique · publiée en 2.9.0 (texte ci-dessous historique)

- Production inchangée sur `2342ecd` (2.8.0). Trois calculateurs FR/EN, accès à la courbe, liens de lecture, métadonnées et aperçus sociaux. [Périmètre et recette locale](docs/history/2026-12-15-visibilite-organique.md).
- 1 021 tests Vitest, 7 Node, 51 Chromium. 107 routes prérendues dont 106 dans le sitemap. Les six nouvelles pages comparent des tirages avant mulligan. L’analyseur reste en anglais.
- Prochaine étape proposée après validation visuelle du propriétaire, qualifier le diff de livraison séparément des documents déjà modifiés. Aucun commit, déploiement, envoi ou suivi activé. Rapport privé et données Search Console conservés hors dépôt.

## 2.8.0 publiée et vérifiée

- [Production](https://www.manatuner.app/) · [main 2342ecd](https://github.com/gbordes77/manatuner/commit/2342ecdc7aefd58cca089e6fbd5886be757ab20b) · [CI réussie](https://github.com/gbordes77/manatuner/actions/runs/49116021049) · Vercel READY `dpl_2ZLBmfc5B5yxUJ6VSEiM7AvC1pHJ`. Node 22.23.5 en local et CI, 22.x dans le journal Vercel.
- [Validation et annexe locale](docs/product/RELEASE_2_8_0_VALIDATION.md) · [Rapport de publication autonome](docs/product/RELEASE_2_8_0_FINAL.html) · [Modèle](docs/product/advanced/DECISION_EXPERIENCE_TEMPO_MODEL.md) · [Six profils simulés](docs/product/advanced/DECISION_EXPERIENCE_ADVANCED_PERSONAS.md).
- 1 014 Vitest, 7 Node, 101 routes, 45 Chromium, audit Chromium/WebKit 136 et performance 32 avec recoupements. Les 46 modules JS de la CI concordent avec le build local. Contrôle public de six modules, du flux et de cinq parcours Chrome réussi.
- Firefox non qualifié, erreur de profil. 17 alertes modérées sur le graphe de développement. Compteur et Sentry désactivés. Préserver les travaux locaux hors publication, sans ajout global. Aucun nouveau push pour les seules preuves locales.
- Repli précédent `079b7499e86722341c316f4751a777a8f312f473`, Vercel `dpl_DU3Zi5nWw7AKVrywc57Mh1RMyXKa`. [Procédure](docs/deployment/NATIVE-DEPLOYMENT.md). Éligibilité instantanée à confirmer (liste Vercel refusée, HTTP 403). Aucune restauration effectuée.
- [Étape initiale](docs/product/DECISION_EXPERIENCE_FINAL.html) · [Étape Advanced](docs/product/advanced/DECISION_EXPERIENCE_ADVANCED_FINAL.html). Les anciens statuts de livraison sont historiques.

## Réaudit produit du 13 décembre

- [Rapport interactif autonome](docs/product/PERSONA_AUDIT_2026-12-13.html) · [Analyse et listes](docs/product/PERSONA_AUDIT_2026-12-13.md). Six simulations en production dans Chrome, contextes vierges, aucun participant humain. **3,69/5** contre 3,22 le 9 septembre. Confiance en hausse de 1,33 point.
- Acquisition ciblée recommandée auprès des joueurs FNM. Démontrer le coût d’un terrain sur un sort précis. Freins principaux autour de la couverture de Compare, de la lecture des scores et des paramètres non transmis.
- Priorités proposées A à E dans le rapport. Aucun changement applicatif, lancement de campagne, commit ou déploiement.

## Validation finale ASTRA

- [Rapport et 29 anomalies](docs/audits/ASTRA_FINAL_VALIDATION.md) · **89/100** contre 70. **GO** maintien, diffusion large et clôture technique. Priorité recommandée à l’acquisition et au développement produit.
- CI · 955 tests Vitest, 7 tests Node, 45 scénarios Chromium, 101 routes. Contre-épreuves sur l’artefact CI · 27/27 dont performance 16/16. Parcours publics et quatre modules JS vérifiés.
- Compteur et Sentry désactivés. S02 volontairement différée avant toute activation du compteur. A01, A02 et O05 non bloquantes.
- Entretien facultatif · contraste du titre « Share deck » en sombre et alignement de la version de Node. Aucune modification applicative ni opération de publication pendant cette validation.

[Remédiation post-audit](docs/audits/REMEDIATION_POST_AUDIT.md) · [Remédiation finale](docs/audits/REMEDIATION_FINALE.md) · [Historique](docs/history/HANDOFF-2026-12-13-AVANT-REMEDIATION.md)
