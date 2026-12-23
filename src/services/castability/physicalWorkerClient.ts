import type { compareTempoImpact } from '../manaCalculator'
import { throwIfAborted } from '../http'
import type { physicalManaProbability } from './physicalManaEngine'
import { msg } from '../../i18n/message'

export type PhysicalArgs = Parameters<typeof physicalManaProbability>
export type PhysicalResult = ReturnType<typeof physicalManaProbability>

type TempoArgs = Parameters<typeof compareTempoImpact>
type TempoResult = ReturnType<typeof compareTempoImpact>
export type PhysicalWorkerRequest =
  | { kind: 'physical'; args: PhysicalArgs }
  | { kind: 'tempo'; args: TempoArgs }
type WorkerReply =
  | { kind: 'physical'; result: PhysicalResult }
  | { kind: 'tempo'; result: TempoResult }

interface Job {
  request: PhysicalWorkerRequest
  visible: boolean
  complete: (reply?: WorkerReply) => void
}

const queue: Job[] = []
let worker: Worker | undefined
let active: Job | undefined

function nextJob() {
  if (active || queue.length === 0) return
  const visible = queue.findIndex((job) => job.visible)
  const [job] = queue.splice(Math.max(0, visible), 1)
  active = job

  const fail = () => {
    worker?.terminate()
    worker = undefined
    job.complete()
  }

  try {
    worker ??= new Worker(new URL('../../workers/physicalMana.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      if (active === job) job.complete(event.data)
    }
    worker.onerror = (event) => {
      event.preventDefault()
      if (active === job) fail()
    }
    worker.onmessageerror = () => {
      if (active === job) fail()
    }
    worker.postMessage(job.request)
  } catch {
    fail()
  }
}

export async function calculatePhysical(
  args: PhysicalArgs,
  signal?: AbortSignal,
  visible = true
): Promise<PhysicalResult> {
  throwIfAborted(signal)
  if (typeof Worker === 'undefined') {
    // Preserve the non-browser entry point used by the numerical test runners.
    const { physicalManaProbability } = await import('./physicalManaEngine')
    throwIfAborted(signal)
    return physicalManaProbability(...args)
  }
  const reply = await enqueue({ kind: 'physical', args }, visible, signal)
  return reply?.kind === 'physical'
    ? reply.result
    : { status: 'unsupported', reason: msg('Exact calculation worker is unavailable') }
}

export async function calculateTempo(
  args: TempoArgs,
  signal: AbortSignal
): Promise<TempoResult | undefined> {
  throwIfAborted(signal)
  if (typeof Worker === 'undefined') {
    const { compareTempoImpact } = await import('../manaCalculator')
    throwIfAborted(signal)
    return compareTempoImpact(...args)
  }
  const reply = await enqueue({ kind: 'tempo', args }, true, signal)
  return reply?.kind === 'tempo' ? reply.result : undefined
}

function enqueue(request: PhysicalWorkerRequest, visible: boolean, signal?: AbortSignal) {
  return new Promise<WorkerReply | undefined>((resolve, reject) => {
    const cancel = () => {
      if (active === job) {
        worker?.terminate()
        worker = undefined
      } else {
        const index = queue.indexOf(job)
        if (index >= 0) queue.splice(index, 1)
      }
      job.complete()
    }
    const job: Job = {
      request,
      visible,
      complete(result) {
        signal?.removeEventListener('abort', cancel)
        if (active === job) active = undefined
        if (signal?.aborted) reject(signal.reason)
        else resolve(result)
        nextJob()
      },
    }
    signal?.addEventListener('abort', cancel, { once: true })
    queue.push(job)
    nextJob()
  })
}
