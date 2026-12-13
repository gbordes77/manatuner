# ManaTuner 2.8.0 · Contre-épreuve des paiements

Le 13 décembre 2026, sous Node 22.23.5, **21 tests ciblés sur 21** ont réussi, avec TypeScript et ESLint ciblé sans diagnostic. Cette vérification porte sur le moteur et des entrées locales. Les parcours navigateur et les contrôles du build figurent dans la qualification générale.

```sh
VITE_TEMPO_PROOF=1 npm run test:unit -- --configLoader runner --no-cache src/services/__tests__/tempoOracle.test.ts --reporter=verbose --silent=false
```

[Code de la contre-épreuve](../../../src/services/__tests__/tempoOracle.test.ts) · [Données de référence](../decision-evidence/) · [Liste des contrats](tempo-contracts.json)

## Trois événements distincts

Le pool historique autorise immédiatement les couleurs déclarées. Le potentiel temporel demande une suite de poses légales menant à un paiement au tour fixé, en connaissant les pioches jusqu'à ce tour. Ni l'un ni l'autre n'exige la présence du sort. Cette expérience ne calcule donc pas la fréquence de lancement en partie.

Les valeurs de contrôle ci-dessous sont exactes pour ces demandes et ces listes. La simulation emploie 10 000 paires, la graine 20261213, sept cartes initiales, sur le play sauf indication, sans mulligan ni accélération. Le paiement des points de vie est possible. Δ vaut B moins A en points. Les marges affichées ici sont arrondies vers le haut à trois décimales.

| Cas                                 | Référence historique A → B en % | Oracle temporel A → B en % | Simulation en % | Δ simulé ± borne |
| ----------------------------------- | ------------------------------- | -------------------------- | --------------- | ---------------- |
| Burn · Eidolon RR T2                | 82,421159 → 79,570826 exact     | 82,421159 → 79,570826      | 82,27 → 79,35   | −2,92 ± 0,527    |
| Dimir · Enduring Curiosity 2UU T4   | 60,018240 → 64,726872 pool      | 58,535926 → 63,314283      | 58,39 → 63,33   | +4,94 ± 0,668    |
| Rakdos · Thoughtseize B T1          | 96,017436 → 95,172650 pool      | 91,656257 → 90,077711      | 91,70 → 90,04   | −1,66 ± 0,407    |
| Rakdos · Bloodtithe Harvester BR T2 | —                               | 88,435228 → 88,573994      | 88,87 → 89,00   | +0,13 ± 0,349    |
| Même demande sur la draw            | —                               | 92,572839 → 92,686692      | 92,54 → 92,71   | +0,17 ± 0,332    |

Le remplacement du marais par une montagne dégrade le noir T1. Pour BR T2 le gain calculé indépendamment est trop faible pour que cette simulation établisse son signe. Sur le play, 41 paires favorisent B et 28 favorisent A. Sur la draw, 40 et 23 respectivement.

Temps muraux d'un passage local de `simulateTempo`, hors démarrage du worker, réseau ou rendu, mesurés avec `performance.now()` sous Vitest. Burn RR a pris 21,94 ms, Dimir 2UU 18,08 ms et Rakdos B 14,38 ms. Les deux bibliothèques synthétiques Commander ci-dessous ont pris 12,01 et 12,30 ms. Ces observations ponctuelles ne constituent pas une garantie de latence.

## Preuves indépendantes

**Petites bibliothèques.** Quatre cas à quatre cartes et quatre cas à cinq cartes donnent 4 × 4! + 4 × 5! = 576 historiques ordonnés. L'oracle dispose de sa propre table de couleurs et reçoit directement les symboles à payer. Il permute les positions de pioche, les suites de poses de copies distinctes, les faces puis les affectations des symboles, générique compris. Toute pose antérieure à la pioche est exclue. T unités au tour T exigent ici T poses. Seule l'arrivée de la dernière carte peut alors empêcher son engagement pour du mana. Chaque historique admet ou non au moins une solution, indépendamment du nombre de solutions. Aucun écart avec le moteur pour ces 576 décisions. Une autre épreuve vérifie qu'un terrain typé engagé au dernier tour peut débloquer une Verge antérieure pour un coût inférieur à T.

**Burn.** La bibliothèque contient L montagnes et 60 − L autres cartes. Pour les dix sorts communs, le coût de T unités exige T montagnes parmi 6 + T cartes. Le complément de la somme des termes hypergéométriques pour 0 à T − 1 montagnes reproduit les vingt valeurs de physical-v1 à moins de 10⁻⁹ point. Le test reconstruit les instantanés au budget historique de 50 000.

