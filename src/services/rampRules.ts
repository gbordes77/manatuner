import { msg } from '../i18n/message'

/**
 * Which abilities of a card really leave extra mana for a later spell.
 *
 * A card counts as ramp only when it nets at least one mana by itself: no other card in play,
 * no land given up, no death, attack or opponent involved. Everything else is listed on screen
 * as "not counted", with one of these reasons. When in doubt, odds stay lower, never higher.
 */
export const RAMP_SKIPPED = {
  net: msg('It gives back no more mana than it costs.'),
  land: msg('It costs you a land.'),
  needs: msg('It needs another card to work.'),
  depends: msg('Its mana depends on what happens in the game.'),
  restricted: msg('Its mana pays for some spells only.'),
  gone: msg('Its mana is gone the turn it arrives.'),
  later: msg('It asks for more mana later.'),
} as const

export type RampSkipped = (typeof RAMP_SKIPPED)[keyof typeof RAMP_SKIPPED]

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 }

/** Mana symbols of an activation cost. {T}, energy and life are not mana. */
function manaPaid(cost: string): number {
  return [...cost.matchAll(/\{([^}]+)\}/g)].reduce((sum, [, symbol]) => {
    if (/^\d+$/.test(symbol)) return sum + Number(symbol)
    return /^(?:[WUBRGCX]|[WUBRG2]\/[WUBRGP])$/.test(symbol) ? sum + 1 : sum
  }, 0)
}

/** Best single activation: "Add {C}{C}" is two, "Add {R} or {G}" is one. */
function manaMade(effect: string): number {
  const clause = effect.match(/\badd\b[^.]*/i)?.[0] ?? ''
  const symbols = [...clause.matchAll(/(?:\{[WUBRGC]\})+/g)].map((run) => run[0].length / 3)
  const word = clause.match(/\b(one|two|three|four|five) mana\b/i)?.[1].toLowerCase()
  return Math.max(1, word ? NUMBER_WORDS[word] : 0, ...symbols)
}

const SEARCH_LAND =
  /search\s+your\s+library\b[^"]*\b(?:land|plains|island|swamp|mountain|forest)s?\b[^"]*\bonto\s+the\s+battlefield/i
const FROM_HAND = /put\s+a\s+land\s+card\s+from\s+your\s+hand\s+onto\s+the\s+battlefield/i
const MAKES_TOKENS = /create[^.]*\b(?:treasure|eldrazi\s+(?:spawn|scion))/i
const GAME_EVENT =
  /\b(?:dies|leaves the battlefield|attacks?|combat damage|dealt damage|opponents?|commit a crime|unless|if this spell was|whenever (?:you|another|a (?!land)))\b/i

