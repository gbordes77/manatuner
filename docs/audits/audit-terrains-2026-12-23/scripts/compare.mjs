// Compares, land by land, what the app understands with what the card says, then measures the effect.
import { readFileSync, writeFileSync } from 'node:fs'
import { readCard, summarize, letters, maskOf } from './reference.mjs'
import { mechanic } from './mechanics.mjs'
import { odds, cost } from './oracle.mjs'
import { loadProject } from './project.mjs'

const [root, data, out = `${data}/result.json`] = process.argv.slice(2)
const TODAY = '2026-12-23'
const cards = JSON.parse(readFileSync(`${data}/lands.json`)).cards
const byName = new Map(cards.map((c) => [c.name, c]))
const p = await loadProject(root, cards)
const seeds = new Set(Object.keys(p.LAND_SEED))
const NEVER = 1000
const FR = { Plains: 'Plaine', Island: 'Île', Swamp: 'Marais', Mountain: 'Montagne', Forest: 'Forêt' }
const clr = (m) => letters(m) || 'aucune'
const pct = (x) => Math.round(x * 1000) / 10

/** Entry window in the app's own terms: turns on which it can be tapped at once. */
function truthWindow(e, multi) {
  const always = [1, NEVER], never = [NEVER, NEVER]
  switch (e.kind) {
    case 'untapped': case 'payLife': return { w: always, text: e.kind === 'payLife' ? `dégagé contre ${e.n} points de vie` : 'dégagé' }
    case 'tapped': return { w: never, text: 'engagé' }
    case 'maxOther': return { w: [1, e.n + 1], text: `dégagé avec ${e.n} autres terrains au plus`, same: `control_lands_max:${e.n}` }
    case 'minOther': return { w: [e.n + 1, NEVER], text: `dégagé avec ${e.n} autres terrains au moins`, same: `control_lands_min:${e.n}` }
    case 'minBasics': return { w: [e.n + 1, NEVER], text: `dégagé avec ${e.n} terrain${e.n > 1 ? 's' : ''} de base au moins`, same: e.n === 2 ? 'control_basics_min:2' : 'control_basic:' }
    case 'hasType': return { w: [2, NEVER], text: `dégagé avec ${e.types.map((t) => FR[t]).join(' ou ')} en jeu`, same: 'control_basic:' + [...e.types].sort().join('+') }
    case 'minType': return { w: [e.n + 1, NEVER], text: `dégagé avec ${e.n} autres terrains de type ${FR[e.type]}` }
    case 'turnMax': return { w: [1, e.n], text: `dégagé aux tours 1 à ${e.n}`, same: `turn_threshold:${e.n}` }
    case 'opponents': return { w: multi ? always : never, text: 'dégagé avec deux adversaires ou plus', multi: true }
    case 'opponentLands': return { w: multi ? [4, NEVER] : never, text: 'dégagé si les adversaires ont huit terrains', multi: true }
    case 'lifeTotal': return { w: never, text: `engagé tant que personne n’est à ${e.n} points de vie`, depends: true }
    case 'needsPermanent': return { w: never, text: `engagé sans « ${e.what} » en jeu`, depends: true }
    case 'reveal': return { w: never, text: `engagé sans carte « ${e.what} » à révéler`, depends: true, reveal: true }
    case 'tappedOnPlay': return { w: never, text: 'engagé si l’on commence' }
    case 'tappedOnPlayEarly': return { w: [e.n + 1, NEVER], text: 'engagé aux trois premiers tours si l’on commence' }
  }
}
const appEntry = (b) => b.type === 'conditional' ? `${b.condition.type}:${b.condition.threshold ?? b.condition.amount ?? b.condition.cardType ?? [...(b.condition.basicTypes ?? [])].sort().join('+')}` : b.type
const appEntryFr = (b) => {
  if (b.type === 'always_untapped') return 'dégagé'
  if (b.type === 'always_tapped') return 'engagé'
  const c = b.condition
  return { pay_life: `dégagé contre ${c.amount} points de vie`, control_lands_max: `dégagé avec ${c.threshold} autres terrains au plus`, control_lands_min: `dégagé avec ${c.threshold} autres terrains au moins`, control_basics_min: `dégagé avec ${c.threshold} terrains de base au moins`, control_basic: `dégagé dès le tour 2 (lu : « ${(c.basicTypes ?? []).join(' ou ')} »)`, reveal_card: `toujours dégagé (condition « révéler ${c.cardType} » ignorée)`, turn_threshold: `dégagé aux tours 1 à ${c.threshold}` }[c.type]
}

