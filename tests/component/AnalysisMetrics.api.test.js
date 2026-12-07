import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import handler from '../../api/metrics/analysis-completed.mjs'

const origin = 'https://www.example.test'
const path = '/api/metrics/analysis-completed'
const restUrl = 'https://redis-example.upstash.io/'
const token = 'example-test-token'
const request = ({ method = 'POST', headers: extraHeaders, target = path, ...options } = {}) =>
  new Request(`${origin}${target}`, {
    method,
    headers: {
      Origin: origin,
      'Sec-Fetch-Site': 'same-origin',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Dest': 'empty',
      'Content-Length': '0',
      ...extraHeaders,
    },
    ...options,
  })

describe('analysis completion endpoint', () => {
  let redis
  beforeEach(() => {
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('ANALYSIS_METRICS_ENABLED', 'true')
    vi.stubEnv('UPSTASH_REDIS_REST_URL', restUrl)
    vi.stubEnv('UPSTASH_REDIS_REST_TOKEN', token)
    redis = vi.fn().mockImplementation(async () => Response.json({ result: 1 }))
    vi.stubGlobal('fetch', redis)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  it.each(['GET', 'HEAD', 'OPTIONS', 'PUT'])(
    'refuses %s without contacting Redis',
    async (method) => {
      const response = await handler.fetch(request({ method }))
      expect(response.status).toBe(405)
      expect(response.headers.get('Allow')).toBe('POST')
      expect(redis).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['Origin', 'https://other.example.test'],
    ['Origin', 'null'],
    ['Origin', ''],
    ['Sec-Fetch-Site', 'same-site'],
    ['Sec-Fetch-Site', ''],
    ['Sec-Fetch-Mode', 'navigate'],
    ['Sec-Fetch-Dest', 'document'],
  ])('refuses unexpected %s: %s', async (name, value) => {
    const response = await handler.fetch(request({ headers: { [name]: value } }))
    expect(response.status).toBe(403)
    expect(redis).not.toHaveBeenCalled()
  })

  it.each([
    ['Content-Length', '1'],
    ['Content-Type', 'text/plain'],
    ['Transfer-Encoding', 'chunked'],
    ['Cookie', 'example=1'],
    ['Referer', `${origin}/analyzer`],
    ['Authorization', 'Bearer example'],
  ])('refuses unexpected request header %s', async (name, value) => {
    const response = await handler.fetch(request({ headers: { [name]: value } }))
    expect(response.status).toBe(400)
    expect(redis).not.toHaveBeenCalled()
  })

  it('refuses a query string or a body even without a payload header', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([1]))
        controller.close()
      },
    })
    const streamedRequest = request({ body: stream, duplex: 'half' })
    streamedRequest.headers.delete('Content-Length')
    expect((await handler.fetch(request({ target: `${path}?value=1` }))).status).toBe(400)
    expect((await handler.fetch(streamedRequest)).status).toBe(400)
    expect(redis).not.toHaveBeenCalled()
  })

  it.each([
    ['ANALYSIS_METRICS_ENABLED', undefined],
    ['ANALYSIS_METRICS_ENABLED', 'false'],
    ['VERCEL_ENV', undefined],
    ['VERCEL_ENV', 'development'],
    ['UPSTASH_REDIS_REST_URL', undefined],
    ['UPSTASH_REDIS_REST_URL', 'http://redis-example.upstash.io'],
    ['UPSTASH_REDIS_REST_URL', 'https://redis-example.upstash.io.evil.test'],
    ['UPSTASH_REDIS_REST_TOKEN', undefined],
    ['UPSTASH_REDIS_REST_TOKEN', ' '],
  ])(
    'does not write with %s set to %s, even if the client flag is enabled',
    async (name, value) => {
      vi.stubEnv('VITE_ANALYSIS_METRICS_ENABLED', 'true')
      vi.stubEnv(name, value)
      expect((await handler.fetch(request())).status).toBe(404)
      expect(redis).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['production', '2026-12-07T00:01:00+01:00', 'manatuner:analyses:2026-12-06'],
    ['production', '2026-12-07T00:00:00Z', 'manatuner:analyses:2026-12-07'],
    ['preview', '2026-12-07T00:00:00Z', 'manatuner:preview:analyses:2026-12-07'],
  ])('increments exactly one %s key at %s', async (environment, date, key) => {
    vi.stubEnv('VERCEL_ENV', environment)
    vi.setSystemTime(new Date(date))
    const response = await handler.fetch(request())
    expect(response.status).toBe(204)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.text()).toBe('')
    expect(redis).toHaveBeenCalledExactlyOnceWith(new URL(restUrl), {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['INCR', key]),
      redirect: 'error',
      signal: expect.any(AbortSignal),
    })
  })

  it('returns an empty 503 and does not retry if the Redis request fails', async () => {
    redis.mockRejectedValueOnce(new Error('Redis unavailable'))
    const response = await handler.fetch(request())
    expect(response.status).toBe(503)
    expect(await response.text()).toBe('')
    expect(redis).toHaveBeenCalledTimes(1)
  })

  it('does not treat a Redis error response as a completed increment', async () => {
    redis.mockResolvedValueOnce(Response.json({ error: 'Invalid command' }))
    expect((await handler.fetch(request())).status).toBe(503)
    expect(redis).toHaveBeenCalledTimes(1)
  })
})
