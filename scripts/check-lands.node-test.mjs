import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkLands, landFace, loadReader, suspicions } from './check-lands.mjs'

const land = (name, oracle_text, type_line = 'Land') => ({ name, type_line, oracle_text })

test('tells well read lands, announced limits and doubtful sheets apart', async () => {
  const { readLand } = await loadReader()
  const [plain, planeswalker, unheard] = checkLands(
    [
      land('Tundra', '({T}: Add {W} or {U}.)', 'Land — Plains Island'),
      land(
        'Dedicated Commons',
        'This land enters tapped unless you control a planeswalker.\n{T}: Add {R} or {W}.'
      ),
      land('New Land', 'This land enters tapped unless the moon is full.\n{T}: Add {W}.'),
    ],
    readLand
  )
  assert.deepEqual([plain.limits, plain.suspicions], [[], []])
  assert.match(planeswalker.limits[0], /planeswalker/)
  assert.match(unheard.limits[0], /not understood/)
})

test('a second look catches a sheet that is too generous', () => {
  const card = land('Slow Land', 'This land enters tapped.\n{T}: Add {W}.')
  const sheet = { produces: ['W'], etbBehavior: { type: 'always_untapped' } }
  assert.deepEqual(suspicions(card, sheet), ['mentions "enters tapped" but counts as untapped'])
  const reserved = land('Lair', '{T}: Add {R}. Spend this mana only to cast a Dragon spell.')
  assert.equal(suspicions(reserved, sheet).length, 1)
})

test('only the front face, or a modal back face, makes a land', () => {
  const back = land('Temple of Power', '{T}: Add {R}.')
  const front = { name: 'Ojer Axonil', type_line: 'Legendary Creature — God' }
  assert.equal(landFace({ layout: 'transform', card_faces: [front, back] }), null)
  assert.equal(landFace({ layout: 'modal_dfc', card_faces: [front, back] }), back)
})
