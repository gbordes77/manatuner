/**
 * Lists the lands of a set that the app does not fully understand.
 *
 *   npm run lands:check -- fra trk      one or more set codes
 *   npm run lands:check                 every land legal in Standard
 *   npm run lands:check -- --file x     cards already saved as a Scryfall JSON list
 *
 * Run it when a set comes out. It asks Scryfall for the cards, reads them with the real land
 * reader and prints two lists: what the app tells the player, and what a second, simpler look
 * at the text finds suspicious. It never runs in the app nor during the build.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** The real reader, compiled on the fly. */
export async function loadReader() {
  const folder = mkdtempSync(path.join(tmpdir(), 'check-lands-'))
  try {
    const outfile = path.join(folder, 'reader.mjs')
    await build({
      entryPoints: [path.join(root, 'src/services/landReader.ts')],
      bundle: true,
      platform: 'node',
      format: 'esm',
      outfile,
      logLevel: 'error',
    })
    return await import(pathToFileURL(outfile).href)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

const isLand = (face) => /\bLand\b/.test((face?.type_line ?? '').split('—')[0])
/** The face a player can play as a land from hand, or null for a spell. */
export function landFace(card) {
  const faces = card.card_faces ?? [card]
  if (isLand(faces[0])) return faces[0]
  return card.layout === 'modal_dfc' ? (faces.find(isLand) ?? null) : null
}

/**
 * Plain questions asked to the text, independent from the reader's own rules. Each answer
 * says why the sheet deserves a human look. Empty when nothing stands out.
 */
export function suspicions(face, sheet) {
  const text = (face.oracle_text ?? '').replace(/\([^)]*\)/g, '')
  const told = (sheet.limits ?? []).length > 0
  const found = []
  if (/enters? tapped/i.test(text) && sheet.etbBehavior.type === 'always_untapped' && !told)
    found.push('mentions "enters tapped" but counts as untapped')
  const abilities = text.split('\n').filter((line) => /^[^":]+: .*\bAdd /.test(line))
  const free = abilities.filter((line) => !/\{(?:\d|[WUBRG])(?:\/\w)?\}/.test(line.split(':')[0]))
  if (free.some((line) => /Spend this mana only/.test(line)) && !told)
    if (!sheet.restricted && !sheet.producesAnyForCreaturesOnly)
      found.push('has reserved mana that the sheet does not show')
  if (free.some((line) => /Activate only|for each|could produce|instead/.test(line)) && !told)
    if (!sheet.conditional && !sheet.usableFrom)
      found.push('has conditional mana that the sheet does not show')
  if (abilities.length && !sheet.produces.length && !sheet.restricted && !told)
    found.push('has a mana ability but counts for nothing')
  if (!abilities.length && !/search your library|\bAdd\b/i.test(text) && sheet.produces.length)
    if (!sheet.basicLandTypes?.length && !/chosen type|as a copy/.test(text))
      found.push('counts as a mana source without a mana ability')
  if (/sacrifice it unless|sacrifice (?:a|two) lands?|return a land/i.test(text))
    if (!sheet.usableFrom && !told) found.push('has an entry cost that the sheet does not show')
  return found
}

export function checkLands(cards, readLand) {
  return cards.flatMap((card) => {
    const face = landFace(card)
    if (!face) return []
    const sheet = readLand(face)
    return [
      { name: card.name, limits: sheet.limits ?? [], suspicions: suspicions(face, sheet), sheet },
    ]
  })
}

async function search(query) {
  const cards = []
  let url = `https://api.scryfall.com/cards/search?unique=cards&q=${encodeURIComponent(query)}`
  while (url) {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'manatuner-lands-check/1.0', Accept: 'application/json' },
    })
    if (response.status === 404) break
    if (!response.ok) throw new Error(`Scryfall answered ${response.status}`)
    const page = await response.json()
    cards.push(...page.data)
    url = page.has_more ? page.next_page : null
    if (url) await new Promise((resolve) => setTimeout(resolve, 150))
  }
  return cards
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const saved = args[0] === '--file' && JSON.parse(readFileSync(args[1], 'utf8'))
  const cards = saved
    ? (saved.cards ?? saved.data ?? saved)
    : await search(
        args.length
          ? `t:land (${args.map((code) => `e:${code}`).join(' or ')})`
          : 't:land f:standard'
      )
  const { readLand } = await loadReader()
  const lands = checkLands(cards, readLand)
  const doubtful = lands.filter((land) => land.suspicions.length)
  const told = lands.filter((land) => land.limits.length)
  console.log(`${lands.length} lands read, ${told.length} with a note for the player.`)
  for (const { name, limits } of told) console.log(`  ${name}: ${limits.join(' ')}`)
  console.log(`\n${doubtful.length} to look at by hand.`)
  for (const { name, suspicions: why } of doubtful) console.log(`  ${name}: ${why.join('; ')}`)
}
