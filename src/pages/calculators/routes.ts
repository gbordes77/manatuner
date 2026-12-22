// One pair per question. These paths also drive prerendering and the public sitemap.
export const calculatorPaths = {
  lands: { en: '/land-calculator', fr: '/fr/calculateur-terrains' },
  sources: { en: '/mana-sources', fr: '/fr/sources-de-mana' },
  commander: { en: '/commander-lands', fr: '/fr/terrains-commander' },
} as const

export type Topic = keyof typeof calculatorPaths
export type Language = 'en' | 'fr'
export const topics = Object.keys(calculatorPaths) as Topic[]
export const calculatorRoutes = topics.flatMap((topic) =>
  (['en', 'fr'] as const).map((lang) => ({ topic, lang, path: calculatorPaths[topic][lang] }))
)
