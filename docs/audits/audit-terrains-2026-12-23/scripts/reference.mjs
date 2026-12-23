// Independent reading of every land card, from its printed rules text only.
// It never imports the application, and it refuses to guess: a mana, entry or search sentence
// that no rule explains is reported in `unread`.
const BIT = { W: 1, U: 2, B: 4, R: 8, G: 16, C: 32 }
const ANY = 31
const TYPE = { Plains: 'W', Island: 'U', Swamp: 'B', Mountain: 'R', Forest: 'G' }
const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, ten: 10 }
export const maskOf = (s) => [...s].reduce((m, c) => m | (BIT[c] ?? 0), 0)
export const letters = (m) => [...'WUBRGC'].filter((c) => m & BIT[c]).join('')

const isLandType = (line) => /\bLand\b/.test((line ?? '').split('—')[0])

/** Entry sentences. Returns { kind, ... } or null. */
function readEntry(s) {
  let m
  if (/^~ enters tapped\.?$/.test(s) || /^This enters tapped\.?$/.test(s)) return { kind: 'tapped' }
  if (/^~ enters tapped with \w+ \w+ counters? on it\.?$/.test(s)) return { kind: 'tapped' }
  if ((m = s.match(/^As ~ enters, (?:choose a basic land type\. Then )?you may pay (\d) life\. If you don't, it enters tapped\.$/)))
    return { kind: 'payLife', n: +m[1] }
  if ((m = s.match(/^As ~ enters, you may (reveal|behold) (.+?)(?: card from your hand)?\. If you don't, ~ enters tapped\.$/)))
    return { kind: 'reveal', what: m[2].replace(/^an? /, '') }
  if ((m = s.match(/^As ~ enters, you may reveal an? (\w+) card from your hand\. ~ enters tapped unless you revealed/)))
    return { kind: 'reveal', what: m[1] }
  if (/^If you were the starting player, ~ enters tapped\.$/.test(s)) return { kind: 'tappedOnPlay' }
  if (/^During your first three turns of the game, ~ enters tapped if you were the starting player\.$/.test(s))
    return { kind: 'tappedOnPlayEarly', n: 3 }
  if ((m = s.match(/^If you control (\w+) or more other lands, ~ enters tapped\.$/)))
    return { kind: 'maxOther', n: NUM[m[1]] - 1 }
  if ((m = s.match(/^~ enters tapped unless (.+)\.$/))) {
    const c = m[1]
    let k
    if ((k = c.match(/^you control (\w+) or fewer other lands$/))) return { kind: 'maxOther', n: NUM[k[1]] }
    if ((k = c.match(/^you control (\w+) or more other lands$/))) return { kind: 'minOther', n: NUM[k[1]] }
    if ((k = c.match(/^you control (\w+) or more basic lands$/))) return { kind: 'minBasics', n: NUM[k[1]] }
    if (/^you control a basic land$/.test(c)) return { kind: 'minBasics', n: 1 }
    if ((k = c.match(/^you control (\w+) or more other (Plains|Islands|Swamps|Mountains|Forests)$/)))
      return { kind: 'minType', n: NUM[k[1]], type: k[2] === 'Plains' ? 'Plains' : k[2].slice(0, -1) }
    if ((k = c.match(/^you control an? (Plains|Island|Swamp|Mountain|Forest)(?: or an? (Plains|Island|Swamp|Mountain|Forest))?$/)))
      return { kind: 'hasType', types: [k[1], k[2]].filter(Boolean) }
    if (/^you have two or more opponents$/.test(c)) return { kind: 'opponents', n: 2 }
    if ((k = c.match(/^your opponents control (\w+) or more lands$/))) return { kind: 'opponentLands', n: NUM[k[1]] }
    if ((k = c.match(/^a player has (\d+) or less life$/))) return { kind: 'lifeTotal', n: +k[1] }
    if (/first, second, or third turn/.test(c)) return { kind: 'turnMax', n: 3 }
    if ((k = c.match(/^you control an? (.+)$/))) return { kind: 'needsPermanent', what: k[1] }
  }
  return null
}

/** Splits an activation cost. `free` is true when a goldfishing player can always pay it once. */
function readCost(text) {
  const cost = { mana: 0, pips: [], tap: false, life: 0, once: false, needs: [] }
  for (const raw of text.split(/, (?=\{|[A-Z])/)) {
    const part = raw.trim()
    let m
    if (part === '{T}') cost.tap = true
    else if (/^(\{[^}]+\})+$/.test(part))
      for (const [, x] of part.matchAll(/\{([^}]+)\}/g)) {
        if (x === 'T') cost.tap = true
        else if (x === 'E') cost.energy = true
        else { cost.mana += /^\d+$/.test(x) ? +x : 1; if (/^\d+$/.test(x)) for (let i = 0; i < +x; i++) cost.pips.push(63); else cost.pips.push(maskOf(x)) }
      }
    else if ((m = part.match(/^Pay (\d+) life$/))) cost.life = +m[1]
    else if (/^Pay \{E\}$/.test(part)) cost.once = true
    else if (/^Sacrifice (~|this land)$/i.test(part)) cost.once = true
    else if (/^Remove (a|an) (charge|mining|depletion) counter from ~$/.test(part)) cost.once = true
    else if (/^Exert ~$/.test(part)) cost.once = true
    else cost.needs.push(part)
  }
  return cost
}

/** What "Add ..." gives: mask, amount, and how the player picks. */
function readAdd(add) {
  let m
  const sym = '\\{[WUBRGC]\\}'
  if ((m = add.match(new RegExp(`^((?:${sym})+)$`)))) {
    const l = [...m[1].matchAll(/\{(\w)\}/g)].map((x) => x[1])
    return { mask: maskOf(l.join('')), amount: l.length, how: 'all', list: l.map((c) => BIT[c]) }
  }
  if (new RegExp(`^${sym}(?:, ${sym})*,? (?:or|and/or) ${sym}$`).test(add))
    return { mask: maskOf(add.replace(/[^WUBRGC]/g, '')), amount: 1 }
  if (/^(\{[WUBRG]\}){2}, (\{[WUBRG]\}){2}, or (\{[WUBRG]\}){2}$/.test(add))
    return { mask: maskOf(add.replace(/[^WUBRG]/g, '')), amount: 2, how: 'mix' }
  if ((m = add.match(/^six (\{[WUBRG]\})$/))) return { mask: maskOf(m[1]), amount: 6 }
  if (/^one mana of any color$/.test(add)) return { mask: ANY, amount: 1 }
  if (/^one and one-half mana of any one color$/.test(add)) return { mask: ANY, amount: 1 }
  if (/^one mana of either of the circled colors$/.test(add)) return { mask: ANY, amount: 1, fixed: 2 }
  if (/^one mana of (the|a) chosen color$/.test(add)) return { mask: ANY, amount: 1, chosen: true }
  if ((m = add.match(/^(\{[WUBRGC]\}) or one mana of the chosen color$/))) return { mask: ANY | maskOf(m[1]), amount: 1, chosen: true }
  if ((m = add.match(/^(two|three|four|five) mana of (any one color|the chosen color|different colors)$/)))
    return { mask: ANY, amount: NUM[m[1]] }
  if ((m = add.match(/^(two|four|five) mana in any combination of colors$/))) return { mask: ANY, amount: NUM[m[1]], how: 'mix' }
  if (/^one mana of any color in your commander's color identity$/.test(add)) return { mask: ANY, amount: 1, commander: true }
  if ((m = add.match(/^one mana of any (?:color|type) (?:that|among|chosen|of|from) .+$/)) || /^one mana of any of the exiled cards' colors$/.test(add) || /^one mana of that color/.test(add) || /^one mana of each of its colors$/.test(add))
    return { mask: ANY, amount: 1, depends: add.replace(/^one mana of any (color|type) /, '') }
  if (/ for each |^X mana|^an amount of mana|^\{∞\}$/.test(add))
    return { mask: /\{[WUBRGC]\}/.test(add) ? maskOf(add.replace(/[^WUBRGC{}]/g, '').match(/\{[WUBRGC]\}/g).join('')) : ANY, amount: null, depends: add }
  return null
}

export function readFace(face) {
  const out = { name: face.name, entry: { kind: 'untapped' }, types: [], abilities: [], fetch: null, notes: [], unread: [] }
  const typeLine = face.type_line ?? ''
  for (const t of Object.keys(TYPE)) if (new RegExp(`\\b${t}\\b`).test(typeLine)) out.types.push(t)
  for (const t of out.types) out.abilities.push({ src: 'type', cost: readCost('{T}'), out: { mask: BIT[TYPE[t]], amount: 1 } })
  out.legendary = /Legendary/.test(typeLine)
  out.basic = /Basic/.test(typeLine)
  let text = (face.oracle_text ?? '').replace(/\([^)]*\)/g, '')
  text = text.split(face.name).join('~')
  const short = face.name.split(',')[0]
  if (short.length > 3) text = text.split(new RegExp(`\\b${short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)).join('~')
  text = text.replace(/\bthis land\b/g, '~').replace(/\bThis land\b/g, '~')
  for (let line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const granted = line.match(/^(I|II|III)(?:, \w+)* — ~? ?(?:This Saga gains|~ gains) "(.+)"$/)
    if (granted) { if (granted[1] !== 'I') { continue } line = granted[2] }
    const threshold = line.match(/^(12\+ \| |Max speed — )/)
    if (threshold) line = line.slice(threshold[0].length)
    const word = line.match(/^(?:[A-Z][\w'’ -]+) — (?=\{)/)
    const ability = word?.[0].replace(' — ', '')
    if (word) line = line.slice(word[0].length)
    // Mana abilities
    let m = line.match(/^([^:"]+): (?:Choose [^.]+\. )?(?:You may [^.]+\. )?Add (.+)$/)
    if (m) {
      const cost = readCost(m[1])
      const parts = m[2].split(/\. (?=[A-Z~])/).map((s) => s.replace(/\.$/, ''))
      let first = parts.shift()
      const extra = []
      const unless = first.match(/^(.+?) (unless any player pays .+)$/)
      if (unless) { first = unless[1]; extra.push(unless[2]) }
      const got = readAdd(first)
      if (!got) { out.unread.push(line); continue }
      const a = { src: line, cost, out: got }
      if (threshold) a.condition = threshold[1].trim()
      if (ability === 'Metalcraft' || ability === 'Fathomless descent' || ability === 'Federation') a.condition ??= ability
      if (extra.length) a.condition = extra[0]
      let alt
      for (const p of parts) {
        if (/^Spend this mana only/.test(p)) a.restriction = p.replace(/^Spend this mana only (to )?/, '')
        else if (/^Activate only (if|once and only if) /.test(p)) a.condition = p.replace(/^Activate only (once and only )?if /, '')
        else if ((alt = p.match(/^If (.+?), (?:instead )?add (.+?)(?: instead)?$/))) {
          const g2 = readAdd(alt[2]); if (!g2) out.unread.push(p); else out.abilities.push({ src: p, cost, out: g2, condition: alt[1], instead: true })
        } else if (/deals? \d damage|gains? 1 life|doesn't untap|depletion counter|hatchling counter|time counter|return ~|control of ~|When you|When that mana|If (you spend )?(any of )?(this|that) mana|You may choose new targets|You gain X life|Then exile|Activate only as an instant|copy that/.test(p)) out.notes.push(p)
        else out.unread.push(p)
      }
      out.abilities.push(a)
      continue
    }
    // Searches that put a land onto the battlefield
    m = line.match(/^(?:([^:"]+): |When ~ enters, sacrifice it\. When you do, )[Ss]earch your library for (.+?), put (?:it|them|that card) onto the battlefield( tapped)?(.*)$/)
    if (m) {
      const what = m[2]
      const basicOnly = /\bbasic\b/.test(what)
      const named = Object.keys(TYPE).filter((t) => new RegExp(`\\b${t}\\b`).test(what))
      const colors = named.length ? maskOf(named.map((t) => TYPE[t]).join('')) : ANY
      const cost = m[1] ? readCost(m[1]) : { mana: 0, tap: false, life: 0, once: true, needs: [], onEnter: true }
      const f = { what, basicOnly, colors, named, tapped: Boolean(m[3]), cost }
      const later = m[4] ?? ''
      let u
      if ((u = later.match(/if you control (\w+) or more lands, untap that land/))) f.untapFrom = NUM[u[1]]
      if (/behold an? \w+\. If you do, untap that land/.test(later)) f.untapIf = 'behold'
      out.fetch ??= f
      continue
    }
    // Entry, one or two sentences long
    const flat = line
    const candidates = [flat, ...flat.split(/(?<=\.) (?=[A-Z~])/)]
    let hit = null
    for (const c of candidates) if ((hit = readEntry(c))) break
    if (hit) { if (out.entry.kind !== 'untapped') out.unread.push('second entry: ' + line); out.entry = hit; if (/choose (a|up to two) colors?/.test(line)) out.choosesColor = true; if (/choose a basic land type/.test(line)) out.choosesType = true; continue }
    if ((m = line.match(/^When ~ enters, (?:sacrifice it unless you (.+)|(return a ~? ?land you control .+)|(sacrifice (?:a|two) lands?)|(return .+))\.?/i))) { out.entryCost = (m[1] ?? m[2] ?? m[3] ?? m[4]).replace(/\.$/, ''); continue }
    if ((m = line.match(/^If ~ would enter, (sacrifice .+?) instead\./))) { out.entryCost = m[1]; continue }
    if (/^You may have ~ enter tapped as a copy/.test(line)) { out.copy = true; out.entry = { kind: 'tapped' }; out.abilities.push({ src: line, cost: readCost('{T}'), out: { mask: ANY, amount: 1, depends: 'that a land you control could produce' } }); continue }
    if (/^You may have ~ enter tapped\./.test(line)) { out.notes.push(line); continue }
    if (/^As ~ enters, choose (a|up to two) colors?/.test(line)) { out.choosesColor = true; continue }
    if (/^As ~ enters, choose a basic land type\.$/.test(line)) { out.choosesType = true; continue }
    if (/^When ~ enters, add one mana of any color\.$/.test(line)) { out.abilities.push({ src: line, cost: { mana: 0, once: true, needs: [], life: 0 }, out: { mask: ANY, amount: 1 }, onEnter: true }); continue }
    if (/^When ~ enters, scry 1\. If you weren't the starting player, you may untap ~ instead\.$/.test(line)) { out.entry = { kind: 'tappedOnPlay' }; continue }
    if (/^Each land is a (\w+) in addition/.test(line)) { out.makesType = line.match(/is an? (\w+)/)[1]; if (!out.types.includes(out.makesType) && TYPE[out.makesType]) out.abilities.push({ src: line, cost: readCost('{T}'), out: { mask: BIT[TYPE[out.makesType]], amount: 1 } }); continue }
    if (/^~ is the chosen type/.test(line)) { out.isChosenType = true; out.abilities.push({ src: line, cost: readCost('{T}'), out: { mask: ANY, amount: 1, chosen: true } }); continue }
    if (/\bhave "\{T\}/.test(line)) { out.gives = line; if (/The World Tree|six or more lands/.test(line)) {} continue }
    // Anything left that speaks about this land's own entry or mana must be explained.
    if (/\{T\}[^:]*: Add|~ enters tapped|enters? tapped/i.test(line) && !/token|creature|Powerstone|Vibranium|onto the battlefield/i.test(line)) out.unread.push(line)
    if (/search your library for .*land/i.test(line) && /battlefield/.test(line)) out.search = line
  }
  if (face.name && /Sokenzan|Eiganjo|Otawara|Boseiju, Who Endures|Takenuma/.test(face.name)) out.channel = true
  return out
}

/** One sheet per card. `front` tells whether the card you put in the deck is a land or a spell. */
export function readCard(card) {
  const faces = card.card_faces ?? [card]
  // Only a modal card lets you play its back face. A land that transforms starts as its front.
  const lands = faces.filter((f, i) => isLandType(f.type_line) && (i === 0 || card.layout === 'modal_dfc' || !isLandType(faces[0].type_line))).map(readFace)
  const front = isLandType(faces[0].type_line) ? 'land' : card.layout === 'modal_dfc' ? 'modal' : 'spell'
  return { name: card.name, layout: card.layout, front, faces: lands, cost: faces[0].mana_cost ?? card.mana_cost ?? '', frontType: faces[0].type_line }
}

/** Mana a goldfishing player can count on, with nothing else than this land in play. */
export function summarize(sheet) {
  const all = { free: 0, creature: 0, conditional: 0, restricted: 0, paid: 0, resource: 0, amount: 0, freeAmount: 0, commander: false, depends: [], restrictions: [], conditions: [], chosen: false }
  for (const face of sheet.faces) {
    for (const a of face.abilities) {
      const { cost, out } = a
      const m = out.mask
      if (cost.mana > 0) { all.paid |= m; continue }
      if (/for each Locus/.test(out.depends ?? '')) { all.free |= m; all.freeAmount = Math.max(all.freeAmount, 1); all.conditions.push(['autres Locus en jeu', m, 2]); continue }
      if (cost.needs.length || (out.depends && out.amount === null)) { all.resource |= m; (all.depends.push(out.depends ?? cost.needs.join(', '))); continue }
      if (a.onEnter) { all.conditional |= m; all.conditions.push(['le tour où il arrive', m, 1]); continue }
      if (a.restriction) { all.restricted |= m; all.restrictions.push([a.restriction, m, out.amount]); if (/^cast (a )?creature spells?/.test(a.restriction) && !/chosen type|Phyrexian|Dragon/.test(a.restriction)) all.creature |= m; continue }
      if (a.condition) { all.conditional |= m; all.conditions.push([a.condition, m, out.amount]); continue }
      if (out.depends) { all.conditional |= m; all.depends.push(out.depends); continue }
      if (out.commander) all.commander = true
      if (out.chosen) all.chosen = true
      all.free |= m
      all.freeAmount = Math.max(all.freeAmount, out.amount)
    }
  }
  return all
}
