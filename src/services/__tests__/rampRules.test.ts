import { describe, expect, it } from 'vitest'
import { MANA_PRODUCER_SEED, UNCOUNTED_RAMP_SEED } from '../../data/manaProducerSeed'
import { netManaPerTurn } from '../../types/manaProducers'
import { analyzeOracleForMana, uncountedRampReason } from '../manaProducerService'
import { RAMP_SKIPPED } from '../rampRules'

// Oracle texts read from Scryfall on 2026-12-23.
const TREASURE = '(It\'s an artifact with "{T}, Sacrifice this token: Add one mana of any color.")'

describe('cards that never leave extra mana by themselves', () => {
  it.each([
    [
      "Giant's Boulder",
      'When this artifact enters, scry 2.\n{1}, {T}: Add one mana of any color.\n{7}, {T}, Sacrifice this artifact: Destroy target permanent.',
      RAMP_SKIPPED.net,
    ],
    [
      'Chromatic Star',
      '{1}, {T}, Sacrifice this artifact: Add one mana of any color.\nWhen this artifact is put into a graveyard from the battlefield, draw a card.',
      RAMP_SKIPPED.net,
    ],
    [
      "Jack-o'-Lantern",
      '{1}, {T}, Sacrifice this artifact: Exile up to one target card from a graveyard. Draw a card.\n{1}, Exile this card from your graveyard: Add one mana of any color.',
      RAMP_SKIPPED.depends,
    ],
    [
      'Barrels of Blasting Jelly',
      '{1}: Add one mana of any color. Activate only once each turn.\n{5}, {T}, Sacrifice this artifact: It deals 5 damage to target creature.',
      RAMP_SKIPPED.net,
    ],
    [
      'Shambling Ghast',
      `When this creature dies, choose one —\n• Target creature an opponent controls gets -1/-1 until end of turn.\n• Create a Treasure token. ${TREASURE}`,
      RAMP_SKIPPED.depends,
    ],
    [
      'Crop Rotation',
      'As an additional cost to cast this spell, sacrifice a land.\nSearch your library for a land card, put that card onto the battlefield, then shuffle.',
      RAMP_SKIPPED.land,
    ],
    [
      'Scapeshift',
      'Sacrifice any number of lands. Search your library for up to that many land cards, put them onto the battlefield tapped, then shuffle.',
      RAMP_SKIPPED.land,
    ],
    [
      'Elvish Reclaimer',
      '{2}, {T}, Sacrifice a land: Search your library for a land card, put it onto the battlefield tapped, then shuffle.',
      RAMP_SKIPPED.land,
    ],
    [
      'Divert Disaster',
      'Counter target spell unless its controller pays {2}. If they do, you create a Lander token. (It\'s an artifact with "{2}, {T}, Sacrifice this token: Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.")',
      RAMP_SKIPPED.later,
    ],
    [
      'Deadly Dispute',
      `As an additional cost to cast this spell, sacrifice an artifact or creature.\nDraw two cards and create a Treasure token. ${TREASURE}`,
      RAMP_SKIPPED.needs,
    ],
    [
      'Springleaf Drum',
      '{T}, Tap an untapped creature you control: Add one mana of any color.',
      RAMP_SKIPPED.needs,
    ],
    [
      'Paradise Mantle',
      'Equipped creature has "{T}: Add one mana of any color."\nEquip {1}',
      RAMP_SKIPPED.needs,
    ],
    [
      'Outcaster Trailblazer',
      'When this creature enters, add one mana of any color.\nWhenever another creature you control with power 4 or greater enters, draw a card.',
      RAMP_SKIPPED.gone,
    ],
    [
      'Old-Growth Troll',
      "Trample\nWhen Old-Growth Troll dies, if it was a creature, return it to the battlefield. It's an Aura enchantment with enchant Forest you control and \"Enchanted Forest has '{T}: Add {G}{G}' and '{1}, {T}, Sacrifice this land: Create a tapped 4/4 green Troll Warrior creature token with trample.'\"",
      RAMP_SKIPPED.depends,
    ],
    [
      'Insidious Fungus',
      '{2}, Sacrifice this creature: Choose one —\n• Destroy target artifact.\n• Destroy target enchantment.\n• Draw a card. Then you may put a land card from your hand onto the battlefield tapped.',
      RAMP_SKIPPED.later,
    ],
    [
      'Kinnan, Bonder Prodigy',
      'Whenever you tap a nonland permanent for mana, add one mana of any type that permanent produced.\n{5}{G}{U}: Look at the top five cards of your library.',
      RAMP_SKIPPED.needs,
    ],
    [
      'Gyre Sage',
      'Evolve (Whenever a creature you control enters, put a +1/+1 counter on this creature.)\n{T}: Add {G} for each +1/+1 counter on this creature.',
      RAMP_SKIPPED.depends,
    ],
    [
      'Flamebraider',
      '{T}: Add two mana in any combination of colors. Spend this mana only to cast Elemental spells or activate abilities of Elemental sources.',
      RAMP_SKIPPED.restricted,
    ],
  ])('%s', (_, oracle, reason) => {
    const result = analyzeOracleForMana(oracle)
    expect(result.type).toBeNull()
    expect(result.skipped).toBe(reason)
  })
})

