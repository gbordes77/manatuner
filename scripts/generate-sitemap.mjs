import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadEditorialModule } from './generate-library-feeds.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const origin = 'https://www.manatuner.app'

export function generateSitemap(articles, routes, outputDir) {
  const entries = routes
    .filter((route) => !['/my-analyses', '/fr/mes-analyses'].includes(route))
    .map((route) => `  <url><loc>${origin}${route}</loc></url>`)
  writeFileSync(
    join(outputDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`
  )
  console.log(`[sitemap] ${entries.length} public routes for ${articles.length} articles`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  Promise.all([loadEditorialModule(), loadEditorialModule(join(root, 'src/utils/prerenderLib.ts'))])
    .then(([{ articlesReferenceSeed }, { buildPrerenderRoutes }]) =>
      generateSitemap(
        articlesReferenceSeed,
        buildPrerenderRoutes(articlesReferenceSeed).routes,
        join(root, 'public')
      )
    )
    .catch((error) => {
      console.error(error)
      process.exitCode = 1
    })
}
