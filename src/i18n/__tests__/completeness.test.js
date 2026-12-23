import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { analyzeProject, analyzeSource, readCatalog } from '../../../scripts/i18n/extract.mjs'
import { FRENCH_SHELL } from '../../../scripts/i18n/shell.mjs'

/** The gate of the bilingual site. `npm run i18n:check` prints the same lists for daily work. */
const root = process.cwd()
const { keys, hardcoded } = analyzeProject(root)
const catalog = readCatalog(root)
const same = JSON.parse(readFileSync(join(root, 'src/i18n/fr/same.json'), 'utf8'))
const forms = (key) => [catalog[key]].flat()

describe('French version', () => {
  it('translates every sentence of the interface', () => {
    const missing = [...keys].filter(([key]) => !forms(key).every((text) => text?.trim()))
    expect(missing.map(([key, { where }]) => `${where[0]} ${key}`)).toEqual([])
  })

  it('leaves no hard-coded English in the interface', () => {
    expect(hardcoded.map(({ file, line, text }) => `${file}:${line} ${text}`)).toEqual([])
  })

  it('keeps every value and every inline element of the English sentence', () => {
    const slots = (text) => [...new Set(text.match(/\{\w+\}|<\/?\d+\/?>/g))].sort().join()
    const broken = Object.keys(catalog).flatMap((key) =>
      forms(key)
        .filter((text) => slots(text) !== slots(key))
        .map((text) => `${key} → ${text}`)
    )
    expect(broken).toEqual([])
  })

  it('agrees words only with values the sentence holds', () => {
    const wrong = Object.keys(catalog).flatMap((key) =>
      forms(key).filter((text) =>
        [...text.matchAll(/\{(\w*)\|([^}]*)\}/g)].some(
          ([, name, words]) => !key.includes(`{${name}}`) || words.split('|').length !== 2
        )
      )
    )
    expect(wrong).toEqual([])
  })

  it('gives two forms to plural sentences and one to the others', () => {
    const wrong = [...keys].filter(([key, { one }]) => forms(key).length !== (one ? 2 : 1))
    expect(wrong.map(([key]) => key)).toEqual([])
  })

  it('holds no abandoned sentence, and identical ones only on purpose', () => {
    expect(Object.keys(catalog).filter((key) => !keys.has(key))).toEqual([])
    const identical = Object.entries(catalog).filter(([key, text]) => key === text)
    expect(identical.map(([key]) => key).filter((key) => !same.includes(key))).toEqual([])
  })
})

/** The detector itself: a gate that never fails would prove nothing. */
describe('detector of forgotten English', () => {
  const found = (source) =>
    analyzeSource('src/pages/Sample.tsx', source).hardcoded.map(({ text }) => text)

  it.each([
    ['text of an element', '<p>Check your lands</p>'],
    ['single word of an element', '<b>Lands</b>'],
    ['accessible name', '<button aria-label="Close" />'],
    ['alternative in a condition', '<p>{ok ? "Yes" : "No"}</p>'],
    ['sentence of a constant', 'const help = "Paste your deck here"'],
    ['label of a table', 'const tabs = [{ label: "Mulligan" }]'],
    ['lone word of an option', 'const locale = { next: "Next" }'],
    ['sentence built with values', 'const warning = `Only ${n} lands left`'],
    ['default text of a component', '<Alert onClose={hide} />'],
    ['value that <T> would swallow', '<T>Play {n} lands</T>'],
  ])('sees a %s', (_, source) => {
    expect(found(source)).not.toEqual([])
  })

  it.each([
    ['translated sentence', '<p>{t("Check your lands")}</p>'],
    ['sentence with inline elements', '<T>Play <b>24</b> lands in <V>{n}</V> cards</T>'],
    ['technical attribute', '<div className="flex center" data-testid="deck-list" />'],
    ['style', '<Box sx={{ fontFamily: "Roboto, sans-serif", border: "1px solid red" }} />'],
    ['comparison', 'const isLand = kind === "Basic Land"'],
    ['log', 'console.error("Export failed for this deck")'],
    ['justified exception', '// i18n-ignore: card name\nconst card = "Sol Ring of Doom"'],
  ])('accepts a %s', (_, source) => {
    expect(found(source)).toEqual([])
  })
})

/** `index.html` lives outside React: its texts are translated while prerendering French pages. */
describe('French HTML shell', () => {
  const html = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')

  it('covers the texts of index.html, and only them', () => {
    const texts = new Set()
    const add = (text) => text?.trim() && texts.add(text.trim())
    add(html.querySelector('noscript').textContent)
    add(html.querySelector('#mt-boot-recovery').getAttribute('aria-label'))
    add(html.querySelector('#mt-boot-recover').textContent)
    html.querySelectorAll('link[title]').forEach((link) => add(link.title))
    const collect = (value, key) => {
      if (Array.isArray(value)) value.forEach((item) => collect(item, key))
      else if (value && typeof value === 'object')
        Object.entries(value).forEach(([name, item]) => collect(item, name))
      else if (/^(description|featureList|operatingSystem|browserRequirements)$/.test(key))
        add(value)
    }
    html
      .querySelectorAll('script[type="application/ld+json"]')
      .forEach((script) => collect(JSON.parse(script.textContent)))
    expect(Object.keys(FRENCH_SHELL).sort()).toEqual([...texts].sort())
  })
})
