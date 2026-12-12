export const DECK_NAME_MAX_LENGTH = 1000

/** An invalid optional name must not prevent restoring the associated deck. */
export function normalizeDeckName(name: unknown): string {
  return typeof name === 'string' && name.length <= DECK_NAME_MAX_LENGTH ? name : ''
}
