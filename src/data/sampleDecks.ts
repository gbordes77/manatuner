import { msg } from '../i18n/message'
/**
 * Sample decks for Analyzer (?sample=key).
 * Example sizes: limited=40, constructed=60, edh=100.
 * The exact example is a synthetic model fixture, not a tournament-legal list.
 * Midrange and aggro come from MTGO results of 2026-12-23 (league 5-0, Challenge top 8).
 * `npm run examples:check` fails when a card leaves the format below. It runs every night.
 */

export const SAMPLE_DECKS: Record<string, { name: string; list: string }> = {
  exact: {
    name: msg('Basic Plains — exact model demonstration'),
    list: '24 Plains\n36 Savannah Lions',
  },
  midrange: {
    name: msg('Selesnya Landfall (Standard)'),
    list: `4 Llanowar Elves
4 Sazh's Chocobo
4 Carnivorous Cultivator
4 Earthbender Ascension
3 Mossborn Hydra
4 Icetill Explorer
3 Mightform Harmonizer
2 Practiced Offense
2 Erode
2 Jadzia Dax, Living Legacy
1 Defend the Rider
1 Sandman, Shifting Scoundrel
4 Temple Garden
4 Elven Passage
4 Fabled Passage
3 Ba Sing Se
10 Forest
1 Plains`,
  },
  aggro: {
    name: msg('Mono-Red Aggro'),
    list: `4 Burnout Bashtronaut
4 Hired Claw
4 Burst Lightning
4 Emberheart Challenger
4 The Naked Time
4 Master of Barbs
4 Captain James T. Kirk
4 Sunspine Lynx
2 Stadium Headliner
2 Torch the Tower
15 Mountain
4 Rockface Village
4 Quark's Bar
1 Soulstone Sanctuary`,
  },
  control: {
    name: msg('Azorius Control'),
    list: `4 Get Lost
4 Spell Pierce
3 Wedding Announcement
3 No More Lies
3 The Wandering Emperor
2 Sunfall
2 Elspeth, Sun's Champion
2 Consult the Star Charts
2 Portent of Calamity
2 Memory Deluge
1 Deduce
4 Meticulous Archive
4 Seachrome Coast
4 Restless Anchorage
4 Plains
4 Island
3 Floodfarm Verge
2 Brushland
2 Starting Town
2 Otawara, Soaring City
1 Eiganjo, Seat of the Empire
1 Otherworldly Gaze
1 Mirrex`,
  },
  // 40-card Selesnya Limited deck — representative draft/sealed shape:
  // 17 lands (≈42 % land ratio, higher than Constructed), 2-color fixing
  // via guild-gates, curve peaking T3-T4, lean removal + tricks.
  limited: {
    name: msg('Selesnya Limited — 40-card Draft'),
    list: `1 Llanowar Elves
1 Elvish Mystic
2 Scavenging Ooze
2 Elvish Visionary
1 Voice of Resurgence
1 Loxodon Smiter
1 Centaur Courser
1 Qasali Pridemage
2 Abzan Battle Priest
2 Dromoka's Command
2 Selesnya Charm
2 Wildsize
1 Path to Exile
1 Banishing Light
1 Collected Company
1 Sundering Growth
1 Oath of Nissa
2 Selesnya Guildgate
8 Plains
7 Forest`,
  },
  // 100-card Atraxa Superfriends / Proliferate — EDH: 38 lands-ish,
  // ramp + fixers, singleton constraint. Commander marked *CMDR*.
  edh: {
    name: msg("Atraxa, Praetors' Voice — Superfriends (Commander)"),
    list: `1 Atraxa, Praetors' Voice *CMDR*
1 Sol Ring
1 Arcane Signet
1 Talisman of Progress
1 Talisman of Hierarchy
1 Talisman of Dominance
1 Chromatic Lantern
1 Cultivate
1 Kodama's Reach
1 Farseek
1 Nature's Lore
1 Three Visits
1 Rhystic Study
1 Mystic Remora
1 Esper Sentinel
1 Guardian Project
1 Beast Whisperer
1 Tezzeret's Gambit
1 Painful Truths
1 Swords to Plowshares
1 Path to Exile
1 Anguished Unmaking
1 Assassin's Trophy
1 Beast Within
1 Counterspell
1 Arcane Denial
1 Cyclonic Rift
1 Toxic Deluge
1 Damnation
1 Wrath of God
1 Supreme Verdict
1 Doubling Season
1 Parallel Lives
1 Hardened Scales
1 The Ozolith
1 Deepglow Skate
1 Evolution Sage
1 Flux Channeler
1 Contagion Engine
1 Vraska, Golgari Queen
1 Teferi, Master of Time
1 Narset, Parter of Veils
1 Elspeth, Sun's Champion
1 Jace, the Mind Sculptor
1 Tamiyo, Field Researcher
1 Nissa, Voice of Zendikar
1 Ajani, the Greathearted
1 Oko, Thief of Crowns
1 Teferi, Time Raveler
1 Oath of Teferi
1 Oath of Kaya
1 Oath of Gideon
1 Oath of Ajani
1 Sage of Hours
1 Spark Double
1 The Great Henge
1 Gideon, Ally of Zendikar
1 Command Tower
1 Exotic Orchard
1 Reflecting Pool
1 Mana Confluence
1 City of Brass
1 Reliquary Tower
1 Bojuka Bog
1 Urborg, Tomb of Yawgmoth
1 Hallowed Fountain
1 Breeding Pool
1 Overgrown Tomb
1 Watery Grave
1 Temple Garden
1 Godless Shrine
1 Fabled Passage
1 Flooded Strand
1 Misty Rainforest
1 Polluted Delta
1 Windswept Heath
1 Marsh Flats
1 Indatha Triome
1 Zagoth Triome
1 Raffine's Tower
1 Glacial Fortress
1 Drowned Catacomb
1 Woodland Cemetery
1 Sunpetal Grove
1 Hinterland Harbor
1 Isolated Chapel
4 Forest
3 Plains
3 Island
4 Swamp`,
  },
}

/** Format in which every card of an example must stay legal. */
export const SAMPLE_DECK_FORMATS: Record<string, 'standard' | 'pioneer' | 'commander'> = {
  midrange: 'standard',
  aggro: 'standard',
  control: 'pioneer',
  edh: 'commander',
}

/** Sum of leading quantities on non-empty decklist lines. */
export function countDeckListCards(list: string): number {
  return list
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .reduce((sum, line) => {
      const m = line.match(/^(\d+)\s*x?\s+/i) || line.match(/^(.+)\s+x(\d+)$/i)
      if (!m) return sum
      if (m[2] && !/^\d/.test(line)) return sum + parseInt(m[2], 10)
      return sum + parseInt(m[1], 10)
    }, 0)
}

/** Expected legal totals per sample key (asserted in unit tests). */
export const SAMPLE_DECK_EXPECTED_TOTALS: Record<string, number> = {
  exact: 60,
  midrange: 60,
  aggro: 60,
  control: 60,
  limited: 40,
  edh: 100,
}
