// Small cases whose answer is known by hand.
import { readFileSync } from 'node:fs'
import { readCard } from './reference.mjs'
import { odds, cost } from './oracle.mjs'
import { loadProject } from './project.mjs'
const [root, data] = process.argv.slice(2)
const cards = JSON.parse(readFileSync(`${data}/lands.json`)).cards
const by = new Map(cards.flatMap((c) => [[c.name, c], ...(c.card_faces ? [[c.card_faces[0].name, c]] : [])]))
const p = await loadProject(root, cards)
const C = (n, k) => { let v = 1; for (let i = 1; i <= k; i++) v = (v * (n - i + 1)) / i; return k < 0 || k > n ? 0 : v }
const atLeast1 = (K, n) => 1 - C(60 - K, n) / C(60, n)
const pct = (x) => (100 * x).toFixed(1).padStart(5)
async function row(label, list, spell, hand, ctx = {}) {
  const c = cost(spell), parsed = await p.DeckAnalyzer.parseDeckList(list.map(([n, q]) => `${q} ${n}`).join('\n'))
  const total = list.reduce((s, x) => s + x[1], 0)
  const site = p.landsOnlyOdds([...parsed, { name: 'Filler', quantity: 60 - total, isLand: false, resolved: true, manaCost: '', colors: [], cmc: 0 }])({ manaCost: spell, isCreature: Boolean(ctx.creature) }).probability
  const mine = odds(list.map(([n, count]) => ({ sheet: readCard(by.get(n)), count })).filter((x) => x.sheet.front !== 'spell'), 60, c, c.mv, ctx).p
  console.log(`${label.padEnd(58)} ${spell} T${c.mv}  main ${pct(hand)}  oracle ${pct(mine)}  site ${pct(site)}${Math.abs(mine - hand) > 5e-5 ? '  <-- ORACLE WRONG' : ''}`)
}
await row('24 Azorius Chancery (arrive engagée)', [['Azorius Chancery', 24]], '{W}', 0)
await row('24 Evolving Wilds sans base', [['Evolving Wilds', 24]], '{W}', 0)
await row('12 Evolving Wilds + 12 Plains', [['Evolving Wilds', 12], ['Plains', 12]], '{W}', atLeast1(12, 7))
await row('24 Maze of Ith (aucun mana)', [['Maze of Ith', 24]], '{1}', 0)
await row('24 Mystic Gate (filtre seul)', [['Mystic Gate', 24]], '{W}', 0)
await row('12 Mystic Gate + 12 Plains, bleu au tour 1', [['Mystic Gate', 12], ['Plains', 12]], '{U}', 0)
await row('24 Cabal Coffers', [['Cabal Coffers', 24]], '{B}', 0)
await row('24 Thriving Isle (arrive engagée)', [['Thriving Isle', 24]], '{U}', 0)
await row('24 Multiversal Passage', [['Multiversal Passage', 24]], '{G}', atLeast1(24, 7))
await row('24 Path of Ancestry, tour 1', [['Path of Ancestry', 24]], '{G}', 0)
await row('24 Grand Coliseum, tour 1', [['Grand Coliseum', 24]], '{1}', 0)
await row('24 Treetop Village, tour 1', [['Treetop Village', 24]], '{G}', 0)
await row('24 Haven of the Spirit Dragon, sort bleu', [['Haven of the Spirit Dragon', 24]], '{U}', 0)
await row('24 Ojer Axonil (aucun terrain dans le deck)', [['Ojer Axonil, Deepest Might', 24], ['Island', 0]].filter((x) => x[1]), '{R}', 0).catch((e) => console.log(e.message))
await row('20 Island (repère)', [['Island', 20]], '{U}{U}', 0.8242)
const [ring] = await p.DeckAnalyzer.parseDeckList('4 The One Ring')
console.log('The One Ring ->', { isLand: ring.isLand, producedMana: ring.producedMana, category: ring.landMetadata?.category })
