/**
 * Fails when an example deck of the Analyzer contains a card that left its format.
 *
 *   npm run examples:check
 *
 * The home page opens an example: a banned card there makes the site look abandoned.
 * It asks Scryfall for the current legalities, so it runs every night, never during the build.
 */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { build } from 'esbuild'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const folder = mkdtempSync(path.join(tmpdir(), 'check-examples-'))
let decks, formats
try {
  const outfile = path.join(folder, 'decks.mjs')
  await build({
    entryPoints: [path.join(root, 'src/data/sampleDecks.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    logLevel: 'error',
  })
  ;({ SAMPLE_DECKS: decks, SAMPLE_DECK_FORMATS: formats } = await import(
    pathToFileURL(outfile).href
  ))
} finally {
  rmSync(folder, { recursive: true, force: true })
}

const problems = []
for (const [key, format] of Object.entries(formats)) {
  const names = decks[key].list
    .split('\n')
    .map((line) => line.replace(/^\d+\s+/, '').replace(/\s*\*CMDR\*$/, ''))
  for (let i = 0; i < names.length; i += 75) {
    const response = await fetch('https://api.scryfall.com/cards/collection', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'deck-example-check/1.0',
      },
      body: JSON.stringify({ identifiers: names.slice(i, i + 75).map((name) => ({ name })) }),
    })
    if (!response.ok) throw new Error(`Scryfall answered ${response.status}`)
    const { data, not_found: missing } = await response.json()
    for (const { name } of missing) problems.push(`${key}: ${name} is unknown to Scryfall`)
    for (const card of data) {
      const legality = card.legalities[format]
      if (legality !== 'legal' && legality !== 'restricted')
        problems.push(`${key}: ${card.name} is ${legality} in ${format}`)
    }
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`${Object.keys(formats).length} example decks are legal in their format.`)