describe('real ramp stays counted', () => {
  it.each([
    ['Mind Stone', '{T}: Add {C}.\n{1}, {T}, Sacrifice this artifact: Draw a card.', 'ROCK'],
    ['Azorius Signet', '{1}, {T}: Add {W}{U}.', 'ROCK'],
    ['Lotus Petal', '{T}, Sacrifice this artifact: Add one mana of any color.', 'ROCK'],
    [
      'Sakura-Tribe Elder',
      'Sacrifice this creature: Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.',
      'LAND_RAMP',
    ],
    [
      'Primeval Titan',
      'Trample\nWhenever this creature enters or attacks, you may search your library for up to two land cards, put them onto the battlefield tapped, then shuffle.',
      'LAND_RAMP',
    ],
    [
      'Smaug the Magnificent',
      'Flying, haste\nWhenever Smaug attacks, he deals damage equal to the number of Treasures you control to any target.\nAt the beginning of your upkeep, create a Treasure token.',
      'TREASURE',
    ],
    [
      'The Misty Mountains Cold',
      `I, II, III, IV — Create a Treasure token. Then if you control four or more Treasures, sacrifice this Saga. ${TREASURE}`,
      'TREASURE',
    ],
    [
      'Harrow',
      'As an additional cost to cast this spell, sacrifice a land.\nSearch your library for up to two basic land cards, put them onto the battlefield, then shuffle.',
      'LAND_RAMP',
    ],
    [
      'Springbloom Druid',
      'When this creature enters, you may sacrifice a land. If you do, search your library for up to two basic land cards, put them onto the battlefield tapped, then shuffle.',
      'LAND_RAMP',
    ],
    ['Gemhide Sliver', 'All Slivers have "{T}: Add one mana of any color."', 'ROCK'],
    ['Wall of Roots', 'Defender\nPut a -0/-1 counter on this creature: Add {G}.', null],
  ])('%s', (name, oracle, type) => {
    const result = analyzeOracleForMana(oracle)
    // Wall of Roots is known by name: its cost has no pattern of its own.
    if (type === null) expect(MANA_PRODUCER_SEED[name].type).toBe('DORK')
    else expect(result.type).toBe(type)
    expect(result.skipped).toBeUndefined()
  })

  it('charges the activation of a card that pays later', () => {
    const bauble = analyzeOracleForMana(
      '{2}, {T}, Sacrifice this artifact: Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.'
    )
    expect(bauble).toMatchObject({ type: 'LAND_RAMP', setup: 2 })
  })

  it('keeps only the abilities open to every spell', () => {
    expect(
      analyzeOracleForMana(
        '{T}: Add {R}.\n{T}: Add {R}{R}. Spend this mana only to cast instant and sorcery spells.'
      )
    ).toMatchObject({ type: 'ROCK', colorLetters: ['R'], amount: 1, partial: true })
  })
})

describe('known cards', () => {
  it('never counts and rejects the same card', () => {
    for (const name of Object.keys(UNCOUNTED_RAMP_SEED)) {
      expect(MANA_PRODUCER_SEED[name], name).toBeUndefined()
      expect(uncountedRampReason(name)).toBe(UNCOUNTED_RAMP_SEED[name])
    }
  })

  it('counts a ritual after its own cost', () => {
    expect(netManaPerTurn(MANA_PRODUCER_SEED['Dark Ritual'])).toBe(2)
    expect(netManaPerTurn(MANA_PRODUCER_SEED['Pyretic Ritual'])).toBe(1)
    expect(netManaPerTurn(MANA_PRODUCER_SEED['Seething Song'])).toBe(2)
  })
})
