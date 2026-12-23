// The oracle must match hand values and the app's exact engine wherever both apply.
import { readFileSync } from 'node:fs'
import { readCard } from './reference.mjs'
import { odds, cost } from './oracle.mjs'
import { loadProject } from './project.mjs'
const [root, data] = process.argv.slice(2)
const cards = JSON.parse(readFileSync(`${data}/lands.json`)).cards
const by = new Map(cards.flatMap((c) => [[c.name, c], ...(c.card_faces ? [[c.card_faces[0].name, c]] : [])]))
const p = await loadProject(root, cards)
const deck = (list) => list.map(([n, count]) => ({ sheet: readCard(by.get(n)), count }))
const pct = (x) => (100 * x).toFixed(2)
console.log('Counterspell 20 Island: play', pct(odds(deck([['Island', 20]]), 60, cost('{U}{U}'), 2).p), 'draw', pct(odds(deck([['Island', 20]]), 60, cost('{U}{U}'), 2, { draw: true }).p), '(82.42 / 87.75 expected)')
let worst = 0, n = 0
const cases = [
  [[['Glacial Fortress', 8], ['Plains', 8], ['Island', 8]], ['{W}{U}', '{1}{W}{U}', '{U}{U}{W}']],
  [[['Seachrome Coast', 8], ['Plains', 8], ['Island', 8]], ['{W}{U}', '{2}{W}{U}', '{2}{U}{U}']],
  [[['Deserted Beach', 8], ['Plains', 8], ['Island', 8]], ['{W}{U}', '{1}{W}{U}', '{2}{U}{U}']],
  [[['Prairie Stream', 8], ['Plains', 6], ['Island', 6]], ['{W}{U}', '{1}{W}{U}', '{2}{U}{U}']],
  [[["Raffine's Tower", 6], ['Watery Grave', 0], ['Tundra', 6], ['Island', 8]], ['{W}{U}', '{1}{W}{U}', '{U}{U}{B}']],
  [[['Brightclimb Pathway', 8], ['Plains', 6], ['Swamp', 6]], ['{W}{B}', '{1}{W}{B}', '{B}{B}{W}']],
]
for (const [list, spells] of cases) for (const s of spells) for (const draw of [false, true]) {
  const l = list.filter(([, c]) => c)
  const c = cost(s), mine = odds(deck(l), 60, c, c.mv, { draw }).p
  const metas = l.flatMap(([name, count]) => Array(count).fill(p.landService.getLandSync(name)))
  const r = p.physicalManaProbability({ deckSize: 60, totalLands: metas.length, landColorSources: {}, physicalLands: metas }, p.parsePhysicalCost(s), c.mv, [], draw ? 'DRAW' : 'PLAY', 3_000_000)
  if (r.status !== 'exact') { console.log(l.map((x) => x[0]).join('+'), s, r.reason); continue }
  n++; worst = Math.max(worst, Math.abs(mine - r.p2))
  if (Math.abs(mine - r.p2) > 1e-9) console.log('DIFF', l, s, draw, pct(mine), pct(r.p2))
}
console.log('compared with the exact engine:', n, 'largest gap', worst)
