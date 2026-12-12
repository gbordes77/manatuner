import { afterEach, expect, it, vi } from 'vitest'
import { calculatePhysical, type PhysicalArgs } from '../castability/physicalWorkerClient'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

it('terminates active work, prioritizes visible rows and ignores late replies', async () => {
  const workers: FakeWorker[] = []
  class FakeWorker {
    onmessage: ((event: { data: unknown }) => void) | null = null
    postMessage = vi.fn()
    terminate = vi.fn()
    constructor() {
      workers.push(this)
    }
  }
  vi.stubGlobal('Worker', FakeWorker)
  const args: PhysicalArgs = [
    { deckSize: 60, totalLands: 24, landColorSources: {} },
    { mv: 1, generic: 1, pips: {} },
    1,
  ]
  const controller = new AbortController()
  const abandoned = calculatePhysical(args, controller.signal)
  const rejection = expect(abandoned).rejects.toMatchObject({ name: 'AbortError' })
  const background = calculatePhysical([args[0], args[1], 3], undefined, false)
  const visible = calculatePhysical([args[0], args[1], 2])
  controller.abort()
  await rejection
  expect(workers[0].terminate).toHaveBeenCalledOnce()
  expect(workers[1].postMessage.mock.calls[0][0].args[2]).toBe(2)
  const late = { status: 'exact', p1: 0, p2: 0, histories: 0 }
  const real = { ...late, p2: 0.25 }
  workers[0].onmessage?.({ data: { kind: 'physical', result: late } })
  workers[1].onmessage?.({ data: { kind: 'physical', result: real } })
  expect(await visible).toEqual(real)
  expect(workers[1].postMessage.mock.calls[1][0].args[2]).toBe(3)
  workers[1].onmessage?.({ data: { kind: 'physical', result: late } })
  expect(await background).toEqual(late)
})
