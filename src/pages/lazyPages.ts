import React from 'react'
import { matchPath } from 'react-router-dom'
import { toEnglishPath } from '../i18n/routes'
import { calculatorPaths, type Topic } from './calculators/routes'

/**
 * A page loaded on demand. Once `preload` has settled it renders at once, without the loading
 * screen that React.lazy shows for a moment even when the code is already there.
 */
function lazyPage<P extends object = object>(load: () => Promise<{ default: unknown }>) {
  let ready: React.ComponentType<P> | undefined
  const loadPage = load as () => Promise<{ default: React.ComponentType<P> }>
  const Lazy = React.lazy(loadPage as never) as unknown as React.ComponentType<P>
  const Page = (props: P & React.Attributes) => {
    // Chosen once: switching later would throw away the state of an open page.
    const [Component] = React.useState(() => ready ?? Lazy)
    return React.createElement(Component as React.ComponentType<object>, props)
  }
  Page.preload = async () => {
    ready = (await loadPage()).default
  }
  return Page
}

export const CalculatorPage = lazyPage<{ topic: Topic }>(
  () => import('./calculators/CalculatorPage')
)
export const AnalyzerPage = lazyPage(() => import('./AnalyzerPage'))
export const GuidePage = lazyPage(() =>
  import('./GuidePage').then((m) => ({ default: m.GuidePage }))
)
export const MathematicsPage = lazyPage(() => import('./MathematicsPage'))
export const MyAnalysesPage = lazyPage(() => import('./MyAnalysesPage'))
export const LandGlossaryPage = lazyPage(() => import('./LandGlossaryPage'))
export const ReferenceArticlesPage = lazyPage(() =>
  import('./ReferenceArticlesPage').then((m) => ({ default: m.ReferenceArticlesPage }))
)
export const ArticleDetailPage = lazyPage(() =>
  import('./ArticleDetailPage').then((m) => ({ default: m.ArticleDetailPage }))
)
export const AuthorPage = lazyPage(() =>
  import('./AuthorPage').then((m) => ({ default: m.AuthorPage }))
)
export const AboutPage = lazyPage(() =>
  import('../components/layout/StaticPages').then((m) => ({ default: m.AboutPage }))
)
export const PrivacyPage = lazyPage(() =>
  import('../components/layout/StaticPages').then((m) => ({ default: m.PrivacyPage }))
)

/** In the order of the routes: the author pages come before the articles. */
const byPath: Array<[path: string, page: { preload: () => Promise<void> }]> = [
  ['/analyzer', AnalyzerPage],
  ...Object.values(calculatorPaths).map(({ en }): [string, typeof CalculatorPage] => [
    en,
    CalculatorPage,
  ]),
  ['/guide', GuidePage],
  ['/mathematics', MathematicsPage],
  ['/my-analyses', MyAnalysesPage],
  ['/land-glossary', LandGlossaryPage],
  ['/library', ReferenceArticlesPage],
  ['/library/author/:slug', AuthorPage],
  ['/library/:slug', ArticleDetailPage],
  ['/about', AboutPage],
  ['/privacy', PrivacyPage],
]

/**
 * Code of the page at this address. The first render waits for it, so that the page already
 * on screen is replaced by itself and not by a loading screen.
 */
export async function preloadPage(pathname: string): Promise<void> {
  const path = toEnglishPath(pathname)
  await byPath.find(([pattern]) => matchPath(pattern, path))?.[1].preload()
}
