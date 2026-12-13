# Recettes locales de Castability · 13 décembre 2026

## Rejouer une décision

1. Dans Analyzer, coller la liste suivante et lancer l’analyse.

   ```text
   24 Mountain
   36 Lightning Bolt
   Sideboard
   2 Counterspell
   ```

2. Dans Castability, sélectionner Post-board, puis Post-Board Analysis. Entrer deux Counterspell et sortir deux Lightning Bolt. Cliquer sur Apply Swaps. Les modifications de l’éditeur ne comptent qu’après application. Le résultat utilise 24 montagnes, 34 Lightning Bolt et 2 Counterspell. Le retour à Main only efface ces échanges de la vue.
3. Choisir le modèle. Ouvrir Save or restore Castability et télécharger le JSON. **Ce fichier révèle toutes les cartes**, y compris réserve et commandants. Il reste local. Conserver ce fichier avant de quitter la vue.
4. Pour le rejouer, analyser la liste initiale (champ originalDeck), puis choisir le fichier dans Restore recipe. Le format est verrouillé au préréglage exporté. Les préférences de pioche, de ramp et de retrait sont remplacées. Aucun résultat importé ne sert de probabilité. Le navigateur recalcule chaque ligne. Vérifier les différences de producteurs signalées et comparer les résultats si la version applicative a changé.
5. Pour contrôler le modèle exact sur le play, Lightning Bolt au premier tour exige au moins une montagne parmi sept cartes. L’oracle indépendant vaut 1 − C(36,7)/C(60,7), affiché 98 %. Counterspell au deuxième tour vaut exactement zéro, faute de bleu.

## Contrat JSON

- **schema** vaut `manatuner.castability/v1`. **version** identifie la version applicative. **originalCards** est la révision analysée, conservée intégralement avec les quantités, zones, coûts et métadonnées des cartes agrégées. La restauration exige leur égalité sérialisée, y compris ordre. Une modification de résolution ou d’ordre peut donc imposer une saisie manuelle. Aucun identifiant de compte.
- **scope** vaut main ou postboard. **swaps** contient des couples cardIn et cardOut avec quantité entière positive prélevée sur les zones d’origine. Un commandant ne peut être échangé. **effectiveCards** contient le tableau obtenu, commandants compris et réserve exclue. **librarySize** exclut les commandants. Aucune sauvegarde historique n’est modifiée.
- **model** et **modelVersion** distinguent exact goldfish-v1 (séquence de paiement physique possible avec connaissance des tirages, budget de 1 000 000) et estimate source-count-v1 (approximation par sources, jusqu’à trois producteurs en ligne). Ce dernier diffère de l’estimateur Compare. **settings** décrit les contrôles saisis. **effectiveContext** indique PLAY ou DRAW, et les paramètres transmis après les substitutions du mode exact. **producers** contient les profils détectés avec quantités. **rampApplied** indique l’activation de cette entrée, sans certifier que chaque capacité est modélisée. Les réglages de survie hérités peuvent être ignorés par le moteur.
- **event**, **xValue**, **targetSpellDrawIncluded**, **mulligans** et **multiplayer** cadrent le calcul déterministe. Aucun tirage du sort cible exigé, aucun mulligan, X fixé à deux, DRAW donne une pioche au premier tour. Aucune simulation des autres joueurs. **priorityHorizon** trie les sorts sans changer le tour demandé.
- **coverage** compte les lignes calculées et totales. **results** donne nom, zone, coût imprimé, coût modélisé et tour lorsqu’ils sont déterminés. Le statut exact ou estimate porte une **probability** entre 0 et 1, non arrondie. Pour estimate, **landsOnly** et **perfectLandDrops** donnent respectivement l’estimation sans ramp et la probabilité conditionnelle avec les poses de terrain nécessaires. **sources** tient compte des sources réservées aux créatures. Le statut unavailable omet la probabilité et comporte **reason**. La vue bloque le téléchargement pendant le calcul. Un paiement nul vérifié reste certain même sur une bibliothèque incomplète si elle permet la main de départ.
- La restauration refuse les versions de schéma et de modèle inconnues, les échanges hors population, les paramètres invalides et les fichiers de plus de 5 Mo. Elle ne charge aucune donnée de carte arbitraire depuis le fichier. Les réglages du panneau séparé de politique de paiement ne sont pas inclus.

## Autres artefacts

Le JSON Blueprint ajoute `schema: manatuner.blueprint/v1` et `scope: original` en préservant les champs historiques. Le pourcentage de sort sauvegardé y reste sur 100. Les probabilités de source restent sur 1. Les commentaires CSV, le rapport texte et le titre des PNG/PDF signalent la liste initiale. Un lien #d= reste une liste à analyser. Ni le brouillon, ni le lien, ni le résultat sauvegardé ne remplacent une recette interactive.

## Contrôles ciblés

Le 13 décembre sous Node 22.23.5, 24 tests réussis dans castabilityRecipe.test.ts, physical-ui.test.tsx et ui-probabilities.test.tsx. Sur serveur de développement, scénario F02 de retour au principal et castability-recipe.spec.js réussis dans Chromium et WebKit avec données déterministes. Le second contrôle l’égalité après import de résultats falsifiés et vérifie l’oracle à douze décimales. Firefox s’est arrêté avant le premier écran avec « Could not find profile folder », y compris après changement de dossier temporaire. Ces contrôles ciblés sont distincts de la qualification intégrée.