**Dimir.** Les 16 puis 17 sources bleues comprennent quatre Gloomlake Verge produisant toujours U et trois Restless Reef engagés. Les huit Swamp couvrent uniquement le générique de 2UU. L'oracle additionne les classes hypergéométriques sur dix cartes avec au moins deux bleues et quatre terrains. Le seul retrait concerne un Reef indispensable pioché en dixième position. Conditionnellement à cette pioche (3/60), les neuf précédentes doivent avoir au moins une bleue et trois terrains, et exactement une bleue ou exactement trois terrains pour perdre le paiement. Quand quatre terrains admissibles sont présents, les poses dans l'ordre de disponibilité conviennent si la dernière pioche est un terrain dégagé indispensable. Sinon les quatre terrains peuvent être choisis parmi les neuf premières cartes, en réservant une source dégagée pour la fin (il y a au plus trois Reef). Le pool conserve dix comparaisons.

**Rakdos.** Au T1 sur le play, le complément de C(60 − K, 7) / C(60, 7) avec K = 21 puis 20 retrouve le pool. Pour le tempo, K = 17 puis 16, les quatre Haunted Ridge étant engagés. Les Blood Crypt, Blackcleave Cliffs et Blightstep Pathway sont disponibles. Pour BR au T2 l'oracle dénombre les mains avant dernière pioche par catégories, puis chacune des dernières pioches possibles avec sa multiplicité. Une Ridge finale est inutilisable. Il faut au moins deux terrains éligibles, dont un autre qu'une Ridge et de quoi produire chacune des deux couleurs. Les deux coûts multiples restent hors des neuf comparaisons disponibles sur onze dans le pool.

**Zones Commander.** Deux contrôles synthétiques comparent 99 + Atraxa et 98 + Tymna et Thrasios à leurs bibliothèques seules, avec quinze fetchlands en réserve. Douze Island, le reste en Opt, demande U avec huit cartes vues. La probabilité indépendante est 1 − C(N − 12, 8) / C(N, 8), soit 65,868420 % et 66,282293 %. Les simulations donnent 65,94 % et 66,44 %, identiques avec ou sans les zones exclues. Ces entrées contrôlent les populations indépendamment de la légalité singleton et des listes complètes.

## Revue contradictoire

- Pour le périmètre retenu, aucune production antérieure ne doit être conservée et toutes les poses précédentes se dégagent. Ordonner les terrains précédents selon leur arrivée en main et essayer les créneaux les plus tardifs est suffisant. Une inversion peut être échangée sans rendre l'autre pose prématurée. La dernière pose est testée séparément. Un choix de face Pathway peut être fixé rétroactivement puisque ce terrain n'ajoute aucun type pertinent et ne sert qu'une fois. L'ajout d'une dépense antérieure, d'une recherche, d'un renvoi en main ou d'une modification des pioches invaliderait cette réduction.
- Les tirages sans remise sont appariés par des rangs communs après alignement des copies. Les marginales gardent leur loi, les deux indicatrices d'une paire sont dépendantes. La marge de Δ combine des bornes de Chernoff inversées pour deux issues discordantes, avec quatre queues à 0,05/4. Cette allocation par union donne une couverture nominale d'au moins 95 % pour **un** écart sous l'hypothèse de paires indépendantes, sans garantie simultanée sur tous les sorts. L'aléa pseudo-aléatoire et les limites du modèle restent distincts. Même sans discordance observée, la marge statistique reste positive. Le test contrôle alors explicitement 100 × (1 − (0,05/4)^(1/n)).
- Les tests vérifient A/A, inversion, permutation des lignes, graine zéro et maximale, quantité excessive, refus de doublon physique, T9, coût absent, vrai coût nul, vrai zéro, refus d'un côté, terrain engagé tardif et plafond de 50 000 états. Quinze Verge pour 6B T8 avec huit cartes initiales provoquent le refus du solveur interne. Il s'agit d'une requête de stress avec tour décalé, hors de la règle de tour automatique de l'interface. Aucun résultat partiel n'est promu en probabilité.
- Le seuil de trois points des contrôles de fréquence est un garde-fou de régression à graine fixe. Il ne définit pas la marge publiée. Les trois comparaisons principales vérifient également leur écart contre les bornes appariées. Ces tests ne démontrent ni une politique optimale en information cachée ni la prise en charge d'une mécanique hors contrat.