const effectCache = new Map()
const basicName = { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' }
async function deckCards(list) { return (await p.DeckAnalyzer.parseDeckList(list.map(([n, q]) => `${q} ${n}`).join('\n'))) }

/** 4 copies among 24 lands, 60 cards. Largest gap over a few ordinary spells. */
async function effect(card, sheet, z, groups, multi) {
  const seen = letters((z.free | z.conditional | z.restricted | z.paid | z.resource | (sheet.faces[0].fetch?.colors ?? 0) | groups.mask) & 31)
  const five = seen.length >= 4
  const X = five || !seen ? 'U' : seen[0]
  const Y = five || !seen ? 'B' : seen[1] ?? [...'WUBRG'][([...'WUBRG'].indexOf(X) + 1) % 5]
  const spells = [`{${X}}`, `{${Y}}`, `{${X}}{${Y}}`, `{1}{${X}}`, `{1}{${X}}{${Y}}`, `{1}{${X}}{${X}}`, `{2}{${X}}{${Y}}`]
  const id = JSON.stringify([sheet.front, sheet.faces.map(({ name, notes, unread, ...f }) => f), { ...groups }, X, Y, multi]).split(sheet.name).join('~')
  const hit = effectCache.get(id)
  if (hit) return hit
  const list = [[card.name, 4], [basicName[X], 10], [basicName[Y], 10], ['Filler', 36]]
  const parsed = await deckCards(list.slice(0, 3))
  const lib = [...parsed, { name: 'Filler', quantity: 36, isLand: false, resolved: true, manaCost: '', colors: [], cmc: 0 }]
  const app = p.landsOnlyOdds(lib)
  const deck = [[card.name, 4], [basicName[X], 10], [basicName[Y], 10]].filter(([n]) => !(n === card.name && sheet.front === 'spell')).map(([n, count]) => ({ sheet: readCard(byName.get(n)), count }))
  let best = { gap: 0, spell: null }
  const all = []
  for (const s of spells) {
    const c = cost(s)
    const truth = odds(deck, 60, c, c.mv, { opponents: multi ? 3 : 1, opponentsHelp: true }).p
    const site = app({ manaCost: s }).probability
    const row = { spell: s, turn: c.mv, site: pct(site), truth: pct(truth), gap: Math.round((site - truth) * 1000) / 10 }
    all.push(row)
    if (Math.abs(row.gap) > Math.abs(best.gap)) best = row
  }
  let single = null
  if (best.spell && Math.abs(best.gap) >= 0.1) {
    const lib1 = [...parsed.map((c, i) => ({ ...c, quantity: i ? 18 : 1 })), { name: 'Filler', quantity: 62, isLand: false, resolved: true, manaCost: '', colors: [], cmc: 0 }]
    const deck1 = deck.map((d, i) => ({ ...d, count: d.count === 4 ? 1 : 18 }))
    const c = cost(best.spell), site = p.landsOnlyOdds(lib1)({ manaCost: best.spell }).probability, truth = odds(deck1, 99, c, c.mv, { opponents: multi ? 3 : 1, opponentsHelp: true }).p
    single = Math.round((site - truth) * 1000) / 10
  }
  const mean = Math.round((all.reduce((n, x) => n + x.gap, 0) / all.length) * 10) / 10
  const r = { best, all, X, Y, single, mean }
  effectCache.set(id, r)
  return r
}

const shocks = new Map(cards.filter((c) => /you may pay 2 life/.test(c.oracle_text ?? '') && /Land — \w+ \w+$/.test(c.type_line)).map((c) => [letters(maskOf(c.produced_mana.join(''))), c.name]))
async function special(list, spells, note) {
  const parsed = await deckCards(list), size = 60, lands = list.reduce((s, x) => s + x[1], 0)
  const app = p.landsOnlyOdds([...parsed, { name: 'Filler', quantity: size - lands, isLand: false, resolved: true, manaCost: '', colors: [], cmc: 0 }])
  const deck = list.map(([n, count]) => ({ sheet: readCard(byName.get(n)), count })), all = []
  for (const s of spells) { const c = cost(s), site = app({ manaCost: s }).probability, truth = odds(deck, size, c, c.mv, { samples: 20000 }).p; all.push({ spell: s, turn: c.mv, site: pct(site), truth: pct(truth), gap: Math.round((site - truth) * 1000) / 10, deck: note }) }
  return { best: all.reduce((a, b) => (Math.abs(b.gap) > Math.abs(a.gap) ? b : a)), all, single: null, mean: Math.round((all.reduce((n, x) => n + x.gap, 0) / all.length) * 10) / 10 }
}
const specials = new Map()
async function specialFor(card, mech, sheet) {
  if (mech === 'Fetchland') {
    const named = letters(sheet.faces[0].fetch.colors), [A, B] = named, Z = [...'WUBRG'].find((c) => !named.includes(c))
    const shock = shocks.get(letters(maskOf(A + Z)))
    return special([[card.name, 4], [shock, 4], [basicName[A], 8], [basicName[B], 8]], [`{${Z}}`, `{${A}}{${Z}}`, `{1}{${A}}{${Z}}`, `{2}{${Z}}`], `4 ${card.name}, 4 ${shock}, 16 terrains de base`)
  }
  if (/^Urza's (Mine|Tower|Power Plant)$/.test(card.name)) {
    if (!specials.has('tron')) specials.set('tron', await special([["Urza's Mine", 4], ["Urza's Power Plant", 4], ["Urza's Tower", 4], ['Forest', 9]], ['{4}', '{5}', '{6}'], '12 terrains Urza, 9 Forest'))
    return specials.get('tron')
  }
  return null
}
const rows = []
const five = await p.DeckAnalyzer.parseDeckList('1 Plains\n1 Island\n1 Swamp\n1 Mountain\n1 Forest')
for (const card of cards) {
  const sheet = readCard(card), z = summarize(sheet), f = sheet.faces[0]
  const [dc] = await p.DeckAnalyzer.parseDeckList(`4 ${card.name}`)
  const asLand = Boolean(dc.isLand)
  const m = dc.landMetadata ?? { etbBehavior: { type: 'always_untapped' }, category: 'spell', produces: [], producesAny: false }
  // Search lands look at the rest of the deck, so every land is read beside the five basics.
  const beside = (kind) => { if (!dc.isLand) return null; const all = p.landPaymentGroups([dc, ...five], kind), only = p.landPaymentGroups(five, kind).length; return all.length > only ? all[0] : null }
  const real = beside(undefined), none = { mask: 0, amount: 0, untappedFrom: 1, untappedTo: NEVER }
  const g = real ?? none, gc = beside({ isCreature: true, typeLine: 'Creature' }) ?? none
  const commanderOnly = card.legalities.standard !== 'legal' && card.legalities.modern !== 'legal' && card.legalities.commander === 'legal'
  const multi = ['opponents', 'opponentLands'].includes(f.entry.kind)
  const issues = []
  const add = (level, code, dir, text) => issues.push({ level, code, dir, text })
  const fetchFree = f.fetch && f.fetch.cost.mana === 0 && !f.fetch.cost.needs.length ? f.fetch : null

  // 1. Is it really a land in the deck?
  if (!asLand && sheet.front !== 'spell') add('faux', 'non-reconnu', '-', 'Ce terrain est pris pour un sort.')
  if (sheet.front === 'spell' && asLand) add('faux', 'sort-compte-comme-terrain', '+', 'Le recto est un sort. Le site compte la carte comme un terrain et oublie le sort.')
  if (sheet.front === 'modal') add('annonce', 'deux-faces', '+', 'Compté uniquement comme terrain, jamais comme sort. Le site l’écrit dans « Which sources count? ».')
  const unlocked = g.mask | (g.unlock?.mask ?? 0)

  // 2. Colors
  const chosen = z.chosen
  const free = z.free | (fetchFree?.colors ?? 0)
  const possible = free | z.conditional
  const extra = unlocked & (31 | (z.restricted && !z.free ? 32 : 0)) & ~possible
  const verge = Boolean(g.unlock)
  if (sheet.front !== 'spell') {
    if (extra) {
      const why = extra & z.paid ? 'demande un paiement' : extra & z.restricted ? 'réservée à certains sorts' : extra & z.resource ? 'demande une autre ressource' : 'ne vient pas de ce terrain'
      add('faux', extra & z.paid ? 'couleur-payante' : extra & z.restricted ? 'couleur-reservee' : extra & z.resource ? 'couleur-ressource' : 'couleur-inventee', '+', `Compte ${clr(extra)} sans contrepartie, alors que cette couleur ${why}.`)
    }
    const condOnly = z.conditional & 31 & ~free
    if (condOnly && !verge) {
      const conds = [...new Set([...z.conditions.map((c) => c[0]), ...z.depends])].join(' ; ')
      if (unlocked & condOnly) {
        const landCond = /Plains|Island|Swamp|Mountain|Forest|basic land|entered this turn/.test(conds) && !/could produce/.test(conds)
        add('faux', landCond ? 'condition-couleur' : 'couleur-contexte', '+', `Compte ${clr(unlocked & condOnly)} toujours, alors que la carte exige : ${conds}.`)
      } else if (/could produce|legendary/.test(conds)) add('faux', 'couleur-contexte-absente', '-', `Aucune couleur comptée. La carte en donne selon la partie : ${conds}.`)
    }
    if (!(unlocked & 31) && z.restricted & 31 && !free && !(gc.mask & 31)) add('faux', 'couleur-oubliee', '-', `Aucune couleur comptée, même pour les sorts autorisés : ${z.restrictions.map((r) => r[0]).join(' ; ')}.`)
    const missing = free & 31 & ~unlocked & ~0
    if (missing && !g.arrival) add('faux', fetchFree ? 'recherche-ignoree' : 'couleur-oubliee', '-', `Ne compte pas ${clr(missing)}.`)
    if (z.free & 32 && !(unlocked & 32) && (unlocked | gc.mask) & 31) add('cache', 'incolore-oublie', '-', 'Oublie le mana incolore {C}. Sans effet, sauf pour un coût {C}.')
    if (chosen && (unlocked & 31) === 31) add('cache', 'couleur-choisie', '+', 'Une seule couleur est choisie à l’entrée. Le site compte les cinq.')
    if (fetchFree && f.fetch.named.length === 2) add('cache', 'fetch-types-nommes', '-', 'Seules les deux couleurs nommées sont comptées. Un double ou un triome cherché en donne d’autres.')
    if (fetchFree && f.fetch.basicOnly && (unlocked & 31) === 31) add('cache', 'recherche-base', '+', 'Compte les cinq couleurs, même celles dont le deck n’a aucun terrain de base.')
  }

  // 3. Entry
  const tw = truthWindow(f.entry, multi)
  let tWin = tw.w, tText = tw.text
  if (fetchFree && !(z.free & 31)) {
    if (f.fetch.tapped) { tWin = f.fetch.untapFrom ? [f.fetch.untapFrom, NEVER] : [NEVER, NEVER]; tText = f.fetch.untapFrom ? `terrain cherché engagé avant le tour ${f.fetch.untapFrom}` : 'terrain cherché engagé' }
  }
  const aWin = [g.untappedFrom, g.untappedTo]
  const entryApp = appEntry(m.etbBehavior)
  if (sheet.front !== 'spell') {
    const produces = free || z.conditional || z.restricted
    const fifth = z.conditions.find(([t]) => /^you control five or more lands$/.test(t))
    if (fifth && !(g.usableFrom >= 5)) { add('faux', 'cinq-terrains', '+', 'Compte 2 manas même avant le cinquième terrain, dès qu’il est posé un tour plus tôt. La carte n’en donne aucun avant.') }
    const same = tw.same && entryApp.startsWith(tw.same) && (tw.same !== 'control_basic:' || /basic$/.test(entryApp))
    if (!produces || fifth || !real) { /* no mana: entry does not matter */ }
    else if (same && tWin === tw.w) {
      if (!/turn_threshold/.test(entryApp)) add('annonce', 'entree-approchee', '±', `Condition lue (${tText}), réduite à des tours fixes. Le site annonce que les entrées sous condition sont approchées.`)
    } else if (tw.reveal) {
      const land = /Plains|Island|Swamp|Mountain|Forest/.test(f.entry.what)
      if (aWin[0] === 1) add('faux', 'revelation', '+', `Toujours dégagé pour le site. La carte exige de révéler ou de contrôler « ${f.entry.what} ».`)
      else add(land ? 'faux' : 'cache', 'revelation-ignoree', '-', `Toujours engagé pour le site. La carte entre dégagée si l’on révèle « ${f.entry.what} ».`)
    } else if (tWin[0] === aWin[0] && tWin[1] === aWin[1]) { /* same */ }
    else if (aWin[0] !== NEVER && (aWin[0] < tWin[0] || aWin[1] > tWin[1])) add('faux', fetchFree && !(z.free & 31) ? 'recherche-engagee' : 'entree-optimiste', '+', `Entrée lue : ${appEntryFr(m.etbBehavior)}. Carte : ${tText}.`)
    else add('faux', 'entree-severe', '-', `Entrée lue : ${appEntryFr(m.etbBehavior)}. Carte : ${tText}.`)
  }

  // 4. Amount
  if (sheet.front !== 'spell') {
    const tAmount = z.freeAmount || (fetchFree || z.conditional || z.restricted ? 1 : 0)
    if (f.copy) add('cache', 'copie', '±', 'Copie un autre terrain. Le site le compte comme un mana sans couleur, dégagé.')
    else if (tAmount === 0 && !free && real) add('faux', z.paid || z.resource || z.restricted ? 'mana-pas-gratuit' : 'sans-mana', '+', z.paid || z.resource || z.restricted ? 'Compte comme une source de mana gratuite. La carte n’en donne pas seule.' : 'Ne produit pas de mana. Le site le compte quand même pour un mana incolore.')
    if (g.amount > Math.max(1, tAmount) && !issues.some((i) => i.code === 'cinq-terrains')) add('faux', 'quantite-inventee', '+', `Compte ${g.amount} manas dès qu’il est là. La carte en donne ${tAmount || 0} sans condition.`)
    if (tAmount > g.amount && real) add('faux', 'quantite-oubliee', '-', `Compte ${g.amount} mana. La carte en donne ${tAmount}.`)
    if (f.abilities.some((a) => a.out.how === 'all' && new Set(a.out.list).size > 1 && a.out.list.every((x) => x & 31)) && g.amount === 2) add('cache', 'deux-couleurs-a-la-fois', '-', 'Donne ses deux couleurs ensemble. Le site n’en utilise qu’une pour les symboles colorés.')
  }
  const more = z.conditions.filter(([t, , n]) => n > g.amount && !/five or more/.test(t))
  if (more.length && sheet.front !== 'spell') add(/Urza's|Locus/.test(more[0][0]) ? 'faux-deck' : 'cache', 'quantite-condition', '-', `Compte ${g.amount} mana. La carte en donne davantage si : ${more[0][0].replace(/^you control/, 'on contrôle')}.`)
  const rebound = /^return a land you control/.test(f.entryCost ?? '')
  if (rebound && !(g.usableFrom >= 3)) add('faux', 'rebond-trop-tot', '+', 'Compte 2 manas avec ce seul terrain. En jeu, il renvoie un autre terrain en main : rien à gagner avant le tour 3.')

  // 5. Restrictions to creatures
  if (card.name === 'Plaza of Heroes' && !m.restricted) add('faux-deck', 'mauvaise-reserve', '±', 'Réservé aux sorts légendaires sur la carte. Le site le réserve aux créatures, légendaires ou non.')
  if (/créatures seulement/.test(mechanic(card, sheet))) {
    const c = (gc.mask & 31) === 31, s = (g.mask & 31) === 31
    if (s) { if (!issues.some((i) => i.code === 'couleur-reservee')) add('faux', 'couleur-reservee', '+', 'Couleurs réservées aux créatures, comptées pour tous les sorts.') }
    else if (c) add('cache', 'type-de-creature', '+', 'Bien réservé aux créatures. Le site suppose qu’elles ont toutes le bon type.')
  }

  // 6. Basic land types: needed by Verges, checklands and search lands
  const trueTypes = f.types.reduce((b, t) => b | { Plains: 1, Island: 2, Swamp: 4, Mountain: 8, Forest: 16 }[t], 0)
  if (sheet.front !== 'spell' && (g.basicTypes ?? 0) !== trueTypes) add('faux', 'types-de-base', '±', 'Types de base mal enregistrés.')
  if (f.entryCost && !/^return a land you control/.test(f.entryCost)) add('cache', 'cout-entree', '+', `Coût à l’entrée ignoré : ${f.entryCost}.`)
  if (f.makesType || f.gives) add('cache', 'effet-sur-les-autres', '-', 'Son effet sur les autres terrains n’est pas compté.')

  const e0 = (await specialFor(card, mechanic(card, sheet), sheet)) ?? (await effect(card, sheet, z, real ?? {}, multi))
  const worst = Math.abs(e0.best.gap)
  for (const i of issues) {
    if (i.level === 'faux-deck') i.level = 'faux'
    else if (i.level === 'faux' && worst < 1 && !['couleur-contexte-absente', 'sort-compte-comme-terrain'].includes(i.code)) { i.level = 'cache'; i.small = true }
    else if (i.level === 'cache' && worst >= 1 && ['cout-entree'].includes(i.code)) i.level = 'faux'
  }
  // Nothing hides here: a gap of one point or more without a reason above is reported too.
  if (worst >= 1 && !issues.some((i) => i.level === 'faux' || i.level === 'annonce' || i.code === 'fetch-types-nommes')) add('faux', 'ecart-residuel', e0.best.gap > 0 ? '+' : '-', 'Écart mesuré sans erreur de lecture : simplification du calcul.')
  // A simplification written in the interface for this very land is an announced one.
  const told = new Set(['condition-couleur', 'couleur-contexte', 'couleur-contexte-absente', 'revelation-ignoree', 'revelation', 'quantite-condition', 'effet-sur-les-autres', 'copie', 'ecart-residuel', 'entree-approchee'])
  if (m.limits?.length) for (const i of issues) if (told.has(i.code)) { i.level = 'annonce'; i.text += ` Le site l’écrit : « ${m.limits.join(' ')} »` }
  const level = issues.some((i) => i.level === 'faux') ? 'faux' : issues.some((i) => i.level === 'cache') ? 'cache' : issues.some((i) => i.level === 'annonce') ? 'annonce' : 'juste'
  const e = e0

  let reserved = null
  if (z.restrictions.length && sheet.front !== 'spell') {
    const rule = z.restrictions[0][0], type = /instant or sorcery/.test(rule) ? 'Instant' : /artifact/.test(rule) ? 'Artifact' : /legendary/.test(rule) ? 'Legendary Creature' : /colorless Eldrazi/.test(rule) ? 'Creature — Eldrazi' : /multicolored/.test(rule) ? 'Sorcery' : /creature spells?( of|$|,| or)|chosen type/.test(rule) && !/Dragon|Phyrexian/.test(rule) ? 'Creature — Human' : `Creature — ${(rule.match(/\b[A-Z][a-z]+( Lord)?\b/) ?? ['Human'])[0]}`
    const [X, Y] = [e0.X ?? 'U', e0.Y ?? 'B'], eld = /colorless/.test(rule)
    const costs = eld ? ['{2}', '{4}'] : /multicolored/.test(rule) ? [`{${X}}{${Y}}`, `{1}{${X}}{${Y}}`] : [`{${X}}`, `{1}{${X}}`, `{1}{${X}}{${Y}}`]
    const lib = [...(await deckCards([[card.name, 4], [basicName[X], 10], [basicName[Y], 10]])), { name: 'Filler', quantity: 36, isLand: false, resolved: true, manaCost: '', colors: [], cmc: 0 }]
    const deck = [[card.name, 4], [basicName[X], 10], [basicName[Y], 10]].map(([n, count]) => ({ sheet: readCard(byName.get(n)), count }))
    const all = costs.map((s) => { const colors = eld ? [] : [...new Set(s.replace(/[^WUBRG]/g, ''))], c = cost(s), site = p.landsOnlyOdds(lib)({ manaCost: s, isCreature: /Creature/.test(type), typeLine: type, colors }).probability, truth = odds(deck, 60, c, c.mv, { creature: /Creature/.test(type), spell: { type_line: type, colors } }).p; return { spell: s, type, site: pct(site), truth: pct(truth), gap: Math.round((site - truth) * 1000) / 10 } })
    reserved = all.reduce((a, b) => (Math.abs(b.gap) > Math.abs(a.gap) ? b : a))
  }

  // 7. Do the engines agree?
  const one = { deckSize: 60, totalLands: 1, landColorSources: {}, physicalLands: [m] }
  const exact = asLand && p.physicalManaProbability(one, p.parsePhysicalCost('{1}'), 1).status === 'exact'
  const tempo = asLand && !('reason' in p.prepareTempo([{ ...dc, quantity: 60 }], '{1}', 1))
  const policy = asLand && !('reason' in p.policyDeck([{ ...dc, isSideboard: false }]))
  rows.push({
    name: card.name, set: card.set, setName: card.set_name, setType: card.set_type, released: card.released_at, uri: card.scryfall_uri.split('?')[0],
    mechanic: mechanic(card, sheet), front: sheet.front, seed: seeds.has(card.name) || seeds.has(card.name.split(' // ')[0]),
    scope: card.released_at > TODAY ? 'à venir' : card.digital ? 'numérique' : card.set_type === 'funny' || card.security_stamp === 'acorn' ? 'humoristique' : 'papier',
    legal: ['standard', 'pioneer', 'modern', 'legacy', 'vintage', 'pauper', 'commander'].filter((x) => ['legal', 'restricted'].includes(card.legalities[x])),
    rank: card.edhrec_rank ?? null, level, issues, effect: e.best, effects: e.all, reserved, mean: e.mean, single: e.single,
    expected: `${sheet.front === 'spell' ? 'sort, pas un terrain' : `${clr(free)}${z.conditional & ~free ? ` (${clr(z.conditional & ~free)} sous condition)` : ''}${z.restricted & ~free ? ` (${clr(z.restricted & ~free)} réservé)` : ''} ×${z.freeAmount || Math.max(0, ...z.conditions.map((c) => c[2] ?? 1), free || z.conditional || z.restricted ? 1 : 0)}, ${tText}`}`,
    got: !asLand ? 'sort, pas un terrain' : `${clr(g.mask)}${g.unlock ? ` (${clr(g.unlock.mask & ~g.mask)} sous condition)` : ''}${(gc.mask & ~g.mask) ? ` (${clr(gc.mask & ~g.mask)} créatures)` : ''} ×${g.amount}, ${appEntryFr(m.etbBehavior)}`,
    category: m.category, karsten: clr(maskOf((m.produces ?? []).join(''))), producesAny: m.producesAny, engines: { exact, tempo, mulligan: policy }, text: (card.oracle_text ?? card.card_faces.map((x) => `${x.name}: ${x.oracle_text}`).join('\n//\n')),
  })
}
writeFileSync(out, JSON.stringify(rows))
const tally = (xs, k) => xs.reduce((m, r) => ((m[k(r)] = (m[k(r)] ?? 0) + 1), m), {})
console.log('all', rows.length, tally(rows, (r) => r.level), 'scope', tally(rows, (r) => r.scope), 'signatures', effectCache.size)
const paper = rows.filter((r) => r.scope === 'papier')
console.log('paper', paper.length, tally(paper, (r) => r.level))
console.log('seed', tally(paper.filter((r) => r.seed), (r) => r.level), 'auto', tally(paper.filter((r) => !r.seed), (r) => r.level))
const codes = {}
for (const r of paper) for (const i of r.issues) (codes[i.level + ' ' + i.code] ??= []).push(r)
for (const [k, v] of Object.entries(codes).sort((a, b) => b[1].length - a[1].length)) console.log(v.length, k, '·', v.sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9)).slice(0, 9).map((r) => `${r.name.split(' // ')[0]} (${r.effect.gap})`).join('; '))
