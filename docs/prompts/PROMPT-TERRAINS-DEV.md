# Mission ManaTuner · lire les terrains correctement

Tu travailles dans `/Volumes/DataDisk/_Projects/Project Mana base V2` (React 18, TypeScript, Vite, MUI, Vitest, Playwright). Production au moment d'écrire : 2.10.1, commit `38700ec`. Réponds-moi en français, simplement. Code, commentaires et commits en anglais.

> Ce fichier est une proposition. Il ne vaut autorisation que si je lance moi-même cette mission.

## Objectif

Le moteur est bon, mais 375 terrains sur 1 228 lui sont mal décrits. On corrige ce que le site comprend de chaque terrain. On n'ajoute aucun écran.

Trois lots, dans cet ordre. Chacun est utile seul : si l'un bloque, garde les précédents.

## À lire d'abord

1. `AGENTS.md` (prioritaire sur `CLAUDE.md`), puis le haut de `HANDOFF.md`.
2. `docs/audits/audit-terrains-2026-12-23/RAPPORT.md` : les constats, avec carte, fichier et ligne. `terrains.csv` donne l'attendu et l'obtenu de chaque terrain.
3. `docs/audits/audit-terrains-2026-12-23/scripts/README.md` : la mesure à rejouer. `prototype.mjs` montre les fiches corrigées qui ont donné les gains annoncés.
4. `docs/history/2026-12-22-23-de-2.8.0-a-2.10.0.md`, partie « À savoir avant de toucher au calcul ».
5. `docs/engineering/DELIVERY-CONTRACT.md` avant toute livraison.

Ne refais pas l'audit. Les numéros de ligne datent de `38700ec` : vérifie-les.

## Règles

- Travaille seul sur `main`, sans sous-agent ni branche. Pas de reset destructif ni de force-push.
- **Commits locaux autorisés, un par lot. Pas de push ni de mise en ligne** sans mon accord : un push sur `main` publie le site.
- Le dépôt est public. Jamais `git add .` ni `git add -A` : des milliers de fichiers non suivis restent dehors.
- Ne jamais inventer une probabilité. Zéro, indisponible et sans objet restent distincts.
- Calculs dans le navigateur. Préserver les liens `#d=`, les sauvegardes et les exports. Aucun service nouveau.
- Un test qui casse se comprend avant de se modifier. Change-le seulement si le comportement attendu a changé ici, et dis-le.
- Repère qui ne bouge pas : Counterspell avec 20 Island sur 60, 82,42 % en premier et 87,75 % en second.

## Lot 1 · Lire juste

**Pourquoi.** À lui seul, il ramène l'écart moyen de 3,7 à 1,6 point sur 60 listes de tournoi, et de 2,6 à 0,1 en Standard.

**1. Les fiches écrites à la main** (`src/data/landSeed.ts`)

- Retirer `The One Ring` : c'est un artefact.
- Corriger les 49 fiches marquées « faux » et « manuelle » dans `terrains.csv`. En particulier :
  - Exotic Orchard, Reflecting Pool, Path of Ancestry, Grand Coliseum, Thran Portal : aucune couleur dans `produces` ;
  - Evolving Wilds, Terramorphic Expanse, Fabled Passage : le terrain cherché arrive engagé (Fabled Passage, dégagé au quatrième terrain) ;
  - Arena of Glory, Treetop Village, Ghitu Encampment, Grand Coliseum, Foreboding Landscape : mauvaise entrée ;
  - Cabal Coffers, Gaea's Cradle, Serra's Sanctum, Tolarian Academy, Nykthos, Eldrazi Temple, Mishra's Workshop : quantité ou réserve inventée. Compter seulement le mana sûr ;
  - les dix terrains de rebond : une seule unité de mana. Le prototype montre que c'est la bonne approximation aux tours utiles.
- Reflecting Pool donne les couleurs des autres terrains du deck. Exotic Orchard suit Command Tower, avec une note.

**2. La lecture automatique** (`analyzeFromScryfall`, `src/services/landService.ts`)

- Lire le texte de la face terrain quand le texte principal est vide (Midgar, Balamb Garden, et toutes les cartes à deux faces).
- Couleurs : ne garder que les capacités gratuites. Écarter celles qui demandent du mana, une créature, un jeton ou une condition non reconnue. Ne plus prendre `produced_mana` tel quel.
- « This land is the chosen type » (Multiversal Passage) : les cinq couleurs, 2 points de vie.
- Entrées à reconnaître, dont la liste exacte est dans `readEntry` de `reference.mjs` :
  - « enters tapped. As it enters, choose a color », « enters tapped with … counters » ;
  - « If you control two or more other lands, this land enters tapped » ;
  - « unless you control » suivi d'autre chose qu'un type de base : engagé ;
  - « unless a player has 13 or less life » : engagé ;
  - « unless you control three or more other … » : seuil trois ;
  - « you may reveal a Plains or Island card » : dégagé aux trois premiers tours.
- Une phrase d'entrée non reconnue ne doit plus jamais donner « dégagé » en silence.
- Remplir `producesAmount` et les terrains cherchés écrits « a basic Island, Mountain, or Plains card ».
- Mana réservé (créatures, éphémères et rituels, légendaires, un type) : ne compter la couleur que pour les sorts permis. `producesAnyForCreaturesOnly` existe déjà. Choisis la plus petite extension qui couvre les 31 cas.
- Un terrain sans mana (Maze of Ith) ne paie rien.

