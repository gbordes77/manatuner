import { describe, expect, it } from 'vitest'
import { LAND_SEED } from '../../data/landSeed'
import type { LandMetadata } from '../../types/lands'
import { canSpendOn, LAND_LIMITS, readLand, spendingRule, type LandReading } from '../landReader'
import texts from './fixtures/landTexts.json'

// Rules texts copied from Scryfall on 2026-12-23.
const byName = new Map(texts.map((face) => [face.name, face]))
const read = (name: string) => readLand(byName.get(name)!)
const land = (oracle_text: string, type_line = 'Land') =>
  readLand({ name: 'New Land', type_line, oracle_text })

const colors = (list?: string[]) => [...'WUBRGC'].filter((c) => list?.includes(c)).join('')
const condition = ({ etbBehavior: { type, condition } }: Pick<LandMetadata, 'etbBehavior'>) => [
  type,
  condition && { ...condition, basicTypes: condition.basicTypes?.slice().sort() },
]
const facts = (sheet: LandReading) => ({
  produces: colors(sheet.produces),
  onArrival: colors(sheet.onArrival),
  before: colors(sheet.before),
  amount: sheet.producesAmount ?? 1,
  any: sheet.producesAny,
  creatures: sheet.producesAnyForCreaturesOnly ?? false,
  own: sheet.fromOwnLands ?? false,
  from: sheet.usableFrom ?? 1,
  returnsLand: sheet.returnsLand ?? false,
  entry: condition(sheet),
  restricted: sheet.restricted,
  conditional: sheet.conditional && {
    colors: colors(sheet.conditional.colors),
    types: sheet.conditional.types.slice().sort(),
  },
  fetch: sheet.isFetch && [sheet.fetchTapped ?? false],
  types: (sheet.basicLandTypes ?? []).slice().sort(),
  limits: sheet.limits,
})

describe('local land sheets', () => {
  it('has the rules text of every sheet', () => {
    expect(Object.keys(LAND_SEED).filter((name) => !byName.has(name))).toEqual([])
  })

  it.each(Object.keys(LAND_SEED))('%s says what its card says', (name) => {
    expect(facts(LAND_SEED[name])).toEqual(facts(read(name)))
  })

  it('contains lands only', () => {
    expect(LAND_SEED).not.toHaveProperty('The One Ring')
    for (const name of Object.keys(LAND_SEED)) expect(byName.get(name)!.type_line).toMatch(/Land/)
  })
})

describe('entry conditions', () => {
  const max = (threshold: number) => ({ type: 'control_lands_max', threshold })
  it.each([
    ['Thriving Isle', 'always_tapped', undefined],
    ['Vivid Creek', 'always_tapped', undefined],
    ['Sandstone Needle', 'always_tapped', undefined],
    ['Midgar, City of Mako', 'always_tapped', undefined],
    ['Balamb Garden, SeeD Academy', 'always_tapped', undefined],
    ['Escape Tunnel', 'always_tapped', undefined],
    ['Desert Cenote', 'always_tapped', undefined],
    ['Boseiju, Who Shelters All', 'always_tapped', undefined],
    ['Den of the Bugbear', 'conditional', max(1)],
    ['Multiversal Passage', 'conditional', { type: 'pay_life', amount: 2 }],
    ['Captivating Crossroads', 'conditional', { type: 'turn_min', threshold: 4 }],
    ['Abandoned Air Temple', 'conditional', { type: 'control_basics_min', threshold: 1 }],
    ['Port Town', 'conditional', { type: 'reveal_card', basicTypes: ['Plains', 'Island'] }],
  ])('%s: %s', (name, type, expected) => {
    const { etbBehavior } = read(name)
    expect(etbBehavior.type).toBe(type)
    if (expected) expect(etbBehavior.condition).toMatchObject(expected)
  })

  it.each([
    ['Dedicated Commons', 'Counts as tapped: it needs a planeswalker in play.'],
    ['Abandoned Campground', 'Counts as tapped: it depends on life totals.'],
    ["Auntie's Hovel", 'Counts as tapped: it needs a Goblin card to reveal.'],
  ])('%s counts as tapped and says why', (name, limit) => {
    expect(read(name).etbBehavior.type).toBe('always_tapped')
    expect(read(name).limits).toEqual([limit])
  })

  it('says when it counts on opponents', () => {
    expect(read('Sea of Clouds').etbBehavior.type).toBe('always_untapped')
    expect(read('Sea of Clouds').limits).toEqual([LAND_LIMITS.opponents])
    expect(read('Turbulent Fen').limits).toEqual([LAND_LIMITS.opponentLands])
  })

  it('never reads an unknown entry sentence as untapped', () => {
    for (const text of [
      'This land enters tapped unless the moon is full.\n{T}: Add {W} or {U}.',
      'If it is night, this land enters tapped.\n{T}: Add {W}.',
      'New Land enters the battlefield tapped if you are the monarch.\n{T}: Add {W}.',
    ]) {
      const sheet = land(text)
      expect(sheet.etbBehavior.type, text).toBe('always_tapped')
      expect(sheet.limits, text).toEqual([LAND_LIMITS.entry])
    }
    expect(land('{T}: Add {W}.').limits).toBeUndefined()
  })
})

