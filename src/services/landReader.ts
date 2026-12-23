/**
 * Reads what a land does from its own rules text.
 *
 * Pure: no network, no card names. It counts only mana that a player gets from the land itself.
 * Anything it leaves out or cannot read ends up in `limits`, so that a new cycle is never
 * misread in silence. An entry sentence it does not know means "tapped", never "untapped".
 */
import type { ETBBehavior, LandManaColor, LandMetadata } from '../types/lands'
import { msg, msgf } from '../i18n/message'

export interface LandFace {
  name: string
  type_line?: string
  oracle_text?: string
}

export type LandReading = Pick<
  LandMetadata,
  | 'produces'
  | 'producesAny'
  | 'producesAnyForCreaturesOnly'
  | 'producesAmount'
  | 'restricted'
  | 'conditional'
  | 'onArrival'
  | 'fromOwnLands'
  | 'usableFrom'
  | 'returnsLand'
  | 'before'
  | 'etbBehavior'
  | 'isFetch'
  | 'fetchTargets'
  | 'fetchBasicOnly'
  | 'fetchTapped'
  | 'basicLandTypes'
  | 'limits'
>

export const LAND_LIMITS = {
  entry: msg('Its entry condition was not understood, so it counts as tapped.'),
  paid: msg('Colors that cost mana to make are not counted.'),
  variable: msg('Mana that depends on the rest of the game is not counted.'),
  second: msg('Only one mana is counted: it cannot make two with every color.'),
  others: msg('Its effect on your other lands is not counted.'),
  opponentColor: msg("Assumes that an opponent's land makes the color you need."),
  opponents: msg('Counts as untapped: assumes at least two opponents.'),
  opponentLands: msg('Counts as untapped from turn 4: assumes three opponents.'),
  arrival: msg('Assumes that you play it on the turn you need its colors.'),
  own: msg('Assumes that your other lands already make the color you need.'),
  copy: msg('Counts as a tapped land that makes the colors of your other lands.'),
  search: msg('Searching with it costs mana and is not counted.'),
  mana: msg('Its mana ability was not understood and is not counted.'),
} as const

const ANY: LandManaColor[] = ['W', 'U', 'B', 'R', 'G']
const BASICS: Record<string, LandManaColor> = {
  Plains: 'W',
  Island: 'U',
  Swamp: 'B',
  Mountain: 'R',
  Forest: 'G',
}
const TYPES = Object.keys(BASICS)
const NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
}
const TAPPED: ETBBehavior = { type: 'always_tapped' }
const UNTAPPED: ETBBehavior = { type: 'always_untapped' }
const symbols = (text: string) =>
  [...text.matchAll(/\{([WUBRGC])\}/g)].map((match) => match[1] as LandManaColor)
const typesIn = (text: string) => TYPES.filter((type) => new RegExp(`\\b${type}s?\\b`).test(text))
const unique = <T>(list: T[]) => [...new Set(list)]

/** Rules text without reminders, one ability per entry, the land always called "this land". */
function abilities(face: LandFace): string[] {
  let text = (face.oracle_text ?? '').replace(/\([^)]*\)/g, '')
  for (const name of [face.name, face.name.split(',')[0]]) text = text.split(name).join('this land')
  return text
    .split('\n')
    .map((line) => line.trim().replace(/^This land\b/, 'this land'))
    .filter(Boolean)
}

