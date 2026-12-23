import type { DeckCard } from './deckAnalyzer'
import type { ScryfallCard } from '../types/scryfall'
import { msg } from '../i18n/message'

type Entry = Pick<DeckCard, 'name' | 'quantity' | 'isCommander' | 'isSideboard' | 'resolved'>
export type IdentityReport = {
  status: 'Compatible' | 'Incompatible' | 'Unknown'
  allowed?: string[]
  conflicts: string[]
  unknown: string[]
}
const basic = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']
const palette = 'WUBRG'

// Use the full Oracle identity, not just cost or produced_mana. Reminder text
// must not contribute, while both faces and color indicators can contribute.
function identify(entry: Entry, card?: ScryfallCard | null) {
  if (
    !card ||
    entry.resolved === false ||
    !card.type_line ||
    ![
      card.name,
      card.card_faces?.[0]?.name,
      entry.isCommander ? undefined : card.card_faces?.[1]?.name,
    ].some((n) => n?.toLowerCase() === entry.name.toLowerCase()) ||
    !Array.isArray(card.color_identity) ||
    !card.color_identity.every((c) => typeof c === 'string' && /^[WUBRG]$/.test(c))
  )
    return
  if (
    entry.isCommander &&
    (/^(Faceless One|The Prismatic Piper)$/i.test(card.name) ||
      /before the game begins.*choose a colou?r/i.test(card.oracle_text ?? ''))
  )
    return
  // CR 903.5d also restricts basic land types, even with no printed mana symbols.
  const types = card.type_line.split(' // ')[0].split('—')[1]?.trim().split(/\s+/)
  const colors = [...palette].filter(
    (c, i) => card.color_identity.includes(c) || types?.includes(basic[i])
  )
  return { card, colors }
}

function authorizedPair(a: ScryfallCard, b: ScryfallCard) {
  if (a.name === b.name) return false
  const lines = (c: ScryfallCard) => c.oracle_text?.split('\n').map((l) => l.split(' (')[0]) ?? []
  const aLines = lines(a)
  const bLines = lines(b)
  return (
    aLines.some((l) => /^Partner(?:—.+)?$/.test(l) && bLines.includes(l)) ||
    // i18n-ignore: Oracle text of the card
    (aLines.includes('Partner with ' + b.name) && bLines.includes('Partner with ' + a.name)) ||
    (aLines.includes('Choose a Background') && /\bBackground\b/.test(b.type_line)) ||
    (bLines.includes('Choose a Background') && /\bBackground\b/.test(a.type_line))
  )
}

export function checkCommanderIdentity(
  cards: Entry[],
  resolve: (name: string) => ScryfallCard | null | undefined
): IdentityReport {
  const active = cards.filter((c) => !c.isSideboard)
  const commanders = active.filter((c) => c.isCommander)
  const unavailable = (reason: string): IdentityReport => ({
    status: msg('Unknown'),
    unknown: [reason],
    conflicts: [],
  })
  if (!commanders.length || commanders.length > 2 || commanders.some((c) => c.quantity !== 1))
    return unavailable(msg('Mark one commander or a supported pair.'))
  const [a, b] = commanders.map((c) => identify(c, resolve(c.name)))
  if (!a || (commanders.length === 2 && !b))
    return unavailable(msg('Missing commander identity or a pregame color choice.'))
  if (b && !authorizedPair(a.card, b.card))
    return unavailable(msg('Pairing cannot be verified. Check partner text or house rules.'))
  const allowed = [...palette].filter((c) => a.colors.includes(c) || b?.colors.includes(c))
  const conflicts: string[] = []
  const unknown: string[] = []
  for (const entry of active) {
    if (entry.isCommander) continue
    const identity = identify(entry, resolve(entry.name))
    if (!identity) {
      unknown.push(entry.name)
      continue
    }
    const outside = identity.colors.filter((c) => !allowed.includes(c))
    if (outside.length) conflicts.push(entry.name + ' (' + outside.join('') + ')')
  }
  return {
    status: conflicts.length
      ? msg('Incompatible')
      : unknown.length || active.length === commanders.length
        ? msg('Unknown')
        : msg('Compatible'),
    allowed,
    conflicts,
    unknown,
  }
}
