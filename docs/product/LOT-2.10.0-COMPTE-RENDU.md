# ManaTuner 2.10.0 · compte rendu

> En cours. Si la session s'interrompt, reprendre au premier lot non coché. Mission : [PROMPT-2.10.0.md](../prompts/PROMPT-2.10.0.md).

- [x] Lot 1 · Compare utilise le calcul de la liste
- [x] Lot 2 · Cartes à deux moitiés
- [x] Lot 3 · Sorts rarement payés plein tarif
- [x] Lot 4 · Commander sans conseil interdit
- [x] Lot 5 · Retirer ce qui embrouille
- [ ] Validation, profils, mise en ligne

## Lot 1 · Compare et la liste donnent le même chiffre

- `landsOnlyOdds` (`src/services/payableSpells.ts`) est la seule fonction « terrains seuls ». Le Health Score et Compare l'appellent. La liste passe par le même moteur, et un test vérifie l'égalité à l'écran sur les listes des six profils.
- `pool-v1` et `poolPercent` sont supprimés. Compare s'ouvre sur `joint-lands-v1` ; « Exact » reste un second choix.
- Un ancien fichier `pool-v1` s'ouvre, est recalculé et le signale.
- Le tableau « Castability Comparison » est retiré. Le texte de partage de Compare porte désormais la même estimation.
- Cut Down (Sarah) : 88 % → 65 %. Thoughtseize (Karim) : 96 % → 92 %. Valeurs recoupées avec l'oracle.
- Choix pris seul : les terrains douloureux et les filtres comptent aussi pour `{C}`, dans la liste comme dans Compare. L'ancien Compare le savait pour les terrains douloureux, la liste non.
- Choix pris seul : un écart inférieur à 0,000000001 point est affiché comme nul. L'ordre des cartes créait un faux « +<0,1 ».

## Lot 2 · Les cartes à deux moitiés ont un chiffre

- Quand Scryfall joint deux coûts, `deckAnalyzer.ts` lit celui de la première face, avec ses couleurs. Pour la disposition `split` (Rooms comprises), la valeur de mana vient aussi de cette face.
- Bonecrusher Giant : `{2}{R}`, tour 3. Unholy Annex : `{2}{B}`, tour 3 au lieu de 8. Courbe, liste, note, cibles Karsten et Compare s'accordent.
- Mention discrète « First half only » dans la liste et dans Compare.
- Les 11 sorts de Karim ont un chiffre (9 avant).
- Choix pris seul : une recette Castability ou Mulligan enregistrée en 2.9.1 avec l'ancien coût double s'ouvre toujours (`sameCards`). Sans cela, elle aurait été refusée.
- Choix pris seul : un producteur de mana à deux moitiés compte aussi son seul premier coût.

## Lot 3 · Les sorts qu'on ne paie pas plein tarif

- `realCostFromText` (`src/utils/spellCost.ts`) lit le texte de la carte, sans les rappels entre parenthèses ni les textes entre guillemets. Une carte qui donne Convoke aux autres n'est donc pas marquée.
- « Real cost is lower » : chiffre au coût imprimé conservé, en fin de liste, hors du Health Score. « Can be cast another way » : en fin de liste, compté dans la note. Même mention dans Compare, où ces sorts ne sont plus proposés d'office dans l'image.
- « How this is calculated » donne le nombre et le nom des cartes exclues. Si tout est exclu, la note est indisponible.
- `HEALTH_MODEL` passe à `payable-spells-v2` : une note enregistrée en 2.9.1 est signalée et n'est plus comparée. Seuils 80/70/60 inchangés.

