import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { collector } from '../../api/feedback.mjs'
import { blobStore } from './store.mjs'

export function localStore(scope) {
  const file = join(homedir(), 'Library/Application Support/ManaTuner/feedback.token')
  return blobStore(readFileSync(file, 'utf8').trim(), scope)
}

// Explicit local validation only. Never use a deployment's live namespace.
export function validationEndpoint(port) {
  const host = '127.0.0.1:' + port
  const origin = 'http://' + host
  const receive = collector([origin], () => localStore('validation'))
  return async (req, res) => {
    if (req.headers.host !== host || req.socket.remoteAddress !== '127.0.0.1') {
      res.writeHead(403).end()
      return
    }
    try {
      const result = await receive(
        new Request(origin + req.url, {
          method: req.method,
          headers: req.headers,
          body: req.method === 'POST' ? Readable.toWeb(req) : null,
          duplex: 'half',
        })
      )
      res.writeHead(result.status, Object.fromEntries(result.headers)).end()
    } catch {
      res.writeHead(400).end()
    }
  }
}