function skipReason(ability: string): RampSkipped | undefined {
  if (/\blander token/i.test(ability)) return RAMP_SKIPPED.later
  if (
    /\b(?:equipped|enchanted) creature has\b|\byou control have "/i.test(ability) ||
    /\bwhenever you tap a (?:creature|nonland permanent) for mana\b/i.test(ability)
  )
    return RAMP_SKIPPED.needs

  // Quoted abilities given only after a death, or only for the opponent's turn.
  if (/^[^"]*\b(?:dies|until your next turn)\b[^"]*"[^"]*\badd\b/i.test(ability))
    return RAMP_SKIPPED.depends

  const activationCost = manaPaid(ability.match(/^([^":]*):/)?.[1] ?? '')
  if (activationCost && FROM_HAND.test(ability)) return RAMP_SKIPPED.later

  const tapsForMana = ability.match(/(?:^|")([^":]*):\s*add\b(.*)/i)
  if (tapsForMana) {
    const [, cost, effect] = tapsForMana
    if (/\btap (?:an?|another|two|three|x)\b/i.test(cost)) return RAMP_SKIPPED.needs
    if (/\bsacrifice (?:an?|another|two) land/i.test(cost)) return RAMP_SKIPPED.land
    if (/\bsacrifice (?:an?|another|two)\b(?! food)|\bdiscard\b/i.test(cost))
      return RAMP_SKIPPED.needs
    if (/\bfrom your graveyard\b/i.test(cost)) return RAMP_SKIPPED.depends
    if (/\bactivate only if\b|\bamong\b[^.]*\byou control\b/i.test(effect))
      return RAMP_SKIPPED.needs
    // No counter on arrival, no mana.
    if (/\bfor each (?:\+1\/\+1|charge) counter\b/i.test(effect)) return RAMP_SKIPPED.depends
    if (/\bspend this mana only\b/i.test(effect)) return RAMP_SKIPPED.restricted
    const paid = manaPaid(cost)
    if (paid && paid >= manaMade(`add${effect}`)) return RAMP_SKIPPED.net
    return undefined
  }

  // Mana made on arrival, or by one chapter of a Saga, cannot wait for a later spell.
  if (
    /^(?:[ivx]+(?:, )?)+ — add\b/i.test(ability) ||
    (/\bwhen(?:ever)?\b[^.]*\benters?\b[^.]*,[^.]*\badd\b/i.test(ability) &&
      !/\bland(?: you control)? enters\b/i.test(ability))
  )
    return RAMP_SKIPPED.gone
  if (/\bif it's the (?:second|third) time\b[^.]*\badd\b/i.test(ability))
    return RAMP_SKIPPED.depends

  const search = SEARCH_LAND.test(ability)
  if (!search && !MAKES_TOKENS.test(ability)) return undefined
  // One land given up for two found still leaves one more (Harrow, Springbloom Druid).
  const twoForOne = /\bup to two\b/i.test(ability) && /\bsacrifice a land\b/i.test(ability)
  if (!twoForOne) {
    if (/\bsacrifice (?:an?|any number of|two|x) lands?\b/i.test(ability)) return RAMP_SKIPPED.land
    if (/\bsacrifice (?:an?|another|two)\b/i.test(ability)) return RAMP_SKIPPED.needs
  }
  // Only the sentence that makes the mana matters.
  const makers = ability
    .split(/(?<=\.)\s/)
    .filter((sentence) => MAKES_TOKENS.test(sentence) || /\bsearch your library\b/i.test(sentence))
  if (makers.some((s) => GAME_EVENT.test(s) && !/\benters(?: or attacks)?,/i.test(s)))
    return RAMP_SKIPPED.depends
  if (!search && activationCost) return RAMP_SKIPPED.net
  return undefined
}

/** One ability per line. Each mode of a modal ability is read with its heading. */
function abilities(oracleText: string): string[] {
  const result: string[] = []
  let heading = ''
  // Reminder text describes tokens, not the card.
  for (const line of oracleText.replace(/\s*\([^)]*\)/g, '').split('\n')) {
    if (line.startsWith('•')) result.push(`${heading} ${line}`)
    else {
      heading = line
      result.push(line)
    }
  }
  return result
}

export interface CountableRamp {
  /** The abilities that may count, one per line. */
  text: string
  /** Abilities left out, with the reason. */
  skipped: { ability: string; reason: RampSkipped }[]
  /** Mana to pay after casting, before the land is found (Wayfarer's Bauble). */
  setup: number
}

export function countableRamp(oracleText: string): CountableRamp {
  const additional = oracleText.match(/as an additional cost to cast this spell,[^.]*/i)?.[0] ?? ''
  const given = /\bsacrifice (?:an?|two) land/i.test(additional)
    ? /\bsearch your library for up to two\b/i.test(oracleText)
      ? undefined
      : RAMP_SKIPPED.land
    : /\bsacrifice\b/i.test(additional)
      ? RAMP_SKIPPED.needs
      : undefined
  const kept: string[] = []
  const skipped: CountableRamp['skipped'] = []
  let setup = 0
  for (const ability of abilities(oracleText)) {
    const reason = given ?? skipReason(ability)
    if (reason) skipped.push({ ability, reason })
    else {
      kept.push(ability)
      if (SEARCH_LAND.test(ability))
        setup = Math.max(setup, manaPaid(ability.match(/^([^":]*):/)?.[1] ?? ''))
    }
  }
  return { text: kept.join('\n'), skipped, setup }
}
