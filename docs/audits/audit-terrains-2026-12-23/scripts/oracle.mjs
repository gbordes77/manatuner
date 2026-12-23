// Independent odds of paying a spell on a turn, playing each land by its printed rules.
// Same question as the app's estimate: on the play, seven cards, no mulligan, the player knows
// what they will draw, only lands make mana. No application code is used here.
const COLORS = [1, 2, 4, 8, 16, 32]
const TYPE_BIT = { Plains: 1, Island: 2, Swamp: 4, Mountain: 8, Forest: 16 }

/** Turns a sheet from reference.mjs into something playable. `ctx.opponents` is 1 or 3. */
export function compile(sheet, ctx = {}) {
  if (!sheet) return null
  const faces = sheet.faces.map((f) => ({
    name: f.name, basic: f.basic, types: f.types.reduce((m, t) => m | TYPE_BIT[t], 0),
    entry: f.entry, entryCost: f.entryCost ?? null, legendary: f.legendary,
    chosen: Boolean(f.choosesColor || f.choosesType || f.isChosenType),
    chosenType: Boolean(f.choosesType),
    abilities: f.abilities.filter((a) => {
      if (a.onEnter) return false
      if (/for each Locus/.test(a.out.depends ?? '')) return true
      if (a.cost.needs?.length || a.out.amount === null) return false
      if (/a (land|Gate) you control could produce/.test(a.out.depends ?? '')) return true
      if (a.restriction && !allowed(a.restriction, ctx)) return false
      if (/an opponent controls could produce/.test(a.out.depends ?? '')) return Boolean(ctx.opponentsHelp)
      if (a.out.depends) return false
      return true
    }).map((a) => ({ pips: a.cost.pips ?? [], out: a.out, when: condition(a.condition) })).filter((a) => a.when),
    fetch: f.fetch && !f.fetch.cost.needs?.length && !/share a land type|two basic|card and an?/.test(f.fetch.what) ? f.fetch : null,
  }))
  return { name: sheet.name, faces }
}

/** Does "Spend this mana only to ..." allow this spell? ctx.spell = { type_line, colors }. */
export function allowed(text, ctx) {
  const type = ctx.spell?.type_line?.split(' // ')[0] ?? (ctx.creature ? 'Creature' : '')
  const colors = ctx.spell?.colors ?? null
  if (!/^cast /.test(text) || !type) return false
  if (/^cast (a )?creature spells?( of the chosen type)?\b/.test(text)) return /Creature/.test(type)
  if (/^cast an instant or sorcery spell/.test(text)) return /Instant|Sorcery/.test(type)
  if (/^cast an? artifact spell|^cast artifact spells/.test(text)) return /Artifact/.test(type)
  if (/^cast (a )?legendary spells?/.test(text)) return /Legendary/.test(type)
  if (/^cast planeswalker spells/.test(text)) return /Planeswalker/.test(type)
  if (/^cast a multicolored spell/.test(text)) return (colors?.length ?? 0) > 1
  if (/colorless Eldrazi spells/.test(text)) return colors?.length === 0 && /Eldrazi/.test(type)
  if (/^cast colorless spells/.test(text)) return colors?.length === 0
  if (/of the chosen type/.test(text)) return /Creature|Kindred/.test(type) // the player picks the right type
  const words = text.replace(/ or (to )?activate.*/, '').match(/\b[A-Z][a-z]+\b/g) ?? []
  return words.some((w) => new RegExp(`\\b${w}\\b`).test(type)) && (!/creature spells?/.test(text) || /Creature/.test(type))
}

/** Conditions that lands alone can meet. Others return null: the ability is left out. */
function condition(text) {
  if (!text) return () => true
  let m
  if ((m = text.match(/^you control an? (Plains|Island|Swamp|Mountain|Forest)(?: or an? (Plains|Island|Swamp|Mountain|Forest))?$/))) {
    const need = TYPE_BIT[m[1]] | (m[2] ? TYPE_BIT[m[2]] : 0)
    return (b) => b.some((p) => p.types & need)
  }
  if (/^~ entered this turn or if you control a basic land$/.test(text)) return (b, me) => me.fresh || b.some((p) => p.basic)
  if (/^~ entered this turn$/.test(text)) return (b, me) => me.fresh
  if ((m = text.match(/^you control (five|seven) or more lands$/))) { const n = m[1] === 'five' ? 5 : 7; return (b) => b.length >= n }
  if (/^you control an Urza's/.test(text)) { const names = [...text.matchAll(/Urza's ([\w-]+)/g)].map((x) => x[1].replace('-', ' ')); return (b) => names.every((n) => b.some((p) => p.name === `Urza's ${n}`)) }
  return null
}

