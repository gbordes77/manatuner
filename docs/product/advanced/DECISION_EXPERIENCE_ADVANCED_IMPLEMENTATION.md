# ManaTuner 2.8.0 · dossier de réalisation

## Note aux joueurs

Un terrain qui donne les bonnes couleurs peut arriver un tour trop tard. Dans **Compare a change**, essayez de remplacer un marais par une montagne. Choisissez Thoughtseize, puis Tempo. Vous verrez à quelle fréquence le mana noir reste disponible au premier tour et si le changement dépasse l’incertitude de la simulation. Les tirages futurs sont visibles pour le calcul. Il suppose que vous pouvez payer les points de vie et que vous n’avez pas besoin de piocher le sort.

Vous pouvez aussi échanger plusieurs cartes de réserve des deux côtés et transférer les deux plans avec Private JSON. Ce fichier révèle les listes. Le PNG présente le sort, une synthèse des modifications et les hypothèses. Share transmet toujours la liste, le nom et l’onglet. La recette de mulligan se recharge dans Replay & export sur la même liste.

## Du diagnostic à la décision

- Le graphe orientait vers DeckAnalyzer et comparison.ts mais précédait les nouveaux composants. Les contrôles ont donc été recoupés dans les sources, les exports du candidat initial et le rapport ASTRA ciblé. L’ancienne mention du lot 2 dans AGENTS ne décrit plus la production de référence.
- Le calcul historique sur instantané reste physical-v1. Le pool garde sa partition exacte pour un événement simplifié. Il refuse désormais les métadonnées universelles non justifiées hors City of Brass et Mana Confluence, notamment Reflecting Pool, Exotic Orchard et Command Tower. La couverture baisse volontairement sur ces entrées. L’ensemble de cartes admissibles est resserré sans changer les valeurs des demandes conservées.
- [tempo-v1](DECISION_EXPERIENCE_TEMPO_MODEL.md) utilise les coûts communs et la table Oracle vérifiée. Le worker dédié charge le solveur à la demande. Un seul sort à la fois, paramètres de simulation partagés par les deux côtés, aucun cache persistant de résultats, relance possible après refus. Une nouvelle demande invalide immédiatement l’ancienne. La fin de vie du panneau interrompt le worker. Pas de fallback lourd sur le fil principal. Les tirages ne sont pas conservés.
- Les trois modes démarrent sur des bibliothèques actives. Les commandants restent fixes et exclus de la pioche. Un autre coût, un autre modèle sauvegardé ou une population incohérente interdit le delta. Seuls les sorts communs sont comparés. La vue historique au-dessous et le texte de contexte restent sur le modèle de sauvegarde. Aucun delta tempo ne se combine avec le pool.
- Le bouton Compare, l’exemple en points, la réduction du bandeau et l’avertissement de partage raccourcissent le premier essai. Les sélections persistent entre les variantes d’une même boîte de dialogue. Les coûts indisponibles ont leur propre liste. Le Guide, Mathematics et Land Glossary expliquent les événements et les exclusions.
- Dans Castability, le préréglage pod synchronise la pioche et le mulligan gratuit pour cette analyse. Les commandes individuelles restent indépendantes, y compris les imports spécialisés. Compare reste en duel. Le filtre de ramp montre notamment le coût des rocks, les délais et la portée des fixeurs. Aucune activation supplémentaire n’est attribuée par défaut. Le contrôle facultatif reconnaît aussi une face arrière non commandant correspondant exactement aux données de la carte entière. Une identité compatible ne vaut pas contrôle complet de légalité.

## Données, rejeu et sécurité

Le moteur public et les modèles ont des versions séparées. La version 2.8.0 est préparée dans npm, le verrou, le JSON-LD, le pied d’analyse, la référence Sentry inactive, les notes et les flux. Les exports qui lisent package.json la reprennent. Les contrats antérieurs restent lisibles.

**Compare** · Après une analyse, ouvrir Compare → Restore a Compare recipe. Lecture locale limitée à 1 Mio. Le schéma manatuner.compare/1 vérifie les paramètres autorisés par modèle, les quantités, les deux listes et les plans. Les plans conservent le texte normalisé avant échange et les quantités IN/OUT. Les débits proviennent des zones initiales. Le moteur réanalyse les deux listes actives et leurs réserves sans écraser le brouillon principal. Le champ historique scope=main désigne les cartes actives de chaque révision. Les champs populations et plans indiquent leur provenance. La sauvegarde standard de B conserve sa liste active. Le JSON privé permet de reconstituer les échanges.

Les noms absents du cache peuvent être envoyés à Scryfall comme lors d’une analyse normale. Les données de cartes importées servent à détecter une différence d’ordre ou de métadonnées. Les valeurs numériques du fichier ne sont jamais admises comme celles du nouveau calcul. Des alias différents des noms résolus peuvent empêcher la restauration. Le rejeu ne constitue pas un archivage de l’ancien moteur ou d’Oracle.

**Mulligan** · Le format manatuner/mulligan/v1 verrouille london-bellman-v1, Mulberry32, la graine 32 bits, l’archétype, la règle de pod et les budgets 3 000, 10 000 ou 50 000 par taille. Limite de 1 Mio et égalité stricte des cartes actives sérialisées, ordre et métadonnées compris. Aucun chargement de code ni de résultats depuis un fichier. Le worker recalcule et le panneau confirme la fin. En cas d’écart, commencer par analyser la même liste. Les recettes Castability restent indépendantes.

La source, les exports et les captures concernent les listes publiques du banc d’essai. Aucun nouveau suivi, compte, service distant ou enrichissement du protocole #d=. Ni commit ni publication.
