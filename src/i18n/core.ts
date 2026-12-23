/**
 * Translation core, without React so that services, workers and exports can use it.
 *
 * The English sentence written in the code is the key. English output is therefore the source
 * text itself and cannot drift. French sentences live in `fr/*.json`, loaded on demand.
 * `src/i18n/__tests__/completeness.test.ts` fails when a sentence has no French counterpart.
 */
import { fill, type Values } from './message'
import type { Language } from './routes'

export type { Values }

/** A plural entry holds the singular then the plural form. */
export type Catalog = Record<string, string | [string, string]>

const NBSP = '\u00a0'
const NARROW_NBSP = '\u202f'

/** French typography, applied once when the catalog is loaded. */
export function frenchTypography(text: string): string {
  return text
    .replace(/'/g, '’')
    .replace(/« /g, `«${NBSP}`)
    .replace(/ »/g, `${NBSP}»`)
    .replace(/ :/g, `${NBSP}:`)
    .replace(/ ([;!?])/g, `${NARROW_NBSP}$1`)
    .replace(/ %/g, `${NBSP}%`)
    .replace(/(\d) (\d{3})(?!\d)/g, `$1${NARROW_NBSP}$2`)
}

let french: Catalog | null = null
let patterns: Array<{ match: RegExp; names: string[]; french: string }> | null = null

export function registerFrench(catalog: Catalog) {
  french = Object.fromEntries(
    Object.entries(catalog).map(([key, value]) => [
      key,
      Array.isArray(value)
        ? (value.map(frenchTypography) as [string, string])
        : frenchTypography(value),
    ])
  )
  patterns = null
}
export const isFrenchReady = () => french !== null

let loading: Promise<void> | null = null
/** Same-origin chunk: no translation service is ever contacted. */
export function loadLanguage(language: Language): Promise<void> {
  if (language === 'en' || french) return Promise.resolve()
  loading ??= import('./fr').then(
    ({ catalog }) => registerFrench(catalog),
    (error) => {
      loading = null
      throw error
    }
  )
  return loading
}

/** `context::Text` separates two uses of one English word. The context is never displayed. */
const withoutContext = (key: string) => key.replace(/^[a-z-]+::/, '')

export function lookup(key: string): string | [string, string] | undefined {
  return french?.[key]
}

export function translate(language: Language, key: string, values?: Values): string {
  const entry = language === 'fr' ? lookup(key) : undefined
  return fill(typeof entry === 'string' ? entry : withoutContext(key), language, values)
}

/** French uses the singular for 0 and 1, English only for 1. `{n}` is always available. */
export function translatePlural(
  language: Language,
  one: string,
  other: string,
  n: number,
  values?: Values
): string {
  const all = { n, ...values }
  const entry = language === 'fr' ? lookup(other) : undefined
  if (Array.isArray(entry)) return fill(entry[Math.abs(n) < 2 ? 0 : 1], 'fr', all)
  return fill(withoutContext(n === 1 ? one : other), language, all)
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function compilePatterns() {
  patterns = Object.entries(french ?? {})
    .filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === 'string' && /\{\w+\}/.test(entry[0]) && !/<\d+\/?>/.test(entry[0])
    )
    // The most specific template wins when several could match.
    .sort(([a], [b]) => b.replace(/\{\w+\}/g, '').length - a.replace(/\{\w+\}/g, '').length)
    .map(([key, value]) => {
      const names: string[] = []
      const source = withoutContext(key)
        .split(/(\{\w+\})/)
        .map((part) => {
          const name = /^\{(\w+)\}$/.exec(part)?.[1]
          if (!name) return escape(part)
          names.push(name)
          return '(.+?)'
        })
        .join('')
      return { match: new RegExp(`^${source}$`, 's'), names, french: value }
    })
}

/** Translate a sentence produced by an engine, a worker, an error or a saved analysis. */
export function translateMessage(language: Language, text: string): string {
  if (language === 'en' || !french || !text) return text
  const exact = lookup(text)
  if (typeof exact === 'string') return exact
  if (!patterns) compilePatterns()
  for (const { match, names, french: template } of patterns!) {
    const found = match.exec(text)
    if (!found) continue
    const values = Object.fromEntries(
      names.map((name, i) => {
        const raw = found[i + 1]
        // Card names identify the card in every tool: results never translate them.
        if (name === 'name' || name === 'names') return [name, raw]
        return [
          name,
          /^[+-]?\d+\.\d+$/.test(raw) ? raw.replace('.', ',') : translateMessage(language, raw),
        ]
      })
    )
    return fill(template, 'fr', values)
  }
  return text
}

/** `toFixed` in the reader's language. English output is exactly `toFixed`. */
export function formatNumber(language: Language, value: number, digits = 0): string {
  const text = value.toFixed(digits)
  return language === 'fr' ? text.replace('.', ',') : text
}
/** A percentage already on a 0–100 scale. French puts a no-break space before the sign. */
export function formatPercent(language: Language, value: number, digits = 0): string {
  return formatNumber(language, value, digits) + (language === 'fr' ? `${NBSP}%` : '%')
}
const LOCALES = { en: 'en-US', fr: 'fr-FR' } as const
export function formatInteger(language: Language, value: number): string {
  return value.toLocaleString(LOCALES[language])
}
export function formatDate(
  language: Language,
  value: number | string | Date,
  options?: Intl.DateTimeFormatOptions
): string {
  return new Date(value).toLocaleString(
    LOCALES[language],
    options ?? { year: 'numeric', month: 'numeric', day: 'numeric' }
  )
}

/** Everything a component or an export needs, bound to one language. */
export interface Translator {
  lang: Language
  t: (key: string, values?: Values) => string
  tn: (one: string, other: string, n: number, values?: Values) => string
  /** For sentences built outside React: engines, errors, saved analyses. */
  tm: (text: string | null | undefined) => string
  num: (value: number, digits?: number) => string
  pct: (value: number, digits?: number) => string
  int: (value: number) => string
  date: (value: number | string | Date, options?: Intl.DateTimeFormatOptions) => string
}

export function createTranslator(lang: Language): Translator {
  return {
    lang,
    t: (key, values) => translate(lang, key, values),
    tn: (one, other, n, values) => translatePlural(lang, one, other, n, values),
    tm: (text) => translateMessage(lang, text ?? ''),
    num: (value, digits) => formatNumber(lang, value, digits),
    pct: (value, digits) => formatPercent(lang, value, digits),
    int: (value) => formatInteger(lang, value),
    date: (value, options) => formatDate(lang, value, options),
  }
}
/** Default for services and tests that never chose a language. */
export const ENGLISH = createTranslator('en')