describe('mana a player can count on', () => {
  it.each([
    ['Multiversal Passage', 'WUBRG', 1],
    ['Exotic Orchard', 'WUBRG', 1],
    ['Path of Ancestry', 'WUBRG', 1],
    ['Tainted Isle', 'UBC', 1],
    ['Sandstone Needle', 'R', 2],
    ['City of Traitors', 'C', 2],
    ['Crystal Vein', 'C', 2],
    ['Azorius Chancery', 'WU', 2],
    ['Aether Hub', 'WUBRGC', 1],
    ['Urborg, Tomb of Yawgmoth', 'B', 1],
    ['Heap Gate', 'C', 1],
    ['Spatial Anomaly', 'C', 1],
    ['Holdout Settlement', 'C', 1],
    ["Urza's Tower", 'C', 1],
    ['Cloudpost', 'C', 1],
    ['Nykthos, Shrine to Nyx', 'C', 1],
    ["Gaea's Cradle", '', 1],
    ['Cabal Coffers', '', 1],
    ['Maze of Ith', '', 1],
  ])('%s makes %s, %i at a time', (name, expected, amount) => {
    expect(colors(read(name).produces)).toBe(expected)
    expect(read(name).producesAmount ?? 1).toBe(amount)
  })

  it('announces what it leaves out', () => {
    expect(read('Heap Gate').limits).toEqual([LAND_LIMITS.paid])
    for (const name of ["Gaea's Cradle", 'Cabal Coffers', "Urza's Tower", 'Holdout Settlement'])
      expect(read(name).limits, name).toContain(LAND_LIMITS.variable)
    expect(read('Exotic Orchard').limits).toEqual([LAND_LIMITS.opponentColor])
    expect(read('Urborg, Tomb of Yawgmoth').limits).toEqual([LAND_LIMITS.others])
  })

  it('counts a land that costs other lands net of them, and not before it can pay', () => {
    expect(read('Lotus Field')).toMatchObject({ usableFrom: 4 })
    expect(read('Lotus Field').producesAmount ?? 1).toBe(1)
    expect(read('Azorius Chancery').usableFrom).toBe(3)
    expect(read('Gateway Plaza').usableFrom).toBe(3)
    expect(read('Temple of the False God')).toMatchObject({ usableFrom: 5 })
  })

  it('counts a second mana only when it is certain', () => {
    const crevice = land(
      'This land enters tapped.\n{T}: Add {R}.\n{T}, Sacrifice this land: Add {B}{G}.'
    )
    expect(colors(crevice.produces)).toBe('BRG')
    expect(crevice.producesAmount ?? 1).toBe(1)
    expect(crevice.limits).toEqual([LAND_LIMITS.second])
    expect(read('Azorius Chancery').returnsLand).toBe(true)
    expect(read('City of Traitors').returnsLand).toBeUndefined()
  })

  it('reads what search lands find', () => {
    expect(read('Perilous Landscape')).toMatchObject({
      isFetch: true,
      fetchTargets: ['Plains', 'Island', 'Mountain'],
      fetchBasicOnly: true,
      fetchTapped: true,
      onArrival: ['C'],
    })
    expect(read('Brokers Hideout')).toMatchObject({
      fetchTargets: ['Plains', 'Island', 'Forest'],
      etbBehavior: { type: 'always_tapped' },
    })
    expect(read('Polluted Delta')).toMatchObject({ fetchBasicOnly: false, fetchTapped: false })
  })
})

describe('mana reserved for some spells', () => {
  it.each([
    ['cast a creature spell', ['Creature']],
    ['cast an instant or sorcery spell', ['Instant', 'Sorcery']],
    ['cast a Dragon creature spell', ['Dragon Creature']],
    ['cast a Dragon spell or an Omen spell', ['Dragon', 'Omen']],
    ['cast a creature spell of the chosen type, and that spell can’t be countered', ['Creature']],
    ['cast legendary spells', ['Legendary']],
    ['cast a multicolored spell', ['Multicolored']],
    [
      'cast colorless Eldrazi spells or activate abilities of colorless Eldrazi',
      ['Colorless Eldrazi'],
    ],
    [
      'cast a Cleric, Rogue, Warrior, or Wizard spell or to activate an ability of a Cleric',
      ['Cleric', 'Rogue', 'Warrior', 'Wizard'],
    ],
    ['cast a Time Lord or Alien spell', ['Time Lord', 'Alien']],
    ['pay Un-costs', []],
    ['cast kicked spells', []],
  ])('%s', (text, expected) => expect(spendingRule(text)).toEqual(expected))

  it('pays for the right spells only', () => {
    const dragon = { typeLine: 'Legendary Creature — Elder Dragon', colors: ['U', 'R'] }
    const bolt = { typeLine: 'Instant', colors: ['R'] }
    expect(canSpendOn(['Dragon Creature'], dragon)).toBe(true)
    expect(canSpendOn(['Dragon Creature'], bolt)).toBe(false)
    expect(canSpendOn(['Instant', 'Sorcery'], bolt)).toBe(true)
    expect(canSpendOn(['Multicolored'], dragon)).toBe(true)
    expect(canSpendOn(['Multicolored'], bolt)).toBe(false)
    expect(canSpendOn(['Colorless Eldrazi'], { typeLine: 'Creature — Eldrazi', colors: [] })).toBe(
      true
    )
    const devoid = { typeLine: 'Creature — Eldrazi', colors: ['G'], devoid: true }
    expect(canSpendOn(['Colorless Eldrazi'], devoid)).toBe(true)
    expect(canSpendOn(['Colorless Eldrazi'], { ...devoid, devoid: undefined })).toBe(false)
    // Analyses saved before 2.11.0 only know that a spell is a creature.
    expect(canSpendOn(['Creature'], { isCreature: true })).toBe(true)
    expect(canSpendOn(['Creature'], {})).toBe(false)
  })
})
