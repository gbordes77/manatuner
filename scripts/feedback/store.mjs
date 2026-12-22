import { createHash } from 'node:crypto'
import { BlobPreconditionFailedError, get, list, put } from '@vercel/blob'
import { safeComment } from '../../src/components/feedback/comment.mjs'

export function validFeedback({ answer, comment }) {
  return ['yes', 'partly', 'no'].includes(answer) && safeComment(comment)
}

// One object per UTC month. Creation cannot overwrite, updates require a matching
// ETag. Failed writes are never acknowledged. Don't fall back to [] on corruption.
export function blobStore(token, prefix) {
  if (!token || !['live', 'validation'].includes(prefix)) throw Error('Invalid feedback store')
  const options = { access: 'private', token }
  const path = (month) => `feedback/${prefix}/${month}.json`
  return {
    async read(month) {
      const file = await get(path(month), {
        ...options,
        useCache: false,
        abortSignal: AbortSignal.timeout(4500),
      })
      if (!file) return { rows: [] }
      const { rows, minute, count } = await new Response(file.stream).json()
      if (
        !file.blob.etag ||
        !Number.isSafeInteger(minute) ||
        !Number.isSafeInteger(count) ||
        !Array.isArray(rows) ||
        !rows.every(
          (row) =>
            ['yes', 'partly', 'no'].includes(row.answer) &&
            typeof row.comment === 'string' &&
            row.date.startsWith(month + '-') &&
            typeof row.receipt === 'string'
        )
      ) {
        throw Error('Invalid feedback file')
      }
      return { rows, minute, count, etag: file.blob.etag }
    },
    async save(month, ledger, etag) {
      try {
        await put(path(month), JSON.stringify(ledger), {
          ...options,
          addRandomSuffix: false,
          contentType: 'application/json',
          abortSignal: AbortSignal.timeout(5000),
          ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
        })
        return true
      } catch (error) {
        if (
          error instanceof BlobPreconditionFailedError ||
          (!etag && error.message?.includes('blob already exists'))
        )
          return false
        throw error
      }
    },
    async months() {
      const months = []
      let cursor
      do {
        const page = await list({
          token,
          prefix: `feedback/${prefix}/`,
          cursor,
          abortSignal: AbortSignal.timeout(5000),
        })
        for (const { pathname } of page.blobs) {
          const month = pathname.match(/\/(\d{4}-\d{2})\.json$/)?.[1]
          if (!month || pathname !== path(month)) throw Error('Unknown feedback file')
          months.push(month)
        }
        cursor = page.cursor
      } while (cursor)
      return months
    },
  }
}

export async function record(store, { answer, comment }, requestId, now) {
  const date = now.toISOString().slice(0, 10)
  const month = date.slice(0, 7)
  const minute = Math.floor(now.getTime() / 60000)
  // Generated per submission, never per browser. The digest only deduplicates retries.
  const receipt = createHash('sha256').update(requestId).digest('hex')
  // A retry just after UTC month rollover still belongs to the original record.
  if (date.endsWith('-01')) {
    const lastMonth = new Date(now.getTime() - 86400000).toISOString().slice(0, 7)
    const previous = (await store.read(lastMonth)).rows.find((row) => row.receipt === receipt)
    if (previous) return previous.answer === answer && previous.comment === comment ? 204 : 409
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const current = await store.read(month)
    const previous = current.rows.find((row) => row.receipt === receipt)
    if (previous) return previous.answer === answer && previous.comment === comment ? 204 : 409
    const today = current.rows.filter((row) => row.date === date)
    const count = minute <= current.minute ? current.count : 0
    // A hard, shared ceiling of 1,395 successful writes in 31 days per environment.
    if (count >= 3 || today.length >= 45) return 429
    const rows = [...current.rows, { date, answer, comment, receipt }]
    if (await store.save(month, { rows, minute, count: count + 1 }, current.etag)) return 204
  }
  return 503
}
