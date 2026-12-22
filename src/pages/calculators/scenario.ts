import { cardsSeenByTurn, hypergeom, type PlayDraw } from '../../services/castability/hypergeom'
import type { Topic } from './routes'

export interface Scenario {
  size: number
  count: string
  turn: number
  copies: number
  draw: PlayDraw
}

// Numbers to test, never a deck recommendation. Size means drawable cards.
export const populations = {
  lands: [60, 40],
  sources: [60, 40, 99, 98],
  commander: [99, 98],
}

export function example(topic: Topic, size = populations[topic][0]): Scenario {
  const sources = topic === 'sources'
  const edh = size === 99 || size === 98
  return {
    size,
    count: sources ? (size === 40 ? '8' : '20') : edh ? '36' : size === 40 ? '16' : '23',
    turn: sources ? 2 : edh ? 4 : 3,
    copies: sources ? 2 : 1,
    draw: edh ? 'DRAW' : 'PLAY',
  }
}

export function compareDraws(topic: Topic, s: Scenario) {
  const { size, count, turn, copies, draw } = s
  const hits = Number(count)
  if (
    !populations[topic].includes(size) ||
    !/^\d{1,2}$/.test(count) ||
    hits >= size ||
    !Number.isInteger(turn) ||
    turn < 1 ||
    turn > 8 ||
    ![1, 2, 3].includes(copies) ||
    (topic !== 'sources' && copies !== 1) ||
    !['PLAY', 'DRAW'].includes(draw)
  )
    return null

  const seen = cardsSeenByTurn(turn, draw)
  const target = topic === 'sources' ? copies : turn
  // A guaranteed event is exactly one even at the edge of floating-point precision.
  const odds = (n: number) =>
    seen - (size - n) >= target ? 1 : hypergeom.atLeast(size, n, seen, target)
  const base = odds(hits)
  const plus = odds(hits + 1)
  return { hits, seen, target, base, plus, delta: plus - base }
}

// Only numeric scenario settings may leave this page. Never forward a deck fragment or a query.
export function scenarioHash(s: Scenario) {
  return `#odds=${s.size}.${Number(s.count)}.${s.turn}.${s.copies}.${s.draw === 'DRAW' ? 1 : 0}`
}

export function readScenario(topic: Topic, hash: string): Scenario | null {
  const match = /^#odds=(\d{2})\.(\d{1,2})\.([1-8])\.([1-3])\.([01])$/.exec(hash)
  if (!match) return null
  const [, size, count, turn, copies, draw] = match
  const parsed: Scenario = {
    size: Number(size),
    count,
    turn: Number(turn),
    copies: Number(copies),
    draw: draw === '1' ? 'DRAW' : 'PLAY',
  }
  return compareDraws(topic, parsed) ? parsed : null
}
