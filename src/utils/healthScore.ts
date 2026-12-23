import { msg } from '../i18n/message'

/**
 * Version of the Health Score question. Saved scores without it used turn-two color access.
 * v2 (2.10.0) reads two-half cards and leaves out spells with a cost reduction.
 * v3 (2.11.0) reads each land from its rules text. The question is the same, but a saved
 * analysis keeps the sheets of its time, so the two scores cannot be compared.
 * v4 (2.13.2) adds the mandatory mode to the cost of Spree spells.
 */
export const HEALTH_MODEL = 'payable-spells-v4'

/**
 * Editorial bands, set on 2026-12-23 by looking at eleven project lists (65–98)
 * and two deliberately broken manabases (59 and 62). Not based on match results.
 */
export const HEALTH_SCORE_BANDS = msg(
  '80+ Excellent · 70–79 Good · 60–69 Fragile · below 60 Needs work'
)

export function healthScoreBand(percent: number) {
  if (percent >= 80) return { label: msg('Excellent'), severity: 'success' as const }
  if (percent >= 70) return { label: msg('Good'), severity: 'info' as const }
  if (percent >= 60) return { label: msg('Fragile'), severity: 'warning' as const }
  return { label: msg('Needs work'), severity: 'error' as const }
}

/** A saved score is shown and compared only if it answers the current question. */
export function hasCurrentHealth(analysis?: { healthModel?: string } | null): boolean {
  return analysis?.healthModel === HEALTH_MODEL
}

export const OLDER_HEALTH = msg(
  'Older Health Score. Load this deck and analyze it again to get the current one.'
)
