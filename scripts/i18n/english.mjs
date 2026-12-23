/**
 * Find English left on a rendered French page, in the prerender contract and in browser tests.
 * A word is suspect when the English sentences of the site use it and the French ones never do.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { build } from 'esbuild'
import { readCatalog } from './extract.mjs'

const GRAMMAR =
  'the of and with your you are is this that from for not have when which will it they how what no yes'
/** Names that stay in English on French pages. Titles and authors come from the library itself. */
const NAMES = [
  'Magic: The Gathering',
  'Wizards of the Coast',
  'Hall of Fame',
  'Friday Night Magic',
  'Regional Championship Qualifiers',
  'Eidolon of the Great Revel',
  'Lightning Bolt',
  'Art of the Mulligan',
  'Who’s the Beatdown?',
  'What’s the Play?',
  'Switch to English',
]

async function loadModule(entry) {
  const { outputFiles } = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  })
  return import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64')
  )
}

/** @returns {Promise<(text: string, names?: string[]) => string[]>} English words of a text. */
export async function createEnglishDetector(root = process.cwd()) {
  const catalog = readCatalog(root)
  const [{ content }, { articlesReferenceSeed }] = await Promise.all([
    loadModule(join(root, 'src/pages/calculators/content.ts')),
    loadModule(join(root, 'src/data/articlesReferenceSeed.ts')),
  ])
  // The calculators hold both languages side by side: read the French half of `fr ? … : …`.
  const calculator = readFileSync(join(root, 'src/pages/calculators/CalculatorPage.tsx'), 'utf8')
  const extra = [
    JSON.stringify(content.fr),
    ...[...calculator.matchAll(/\bfr\s*\?\s*(['`])(.*?)\1/gs)].map((match) => match[2]),
  ]
  const plain = (text) => text.replace(/[’']/g, '’').replace(/\s+/g, ' ')
  const words = (text) =>
    plain(text)
      .toLowerCase()
      .match(/\p{L}[\p{L}’-]*\p{L}/gu) ?? []
  const french = new Set(
    [...Object.values(catalog).flat(), ...extra].flatMap((text) =>
      words(text).flatMap((word) => [word, ...word.split(/[’-]/)])
    )
  )
  const english = new Set(
    Object.keys(catalog)
      .flatMap(words)
      .filter((word) => !french.has(word))
  )
  for (const word of GRAMMAR.split(' ')) english.add(word)
  const known = [
    ...NAMES,
    ...articlesReferenceSeed.flatMap((a) => [a.title, a.subtitle, a.author, a.publisher]),
  ]
    .filter(Boolean)
    .map(plain)
    .sort((a, b) => b.length - a.length)
  return (text, names = []) => {
    // Addresses are data: an article keeps the one it had, whatever words it holds.
    let rest = plain(text).replace(/https?:\/\/\S+/g, ' ')
    for (const name of [...names.map(plain), ...known]) rest = rest.replaceAll(name, ' ')
    return [...new Set(words(rest).filter((word) => english.has(word)))]
  }
}

/** Runs in a browser or in jsdom: every text a reader or a screen reader meets on the page. */
export function readableTexts(document) {
  const texts = []
  const walk = (node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) texts.push(child.textContent)
      if (child.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(child.nodeName)) continue
      const language = child.getAttribute('lang')
      if (language && language !== 'fr') continue
      for (const name of ['aria-label', 'placeholder', 'alt', 'title'])
        // A card shown in French keeps its English name at hand.
        if (child.hasAttribute(name) && !(name === 'title' && child.hasAttribute('data-card')))
          texts.push(child.getAttribute(name))
      if (/^(INPUT|TEXTAREA)$/.test(child.nodeName) && child.readOnly) texts.push(child.value)
      walk(child)
    }
  }
  texts.push(document.title)
  document
    .querySelectorAll('meta[name="description"], meta[property="og:image:alt"]')
    .forEach((meta) => texts.push(meta.content))
  walk(document.body)
  return texts.map((text) => text.trim()).filter(Boolean)
}
