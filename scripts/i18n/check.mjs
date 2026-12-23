/** `npm run i18n:check [-- file filter]` lists missing French sentences and hard-coded English. */
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyzeProject, readCatalog } from './extract.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const filter = process.argv[2] ?? ''
const catalog = readCatalog(root)
const { keys, hardcoded } = analyzeProject(root)
const missing = [...keys].filter(
  ([key, { where }]) => !catalog[key] && where.some((place) => place.includes(filter))
)
const raw = hardcoded.filter(({ file }) => file.includes(filter))
for (const { file, line, text } of raw) console.log(`HARD ${file}:${line} ${text}`)
for (const [key, { where }] of missing) console.log(`MISS ${where[0]} ${JSON.stringify(key)}`)
console.log(`${keys.size} sentences, ${missing.length} without French, ${raw.length} hard-coded.`)
process.exitCode = missing.length || raw.length ? 1 : 0
