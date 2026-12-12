#!/usr/bin/env node
/**
 * QW3 — fail CI if eager/vendor chunks exceed measured budgets (post-T12).
 * Run after prerender. Reads dist/assets/*.js and the eager scripts of every rendered route.
 *
 * Budgets (raw bytes) — leave headroom after T12 split:
 *  - vendor-mui (material+emotion): 450 KB
 *  - vendor-mui-icons: 450 KB
 *  - vendor-react: 200 KB
 *  - any single chunk: 700 KB
 *  - sum of distinct eager local JavaScript assets per route: 1.6 MB
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { JSDOM } from 'jsdom'

const DIST = process.env.PRERENDER_DIST || join(process.cwd(), 'dist')
const ASSETS = join(DIST, 'assets')

const BUDGETS = {
  'vendor-mui': 450 * 1024,
  'vendor-mui-icons': 450 * 1024,
  'vendor-react': 200 * 1024,
  anyChunk: 700 * 1024,
  eagerJs: 1_600_000,
}

function main() {
  let files
  try {
    files = readdirSync(ASSETS).filter((f) => f.endsWith('.js'))
  } catch {
    console.error('check-bundle-budget: dist/assets missing — run build first')
    process.exit(1)
  }

  const sizes = files.map((f) => {
    const bytes = statSync(join(ASSETS, f)).size
    return { file: f, bytes }
  })

  const failures = []

  for (const { file, bytes } of sizes) {
    if (bytes > BUDGETS.anyChunk) {
      failures.push(
        `${file}: ${(bytes / 1024).toFixed(1)} KB > ${BUDGETS.anyChunk / 1024} KB any-chunk cap`
      )
    }
    for (const key of ['vendor-mui-icons', 'vendor-mui', 'vendor-react']) {
      if (
        (key === 'vendor-mui' ? /^vendor-mui-(?!icons-)/.test(file) : file.startsWith(`${key}-`)) &&
        bytes > BUDGETS[key]
      ) {
        failures.push(
          `${file}: ${(bytes / 1024).toFixed(1)} KB > ${BUDGETS[key] / 1024} KB (${key})`
        )
      }
    }
  }

  const htmlFiles = readdirSync(DIST, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => join(entry.parentPath, entry.name))
  if (!htmlFiles.length) failures.push('No HTML output found')
  const sourceMaps = readdirSync(DIST, { recursive: true }).filter((file) => file.endsWith('.map'))
  if (sourceMaps.length) failures.push(`Public source maps: ${sourceMaps.join(', ')}`)
  let largest = { bytes: 0, count: 0, route: '' }
  for (const file of htmlFiles) {
    const route = relative(DIST, file)
    const html = readFileSync(file, 'utf8')
    const dom = new JSDOM(html, { url: new URL(route, 'https://candidate.local/').href })
    const tags = dom.window.document.querySelectorAll(
      'script[src], link[rel~="modulepreload"][href], link[rel~="preload"][as="script"][href]'
    )
    const urls = new Set(
      [...tags]
        .map((tag) => new URL(tag.src || tag.href))
        .filter((url) => url.origin === 'https://candidate.local')
        .map((url) => url.pathname)
    )
    dom.window.close()
    let bytes = 0
    for (const url of urls) {
      try {
        bytes += statSync(join(DIST, url)).size
      } catch {
        failures.push(`${route}: missing eager asset ${url}`)
      }
    }
    if (bytes > largest.bytes) largest = { bytes, count: urls.size, route }
    if (bytes > BUDGETS.eagerJs)
      failures.push(`${route}: ${bytes} B eager JS > ${BUDGETS.eagerJs} B`)
  }
  console.log(
    `Largest eager JS: ${largest.bytes} B across ${largest.count} assets (${largest.route})`
  )

  // Report table
  console.log('Bundle budget check (QW3)')
  console.log(
    sizes
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 15)
      .map((s) => `  ${(s.bytes / 1024).toFixed(1).padStart(8)} KB  ${s.file}`)
      .join('\n')
  )

  if (failures.length) {
    console.error('\nBUDGET FAILURES:')
    for (const f of failures) console.error(' -', f)
    process.exit(1)
  }
  console.log('\nOK — all budgets within limits')
}

main()
