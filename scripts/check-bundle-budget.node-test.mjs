import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

test('checks the deduplicated JS total on a nested rendered route and rejects maps', (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'manatuner-budget-'))
  t.after(() => rmSync(dist, { recursive: true, force: true }))
  mkdirSync(join(dist, 'assets'))
  mkdirSync(join(dist, 'nested'))
  for (const name of ['entry', 'one', 'two'])
    writeFileSync(join(dist, 'assets', name + '.js'), Buffer.alloc(550_000))
  const nested = join(dist, 'nested/index.html')
  const head = `<head>
    <link rel="modulepreload" href="/assets/one.js">
    <link rel="modulepreload" href="/assets/one.js?duplicate"></head><body><script src="/assets/entry.js"></script></body>`
  writeFileSync(nested, head)
  const run = () =>
    spawnSync(process.execPath, ['scripts/check-bundle-budget.mjs'], {
      env: { ...process.env, PRERENDER_DIST: dist },
      encoding: 'utf8',
    })
  const pass = run()
  assert.equal(pass.status, 0, pass.stderr)
  assert.match(pass.stdout, /1100000 B across 2 assets/)
  writeFileSync(
    nested,
    head.replace('</head>', '<link rel="modulepreload" href="/assets/two.js"></head>')
  )
  const fail = run()
  assert.equal(fail.status, 1)
  assert.match(fail.stderr, /nested\/index.html: 1650000 B eager JS/)
  writeFileSync(nested, head)
  writeFileSync(join(dist, 'assets/entry.js.map'), '{}')
  assert.match(run().stderr, /Public source maps/)
})
