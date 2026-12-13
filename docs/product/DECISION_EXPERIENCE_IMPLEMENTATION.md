# Decision Experience · candidat local du 13 décembre 2026

Quatre lots intégrés sur main. Le numéro public reste 2.7.9 jusqu’à décision de publication. Les nouveautés sont dans Unreleased du changelog et du flux public. Aucun changement de stockage historique, aucun compte, service supplémentaire, collecte ou déploiement.

## 1 · De l’indice au choix

Le verdict relie l’accès moyen aux couleurs au tour deux et le paiement individuel le moins probable. La formule historique reste inchangée. Un coût non représenté reste visible. Une coupe est une piste à essayer, jamais une prédiction de victoire.

CompareChange fige A et son texte. Modifier B retire aussitôt la comparaison et annule le calcul. My Analyses et Compare utilisent le même DecisionPanel. Le panneau démarre en exact, y compris si aucune ligne ne passe. La sélection de l’estimation recalcule les deux colonnes depuis les cartes des révisions analysées. Le tableau historique et le texte de contexte restent sur le modèle sauvegardé. Les réglages de Castability sont indépendants.

| Liste et modification              | Cause du refus exact                               | Résultat observé                                                                                                                   |
| ---------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Burn · Mountain → Lightning Strike | Aucune sur les dix sorts communs                   | Eidolon RR T2, 82,421159 → 79,570826 %, −2,850333 points, exact 10/10                                                              |
| Dimir · Cut Down → Island          | Restriction de Gloomlake Verge                     | Enduring Curiosity 2UU T4, 60,018240 → 64,726872 %, +4,708633 points, estimé 10/10                                                 |
| Rakdos · Swamp → Mountain          | Restriction de Blood Crypt et deux coûts multiples | Thoughtseize B T1, 96,017436 → 95,172650 %, −0,844786 point, estimé 9/11. Bonecrusher Giant et Unholy Annex restent indisponibles. |

Le modèle physical-v1 conserve le moteur et son budget de 50 000. Il mesure l’existence d’une séquence avec connaissance des tirages. Le modèle pool-v1 de src/utils/decision.ts mesure la présence de sources assignables dans 6 + T cartes tirées sans remise. Chaque terrain produit une unité, toutes ses couleurs déclarées sont disponibles sans délai ni condition. Les Pathways auditées offrent les deux choix avec une seule unité. Ce résultat peut surestimer le paiement réel, particulièrement au tour un. Les deux modèles sont sans ramp, sans mulligan, en duel sur le play, X=2, sans obligation de piocher le sort. T vaut le maximum de 1 et de la valeur du paiement. Les coûts alternatifs et réductions ne sont pas utilisés.

Pour deux types de symboles, une main contient i et j sources exclusives, k flexibles et h autres terrains. Pour x et y symboles requis et un coût total m, il faut i+j+k+h ≥ m et max(0,x−i)+max(0,y−j) ≤ k. Ces conditions sont suffisantes en affectant d’abord les sources exclusives puis les flexibles aux déficits et enfin le reste au générique. Chaque composition est pondérée par le produit des combinaisons des cinq catégories, sorts inclus. Au plus 14 cartes vues, soit au plus 3 060 compositions par coût. Le parcours est borné à 250 cartes et deux types de symboles. Fetch, sources multiples ou tribales non admises, MDFC terrain non vérifiée, coût hybride ou multiple et tour au-delà de huit restent hors pool. Le mode exact garde ses propres capacités.

Coûts et tours communs, modèle enregistré connu, zones, commandants, quantités, données résolues et événements compatibles conditionnent le delta. Le nombre de terrains et leur nature peuvent changer. Le pool admet également deux tailles de bibliothèque vérifiées différentes. La contrainte historique d’égalité des tailles reste en exact. Le joueur peut tester le même deck sauvegardé deux fois. L’éditeur de variante exige toujours un changement.

## 2 · Entrée et lisibilité

[Contrat UX et contrôles](DE_UX.md). Le premier écran privilégie le collage avec trois exemples. Le nom explicite survit à l’édition. Le résumé utilise les zones marquées et signale les réglages multijoueurs. Le lien #d= transporte la liste, le nom et l’onglet. Les résultats restent à recalculer. Le contraste du titre Share deck a été corrigé.

## 3 · Reproduction et confidentialité

[Castability, restauration et Blueprint](DE_RECIPE.md). Après deux Vortex contre deux Blaze, la [recette réelle](decision-evidence/burn-postboard.json) décrit 60 cartes actives. Compare porte explicitement sur la base de départ. Pour comparer une autre configuration, importer sa liste effective comme variante. Pas de transmission automatique de la réserve modifiée au moteur exact.

Le schéma manatuner.compare/1 contient model, assumptions et parameters (événement, phase, hypothèses et budget), selected (nom si disponible), changes (quantité signée par zone), revisions (A puis B, horodatage en ms, texte normalisé, cartes et métadonnées, populations et modèle source). rows décrit les sorts communs, cost imprimé, turn ou null si illisible, A et B avec percentage de 0 à 100 ou reason, delta en points B moins A uniquement si autorisé. blocked explique un refus global, coverage compte les deltas. Un zéro est une valeur. Les absences ne sont jamais imputées. Les JSON sont privés par défaut. PNG local et presse-papiers exposent le sort, les hypothèses et jusqu’à trois changements. Au-delà, seul leur nombre est affiché.

Pour rejouer, copier revisions[0].deck dans Analyzer, puis revisions[1].deck dans Compare et sélectionner le modèle indiqué. Comparer les métadonnées aux cartes exportées avant de conclure à l’identité de deux exécutions. Pas de chargement automatique du JSON Compare. Exemples [Burn](decision-evidence/burn.json), [Dimir](decision-evidence/dimir.json), [Rakdos](decision-evidence/rakdos.json).

## 4 · Expertise

[Profils, références de règles et simulation](DE_EXPERT.md). Le contrôle d’identité est facultatif. L’état inconnu évite d’approuver une association non vérifiable. Les effets de fixation ou de recherche absents du modèle restent signalés. Le mulligan expose la graine et le budget. La reproductibilité d’un échantillon ne prouve ni l’exactitude du score ni sa pertinence pour une partie.

## Écarts et suites

Les maquettes sont des schémas fonctionnels. Le résultat principal est partageable directement et la table sauvegardée reste accessible dessous. Les recettes sont propres à chaque moteur. Le post-board est restaurable dans Castability seulement. Le rejeu du mulligan passe par les contrôles. Les interactions de table, la légalité complète et une API publique ne sont pas couvertes. Le moteur de paiement exact n’a pas été élargi.
