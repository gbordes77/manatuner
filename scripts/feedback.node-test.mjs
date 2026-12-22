import { test } from 'node:test'
import assert from 'node:assert/strict'
import { collector } from '../api/feedback.mjs'
import { ownerServer } from './feedback/owner.mjs'
import { record } from './feedback/store.mjs'
import { summarize } from './feedback/summary.mjs'

const origin = 'https://www.manatuner.app'
const vote = { answer: 'yes', comment: '' }

function memoryStore() {
  const files = new Map()
  return {
    async read(month) {
      return files.get(month) ?? { rows: [] }
    },
    async save(month, ledger, etag) {
      if (files.get(month)?.etag !== etag) return false
      files.set(month, { ...ledger, etag: crypto.randomUUID() })
      return true
    },
  }
}

function request(body = vote, headers = {}, path = '') {
  return new Request(origin + '/api/feedback' + path, {
    method: 'POST',
    headers: {
      origin,
      'sec-fetch-site': 'same-origin',
      'sec-fetch-mode': 'cors',
      'sec-fetch-dest': 'empty',
      'content-type': 'application/json',
      'idempotency-key': crypto.randomUUID(),
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

test('collector refuses reads, cross-site, personal metadata, lists and malformed content before storage', async () => {
  let opened = 0
  const receive = collector([origin], () => {
    opened++
    return memoryStore()
  })
  assert.equal((await receive(new Request(origin + '/api/feedback'))).status, 405)
  for (const headers of [
    { origin: 'https://example.com' },
    { 'sec-fetch-site': 'cross-site' },
    { cookie: 'x=1' },
    { referer: origin },
    { authorization: 'test' },
  ]) {
    assert.equal((await receive(request(vote, headers))).status, 403)
  }
  assert.equal((await receive(request(vote, {}, '?deck=1'))).status, 403)
  for (const body of [
    { ...vote, deckList: '4 Island' },
    { answer: 'maybe', comment: '' },
    { ...vote, comment: 42 },
    'bad',
    ' '.repeat(2050) + JSON.stringify(vote),
  ]) {
    assert.equal((await receive(request(body))).status, 400)
  }
  for (const comment of [
    '4 Opt\n56 Island',
    'Deck 4x Opt 56 Island',
    'See 24 Plains, 36 Savannah Lions',
    'My deck: 24 plains 36 savannah lions',
    'Contact +33 6 00 00 00 00',
    '＃ｄ＝abc',
    'example@domain.com',
    'https://example.com',
    'x'.repeat(281),
  ]) {
    assert.equal((await receive(request({ ...vote, comment }))).status, 400)
  }
  assert.equal(opened, 0)
})

test('only explicit fields stored, independent identical replies accepted, retry deduplicated', async () => {
  const store = memoryStore()
  const receive = collector([origin], () => store)
  const headers = { 'idempotency-key': crypto.randomUUID() }
  const comment = 'I went from 24 to 25 lands.'
  for (const h of [headers, headers, {}]) {
    const response = await receive(request({ ...vote, comment }, h))
    assert.equal(response.status, 204)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(await response.text(), '')
  }
  assert.equal((await receive(request(vote, headers))).status, 409)
  const { rows } = await store.read(new Date().toISOString().slice(0, 7))
  assert.equal(rows.length, 2)
  assert.deepEqual(Object.keys(rows[0]).sort(), ['answer', 'comment', 'date', 'receipt'])
  assert.notEqual(rows[0].receipt, headers['idempotency-key'])
  assert.equal(
    (await receive(request({ ...vote, comment: 'Commander: add partners.' }))).status,
    204
  )
  assert.equal((await receive(request(vote))).status, 429)
})

test('no false success or error detail when persistence is unavailable', async () => {
  const receive = collector([origin], () => {
    throw Error('private')
  })
  const response = await receive(request())
  assert.equal(response.status, 503)
  assert.equal(await response.text(), '')
})

test('optimistic concurrency, global minute and daily ceilings, month rollover', async () => {
  const store = memoryStore()
  const now = new Date('2026-01-31T23:59:55Z')
  const insert = (id, at = now) => record(store, vote, id, at)
  assert.deepEqual(await Promise.all(['a', 'b', 'c'].map((id) => insert(id))), [204, 204, 204])
  assert.equal(await insert('d'), 429)
  assert.equal(await insert('a', new Date('2026-02-01T00:00:02Z')), 204)
  assert.equal((await store.read('2026-02')).rows.length, 0)
  for (let n = 0; n < 45; n++)
    assert.equal(await insert(String(n), new Date(Date.UTC(2026, 1, 1, 0, n))), 204)
  assert.equal(await insert('extra', new Date('2026-02-01T13:00:00Z')), 429)
  assert.equal(await insert('extra', new Date('2026-02-02T13:00:00Z')), 204)
})

test('dashboard distinguishes no data from zero, groups by UTC, filters periods and reports topics', () => {
  const now = new Date('2026-03-01T10:00:00Z')
  const rows = [
    { date: '2026-01-30', answer: 'yes', comment: '' },
    {
      date: '2026-01-31',
      answer: 'partly',
      comment: 'Please add a mobile view for comparing changes.',
    },
    { date: '2026-03-01', answer: 'no', comment: 'Le score est trop petit sur mobile.' },
  ]
  assert.equal(summarize([], 0, now).rate, null)
  const all = summarize(rows, 0, now)
  assert.equal(all.rate, 1 / 3)
  assert.deepEqual(
    all.trend.map((x) => [x.period, x.rate]),
    [
      ['2026-01', 0.5],
      ['2026-03', 0],
    ]
  )
  const recent = summarize(rows, 30, now)
  assert.equal(recent.total, 2)
  assert.equal(recent.rate, 0)
  assert.equal(recent.comments.length, 2)
  assert.equal(recent.topics.problems.get('Clarté des résultats'), 1)
  assert.equal(recent.topics.suggestions.get('Comparaison de variantes'), 1)
  assert.equal(recent.topics.suggestions.get('Mobile et lisibilité'), 1)
})

test('private server requires an expiring single-use opening code and separate tab session', async (t) => {
  const { server, url } = await ownerServer(async (scope) => [scope])
  t.after(() => server.close())
  const { origin, hash } = new URL(url)
  const post = (path, token, from = origin) =>
    fetch(origin + path, {
      method: 'POST',
      headers: { origin: from, authorization: 'Bearer ' + token, 'sec-fetch-site': 'same-origin' },
    })
  assert.equal((await fetch(origin + '/live')).status, 403)
  assert.equal((await post('/live', 'wrong')).status, 403)
  const login = await post('/session', hash.slice(1))
  assert.equal(login.status, 200)
  const { session } = await login.json()
  assert.equal((await post('/session', hash.slice(1))).status, 403)
  assert.equal((await post('/live', session, 'https://example.org')).status, 403)
  const read = await post('/live', session)
  assert.equal(read.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await read.json(), ['live'])
  assert.equal((await post('/unlisted', session)).status, 404)
})
