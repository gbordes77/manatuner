/**
 * One address per page and per language. English addresses are the historical ones and
 * never change. Dependency-free: the prerender and sitemap scripts load it with esbuild.
 */
import { calculatorPaths, type Language } from '../pages/calculators/routes'

export type { Language }
export const LANGUAGES: readonly Language[] = ['en', 'fr']
export const DEFAULT_LANGUAGE: Language = 'en'

/** English path → French path. Dynamic library pages are handled below. */
export const PAGE_PATHS: Readonly<Record<string, string>> = {
  '/': '/fr',
  '/analyzer': '/fr/analyseur',
  '/guide': '/fr/guide',
  '/mathematics': '/fr/mathematiques',
  '/land-glossary': '/fr/glossaire-terrains',
  '/about': '/fr/a-propos',
  '/privacy': '/fr/confidentialite',
  '/library': '/fr/bibliotheque',
  '/my-analyses': '/fr/mes-analyses',
  ...Object.fromEntries(Object.values(calculatorPaths).map(({ en, fr }) => [en, fr])),
}
const ENGLISH_PATHS = Object.fromEntries(Object.entries(PAGE_PATHS).map(([en, fr]) => [fr, en]))

// The longest prefix comes first: an author page is also below the library.
const PREFIXES = [
  ['/library/author/', '/fr/bibliotheque/auteur/'],
  ['/library/', '/fr/bibliotheque/'],
] as const

const trim = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') || '/' : path)

export function languageOf(pathname: string): Language {
  return /^\/fr(\/|$)/.test(pathname) ? 'fr' : 'en'
}

/** The English address of any page. It identifies the page whatever the language. */
export function toEnglishPath(pathname: string): string {
  const path = trim(pathname)
  if (languageOf(path) === 'en') return path
  if (ENGLISH_PATHS[path]) return ENGLISH_PATHS[path]
  for (const [en, fr] of PREFIXES) if (path.startsWith(fr)) return en + path.slice(fr.length)
  return path.slice('/fr'.length) || '/'
}

function toFrenchPath(pathname: string): string {
  const path = trim(pathname)
  if (languageOf(path) === 'fr') return path
  if (PAGE_PATHS[path]) return PAGE_PATHS[path]
  for (const [en, fr] of PREFIXES) if (path.startsWith(en)) return fr + path.slice(en.length)
  return `/fr${path}`
}

/** Localize an internal address and keep its query and fragment (share links live there). */
export function localizePath(to: string, language: Language): string {
  if (!to.startsWith('/') || to.startsWith('//')) return to
  const [, pathname, rest] = /^([^?#]*)(.*)$/s.exec(to)!
  return (language === 'fr' ? toFrenchPath(pathname) : toEnglishPath(pathname)) + rest
}
