# Mission ManaTuner · tous les terrains de Magic sont-ils bien pris en compte ?

Tu travailles dans `/Volumes/DataDisk/_Projects/Project Mana base V2` (React 18, TypeScript, Vite, Vitest). Site : https://www.manatuner.app. Réponds-moi en français, simplement.

## Objectif

Je veux savoir, preuves à l'appui :

1. si **toutes les extensions** sont couvertes, des plus anciennes aux plus récentes ;
2. si **tous les types de terrains** sont bien compris : couleurs, entrée engagée ou non, conditions, quantité de mana ;
3. sinon, **ce qu'il faut mettre en place, et pourquoi**, dans un rapport que je lirai avant de décider.

**C'est une analyse, pas un développement.** Ne modifie ni l'application, ni les données, ni les tests. Pas de push ni de mise en ligne. Je déciderai ensuite de lancer le développement ou non.

Va jusqu'au rapport sans t'arrêter. Devant un choix, prends l'option la plus simple et note-la.

## À lire d'abord

1. `AGENTS.md` (prioritaire sur `CLAUDE.md`), puis le haut de `HANDOFF.md`.
2. `docs/history/2026-12-22-23-de-2.8.0-a-2.10.0.md`, partie « À savoir avant de toucher au calcul ».
3. `docs/engineering/LAND_SYSTEM_REDESIGN.md` : historique, daté, utile pour l'intention seulement.

Cette demande est un « audit approfondi » au sens d'`AGENTS.md`. Travaille seul, sans sous-agent.

## Ce qu'on sait déjà

Relevé le 23 décembre 2026. À recompter, pas à croire.

- Scryfall recense environ 1 260 terrains (`t:land`), dont 334 légaux en Standard, 659 en Pioneer, 945 en Modern et 1 235 en Commander.
- Le projet en décrit environ 260 à la main dans `src/data/landSeed.ts`. Ceux-là ne demandent aucune requête.
- **Tous les autres sont lus automatiquement** depuis leur texte, par `analyzeFromScryfall` dans `src/services/landService.ts`. C'est la zone la plus risquée.
- Chaque terrain devient une fiche `LandMetadata` (`src/types/lands.ts`) : 18 catégories, 7 conditions d'entrée.
- Trois calculs utilisent ces fiches, avec des règles différentes :
  - **estimation**, la principale, qui sert à la liste, à Compare et au Health Score : `src/services/castability/jointPayment.ts` ;
  - **exact** : `src/services/castability/physicalManaEngine.ts`, qui refuse ce qu'il ne connaît pas ;
  - **Tempo** : `src/services/tempo.ts` et la liste fermée de `src/services/tempoContracts.ts`.
- Les sources comptées pour les cibles Karsten viennent de `colorDistribution` dans `src/services/deckAnalyzer.ts`. Le mulligan utilise aussi les fiches.

### Pistes vues dans le code, à confirmer ou à écarter

- `analyzeFromScryfall` ne remplit pas `producesAmount`. Un terrain à deux manas absent de la liste manuelle compterait pour un.
- Il ne remplit pas non plus `producesAnyForCreaturesOnly`. Un nouveau terrain du type Cavern of Souls pourrait payer n'importe quel sort.
- Un terrain dont l'entrée n'est pas comprise est supposé **dégagé**. L'erreur va toujours dans le sens optimiste.
- `untappedTurns` traite certaines conditions, dont « révéler une carte », comme toujours dégagées.
- Les Verge ne sont reconnus que par une liste de noms. Un Verge ou un cycle voisin inédit serait mal lu.
- Un terrain à cinq couleurs sous condition (Exotic Orchard, Reflecting Pool, Command Tower) est compté comme toujours bon.
- Les fetchlands ne comptent que les types nommés, et leurs cibles ne sont pas retirées de la bibliothèque.
- Un terrain déjà enregistré dans le cache du navigateur peut garder une ancienne fiche.

## Étape 1 · Faire l'inventaire complet