| Liste                   | Note 2.9.1 | Note 2.10.0 | Compare 2.9.1 | Compare 2.10.0 | Cause                                   |
| ----------------------- | ---------- | ----------- | ------------- | -------------- | --------------------------------------- |
| Léo, Mono-Red           | 88,2       | 88,2        | 10/10         | 10/10          |                                         |
| Sarah, Dimir            | 76,7       | 76,7        | 10/10         | 10/10          |                                         |
| Karim, Rakdos           | 84,4       | 83,2        | 9/11          | 11/11          | Bonecrusher et Unholy Annex comptés     |
| Natsuki, Burn           | 85,1       | 85,1        | 10/10         | 10/10          | Rift Bolt et Skewer restent comptés     |
| David, mono-bleu        | 75,1       | 92,0        | 10/10         | 10/10          | Tolarian Terror, Cryptic Serpent exclus |
| Thibault, Atraxa        | 65,5       | 66,5        | 0/56          | 55/56          | The Great Henge exclu                   |
| Thibault, partenaires   | 62,6       | 63,5        | 0/58          | 58/58          | The Great Henge exclu                   |
| Exemple exact           | 97,8       | 97,8        | 1/1           | 1/1            |                                         |
| Exemple Nature's Rhythm | 69,7       | 69,7        | 0/14          | 14/14          |                                         |
| Exemple Mono-Red        | 88,2       | 89,9        | 11/11         | 11/11          | Witchstalker Frenzy exclu               |
| Exemple Azorius         | 86,9       | 86,9        | 0/12          | 12/12          |                                         |
| Exemple Limited         | 80,0       | 80,0        | 16/17         | 17/17          |                                         |

La colonne Compare donne le nombre de sorts chiffrés par l'estimation. Mesure faite hors ligne, avec les données Scryfall du 23 décembre.

- Limite : Fierce Guardianship (« without paying its mana cost ») et Undaunted ne sont pas reconnus. Ils ne figurent pas dans la liste demandée.

## Lot 4 · Commander sans conseil interdit

- L'analyse contrôle l'identité avec les cartes déjà chargées, sans requête de plus (testé). Le résultat, `commanderIdentity`, n'existe que si l'identité est certaine.
- `computeColorDeltas` ignore les couleurs hors identité. Verdict, badge et onglet Manabase suivent. Sans commandant ou avec une paire non vérifiée, rien ne change.
- Le verdict affiche « Commander · 98 library cards · 2 commanders » dès qu'un commandant est marqué, et « Outside your commander's colors: Lightning Bolt » s'il y a un conflit certain. Le contrôle manuel complet reste en bas.
- Farseek compte pour WUBR, Nature's Lore et Three Visits pour G, avec l'entrée engagée ou non. Wood Elves et Skyshroud Claim suivent la même règle (un terrain compté pour Skyshroud Claim, par prudence).
- Exclus : recherche vers la main, par un autre joueur, ou réservée au cas où un adversaire a plus de terrains.
- Version du cache des producteurs : 4.0.
- Choix pris seul : la suggestion « Multi-color deck detected (N colors) » ignore aussi les couleurs hors identité.

## Lot 5 · Retirer ce qui embrouille

- Sous-onglet « Spells & Tempo » supprimé, avec `EnhancedSpellAnalysis.tsx` et son test. Analysis garde Probabilities et Recommendations, et s'ouvre sur Probabilities. Les données exactes restent dans Compare et les exports.
- Plus de « Consider adding more lands » quand la note est « Excellent ».
- « listed first » retiré de la méthode. En mode exact, la colonne s'appelle « Exact ».
- Choix pris seul : dans le verdict, les deux repliables fermés tiennent sur une ligne. Cela compense la ligne Commander et garde le premier sort visible sur téléphone.

## Validation technique

- `build:vercel` réussi : 1 141 Vitest, tests Node, 107 pages prérendues, 51 parcours Chromium, budget et audit de dépendances.
- Sur la version construite, sous Chromium : 114 parcours principaux, onglets, 37 contrôles d'affichage et 13 d'accessibilité réussis. Aussi lancés sous WebKit et en émulation mobile et tablette.
- Un test d'onglets échouait en émulation mobile. Le réglage « On the play / On the draw » est replié derrière « Settings » depuis la 2.9.1, et le site public se comportait déjà ainsi. Le test ouvre maintenant « Settings ».
- Trois mesures de temps WebKit ont dépassé 5 s sous charge. Relancées seules, les 15 passent. Échec dû à la charge, à surveiller.
- Firefox non lancé, comme lors des livraisons précédentes.
