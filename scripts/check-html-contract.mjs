/** Inspect the actual candidate, not a manifest that could describe missing files. */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { JSDOM, VirtualConsole } from 'jsdom'
import { createEnglishDetector, readableTexts } from './i18n/english.mjs'

const isFrench = (route) => /^\/fr(\/|$)/.test(route)
const PRIVATE_ROUTES = ['/my-analyses', '/fr/mes-analyses']

export async function deliveryRoutes() {
  const result = await build({
    stdin: {
      contents: `import { articlesReferenceSeed } from './src/data/articlesReferenceSeed'; import { buildPrerenderRoutes } from './src/utils/prerenderLib'; export default buildPrerenderRoutes(articlesReferenceSeed).routes;`,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
  })
  return (
    await import(
      'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64')
    )
  ).default
}

export async function checkHtmlContract(dist = 'dist') {
  const routes = await deliveryRoutes()
  const read = (file) => readFileSync(join(dist, file), 'utf8')
  const feed = JSON.parse(read('library.json'))
  const articleRoutes = routes.filter(
    (route) => route.startsWith('/library/') && !route.startsWith('/library/author/')
  )
  const articles = new Map(feed.articles.map((article) => [new URL(article.url).pathname, article]))
  if (
    articles.size !== articleRoutes.length ||
    feed.count !== articles.size ||
    feed.articles.length !== articles.size ||
    articleRoutes.some((route) => !articles.has(route))
  )
    throw new Error('Editorial contract: JSON articles do not match HTML routes')
  const xml = (file) => new JSDOM(read(file), { contentType: 'text/xml' })
  const sitemap = xml('sitemap.xml')
  const sitemapRoutes = [...sitemap.window.document.querySelectorAll('url > loc')].map(
    (loc) => new URL(loc.textContent).pathname
  )
  const indexable = routes.filter((route) => !PRIVATE_ROUTES.includes(route))
  if (
    sitemapRoutes.length !== indexable.length ||
    indexable.some((route) => !sitemapRoutes.includes(route))
  )
    throw new Error('Editorial contract: sitemap does not match public indexable routes')
  sitemap.window.close()
  const rss = xml('library/feed.xml')
  const items = [...rss.window.document.querySelectorAll('channel > item')]
  const expectedItems = feed.articles.slice(0, 30)
  if (
    items.length !== expectedItems.length ||
    items.some((item, index) => {
      const article = expectedItems[index]
      return ['link', 'title', 'description', 'author', 'category'].some(
        (field) =>
          item.querySelector(field)?.textContent !== article[field === 'link' ? 'url' : field]
      )
    })
  )
    throw new Error('Editorial contract: RSS does not match JSON content and order')
  rss.window.close()

  const origin = 'https://www.manatuner.app'
  const english = await createEnglishDetector()
  const alternatives = new Map()
  const links = new Map()
  const titles = new Set()
  const descriptions = new Set()
  for (const route of routes) {
    const file = join(dist, route, 'index.html')
    if (!existsSync(file)) throw new Error(`HTML contract: missing ${route}`)
    const html = readFileSync(file, 'utf8')
    const dom = new JSDOM(html, { virtualConsole: new VirtualConsole() })
    const doc = dom.window.document
    const fail = (message) => {
      throw new Error(`HTML contract ${route}: ${message}`)
    }
    if (
      !html.includes('<!-- prerendered -->') ||
      !doc.querySelector('#root h1')?.textContent.trim()
    )
      fail('missing rendered h1')
    for (const selector of [
      'title',
      'meta[name="description"]',
      'link[rel="canonical"]',
      'meta[property="og:title"]',
      'meta[property="og:url"]',
      'meta[property="og:description"]',
      'meta[name="twitter:title"]',
      'meta[name="twitter:description"]',
      'meta[name="twitter:url"]',
      'meta[name="robots"]',
      'meta[property="og:image"]',
      'meta[property="og:image:alt"]',
      'meta[property="og:image:width"]',
      'meta[property="og:image:height"]',
      'meta[property="og:locale"]',
    ]) {
      if (doc.querySelectorAll(selector).length !== 1) fail(`expected exactly one ${selector}`)
    }
    const title = doc.title.trim()
    if (!title || titles.has(title)) fail('empty or duplicate route title')
    titles.add(title)
    const description = doc.querySelector('meta[name="description"]').content.trim()
    if (!description || descriptions.has(description)) fail('empty or duplicate route description')
    descriptions.add(description)
    if (
      doc.querySelector('meta[property="og:title"]').content !== title ||
      doc.querySelector('meta[name="twitter:title"]').content !== title
    )
      fail('contradictory social title')
    if (
      doc.querySelector('meta[property="og:description"]').content !== description ||
      doc.querySelector('meta[name="twitter:description"]').content !== description
    )
      fail('contradictory social description')
    if (
      doc.querySelector('link[rel="canonical"]').getAttribute('href') !==
      `https://www.manatuner.app${route}`
    )
      fail('wrong canonical')
    if (
      doc.querySelector('meta[property="og:url"]').content !== `https://www.manatuner.app${route}`
    )
      fail('wrong social URL')
    for (const asset of doc.querySelectorAll(
      'script[src],link[rel="stylesheet"][href],link[rel="modulepreload"][href]'
    )) {
      const url = asset.getAttribute('src') || asset.getAttribute('href')
      if (url.startsWith('/') && !existsSync(join(dist, url))) fail(`missing asset ${url}`)
    }
    const url = origin + route
    const noindex = doc.querySelector('meta[name="robots"]').content.includes('noindex')
    if (
      noindex === indexable.includes(route) ||
      doc.querySelector('meta[name="bingbot"],meta[name="googlebot"]')
    )
      fail('ambiguous index policy')
    const image = new URL(doc.querySelector('meta[property="og:image"]').content)
    if (
      image.origin !== origin ||
      !existsSync(join(dist, image.pathname)) ||
      !doc.querySelector('meta[property="og:image"] + meta[property^="og:image:"]') ||
      !doc.querySelector('meta[property="og:image:alt"]').content.trim() ||
      doc.querySelector('meta[name="twitter:image"]')?.content !== image.href
    )
      fail('missing or inconsistent preview')
    const localized = [...doc.querySelectorAll('head link[hreflang]')]
    const lang = isFrench(route) ? 'fr' : 'en'
    if (
      doc.documentElement.lang.split('-')[0] !== lang ||
      doc.querySelector('meta[property="og:locale"]').content.split('_')[0] !== lang
    )
      fail('incorrect document language')
    {
      // Every page exists in both languages, so every page names its counterpart.
      const pair = Object.fromEntries(localized.map((el) => [el.hreflang, el.href]))
      if (
        localized.length !== 3 ||
        pair[lang] !== url ||
        pair['x-default'] !== pair.en ||
        !pair.en ||
        !pair.fr ||
        pair.en === pair.fr ||
        localized.some((el) => el.rel !== 'alternate')
      )
        fail('missing or wrong language alternatives')
      alternatives.set(url, pair)
    }
    if (
      doc.querySelector('.mt-calc') &&
      [...doc.querySelectorAll('.mt-calc select')].some(
        (select) => !select.querySelector('option[selected]')
      )
    )
      fail('missing selected value in the calculator snapshot')
    if (lang === 'fr') {
      const forgotten = readableTexts(doc).filter((text) => english(text).length)
      if (forgotten.length) fail(`English left on a French page: ${forgotten.join(' | ')}`)
    }
    const structuredData = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(
      (script) => JSON.parse(script.textContent)
    )
    const trail = structuredData.find((item) => item['@type'] === 'BreadcrumbList')?.itemListElement
    if (
      !['/', '/fr'].includes(route) &&
      !noindex &&
      (trail?.length !== (/^\/(library|fr\/bibliotheque)\//.test(route) ? 3 : 2) ||
        trail.at(-1).item !== url ||
        !trail.at(-1).name ||
        /^(library|fr|bibliotheque)\//.test(trail.at(-1).name))
    )
      fail('invalid navigation trail')
    const targets = [...doc.querySelectorAll('#root a[href]')].map(
      (el) => new URL(el.getAttribute('href'), url)
    )
    links.set(
      route,
      targets.filter((target) => target.origin === origin).map((target) => target.pathname)
    )
    const article = articles.get(route)
    const original = articles.get(route.replace(/^\/fr\/bibliotheque\//, '/library/'))
    if (original && !article) {
      // French page of an article: the original title stays, our description is translated.
      const structured = structuredData.find((value) => value.headline === original.title)
      if (
        !structured?.description ||
        doc.querySelector('#root h1')?.textContent.trim() !== original.title ||
        (original.language !== 'fr' && structured.description === original.description)
      )
        fail('French article page without its original title or its French description')
    }
    if (article) {
      const structured = structuredData.find((value) => value.headline === article.title)
      if (
        !structured ||
        structured.author?.name !== article.author ||
        structured.description !== article.description ||
        doc.querySelector('#root h1')?.textContent.trim() !== article.title
      )
        fail('editorial content disagrees with JSON')
    }
    dom.window.close()
  }
  for (const [url, pair] of alternatives) {
    for (const href of [pair.en, pair.fr]) {
      const other = alternatives.get(href)
      if (other?.en !== pair.en || other?.fr !== pair.fr)
        throw new Error(`HTML contract: non-reciprocal language links for ${url}`)
    }
  }
  // Start at home, following actual HTML anchors, never the sitemap.
  const reachable = new Set(['/'])
  for (const route of reachable) {
    for (const target of links.get(route) || []) {
      if (!links.has(target))
        throw new Error(`HTML contract: unknown page ${target} linked from ${route}`)
      reachable.add(target)
    }
  }
  const orphaned = indexable.filter((route) => !reachable.has(route))
  if (orphaned.length) throw new Error(`HTML contract: unreachable pages ${orphaned.join(', ')}`)
  const missing = new JSDOM(readFileSync(join(dist, '404.html'), 'utf8')).window.document
  if (
    !missing.querySelector('h1') ||
    !missing.querySelector('meta[name="robots"]')?.content.includes('noindex') ||
    missing.querySelector('link[rel="canonical"]')
  )
    throw new Error('HTML contract: 404 must have content, noindex and no homepage canonical')
  const config = JSON.parse(readFileSync('vercel.json', 'utf8'))
  if (config.rewrites?.length || config.routes?.length || config.cleanUrls !== true)
    throw new Error(
      'HTML contract: filesystem routing required; catch-all SPA rewrites are forbidden'
    )
  console.log(
    `HTML contract passed: ${routes.length} public routes, unique metadata, local assets, consistent editorial feeds and noindex 404. Vercel serves unmatched static paths with 404.html; local preview is not evidence of deployed routing.`
  )
  return routes
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  checkHtmlContract(process.argv[2]).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
