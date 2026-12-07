const endpointPath = '/api/metrics/analysis-completed'

function emptyResponse(status, headers) {
  return new Response(null, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  })
}

function redisConfig(env) {
  const { VERCEL_ENV, UPSTASH_REDIS_REST_TOKEN: token } = env
  if (
    env.ANALYSIS_METRICS_ENABLED !== 'true' ||
    (VERCEL_ENV !== 'production' && VERCEL_ENV !== 'preview') ||
    !token ||
    /[^\x21-\x7e]/.test(token)
  ) {
    return null
  }

  const url = URL.parse(env.UPSTASH_REDIS_REST_URL ?? '')
  if (!url || !/^https:\/\/[a-z\d-]+\.upstash\.io\/$/.test(url.href)) return null

  // Preview cannot write production keys even if credentials are scoped incorrectly.
  const prefix = VERCEL_ENV === 'preview' ? 'manatuner:preview:analyses:' : 'manatuner:analyses:'
  return { url, token, prefix }
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return emptyResponse(405, { Allow: 'POST' })

    const url = new URL(request.url)
    const { headers } = request
    // Fetch Metadata and Origin constrain browser traffic. Scripts can forge them.
    if (
      headers.get('Origin') !== url.origin ||
      headers.get('Sec-Fetch-Site') !== 'same-origin' ||
      headers.get('Sec-Fetch-Mode') !== 'cors' ||
      headers.get('Sec-Fetch-Dest') !== 'empty'
    ) {
      return emptyResponse(403)
    }

    const contentLength = headers.get('Content-Length')
    if (
      url.pathname !== endpointPath ||
      url.search ||
      headers.has('Cookie') ||
      headers.has('Referer') ||
      headers.has('Authorization') ||
      headers.has('Content-Type') ||
      headers.has('Transfer-Encoding') ||
      (contentLength !== null && contentLength !== '0')
    ) {
      return emptyResponse(400)
    }

    const keyDate = new Date().toISOString().slice(0, 10)
    const config = redisConfig(process.env)
    if (!config) return emptyResponse(404)

    // Some HTTP adapters provide a stream even for an empty request.
    if (request.body) {
      const reader = request.body.getReader()
      try {
        if (!(await reader.read()).done) {
          void reader.cancel().catch(() => {})
          return emptyResponse(400)
        }
      } catch {
        return emptyResponse(400)
      } finally {
        reader.releaseLock()
      }
    }

    try {
      const response = await fetch(config.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['INCR', `${config.prefix}${keyDate}`]),
        redirect: 'error',
        signal: AbortSignal.timeout(2500),
      })
      if (response.ok) {
        const { result } = await response.json()
        if (Number.isSafeInteger(result) && result > 0) return emptyResponse(204)
      }
    } catch {
      // Do not log request data or retry an increment with an unknown outcome.
    }
    return emptyResponse(503)
  },
}
