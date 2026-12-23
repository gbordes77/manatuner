# ManaTuner 2.10.0 · compte rendu

> En cours. Si la session s'interrompt, reprendre au premier lot non coché. Mission : [PROMPT-2.10.0.md](../prompts/PROMPT-2.10.0.md).

- [x] Lot 1 · Compare utilise le calcul de la liste
- [ ] Lot 2 · Cartes à deux moitiés
- [ ] Lot 3 · Sorts rarement payés plein tarif
- [ ] Lot 4 · Commander sans conseil interdit
- [ ] Lot 5 · Retirer ce qui embrouille
- [ ] Validation, profils, mise en ligne

## Lot 1 · Compare et la liste donnent le même chiffre

- `landsOnlyOdds` (`src/services/payableSpells.ts`) est la seule fonction « terrains seuls ». Le Health Score et Compare l'appellent. La liste passe par le même moteur, et un test vérifie l'égalité à l'écran sur les listes des six profils.
- `pool-v1` et `poolPercent` sont supprimés. Compare s'ouvre sur `joint-lands-v1` ; « Exact » reste un second choix.
- Un ancien fichier `pool-v1` s'ouvre, est recalculé et le signale.
- Le tableau « Castability Comparison » est retiré. Le texte de partage de Compare porte désormais la même estimation.
- Cut Down (Sarah) : 88 % → 65 %. Thoughtseize (Karim) : 96 % → 92 %. Valeurs recoupées avec l'oracle.
- Choix pris seul : les terrains douloureux et les filtres comptent aussi pour `{C}`, dans la liste comme dans Compare. L'ancien Compare le savait pour les terrains douloureux, la liste non.
- Choix pris seul : un écart inférieur à 0,000000001 point est affiché comme nul. L'ordre des cartes créait un faux « +<0,1 ».
