# Decision Experience · conception du 13 décembre 2026

Référence [roadmap](DECISION-EXPERIENCE-ROADMAP.md), observations de décembre (archive locale `PERSONA_AUDIT_2026-12-13.md`), garanties ASTRA (archive locale `../audits/ASTRA_FINAL_VALIDATION.md`). Graphe du 13 à 11 h 51 recoupé avec deckAnalyzer, comparison, CompareChange, CompareView et CastabilityTab. La recette sera locale sur main, base 079b749.

## Maquettes fonctionnelles (projections)

1. Accueil mobile → « Can I cast my spells on time? » / gratuit, sans compte / [Analyser] / [Essayer Constructed] [Commander]. Import → nom modifiable, bibliothèque + zone de commandement, erreurs récupérables.
2. Verdict → indice global | sort fragile · tour · valeur ou motif | [Tester un changement] | détails repliés. Le score reste heuristique, aucune déduction sur les victoires.
3. Compare → A figé · couverture exacte / estimation possible · limites → B éditable → [Calculer] → [Exact] [Estimation] → Sort Tn | A → B | Δ points → [Copier] [PNG] [JSON privé]. Aucun changement de modèle implicite. Ne jamais annoncer B avant la réponse de son analyse.
4. Expertise → Main / Post-board [IN ⇄ OUT] · sources et restrictions · réglages → recette locale. Commander [contrôler l’identité] optionnel. Mulligan [graine] [rejouer] avec variabilité.

## Contrats et ordre

- Lot 1 avant carte du lot 3. Analyse A clonée, B invalidé dès édition, abort et contrôle d’identité de la requête conservés. Comparer les cartes communes résolues dans la bibliothèque, commandants constants, coûts et tours identiques. Garder physical-v1 (potentiel avec connaissance des tirages, budget 50 000), y compris ses refus. Nouvelle question indépendante pool-v1 recalculée des deux côtés sur métadonnées figées. Parmi 7 + T − 1 cartes, existe-t-il assez de terrains et de couleurs distinctement affectables au coût imprimé ? Tirage sans remise, chaque terrain vaut une source immédiatement disponible, restrictions et tempo ignorés. Estimation du paiement, aucun mélange avec la potentialité exacte. Limiter le nombre de couleurs et le tour pour borner le coût, refuser symboles non couverts, données incomplètes, fetch non représentable. Effectifs variables autorisés pour cet événement, sans modifier les restrictions historiques de la vue exacte. Paramètres fixes play, duel, aucune ramp, aucun mulligan, sans condition de présence du sort, X=2. Aucun réglage interactif ou swap implicite.
- Lot 2 en parallèle, composants MUI existants, conserver les accès directs, noms explicites et le fragment #d=. Tester mobile, clair et sombre, lecture clavier, exemples puis édition.
- Lot 3 sépare liste, brouillon, instantané et question interactive. Export additif versionné, zones, révision, paramètres, modèle, résultats non arrondis, indisponibilités. Les données privées restent dans le JSON explicite. PNG et texte limité au choix testé. Rejouer les échanges sur la liste initiale. Aucun remplacement de sauvegarde.
- Lot 4 en parallèle, rapporter uniquement ce qui entre dans le moteur, simuler avec graine stable, distinguer incertitude et heuristique, réserver le contrôle couleur aux données fiables. Aucune certification de légalité.

## Arbitrages des six profils simulés

Léo veut essayer avant de lire, priorité au bouton sur petit écran. Sarah veut mesurer le 25e terrain sans perdre A, montrer les points et le tour. Karim refuse une valeur opaque, conserver motifs et hypothèses même si cela réduit la couverture. Natsuki exige une séquence vérifiable, séparer IN/OUT et instantané. David veut comparer hors ligne, privilégier la précision du JSON sur la brièveté du visuel. Thibault joue aussi en duel et avec des règles maison, choisir le contrôle facultatif et montrer les limites de ramp.

## Acceptation et risques

Burn 10 exacts, Dimir et Rakdos gagnent des lignes estimées justifiées. Vérifier oracle par énumération, A/A, incompatibilités, fidélité des exports et limitation du coût. Rejouer les parcours de décembre en contextes isolés. Risques principaux de fausse précision, données périmées, divulgation et surcharge mobile. Contrôler historique, annulation, réseau, stockage, contrastes, navigateurs et chaîne delivery-gate sur installation propre Node 22. Toute défaillance indispensable bloque la publication. Repli par conservation de la production actuelle.
