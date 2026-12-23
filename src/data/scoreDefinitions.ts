import { msg } from '../i18n/message'

/** Shared descriptions; the formulas intentionally remain distinct. */
export const SCORE_DEFINITIONS = {
  health: msg(
    'Health Score is the average chance that your lands can pay for a spell on the turn equal to its mana value, counting every copy. Spells with a cost reduction are left out. Lands only, on the play, no mulligan, X=2. Ramp and drawing the spell are excluded.'
  ),
  hands: msg(
    'Hand scores describe simulated opening hands using archetype weights. They are not a keep or mulligan rule.'
  ),
  limitation: msg('None of these numbers is a win probability.'),
} as const
