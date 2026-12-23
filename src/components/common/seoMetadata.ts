import { translate } from '../../i18n/core'
import { msg } from '../../i18n/message'
import { localizePath, type Language } from '../../i18n/routes'

export const BASE_URL = 'https://www.manatuner.app'

export const PAGE_TITLES: Record<string, string> = {
  '/analyzer': msg('Deck Analyzer'),
  '/mathematics': msg('Mathematics'),
  '/land-glossary': msg('Land Glossary'),
  '/guide': msg('User Guide'),
  '/library': msg('Reading Library'),
  '/my-analyses': msg('My Analyses'),
  '/about': msg('About'),
  '/privacy': msg('Privacy'),
}

interface BreadcrumbItem {
  '@type': 'ListItem'
  position: number
  name: string
  item: string
}

/** `path` is the English address; names and links follow the language. */
export function buildBreadcrumbs(
  path: string,
  label?: string,
  lang: Language = 'en'
): Record<string, unknown> {
  const address = (page: string) => BASE_URL + localizePath(page, lang)
  const name = (text: string) => translate(lang, text)
  const items: BreadcrumbItem[] = [
    { '@type': 'ListItem', position: 1, name: name(msg('Home')), item: address('/') },
  ]
  if (path.startsWith('/library/')) {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: name(PAGE_TITLES['/library']),
      item: address('/library'),
    })
  }
  if (path && path !== '/') {
    items.push({
      '@type': 'ListItem',
      position: items.length + 1,
      name: label || (PAGE_TITLES[path] ? name(PAGE_TITLES[path]) : path.replace(/^\//, '')),
      item: address(path),
    })
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  }
}