1. Télécharge depuis l'API Scryfall **toutes** les cartes dont une face est un terrain (`t:land unique:cards`, toutes les pages). Respecte leurs limites : au moins 100 ms entre deux requêtes et un `User-Agent` neutre, sans nom ni e-mail. Une seule fois, puis travaille hors ligne.
2. Garde ces données et tes scripts dans ton dossier temporaire. Seuls les résultats utiles iront dans le dépôt.
3. Ajoute les cartes à deux faces, dont une seule est un terrain. Sépare à part, sans les mélanger aux totaux : cartes uniquement numériques, cartes humoristiques et cartes annoncées mais pas encore sorties.
4. Fais la liste des extensions concernées. Pour chacune : nombre de terrains nouveaux et date de sortie.

## Étape 2 · Classer par mécanique

Range chaque terrain selon ce que dit sa carte, pas selon les catégories du projet. Au minimum :

- terrains de base, enneigés, Wastes ; doubles d'origine ; fetchlands ; terrains à payer en vie ;
- terrains rapides, lents, à vérification, de bataille, à révéler, « bond » en multijoueur ;
- triomes, terrains de surveillance, temples, portes, gain de vie, terrains engagés à cycle ;
- terrains douloureux, à filtre, d'horizon, Pathway, Verge, terrains à canaliser, terrains-créatures ;
- terrains de rebond, à deux manas ou plus, Tron, Cloudpost, Cabal Coffers, Nykthos, Gaea's Cradle ;
- cinq couleurs sans condition, sous condition, réservés à certains sorts ou à certaines créatures ;
- à compteurs, à usage unique, à énergie, à trésors, à sacrifice, « choisissez une couleur » ;
- terrains sans mana, terrains qui changent les autres (Urborg, Yavimaya, Blood Moon) ;
- cartes à deux faces, sorts d'un côté et terrain de l'autre ; terrains obtenus par transformation ;
- tout cycle récent qui n'entre dans aucune case. **C'est là que les surprises se trouvent.**

Si une mécanique n'est pas dans cette liste, ajoute-la.

## Étape 3 · Comparer le projet à la vraie carte

Fais passer **tous** les terrains dans le vrai code du projet, hors ligne, comme si un joueur les tapait. Compare ensuite à une référence établie **séparément** depuis le texte de la carte. N'utilise jamais les expressions du projet pour construire cette référence, sinon l'erreur se cache elle-même.

Pour chaque terrain :

| Question             | Ce qui compte                                                        |
| -------------------- | -------------------------------------------------------------------- |
| Est-il reconnu ?     | Nom, face avant, face arrière, accents, nom Arena                    |
| Bonnes couleurs ?    | Y compris l'incolore et les couleurs sous condition                  |
| Bonne entrée ?       | Engagé, dégagé, ou la bonne condition avec la bonne valeur           |
| Bonne quantité ?     | Un, deux ou plusieurs manas ; coût d'activation éventuel             |
| Bonne restriction ?  | Créatures seulement, un type de sort, une seule fois                 |
| Bons types de base ? | Utiles pour les fetchlands, les terrains à vérification et les Verge |
| Même avis partout ?  | Estimation, exact, Tempo, sources Karsten, mulligan, glossaire       |

Vérifie aussi les 260 fiches écrites à la main. Une erreur y est plus grave, car le texte de la carte n'est jamais relu.

Distingue bien quatre cas :

- **juste** ;
- **faux** : le site affiche un chiffre erroné ;
- **approximatif et annoncé** : simplification écrite dans l'interface ;
- **approximatif et caché** : simplification que le joueur ne peut pas deviner.

Contrôle à la main un échantillon d'au moins 60 terrains, dont tous les cas étranges. Sans cela, une erreur de ta référence passerait pour une erreur du projet. Donne ton taux d'erreur.

## Étape 4 · Mesurer l'effet pour un joueur

Une erreur sur un terrain que personne ne joue ne vaut pas un développement.