**3. Un sort n'est pas un terrain** (`processLandData` dans `src/services/scryfall.ts`, `isLand` dans `src/services/deckAnalyzer.ts`)

- Une carte dont le recto est un sort et le verso un terrain obtenu par transformation (Ojer Axonil, Growing Rites of Itlimoc) est un sort.
- Les cartes `modal_dfc` gardent leur comportement actuel, déjà annoncé dans l'interface.

**4. Une ligne du calcul** (`needed` dans `src/services/castability/jointPayment.ts`)

- Au tour 1, un terrain engagé ne paie rien, même s'il donne deux manas. Aujourd'hui, 24 Azorius Chancery donnent 96 % pour un sort blanc au tour 1.

**5. Le cache**

- Changer `CACHE_VERSION` dans `src/services/landCacheService.ts`. Sans cela, un visiteur garde les anciennes fiches jusqu'à 30 jours.
- Les analyses enregistrées contiennent leurs anciennes fiches. Le signaler comme on l'a fait pour `payable-spells-v2`, sans les réécrire.

**Accepté si.**

- `compare.mjs` ne trouve plus aucun terrain « faux » parmi les terrains légaux en Standard. Partout ailleurs, chaque « faux » restant est listé avec sa raison (Tron, filtres et Tainted sont hors périmètre).
- `unit.mjs` : la colonne du site rejoint la colonne « main » sur tous les cas, sauf le filtre seul.
- La liste Dimir du rapport affiche 20 sources bleues et ne conseille plus d'ajouter du bleu.
- 20 Island, 4 The One Ring, 4 Ojer Pakpatiq : le site annonce 20 terrains, 82 % pour Counterspell, et montre les deux cartes dans les sorts.
- Liste, Compare, Health Score, Karsten, mulligan, exact et Tempo lisent la même fiche. `one-number-per-spell.test.tsx` passe.
- Des tests nouveaux couvrent chaque point ci-dessus, avec des textes de cartes réels.

## Lot 2 · Les fetchlands voient les terrains du deck

**Pourquoi.** En Modern, l'écart moyen passe de 2,9 à 0,6 point. En Legacy, de 4,3 à 0,5.

**À faire.** Dans `landPaymentGroups` (`src/services/castability/jointPayment.ts`), qui reçoit déjà tous les terrains : un fetchland donne l'union des couleurs des terrains du deck qui portent l'un des types qu'il nomme. Une recherche de base ne donne que les couleurs des bases présentes. Même règle pour les Landscapes et les repaires de New Capenna.

**À décider et à noter.** Les sources Karsten (`colorDistribution`) doivent-elles suivre ? Vérifie ce que l'article de Frank Karsten dit des fetchlands et applique-le. Sans source claire, garde le comptage actuel et écris-le dans l'interface.

**Ne pas faire.** Retirer les cibles de la bibliothèque, ou compter les cibles déjà prises.

**Accepté si.** Faithless Looting au tour 1 dans la liste Modern du rapport passe de 74 à 86 %. Aucun pourcentage ne baisse, sauf quand une recherche de base comptait une couleur sans base. Le temps de calcul d'un deck Commander ne change pas de façon sensible.

## Lot 3 · Le site dit quand il doute

**Pourquoi.** Un cycle inédit est aujourd'hui mal lu en silence. Le détecteur de l'audit (`doubt.mjs`) repère 319 des 326 fiches automatiques fausses, avec 33 fausses alertes.

**À faire.**

1. Un script du projet, par exemple `npm run lands:check`. Il télécharge les terrains d'une extension, les passe dans le vrai code et liste ceux qui sont mal compris ou douteux. Il ne tourne ni dans l'application ni pendant la construction.
2. Une ligne discrète dans « How this is calculated » quand le deck contient un terrain douteux : son nom et la raison en quelques mots. Le pourcentage reste affiché. Pas de bandeau, pas de couleur d'alarme.
3. Le doute vient d'une phrase non comprise après le lot 1, pas d'une liste de noms.

**Accepté si.** Rejoué avec le code d'avant le lot 1, le script signale les 21 terrains mal lus de Star Trek, Reality Fracture et The Hobbit. Après le lot 1, un deck sans terrain douteux n'affiche rien de plus qu'aujourd'hui.

## Hors périmètre

Terrains à filtre et Tainted, assemblage de Tron, quantités de Cradle ou Coffers, terrains adverses, points de vie, réécriture du moteur. Les raisons sont dans le rapport, partie 6.

## Avant de finir

1. `npm run test:unit`, `npm run type-check`, `npm run lint`, puis `npm run build:vercel`.
2. Rejouer `compare.mjs` et donner les totaux avant et après.
3. Rejouer les listes des six profils et des exemples du site. Dire quels chiffres ont bougé, de combien et pourquoi.
4. Ouvrir la page réelle : ordinateur, téléphone, clair, sombre.
5. Évaluer les six profils en mono-agent, comme le demande `AGENTS.md` pour un changement visible.
6. Mettre à jour `CHANGELOG.md` et deux lignes de `HANDOFF.md`. Les joueurs verront des pourcentages différents : l'écrire simplement.

Réponse finale, courte : ce qui a changé pour un joueur, les totaux avant et après, ce qui reste faux, et la question « Je mets en ligne ? ».