/** "enters tapped unless ...". */
function condition(text: string): { entry: ETBBehavior; limit?: string } {
  const when = (condition: NonNullable<ETBBehavior['condition']>) => ({
    entry: { type: 'conditional' as const, condition },
  })
  let m: RegExpMatchArray | null
  if ((m = text.match(/^you control (\w+) or fewer other lands$/)) && NUMBERS[m[1]])
    return when({ type: 'control_lands_max', threshold: NUMBERS[m[1]] })
  if ((m = text.match(/^you control (\w+) or more other lands$/)) && NUMBERS[m[1]])
    return when({ type: 'control_lands_min', threshold: NUMBERS[m[1]] })
  if ((m = text.match(/^you control (\w+) or more basic lands$/)) && NUMBERS[m[1]])
    return when({ type: 'control_basics_min', threshold: NUMBERS[m[1]] })
  if (text === 'you control a basic land') return when({ type: 'control_basics_min', threshold: 1 })
  if ((m = text.match(/^you control (\w+) or more other (\w+)$/)) && NUMBERS[m[1]]) {
    const basicTypes = typesIn(m[2])
    if (basicTypes.length)
      return when({ type: 'control_lands_min', threshold: NUMBERS[m[1]], basicTypes })
  }
  if (/^you control an? \w+(?: or an? \w+)?$/.test(text) && typesIn(text).length)
    return when({ type: 'control_basic', basicTypes: typesIn(text) })
  if (/^it's your first, second, or third turn/.test(text))
    return when({ type: 'turn_threshold', threshold: 3 })
  if (/^you have two or more opponents$/.test(text))
    return { entry: UNTAPPED, limit: LAND_LIMITS.opponents }
  if (/^your opponents control eight or more lands$/.test(text))
    return { ...when({ type: 'turn_min', threshold: 4 }), limit: LAND_LIMITS.opponentLands }
  if (/^a player has \d+ or less life$/.test(text))
    return { entry: TAPPED, limit: msg('Counts as tapped: it depends on life totals.') }
  if ((m = text.match(/^you control (an? .+)$/)))
    return { entry: TAPPED, limit: msgf('Counts as tapped: it needs {v} in play.', { v: m[1] }) }
  return { entry: TAPPED, limit: LAND_LIMITS.entry }
}

function readEntry(line: string): { entry: ETBBehavior; limit?: string; copy?: boolean } | null {
  let m: RegExpMatchArray | null
  if ((m = line.match(/you may pay (\d+) life\. If you don't, (?:it|this land) enters tapped/)))
    return { entry: { type: 'conditional', condition: { type: 'pay_life', amount: +m[1] } } }
  m =
    line.match(/you may (?:reveal|behold) an? (.+?)(?: card from your hand)?\. If you don't, /) ??
    line.match(/you may reveal an? (.+?) card from your hand\. This land enters tapped unless/i)
  if (m) {
    const basicTypes = typesIn(m[1])
    return basicTypes.length
      ? {
          entry: {
            type: 'conditional',
            condition: { type: 'reveal_card', cardType: m[1], basicTypes },
          },
        }
      : {
          entry: TAPPED,
          limit: msgf('Counts as tapped: it needs a {v} card to reveal.', { v: m[1] }),
        }
  }
  if ((m = line.match(/^If you control (\w+) or more other lands, this land enters tapped\./i)))
    return {
      entry: {
        type: 'conditional',
        condition: { type: 'control_lands_max', threshold: (NUMBERS[m[1]] ?? 1) - 1 },
      },
    }
  if ((m = line.match(/^During your first (\w+) turns of the game, this land enters tapped/i)))
    return {
      entry: {
        type: 'conditional',
        condition: { type: 'turn_min', threshold: (NUMBERS[m[1]] ?? 3) + 1 },
      },
    }
  if (/^If you were the starting player, this land enters tapped\./i.test(line))
    return { entry: TAPPED }
  if (/^You may have this land enter tapped as a copy of/i.test(line))
    return { entry: TAPPED, limit: LAND_LIMITS.copy, copy: true }
  if (/^You may have this land enter tapped\./i.test(line)) return null
  if ((m = line.match(/this land enters tapped unless (.+?)\./i))) return condition(m[1])
  if (/(?:^|\. )this land enters tapped(?: with [^.]+)?\./i.test(line)) return { entry: TAPPED }
  if (/this land enters?\b[^.]*\btapped|\btapped\b[^.]*this land enters/i.test(line))
    return { entry: TAPPED, limit: LAND_LIMITS.entry }
  return null
}

interface Output {
  colors: LandManaColor[]
  amount: number
  own?: boolean
  limit?: string
}

function readOutput(add: string, typeLine: string): Output | null {
  let m: RegExpMatchArray | null
  if (/^(?:\{[WUBRGC]\})+$/.test(add))
    return { colors: unique(symbols(add)), amount: symbols(add).length }
  if (/^(?:\{[WUBRG]\}){2}, (?:\{[WUBRG]\}){2}, or (?:\{[WUBRG]\}){2}$/.test(add))
    return { colors: unique(symbols(add)), amount: 2 }
  if (/^\{[WUBRGC]\}(?:, \{[WUBRGC]\})*,? (?:or|and\/or) \{[WUBRGC]\}$/.test(add))
    return { colors: unique(symbols(add)), amount: 1 }
  if ((m = add.match(/^\{([WUBRGC])\} or one mana of the chosen color$/)))
    return { colors: unique([...ANY, m[1] as LandManaColor]), amount: 1 }
  if (/^one mana of any color that a land an opponent controls could produce$/.test(add))
    return { colors: ANY, amount: 1, limit: LAND_LIMITS.opponentColor }
  if (/^one mana of any type that a land you control could produce$/.test(add))
    return { colors: [], amount: 1, own: true }
  if (
    /^one mana of (?:any color(?: in your commander's color identity)?|the chosen color|a chosen color|either of the circled colors)$/.test(
      add
    )
  )
    return { colors: ANY, amount: 1 }
  if (
    (m = add.match(
      /^(\w+) mana (?:of any one color|of the chosen color|of different colors|in any combination of colors)$/
    )) &&
    NUMBERS[m[1]]
  )
    return { colors: ANY, amount: NUMBERS[m[1]] }
  // "for each Locus on the battlefield": the land itself is one of them.
  if (
    (m = add.match(/^\{([WUBRGC])\} for each (\w+) on the battlefield$/)) &&
    new RegExp(`\\b${m[2]}\\b`).test(typeLine)
  )
    return { colors: [m[1] as LandManaColor], amount: 1, limit: LAND_LIMITS.variable }
  return null
}

const SPELL_WORDS =
  /^(?:creature|artifact|enchantment|instant|sorcery|planeswalker|legendary|colorless|multicolored)$/
/** "a Dragon creature spell or activate..." -> ["Dragon Creature"]. Empty when not understood. */
export function spendingRule(text: string): string[] {
  const spells = text
    .replace(/,? or (?:to )?activate .*$/, '')
    .replace(/, and that spell .*$/, '')
    .replace(/^cast /, '')
  const alternatives: string[] = []
  for (const part of spells.split(/,? or |, /)) {
    const words = part
      .replace(/^(?:an?|spells?) /, '')
      .replace(/\bspells?\b/, '')
      .replace(/of the chosen type/, 'creature')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
    if (!words.length || !words.every((word) => /^[A-Z]/.test(word) || SPELL_WORDS.test(word)))
      continue
    alternatives.push(unique(words.map((word) => word[0].toUpperCase() + word.slice(1))).join(' '))
  }
  return unique(alternatives)
}

/** Does this land's restricted mana pay for that spell? */
export function canSpendOn(
  only: string[],
  spell: {
    typeLine?: string
    isCreature?: boolean
    devoid?: boolean
    colors?: readonly string[]
  }
): boolean {
  // Analyses saved before 2.11.0 only know whether the spell is a creature.
  const typeLine = spell.typeLine ?? (spell.isCreature ? 'Creature' : '')
  return only.some((rule) =>
    rule.split(' ').every((word) => {
      if (word === 'Colorless')
        return Boolean(spell.devoid) || !spell.colors?.some((color) => color !== 'C')
      if (word === 'Multicolored')
        return !spell.devoid && new Set(spell.colors?.filter((color) => color !== 'C')).size > 1
      return new RegExp(`\\b${word}\\b`).test(typeLine)
    })
  )
}

const FREE_COST =
  /^(?:\{T\}|Pay \d+ life|Pay \{E\}|Sacrifice this land|Exert this land|Remove an? \w+ counter from this land)$/
const MANA_COST = /^(?:\{(?:\d+|X|[WUBRGC](?:\/[WUBRGP])?)\})+$/

export function readLand(face: LandFace): LandReading {
  const typeLine = face.type_line ?? ''
  const basicLandTypes = TYPES.filter((type) => new RegExp(`\\b${type}\\b`).test(typeLine))
  const limits: string[] = []
  const free = new Set<LandManaColor>(basicLandTypes.map((type) => BASICS[type]))
  const outputs: Output[] = free.size ? [{ colors: [...free], amount: 1 }] : []
  let entry: ETBBehavior = UNTAPPED
  let restricted: LandReading['restricted']
  let conditional: LandReading['conditional']
  let onArrival: LandManaColor[] | undefined
  let own = false
  let usableFrom: number | undefined
  let before: LandManaColor[] | undefined
  let sacrificed = 0
  let returnsLand = false
  let fetch: { targets: string[]; basicOnly: boolean; tapped: boolean } | undefined
  let understood = free.size > 0
  const delay = (turn: number) => (usableFrom = Math.max(usableFrom ?? 1, turn))
  const gives = (output: Output) => {
    output.colors.forEach((color) => free.add(color))
    outputs.push(output)
    if (output.own) {
      own = true
      limits.push(LAND_LIMITS.own)
      delay(2) // it needs another land in play
    }
    if (output.limit) limits.push(output.limit)
    understood = true
  }

  for (let line of abilities(face)) {
    const chapter = line.match(/^(I{1,3}|IV|V)(?:, [IV]+)* — .*?gains "(.+)"$/)
    if (chapter) {
      if (chapter[1] !== 'I') continue
      line = chapter[2]
    }

    // Search lands
    const search = line.match(
      /^(?:([^":]+): |When this land enters, sacrifice it\. When you do, )search your library for (.+?), put (?:it|that card) onto the battlefield( tapped)?(.*)$/i
    )
    if (search) {
      const [, cost, what, tapped, then] = search
      const parts = cost?.split(', ') ?? []
      const targets = /^a (?:basic land card|land card with a basic land type)$/.test(what)
        ? TYPES
        : /^an? (?:basic )?[A-Z]/.test(what)
          ? typesIn(what)
          : []
      if (parts.some((part) => MANA_COST.test(part)) || !targets.length) {
        limits.push(LAND_LIMITS.search)
      } else if (parts.every((part) => FREE_COST.test(part))) {
        fetch = {
          targets,
          basicOnly: /\bbasic\b/.test(what) && !/with a/.test(what),
          tapped: !!tapped,
        }
        if (!cost) entry = TAPPED
        const lands = then.match(/if you control (\w+) or more lands, untap that land/i)
        if (lands && NUMBERS[lands[1]])
          entry = {
            type: 'conditional',
            condition: { type: 'control_lands_min', threshold: NUMBERS[lands[1]] - 1 },
          }
        else if (/untap that land/.test(then))
          limits.push(msg('Counts as tapped: untapping what it finds needs another card.'))
        understood = true
      }
      continue
    }

    // Mana abilities
    const split = line.indexOf(': ')
    const cost = split > 0 && !line.slice(0, split).includes('"') ? line.slice(0, split) : ''
    const sentences = cost ? line.slice(split + 2).split(/(?<=\.) /) : []
    const at = sentences.findIndex((sentence) => /^Add /.test(sentence))
    if (at >= 0) {
      const add = sentences[at].replace(/^Add /, '').replace(/\.$/, '')
      const rest = sentences.slice(at + 1).join(' ')
      const output = at === 0 ? readOutput(add, typeLine) : null
      const parts = cost.replace(/^[\w'’ -]+ — /, '').split(', ')
      const gated = parts.length && /—|\|/.test(cost)
      const paid = parts.filter((part) => MANA_COST.test(part))
      const only = rest.match(/Spend this mana only to (.+?)\.(?: |$)/)?.[1]
      const needs = rest.match(/Activate only (?:once and only )?if (.+?)\.(?: |$)/)?.[1]
      const plain = parts.every((part) => FREE_COST.test(part) || MANA_COST.test(part))
      if (!output || gated || !plain) {
        limits.push(LAND_LIMITS.variable)
        understood = true
        continue
      }
      if (paid.length) {
        // A filter land turns one mana into two colored ones: no mana is lost, but it needs one.
        const oneMana = paid.length === 1 && /^\{(?:1|[WUBRG](?:\/[WUBRG])?)\}$/.test(paid[0])
        if (oneMana && output.amount === 2 && output.colors.length === 2 && !only) {
          before = [...free]
          output.colors.forEach((color) => free.add(color))
          outputs.push({ colors: output.colors, amount: 1 })
          delay(2)
        } else if (output.colors.some((color) => !free.has(color))) limits.push(LAND_LIMITS.paid)
        understood = true
        continue
      }
      if (needs) {
        const types = /^you control an? \w+(?: or an? \w+)?$/.test(needs) ? typesIn(needs) : []
        const lands = needs.match(/^you control (\w+) or more lands$/)
        if (types.length)
          conditional = {
            colors: unique([...(conditional?.colors ?? []), ...output.colors]),
            types: unique([...(conditional?.types ?? []), ...types]),
          }
        else if (needs === 'this land entered this turn')
          gives({ ...output, limit: LAND_LIMITS.arrival })
        else if (needs === 'this land entered this turn or if you control a basic land')
          gives(output)
        else if (lands && NUMBERS[lands[1]] && !only) {
          gives({ ...output, amount: 1 })
          delay(NUMBERS[lands[1]])
        } else limits.push(LAND_LIMITS.variable)
        understood = true
        continue
      }
      if (only) {
        const rule = spendingRule(only)
        if (rule.length) restricted = { colors: output.colors, amount: output.amount, only: rule }
        else limits.push(LAND_LIMITS.variable)
        understood = true
        continue
      }
      gives(output)
      if (/\binstead\.?$/.test(rest)) limits.push(LAND_LIMITS.variable)
      continue
    }

    // Costs paid when it enters
    if (
      /^When this land enters, (?:return a land you control|sacrifice it unless you return an untapped)/.test(
        line
      )
    ) {
      delay(3)
      returnsLand = true
    } else if (/^When this land enters, sacrifice it unless you return/.test(line)) delay(2)
    else if (/^When this land enters, sacrifice it unless you (?:pay|tap)/.test(line)) delay(3)
    const sacrifice =
      line.match(/^When this land enters, sacrifice (a|two) lands?/) ??
      line.match(/^If this land would enter, sacrifice (an|two) untapped/)
    if (sacrifice) {
      sacrificed = NUMBERS[sacrifice[1]]
      delay(/^When/.test(line) ? sacrificed + 2 : sacrificed + 1)
    } else if (/^If this land would enter, sacrifice/.test(line)) delay(2)

    if (/^this land is the chosen type/.test(line)) gives({ colors: ANY, amount: 1 })
    const granted = line.match(/^Each land is an? (\w+) in addition to its other land types/)
    if (granted && BASICS[granted[1]]) {
      gives({ colors: [BASICS[granted[1]]], amount: 1, limit: LAND_LIMITS.others })
      basicLandTypes.push(granted[1])
    }
    if (
      /\blands you control have "|\bLands with the chosen name have "|^Other \w+ you control have "/i.test(
        line
      )
    )
      limits.push(LAND_LIMITS.others)
    if (/^When this land enters, add one mana of any color\./.test(line)) onArrival = ANY

    const read = readEntry(line)
    if (read) {
      entry = read.entry
      if (read.limit) limits.push(read.limit)
      if (read.copy) {
        own = true
        outputs.push({ colors: [], amount: 1 })
        understood = true
        delay(2)
      }
    }
  }

  const found = fetch ? fetch.targets.map((type) => BASICS[type]) : []
  const itself = [...free]
  if (fetch) {
    if (itself.length) onArrival = itself
    else if (fetch.tapped && entry.type === 'always_untapped') entry = TAPPED
  }
  // The turn it arrives, it keeps what it always makes.
  if (onArrival && !fetch) onArrival = unique([...itself, ...onArrival])
  const creatures =
    restricted?.colors.length === 5 &&
    restricted.only.length === 1 &&
    restricted.only[0] === 'Creature'
  const produces = unique([...itself, ...found, ...(conditional?.colors ?? [])])
  if (!understood && /\bAdd\b|\badd\b/.test(face.oracle_text ?? '')) limits.push(LAND_LIMITS.mana)
  // Two mana count only when that ability makes every color of the land. Geothermal Crevice makes
  // {R}, or {B}{G} once: a second mana beside its red would be invented.
  const sure = outputs.filter(({ colors }) => itself.every((color) => colors.includes(color)))
  const amount = Math.max(outputs.length || fetch ? 1 : 0, ...sure.map((output) => output.amount))
  if (outputs.some((output) => output.amount > amount)) limits.push(LAND_LIMITS.second)
  const net = Math.max(0, amount - sacrificed)

  return {
    produces,
    producesAny: creatures || ANY.every((color) => produces.includes(color)),
    ...(creatures && { producesAnyForCreaturesOnly: true }),
    ...(net !== 1 && produces.length + (own ? 1 : 0) > 0 && { producesAmount: net }),
    ...(restricted && !creatures && { restricted }),
    ...(conditional && { conditional }),
    ...(onArrival && { onArrival }),
    ...(own && { fromOwnLands: true }),
    ...(returnsLand && { returnsLand }),
    ...(usableFrom && usableFrom > 1 && { usableFrom, ...(before?.length && { before }) }),
    etbBehavior: entry,
    isFetch: !!fetch,
    ...(fetch && {
      fetchTargets: fetch.targets,
      fetchBasicOnly: fetch.basicOnly,
      fetchTapped: fetch.tapped,
    }),
    ...(basicLandTypes.length && { basicLandTypes }),
    ...(limits.length && { limits: unique(limits) }),
  }
}