1. Estime l'usage de chaque terrain faux : formats légaux, `edhrec_rank` de Scryfall, présence dans nos exemples et nos listes de test. Si tu consultes des listes de tournoi, cite la source et la date.
2. Pour les vingt cas les plus importants, construis un deck réaliste. Compare le chiffre du site au bon chiffre, calculé à la main ou avec `tests/math-audit/oracle.ts`. Donne l'écart en points, pour un sort précis à un tour précis.
3. Dis dans quel sens va l'erreur : trop optimiste ou trop sévère.
4. Classe : fréquence × écart.

Repère qui ne doit pas bouger : Counterspell avec 20 Island sur 60, 82,42 % en premier et 87,75 % en second.

## Étape 5 · Penser à la prochaine extension

- Que se passe-t-il aujourd'hui quand une extension sort avec un cycle inédit ? Montre-le avec les trois dernières sorties : ce qui a été bien lu, mal lu, et ce que le joueur a vu.
- Propose un moyen **simple** de s'en apercevoir sans relire toutes les cartes à la main. Par exemple, un script qui liste les terrains non compris, ou un signal discret dans l'interface quand une fiche est incertaine.
- Rappel : calculs dans le navigateur, aucun service payant, aucun serveur nouveau, aucune probabilité inventée. Zéro, indisponible et sans objet restent distincts.

## Le rapport

Fais **un artefact** : une page web privée, claire, lisible sur téléphone et en mode sombre, que je comprends sans connaître le code. Dans cet ordre :

1. **La réponse en trois phrases.** Est-ce que tout est pris en compte ? Combien de terrains sont justes, faux, approximatifs ? Est-ce grave pour un vrai joueur ?
2. **La couverture par extension**, avec les trous visibles d'un coup d'œil.
3. **La couverture par type de terrain** : nombre, état, un exemple de carte par ligne.
4. **Les erreurs qui comptent**, de la plus à la moins importante. Pour chacune : la carte, ce que le site dit, la vérité, l'écart en points, qui est touché, la cause en une phrase.
5. **Ce qu'il faut mettre en place**, en lots séparés. Pour chaque lot : le problème réglé, pourquoi ça vaut le coup ou non, l'effort, le risque de casser autre chose, les chiffres qui bougeront pour les joueurs, et comment on saura que c'est réussi.
6. **Ce que je te conseille de ne pas faire**, avec la raison.
7. **Ta recommandation** : lancer ou non, et par quoi commencer.
8. **Méthode et limites**, dont le taux d'erreur de ta vérification et ce que tu n'as pas pu contrôler.

Chaque affirmation importante doit pouvoir être vérifiée : nom de carte, lien Scryfall, fichier et ligne. Écris « je ne sais pas » quand c'est le cas. **Une bonne nouvelle est un résultat valable** : si tout va bien, dis-le et ne gonfle pas la liste.

Garde aussi en local, pour moi ou une autre IA :

- `docs/audits/audit-terrains-AAAA-MM-JJ/index.html` : la même page ;
- `docs/audits/audit-terrains-AAAA-MM-JJ/RAPPORT.md` : la version texte, qui se lit seule ;
- `docs/audits/audit-terrains-AAAA-MM-JJ/terrains.csv` : une ligne par terrain (nom, extension, mécanique, état, attendu, obtenu, effet) ;
- le script de comparaison et la façon de le relancer ;
- `docs/prompts/PROMPT-TERRAINS-DEV.md` : la mission de développement, prête à lancer **si je dis oui**, limitée aux lots que tu recommandes ;
- deux lignes dans `HANDOFF.md`.

Un commit local de ces seuls documents est autorisé, fichier par fichier. Jamais `git add .` ni `git add -A` : des milliers de fichiers non suivis doivent rester dehors. **Pas de push.**

## Avant de finir

- Relance les tests existants : ils doivent tous passer, puisque tu n'as rien changé.
- Vérifie que `git status` ne montre aucune modification dans `src/` ni `tests/`.
- Relis tes vingt premières erreurs une à une, carte sous les yeux. Retire toute accusation que tu ne peux pas prouver.
- Ouvre la page sur ordinateur et en taille téléphone, en clair et en sombre.

Dans ta réponse finale, en français simple et court : le lien de l'artefact, la réponse en trois phrases, les trois erreurs les plus importantes, ta recommandation, et la question « Je lance le développement ? ».
