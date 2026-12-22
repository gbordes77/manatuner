/** Shared descriptions; the formulas intentionally remain distinct. */
export const SCORE_DEFINITIONS = {
  health:
    'Health Score is the average chance that your lands can pay for a spell on the turn equal to its mana value, counting every copy. Lands only, on the play, no mulligan, X=2. Ramp and drawing the spell are excluded.',
  blueprint:
    'Blueprint Stability combines Health (40%), land-ratio balance around 40% lands (20%), access to each color by turn two (25%) and turn four (15%).',
  mulligan:
    'Hand scores describe simulated opening hands using archetype weights. They are not a keep or mulligan rule.',
  limitation: 'None of these numbers is a win probability.',
} as const
