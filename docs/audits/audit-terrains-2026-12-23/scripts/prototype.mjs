// What would each lot bring? The app's own engine is fed with corrected land sheets, outside the repository.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { readCard, summarize, maskOf } from './reference.mjs'
import { allowed, cost } from './oracle.mjs'
import { loadProject } from './project.mjs'
const [root, data] = process.argv.slice(2)
const J = (f) => JSON.parse(readFileSync(`${data}/${f}`))
const cards = J('lands.json').cards, spells = J('usage/spells2.json')
const byName = new Map(cards.map((c) => [c.name, c]))
const typeOf = new Map(spells.map((c) => [c.name.split(' // ')[0], { type_line: c.type_line, colors: c.colors ?? c.card_faces?.[0].colors ?? [] }]))
const p = await loadProject(root, [...cards, ...spells])
const NEVER = 1000, TB = { Plains: 1, Island: 2, Swamp: 4, Mountain: 8, Forest: 16 }
const typesOf = (s) => s.faces.reduce((m, f) => m | f.types.reduce((n, t) => n | TB[t], 0), 0)

export function windowOf(e, multi) {
  switch (e.kind) {
    case 'untapped': case 'payLife': return [1, NEVER]
    case 'maxOther': return [1, e.n + 1]
    case 'minOther': case 'minBasics': case 'minType': return [e.n + 1, NEVER]
    case 'hasType': return [2, NEVER]
    case 'turnMax': return [1, e.n]
    case 'opponents': return multi ? [1, NEVER] : [NEVER, NEVER]
    case 'opponentLands': return multi ? [4, NEVER] : [NEVER, NEVER]
    case 'reveal': return /Plains|Island|Swamp|Mountain|Forest/.test(e.what) ? [1, 3] : [NEVER, NEVER]
    case 'tappedOnPlayEarly': return [e.n + 1, NEVER]
    default: return [NEVER, NEVER]
  }
}
/** lot 1: sheets only. lot 2: + engine rules for search, bounce, filter and typed conditions. */
export function groups(deck, spell, creature, lot, multi, keep) {
  const all = deck.map((d) => ({ ...d, z: summarize(d.sheet), f: d.sheet.faces[0] }))
  const own = all.reduce((m, d) => m | (d.z.free & 63), 0)
  const out = []
  for (const { sheet, count, z, f } of all) {
    if (keep && !keep.includes(sheet.name)) continue
    const free = f.fetch && !f.fetch.cost.needs.length && f.fetch.cost.mana === 0 ? f.fetch : null
    let mask = z.free, amount = z.freeAmount || 1, [from, to] = windowOf(f.entry, multi), unlock
    for (const [text, m, n] of z.restrictions) if (allowed(text, { spell, creature })) { mask |= m; amount = Math.max(amount, n ?? 1) }
    if (z.depends.some((d) => /land you control could produce/.test(d))) mask |= own
    if (z.depends.some((d) => /opponent controls could produce/.test(d)) && multi) mask |= 31
    if (free) {
      if (!(z.free & 31)) [from, to] = free.tapped ? (free.untapFrom ? [free.untapFrom, NEVER] : [NEVER, NEVER]) : [from, to]
      const bits = free.named.reduce((m, t) => m | TB[t], 0)
      let colors = free.colors
      if (lot >= 1.5) { // colors of the lands this deck can really find
        colors = 0
        for (const d of all) { const t = typesOf(d.sheet); if (free.basicOnly ? d.f.basic && (!bits || t & bits) : t & bits) colors |= d.z.free & 31 }
      }
      mask |= colors
    }
    if (lot >= 2) {
      const typed = z.conditions.find(([t]) => /^you control an? (Plains|Island|Swamp|Mountain|Forest)/.test(t))
      if (typed) unlock = { mask: mask | typed[1], types: [...typed[0].matchAll(/Plains|Island|Swamp|Mountain|Forest/g)].reduce((m, x) => m | TB[x[0]], 0) }
      const filter = f.abilities.find((a) => a.cost.mana === 1 && a.out.how && a.out.amount === 2)
      if (filter) { unlock = { mask: mask | filter.out.mask, types: filter.cost.pips[0] === 63 ? 31 : filter.cost.pips[0] & 31 }; mask = z.free }
    } else {
      const typed = z.conditions.find(([t]) => /^you control an? (Plains|Island|Swamp|Mountain|Forest)/.test(t))
      if (typed && /Verge/.test(sheet.name)) unlock = { mask: mask | typed[1], types: [...typed[0].matchAll(/Plains|Island|Swamp|Mountain|Forest/g)].reduce((m, x) => m | TB[x[0]], 0) }
      const filter = f.abilities.find((a) => a.cost.mana === 1 && a.out.how && a.out.amount === 2)
      if (filter) mask |= filter.out.mask
    }
    // A bounce land gives two mana but costs a land drop: on curve it is worth one land.
    if (/^return a land you control/.test(f.entryCost ?? '')) amount = 1
    if (z.conditions.some(([t]) => /entered this turn or if/.test(t))) mask |= z.conditional
    if (!mask && !unlock) continue // no mana: a blank card
    out.push({ count, mask, amount, untappedFrom: from, untappedTo: to, ...(unlock && { unlock }), basicTypes: typesOf(sheet) })
  }
  return out
}
const ctx = { playDraw: 'PLAY', removalRate: 0, defaultRockSurvival: 1 }
export function fixedOdds(deck, size, manaCost, spell, creature, lot, multi) {
  const c = p.parsePhysicalCost(manaCost)
  const totalLands = deck.reduce((s, d) => s + d.count, 0)
  const g = groups(deck, spell, creature, lot, multi)
  // One-line engine fix, reproduced here: on turn one, a land that enters tapped pays nothing.
  if (c.mv === 1) for (const x of g) if (x.untappedFrom > 1) x.amount = 1
  return p.computeBaseCastabilityAtTurn({ deckSize: size, totalLands, landColorSources: {}, landGroups: g }, c, Math.max(1, c.mv), ctx).p2
}
if (process.argv[1].endsWith('prototype.mjs')) {
  const decks = readdirSync(`${data}/real2`).flatMap((f) => J(`real2/${f}`)).filter((d) => d.rows.length)
  const events = J('usage/mtgo.json')
  const stat = {}
  const worstAfter = []
  for (const d of decks) {
    const deck = d.lands.map(([n, count]) => ({ sheet: readCard(byName.get(n)), count }))
    const size = events.find((e) => e.link === d.link).decks[d.i].main.reduce((s, x) => s + x[1], 0)
    for (const r of d.rows) { const s = typeOf.get(r.name); for (const lot of [1, 1.5, 2]) r['lot' + lot] = Math.round(1000 * fixedOdds(deck, size, r.cost, s, /Creature/.test(s?.type_line?.split(' // ')[0] ?? ''), lot, false)) / 10 - r.truth }
    const w = [...d.rows].sort((a, b) => Math.abs(b.lot2) - Math.abs(a.lot2))[0]; worstAfter.push([d.format, w.name, w.cost, w.site, w.truth, w.lot2.toFixed(1), d.lands.map((l) => l[1] + ' ' + l[0].split(' // ')[0]).join(', ')])
  }
  for (const f of ['standard', 'pioneer', 'modern', 'pauper', 'legacy', 'all']) {
    const ds = decks.filter((d) => f === 'all' || d.format === f)
    const line = ['gap', 'lot1', 'lot1.5', 'lot2'].map((k) => {
      const mean = ds.reduce((s, d) => s + d.rows.reduce((a, r) => a + Math.abs(r[k]) * r.q, 0) / d.rows.reduce((a, r) => a + r.q, 0), 0) / ds.length
      const pct = (t) => Math.round(100 * ds.filter((d) => d.rows.some((r) => Math.abs(r[k]) >= t)).length / ds.length)
      return `${k}: mean ${mean.toFixed(1)} · >=3 ${pct(3)}% · >=5 ${pct(5)}% · >=10 ${pct(10)}%`
    })
    console.log(f, '|', line.join(' | '))
  }
  writeFileSync(`${data}/lots-real.json`, JSON.stringify(decks))
  for (const w of worstAfter.sort((a, b) => Math.abs(b[5]) - Math.abs(a[5])).slice(0, 5)) console.log('  ', w.join(' · '))
}
