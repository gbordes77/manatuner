import { blobStore, record, validFeedback } from '../scripts/feedback/store.mjs'

function empty(status) {
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
  if (status === 405) headers.Allow = 'POST'
  return new Response(null, { status, headers })
}

async function parse(request) {
  if (!request.body || Number(request.headers.get('content-length')) > 2048) return
  const reader = request.body.getReader()
  const bytes = new Uint8Array(2048)
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (length + value.length > bytes.length) {
        void reader.cancel().catch(() => {})
        return
      }
      bytes.set(value, length)
      length += value.length
    }
    const body = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length))
    )
    if (!body || Object.keys(body).sort().join(',') !== 'answer,comment' || !validFeedback(body))
      return
    return { answer: body.answer, comment: body.comment.trim() }
  } catch {
    return
  } finally {
    reader.releaseLock()
  }
}

export function collector(origins, getStore) {
  // Cheap process-level guard before Blob. The durable minute and daily limits
  // are shared across instances. No IP, cookie, referrer or browser fingerprint.
  let minute
  let requests = 0
  let limitedUntil = 0
  return async (request) => {
    if (request.method !== 'POST') return empty(405)
    const url = new URL(request.url)
    const h = request.headers
    if (
      url.pathname !== '/api/feedback' ||
      url.search ||
      !origins.includes(url.origin) ||
      h.get('origin') !== url.origin ||
      h.get('sec-fetch-site') !== 'same-origin' ||
      h.get('sec-fetch-mode') !== 'cors' ||
      h.get('sec-fetch-dest') !== 'empty' ||
      h.has('cookie') ||
      h.has('authorization') ||
      h.has('referer')
    )
      return empty(403)
    const id = h.get('idempotency-key')
    if (
      h.get('content-type') !== 'application/json' ||
      h.has('content-encoding') ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id ?? '')
    )
      return empty(400)
    const feedback = await parse(request)
    if (!feedback) return empty(400)
    const now = new Date()
    const bucket = Math.floor(now.getTime() / 60000)
    if (minute !== bucket) {
      minute = bucket
      requests = 0
    }
    if (++requests > 15 || now.getTime() < limitedUntil) return empty(429)
    try {
      const status = await record(getStore(), feedback, id, now)
      if (status === 429) limitedUntil = (bucket + 1) * 60000
      return empty(status)
    } catch {
      return empty(503)
    }
  }
}

const receive = collector(['https://www.manatuner.app', 'https://manatuner.app'], () =>
  blobStore(process.env.BLOB_READ_WRITE_TOKEN, 'live')
)

export default {
  async fetch(request) {
    if (process.env.VERCEL_ENV !== 'production' || !process.env.BLOB_READ_WRITE_TOKEN)
      return empty(404)
    return receive(request)
  },
}