function entersUntapped(entry, board, turn, ctx, hand, kinds) {
  switch (entry.kind) {
    case 'untapped': case 'payLife': return true
    case 'tapped': return false
    case 'maxOther': return board.length <= entry.n
    case 'minOther': return board.length >= entry.n
    case 'minBasics': return board.filter((p) => p.basic).length >= entry.n
    case 'hasType': { const need = entry.types.reduce((m, t) => m | TYPE_BIT[t], 0); return board.some((p) => p.types & need) }
    case 'minType': return board.filter((p) => p.types & TYPE_BIT[entry.type]).length >= entry.n
    case 'turnMax': return turn <= entry.n
    case 'opponents': return (ctx.opponents ?? 1) >= entry.n
    case 'opponentLands': return (ctx.opponents ?? 1) * (turn - 1 + (ctx.draw ? 1 : 0)) >= entry.n
    case 'tappedOnPlay': return Boolean(ctx.draw)
    case 'tappedOnPlayEarly': return Boolean(ctx.draw) || turn > entry.n
    case 'reveal': { // a land card with one of the named types, still in hand
      const need = Object.entries(TYPE_BIT).reduce((m, [t, b]) => (entry.what.includes(t) ? m | b : m), 0)
      return need > 0 && hand.some((n, i) => n > 0 && kinds[i]?.faces.some((f) => f.types & need))
    }
    default: return false // life totals and permanents a goldfish does not have
  }
}

const outputs = new WeakMap()
function alternatives(ability, wanted, pick) {
  // Colors the cost does not ask for are all "other" (0): they only pay generic mana.
  const { mask, amount, how, list } = ability.out
  const bits = COLORS.filter((c) => mask & c)
  const norm = (c) => (c & wanted ? c : 0)
  const uniq = (xs) => [...new Map(xs.map((x) => [x.slice().sort((a, b) => a - b).join(), x])).values()]
  if (how === 'all') return [list.map(norm)]
  const one = [...new Set((ability.out.chosen && pick !== undefined ? COLORS.filter((c) => c === pick || (mask & ~31 & c) || (c & (ability.out.own ?? 0))) : bits).map(norm))]
  if (amount === 1) return one.map((c) => [c])
  if (how !== 'mix') return one.map((c) => Array(amount).fill(c))
  let all = [[]]
  for (let i = 0; i < amount; i++) all = uniq(all.flatMap((x) => one.map((c) => [...x, c])))
  return all
}

/** Can these permanents pay? Each taps once, for one ability, in any order. */
function live(ability, board, me) {
  const d = ability.out.depends ?? ''
  if (/for each Locus/.test(d)) return { ...ability, out: { mask: 32, amount: board.filter((p) => /^(Cloudpost|Glimmerpost|Trenchpost)$/.test(p.name)).length } }
  if (/an opponent controls could produce/.test(d)) return { ...ability, out: { mask: 31, amount: 1 } }
  const own = d.match(/a (land|Gate) you control could produce/)
  if (own) {
    const mask = board.reduce((m, p) => p === me || (own[1] === 'Gate' && !/Gate/.test(p.name)) ? m : p.face.abilities.reduce((n, a) => (a.out.depends ? n : n | (a.out.chosen && p.pick ? p.pick : a.out.mask)), m), 0)
    return mask ? { ...ability, out: { mask, amount: 1 } } : null
  }
  return ability
}

function payable(board, cost, wanted, memo) {
  const id = board.map((p) => p.key + (p.tapped ? 't' : '') + (p.fresh ? 'f' : '') + (p.pick ?? '')).sort().join('|')
  const known = memo.get(id)
  if (known !== undefined) return known
  const sources = board.filter((p) => !p.tapped).map((p) => p.face.abilities.filter((a) => a.when(board, p)).map((a) => live(a, board, p)).filter(Boolean).map((a) => ({ pips: a.pips, alts: alternatives(a, wanted, p.pick) }))).filter((a) => a.length)
  const seen = new Set()
  const covers = (pool, pips, generic) => {
    if (pool.length < pips.length + generic) return false
    const go = (i, left) => i === pips.length || left.some((c, j) => c & pips[i] && go(i + 1, left.filter((_, k) => k !== j)))
    return go(0, pool)
  }
  const search = (left, pool) => {
    if (covers(pool, cost.pips, cost.generic)) return true
    const key = left.join() + '/' + pool.slice().sort((a, b) => a - b).join()
    if (seen.has(key)) return false
    seen.add(key)
    for (const i of left) for (const a of sources[i]) {
      // Pay the activation from the pool, in every distinct way.
      let pools = [pool]
      for (const pip of a.pips) {
        const next = new Map()
        for (const q of pools) q.forEach((c, j) => { if (pip === 63 || c & pip) { const r = q.filter((_, k) => k !== j); next.set(r.slice().sort((x, y) => x - y).join(), r) } })
        pools = [...next.values()]
      }
      for (const q of pools) for (const alt of a.alts) if (search(left.filter((k) => k !== i), [...q, ...alt])) return true
    }
    return false
  }
  const ok = search(sources.map((_, i) => i), [])
  memo.set(id, ok)
  return ok
}

