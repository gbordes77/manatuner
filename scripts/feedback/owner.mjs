import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { localStore } from './local.mjs'

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/dashboard.css', ['dashboard.css', 'text/css']],
  ['/dashboard.mjs', ['dashboard.mjs', 'text/javascript']],
  ['/summary.mjs', ['summary.mjs', 'text/javascript']],
])

async function loadRows(scope) {
  const store = localStore(scope)
  const rows = []
  for (const month of (await store.months()).sort().reverse()) {
    const ledger = await store.read(month)
    if (!ledger.etag) throw Error('Incomplete data')
    for (const { date, answer, comment } of ledger.rows.reverse())
      rows.push({ date, answer, comment })
  }
  return rows
}

// Separate process and origin, outside the public Vite build. The one-time
// launch code authorizes one tab; no Blob credentials ever enter the page.
export async function ownerServer(read = loadRows) {
  const secret = () => randomBytes(32).toString('base64url')
  let launch = secret()
  const session = secret()
  const expires = Date.now() + 60_000
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    )
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('X-Robots-Tag', 'noindex, nofollow')
    const host = '127.0.0.1:' + server.address().port
    if (req.headers.host !== host) return res.writeHead(403).end()
    const asset = assets.get(req.url)
    if (asset && req.method === 'GET') {
      res.setHeader('Content-Type', asset[1])
      return res.end(readFileSync(new URL(asset[0], import.meta.url)))
    }
    if (
      req.method !== 'POST' ||
      req.headers.origin !== 'http://' + host ||
      req.headers['sec-fetch-site'] !== 'same-origin'
    )
      return res.writeHead(403).end()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    if (
      req.url === '/session' &&
      launch &&
      Date.now() < expires &&
      req.headers.authorization === 'Bearer ' + launch
    ) {
      launch = ''
      return res.end(JSON.stringify({ session }))
    }
    if (req.headers.authorization !== 'Bearer ' + session) return res.writeHead(403).end()
    if (!['/live', '/validation'].includes(req.url)) return res.writeHead(404).end()
    try {
      res.end(JSON.stringify(await read(req.url.slice(1))))
    } catch {
      res.writeHead(503).end()
    }
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  return { server, url: 'http://127.0.0.1:' + server.address().port + '/#' + launch }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { server, url } = await ownerServer()
  const mode = process.argv.includes('--validation') ? 'validation' : 'live'
  execFile('open', ['-a', 'Google Chrome', url + '.' + mode], (error) => {
    if (error) {
      console.error('Ouverture de Chrome impossible.')
      server.close()
    }
  })
  console.log(
    'Tableau privé ouvert dans Chrome. Fermeture automatique dans deux heures. Ctrl+C pour arrêter.'
  )
  setTimeout(() => server.close(), 2 * 60 * 60 * 1000).unref()
}
