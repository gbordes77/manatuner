import { msg, msgf } from '../i18n/message'

export const CARD_SERVICE_DOWN = msg(
  'Scryfall, the card service, is not answering. Your list is fine and has been kept. Try again in a minute.'
)

/** Shared deadlines for Scryfall requests, including retries and response bodies. */
export class HttpTimeoutError extends Error {
  readonly name = 'HttpTimeoutError'
  constructor(message: string = msg('Request timed out')) {
    super(message)
    Object.setPrototypeOf(this, HttpTimeoutError.prototype)
  }
}

/** The card service refused or did not answer: the player's list is not the problem. */
export class CardServiceError extends Error {
  readonly name = 'CardServiceError'
  constructor() {
    super(CARD_SERVICE_DOWN)
    Object.setPrototypeOf(this, CardServiceError.prototype)
  }
}

export class HttpError extends Error {
  readonly name = 'HttpError'
  constructor(
    readonly status: number,
    message = `HTTP ${status}`
  ) {
    super(message)
    Object.setPrototypeOf(this, HttpError.prototype)
  }
}

export interface FetchWithTimeoutOptions {
  /** Total budget across attempts, backoff and (for JSON requests) body; default 8000 ms. */
  timeoutMs?: number
  /** Retries after first attempt; only 429 and 5xx. Default one retry. */
  retries?: number
  signal?: AbortSignal
}

export function throwIfAborted(signal?: AbortSignal | null): void {
  if (signal?.aborted) {
    // Our global deadline must remain distinguishable from a user cancellation.
    if (signal.reason instanceof HttpTimeoutError) throw signal.reason
    throw new DOMException(msg('The operation was aborted.'), 'AbortError')
  }
}

export function isCancellation(error: unknown): boolean {
  return (
    (error instanceof Error || error instanceof DOMException) &&
    (error.name === 'AbortError' || error instanceof HttpTimeoutError)
  )
}

/** Reject even when an underlying implementation ignores AbortSignal; detach on settlement. */
export function abortable<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      try {
        throwIfAborted(signal)
      } catch (error) {
        reject(error)
      }
    }
    signal.addEventListener('abort', onAbort, { once: true })
    operation.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort))
    if (signal.aborted) onAbort()
  })
}

export async function abortableDelay(ms: number, signal?: AbortSignal): Promise<void> {
  throwIfAborted(signal)
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const delay = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, Math.min(ms, 2_147_483_647))
    })
    await (signal ? abortable(delay, signal) : delay)
  } finally {
    clearTimeout(timer)
  }
}

/** One deadline and cancellation lineage across every nested operation. */
export async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  externalSignal?: AbortSignal | null
): Promise<T> {
  throwIfAborted(externalSignal)
  const controller = new AbortController()
  const onAbort = () => controller.abort(externalSignal?.reason)
  externalSignal?.addEventListener('abort', onAbort, { once: true })
  const timer = setTimeout(
    () =>
      controller.abort(
        new HttpTimeoutError(msgf('Request timed out after {timeoutMs}ms', { timeoutMs }))
      ),
    timeoutMs
  )
  try {
    return await abortable(operation(controller.signal), controller.signal)
  } finally {
    clearTimeout(timer)
    externalSignal?.removeEventListener('abort', onAbort)
  }
}

function parseRetryAfterMs(header: string | null, attempt: number): number {
  const fallback = 500 * (attempt + 1)
  if (!header) return fallback
  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000
  const date = Date.parse(header)
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : fallback
}

// One queue for every API consumer (collection, fallback, metadata, images, retries).
// The browser provides User-Agent; Accept is explicit below. No proxy or deck upload.
// Scryfall allows two card requests per second, then refuses everything for 30 seconds.
const SCRYFALL_REQUEST_INTERVAL_MS = 550
let scryfallQueue: Promise<unknown> = Promise.resolve()
let scryfallNextRequestAt = 0

function pacedScryfallFetch(
  url: string,
  init: RequestInit,
  signal: AbortSignal,
  attempt: number
): Promise<Response> {
  const queued = scryfallQueue.then(async () => {
    throwIfAborted(signal)
    while (scryfallNextRequestAt > Date.now()) {
      await abortableDelay(scryfallNextRequestAt - Date.now(), signal)
    }
    throwIfAborted(signal)
    const headers = new Headers(init.headers)
    if (!headers.has('Accept')) headers.set('Accept', 'application/json;q=0.9,*/*;q=0.8')
    const requestInit = { ...init, headers, signal }
    throwIfAborted(signal)
    // Anchor spacing to dispatch, after potentially costly first-use preparation.
    scryfallNextRequestAt = Date.now() + SCRYFALL_REQUEST_INTERVAL_MS
    const response = await abortable(fetch(url, requestInit), signal)
    throwIfAborted(signal)
    // Even the last allowed attempt slows subsequent requests after throttling.
    if (response.status === 429 || response.status === 503) {
      scryfallNextRequestAt = Math.max(
        scryfallNextRequestAt,
        Date.now() + parseRetryAfterMs(response.headers.get('Retry-After'), attempt)
      )
    }
    return response
  })
  // A failed/cancelled request must never poison the queue for subsequent analyses.
  scryfallQueue = queued.catch(() => {})
  return abortable(queued, signal)
}

async function request<T>(
  url: string,
  init: RequestInit,
  options: FetchWithTimeoutOptions,
  consume: (response: Response, signal: AbortSignal) => Promise<T>
): Promise<T> {
  const { timeoutMs = 8000, retries = 1 } = options
  const deadline = Date.now() + timeoutMs
  return withTimeout(
    async (signal) => {
      for (let attempt = 0; ; attempt++) {
        throwIfAborted(signal)
        const response = url.startsWith('https://api.scryfall.com/')
          ? await pacedScryfallFetch(url, init, signal, attempt)
          : await abortable(fetch(url, { ...init, signal }), signal)
        throwIfAborted(signal)
        if (
          (response.status === 429 || (response.status >= 500 && response.status <= 599)) &&
          attempt < retries &&
          // A pause longer than the time left is a refusal: say so now, do not wait for nothing.
          parseRetryAfterMs(response.headers.get('Retry-After'), attempt) < deadline - Date.now()
        ) {
          // Release the discarded body before retrying.
          void response.body?.cancel().catch(() => {})
          await abortableDelay(
            parseRetryAfterMs(response.headers.get('Retry-After'), attempt),
            signal
          )
          continue
        }
        return consume(response, signal)
      }
    },
    timeoutMs,
    options.signal ?? init.signal
  )
}

/** Header-only compatibility API; JSON consumers should use fetchJsonWithTimeout. */
export function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  options: FetchWithTimeoutOptions = {}
): Promise<Response> {
  return request(url, init, options, async (response) => response)
}

/** Consume successful JSON under the same deadline as fetch and Retry-After. */
export function fetchJsonWithTimeout<T = unknown>(
  url: string,
  init: RequestInit = {},
  options: FetchWithTimeoutOptions = {}
): Promise<{ response: Response; data: T | undefined }> {
  return request(url, init, options, async (response, signal) => {
    const data = response.ok ? await abortable(response.json() as Promise<T>, signal) : undefined
    if (!response.ok) void response.body?.cancel().catch(() => {})
    throwIfAborted(signal)
    return { response, data }
  })
}