function choose(n, k) { if (k < 0 || k > n) return 0; let v = 1; for (let i = 1; i <= Math.min(k, n - k); i++) v = (v * (n - i + 1)) / i; return v }

/**
 * deck: [{ sheet, count }], size: library size, spell: { pips: [mask], generic }, turn.
 * Exact when the draw histories are few enough, otherwise `samples` seeded draws.
 */
export function odds(deck, size, spell, turn, ctx = {}) {
  const kinds = deck.map((d) => compile(d.sheet, ctx))
  const counts = deck.map((d) => d.count)
  const lands = counts.reduce((a, b) => a + b, 0)
  const pool = [...counts, size - lands]
  const k = kinds.length
  const spellColors = spell.pips.reduce((a, b) => a | b, 0)
  const wanted = kinds.reduce((m, kind) => kind.faces.reduce((n, f) => f.abilities.reduce((q, a) => a.pips.reduce((r, pip) => (pip === 63 ? r : r | pip), q), n), m), spellColors)
  const payMemo = new Map(), memo = new Map()
  const picks = COLORS.filter((c) => c & spellColors & 31)
  const perm = (kind, faceIndex, face, extra) => ({ key: kind + '.' + faceIndex, kind, face, name: face.name, basic: face.basic, types: face.types, ...extra })
  const variants = (kind, faceIndex, face, extra) => face.chosen && picks.length ? picks.map((pick) => ({ ...perm(kind, faceIndex, face, extra), pick, ...(face.chosenType && { types: pick }) })) : [perm(kind, faceIndex, face, extra)]

  /** Every board reachable by cracking (or not) one search land. */
  function crack(board, i, drawn, now) {
    const p = board[i], f = p.face.fetch
    if (!f || p.tapped || f.cost.mana > 0) return []
    const out = []
    for (let t = 0; t < k; t++) for (const [fi, face] of kinds[t].faces.entries()) {
      if (f.basicOnly ? !face.basic : f.named.length && !(face.types & f.named.reduce((m, x) => m | TYPE_BIT[x], 0))) continue
      if (f.basicOnly && f.named.length && !(face.types & f.named.reduce((m, x) => m | TYPE_BIT[x], 0))) continue
      if (counts[t] - drawn[t] - board.filter((q) => q.fetched && q.kind === t).length < 1) continue
      const rest = board.filter((_, j) => j !== i)
      let tapped = f.tapped && !(f.untapFrom && rest.length + 1 >= f.untapFrom)
      if (!f.tapped) tapped = !entersUntapped(face.entry, rest, now, ctx, [], kinds)
      for (const v of variants(t, fi, face, { fetched: true, tapped })) out.push([...rest, v])
    }
    return out
  }

  function win(t, hand, board, draws, drawn) {
    // hand already contains this turn's draw
    const id = t + ':' + hand.join() + ':' + board.map((p) => p.key + (p.pick ?? '') + (p.fetched ? 'x' : '')).sort().join('|') + ':' + draws.slice(t - 1).join()
    const known = memo.get(id)
    if (known !== undefined) return known
    const last = t === turn
    let ok = false
    const next = (h, b) => {
      if (ok) return
      if (last) {
        if (payable(b, spell, wanted, payMemo)) { ok = true; return }
        for (let i = 0; i < b.length && !ok; i++) for (const c of crack(b, i, drawn, t)) { next(h, c); if (ok) return }
        return
      }
      // Later turns untap everything. Search lands may be used now or kept.
      const boards = [b]
      for (let q = 0; q < boards.length; q++) for (let i = 0; i < boards[q].length; i++) if (boards[q][i].face.fetch && boards.length < 60) boards.push(...crack(boards[q].map((p) => ({ ...p, tapped: false })), i, drawn, t))
      const h2 = h.slice(); const d = draws[t - 1]; if (d < k) h2[d]++
      for (const q of boards) { if (win(t + 1, h2, q.map(({ fresh, tapped, ...p }) => p), draws, drawn)) { ok = true; return } }
    }
    next(hand, board)
    for (let i = 0; i < k && !ok; i++) {
      if (!hand[i]) continue
      const h = hand.slice(); h[i]--
      for (const [fi, face] of kinds[i].faces.entries()) {
        const up = entersUntapped(face.entry, board, t, ctx, h, kinds)
        for (const v of variants(i, fi, face, { fresh: true, tapped: !up })) {
          let results = [[h, [...board, v]]]
          const c = face.entryCost
          if (face.fetch?.cost.onEnter) results = crack([...board, { ...v, tapped: false }], board.length, drawn, t).map((b) => [h, b])
          else if (c) {
            // What leaves can be tapped for mana first, unless the card asks for an untapped land.
            const typed = c.match(/\b(Plains|Island|Swamp|Mountain|Forest)\b/), untappedOnly = /untapped/.test(c)
            const able = board.map((p, j) => ({ p, j })).filter(({ p }) => (!typed || p.types & TYPE_BIT[typed[1]]) && !(untappedOnly && p.tapped))
            if (/^return/.test(c)) {
              if (last && !untappedOnly) results = able.length ? [[h, [...board, v]]] : []
              else results = able.map(({ p, j }) => { const g = h.slice(); g[p.kind]++; return [g, [...board.filter((_, q) => q !== j), v]] })
              if (/^return a land you control/.test(c)) { const g = h.slice(); g[i]++; results.push([g, board]) }
            } else if (/^sacrifice (a|an)\b/.test(c)) results = last && !untappedOnly ? (able.length ? [[h, [...board, v]]] : []) : able.map(({ j }) => [h, [...board.filter((_, q) => q !== j), v]])
            else if (/^sacrifice two/.test(c)) results = last && !untappedOnly ? (board.length > 1 ? [[h, [...board, v]]] : []) : able.flatMap(({ j: a }, x) => able.slice(x + 1).map(({ j: b }) => [h, [...board.filter((_, q) => q !== a && q !== b), v]]))
            else if (/^pay \{1\}|^tap an untapped/.test(c)) results = board.length ? [[h, last ? [...board.slice(1), v] : [...board, v]]] : []
          }
          for (const [hh, bb] of results) { next(hh, bb); if (ok) break }
          if (ok) break
        }
        if (ok) break
      }
    }
    if (memo.size < 3e6) memo.set(id, ok)
    return ok
  }

  const seen = 7 + turn - 1 + (ctx.draw ? 1 : 0)
  const open = ctx.draw ? 8 : 7
  const size1 = k + 1
  let histories = 1
  for (let i = 1; i <= size1 - 1; i++) histories = (histories * (7 + i)) / i
  histories *= size1 ** (seen - 7)
  const evaluate = (opening, draws) => {
    const drawn = opening.slice(0, k); for (const d of draws) if (d < k) drawn[d]++
    const lands = drawn.reduce((a, b) => a + b, 0)
    if (!lands) return false
    return win(1, opening.slice(0, k), [], draws, drawn)
  }
  if (histories <= (ctx.exactLimit ?? 250000)) {
    let total = 0
    const base = choose(size, 7)
    const deal = (i, left, picks2, weight) => {
      if (i === size1 - 1) {
        if (left > pool[i]) return
        const o = [...picks2, left]
        const draw = (seq, rem, n, w) => {
          if (seq.length === seen - 7) { let op = o, ds = seq; if (ctx.draw) { op = o.slice(); op[seq[0]]++; ds = seq.slice(1) } if (evaluate(op, ds)) total += w; return }
          for (let d = 0; d < size1; d++) if (rem[d] > 0) { const r = rem.slice(); r[d]--; draw([...seq, d], r, n - 1, (w * rem[d]) / n) }
        }
        draw([], pool.map((n, j) => n - o[j]), size - 7, (weight * choose(pool[i], left)) / base)
        return
      }
      for (let n = 0; n <= Math.min(left, pool[i]); n++) deal(i + 1, left - n, [...picks2, n], weight * choose(pool[i], n))
    }
    deal(0, 7, [], 1)
    return { p: total, exact: true, histories }
  }
  // Seeded sampling (mulberry32)
  const samples = ctx.samples ?? 120000
  let a = 0x9e3779b9
  const rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const cards = pool.flatMap((n, i) => Array(n).fill(i))
  let hits = 0
  for (let s = 0; s < samples; s++) {
    for (let i = 0; i < seen; i++) { const j = i + Math.floor(rnd() * (size - i)); const x = cards[i]; cards[i] = cards[j]; cards[j] = x }
    const o = Array(size1).fill(0); for (let i = 0; i < open; i++) o[cards[i]]++
    if (evaluate(o, cards.slice(open, seen))) hits++
  }
  const p = hits / samples
  return { p, exact: false, samples, margin: 1.96 * Math.sqrt((p * (1 - p)) / samples) }
}

export const cost = (text) => {
  const spell = { pips: [], generic: 0 }
  for (const [, x] of text.matchAll(/\{([^}]+)\}/g)) if (/^\d+$/.test(x)) spell.generic += +x; else spell.pips.push([...x].reduce((m, c) => m | ({ W: 1, U: 2, B: 4, R: 8, G: 16, C: 32 }[c] ?? 0), 0))
  spell.mv = spell.generic + spell.pips.length
  return spell
}
