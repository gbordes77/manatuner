/// <reference lib="webworker" />
/**
 * Mulligan Archetype Worker
 *
 * Runs `analyzeWithArchetype` (Monte Carlo + Bellman backward induction) off
 * the main thread. Bundled by Vite via the `?worker` import suffix, so the
 * worker module enjoys the same TypeScript + module graph as the rest of the
 * app — no need to duplicate code into a vanilla `.js` file.
 *
 * Audit fix H1 (2026-04-13): on iOS Safari and mid-range Android, running 50k
 * iterations on the main thread froze the UI for 2-8 s and triggered "page
 * unresponsive" prompts. With this worker, the simulation is non-blocking and
 * cancellable (terminate the worker).
 */

import type { DeckCard } from '../services/deckAnalyzer'
import {
  analyzeWithArchetype,
  type AdvancedMulliganResult,
  type Archetype,
} from '../services/mulliganSimulatorAdvanced'
import { msg, msgf } from '../i18n/message'

export interface MulliganWorkerRequest {
  id: number
  cards: DeckCard[]
  archetype: Archetype
  iterations: number
  multiplayer?: boolean
  seed?: number
}

export interface MulliganWorkerSuccess {
  id: number
  ok: true
  result: AdvancedMulliganResult
}

export interface MulliganWorkerFailure {
  id: number
  ok: false
  error: string
}

export interface MulliganWorkerStarted {
  id: number
  type: 'started'
}

export type MulliganWorkerResponse =
  | MulliganWorkerSuccess
  | MulliganWorkerFailure
  | MulliganWorkerStarted

/** T15: hard bounds on Monte Carlo iterations (worker isolation). */
export const MULLIGAN_ITERATIONS_MIN = 1000
export const MULLIGAN_ITERATIONS_MAX = 200_000

export function clampMulliganIterations(raw: number): {
  iterations: number
  warning?: string
} {
  if (!Number.isFinite(raw)) {
    return {
      iterations: MULLIGAN_ITERATIONS_MIN,
      warning: msgf('iterations non-finite; clamped to {MULLIGAN_ITERATIONS_MIN}', {
        MULLIGAN_ITERATIONS_MIN,
      }),
    }
  }
  const n = Math.floor(raw)
  if (n < MULLIGAN_ITERATIONS_MIN) {
    return {
      iterations: MULLIGAN_ITERATIONS_MIN,
      warning: `iterations ${n} < ${MULLIGAN_ITERATIONS_MIN}; clamped`,
    }
  }
  if (n > MULLIGAN_ITERATIONS_MAX) {
    return {
      iterations: MULLIGAN_ITERATIONS_MAX,
      warning: `iterations ${n} > ${MULLIGAN_ITERATIONS_MAX}; clamped`,
    }
  }
  return { iterations: n }
}

const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.addEventListener('message', (event: MessageEvent<MulliganWorkerRequest>) => {
  const { id, cards, archetype, iterations: rawIterations } = event.data
  try {
    ctx.postMessage({ id, type: 'started' } satisfies MulliganWorkerStarted)
    const { iterations, warning } = clampMulliganIterations(rawIterations)
    const result = analyzeWithArchetype(cards, archetype, iterations, {
      multiplayer: event.data.multiplayer,
      seed: event.data.seed,
    })
    const response: MulliganWorkerSuccess & { warning?: string } = {
      id,
      ok: true,
      result,
      ...(warning ? { warning } : {}),
    }
    ctx.postMessage(response)
  } catch (err) {
    const response: MulliganWorkerFailure = {
      id,
      ok: false,
      error: err instanceof Error ? err.message : msg('Unknown analysis error'),
    }
    ctx.postMessage(response)
  }
})
