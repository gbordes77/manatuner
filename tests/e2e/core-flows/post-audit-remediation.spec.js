import { readFile } from 'node:fs/promises'
import { test, expect } from '../../fixtures/audit-browser.js'

const deckA = '24 Mountain\n36 Lightning Bolt'
const deckB = '60 Mountain'
const editor = page => page.getByPlaceholder(/paste your decklist/i)
const deckName = page => page.getByRole('textbox', { name: 'Deck Name (optional)' })
const history = page => page.evaluate(() => JSON.parse(localStorage.getItem('manatuner_analyses') || '[]'))
const share = page => page.getByRole('button', { name: 'Share', exact: true })
const compare = page => page.getByRole('dialog', { name: 'Compare a change' })
const variantEditor = page => compare(page).getByRole('textbox', { name: /edit your variant deck list/ })

async function analyze(page) {
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
}

async function openCompare(page) {
  await page.getByRole('button', { name: 'Compare a change', exact: true }).click()
  await expect(compare(page)).toBeVisible()
}

async function analyzeVariant(page, deck) {
  await variantEditor(page).fill(deck)
  await compare(page).getByRole('button', { name: 'Analyze variant', exact: true }).click()
  await expect(compare(page).getByRole('region', { name: 'Saved build comparison' })).toBeVisible()
}

async function downloadBlueprint(page) {
  await page.getByTestId('tab-blueprint').click()
  await page.getByRole('button', { name: 'Export Blueprint' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: 'JSON (Backup)' }).click()
  return JSON.parse(await readFile(await (await pending).path(), 'utf8'))
}

test('N01 edits invalidate before debounce, keep past history, and reload the latest draft', async ({ page }) => {
  await page.goto('/analyzer')
  await deckName(page).fill('Revision A → B')
  await editor(page).fill(deckA)
  await analyze(page)
  const [a] = await history(page)
  await page.getByRole('button', { name: 'Edit Deck', exact: true }).click()
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now() + 100))
  await editor(page).fill('')
  await expect(page.getByTestId('analysis-results')).toHaveCount(0)
  await expect(share(page)).toHaveCount(0)
  await editor(page).fill(deckA)
  await editor(page).fill(deckB)
  await expect(page.getByTestId('analysis-results')).toHaveCount(0)
  await page.clock.resume()
  await page.reload()
  await expect(editor(page)).toHaveValue(deckB)
  await expect(page.getByTestId('analysis-results')).toHaveCount(0)
  expect(await history(page)).toEqual([a])
  await analyze(page)
  await openCompare(page)
  await expect(variantEditor(page)).toHaveValue(deckB)
  await compare(page).getByRole('button', { name: 'Discard variant' }).click()
  const exported = await downloadBlueprint(page)
  expect(exported.deckName).toBe('Revision A → B')
  expect(exported.analysis.totalLands).toBe(60)
  const [b, previous] = await history(page)
  expect(previous).toEqual(a)
  expect(b.deckName).toBe(exported.deckName)
  expect(b.deckList).toBe(deckB)
  expect(b.analysis.totalLands).toBe(60)
})

for (const mode of ['blocked read', 'blocked write', 'quota']) {
  test(`N02 ${mode} permits Analyzer, Compare and Blueprint export`, async ({ page }) => {
    await page.addInitScript(mode => {
      const storage = localStorage
      const get = Storage.prototype.getItem
      if (sessionStorage.getItem('restore-storage')) return
      if (!sessionStorage.getItem('seeded-history')) {
        storage.setItem('manatuner_analyses', JSON.stringify([{
          id: 'existing', timestamp: 1, deckName: 'Existing analysis', deckList: '60 Forest', analysis: null,
        }]))
        sessionStorage.setItem('seeded-history', 'true')
      }
      if (mode === 'blocked read') {
        Object.defineProperty(window, 'localStorage', {
          get: () => { throw new DOMException('Storage blocked', 'SecurityError') },
        })
      } else {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (key, value) {
          if (this === storage && key !== 'manatuner-onboarding-completed')
            throw new DOMException('Write refused', mode === 'quota' ? 'QuotaExceededError' : 'SecurityError')
          return set.call(this, key, value)
        }
      }
      window.readHistoryForTest = () => get.call(storage, 'manatuner_analyses')
    }, mode)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.goto('/analyzer')
    await page.reload()
    await expect(page.getByText('Browser storage is unavailable or full.', { exact: false })).toBeVisible()
    const before = await page.evaluate(() => window.readHistoryForTest())
    expect(before).toContain('Existing analysis')
    await editor(page).fill(deckA)
    await analyze(page)
    await openCompare(page)
    await analyzeVariant(page, deckB)
    await compare(page).getByRole('button', { name: 'Save variant separately' }).click()
    await expect(compare(page)).toContainText(/history could not be read|browser storage (full|unavailable)/i)
    await compare(page).getByRole('button', { name: 'Discard variant' }).click()
    expect((await downloadBlueprint(page)).analysis.totalLands).toBe(24)
    expect(await page.evaluate(() => window.readHistoryForTest())).toBe(before)
    await page.evaluate(() => sessionStorage.setItem('restore-storage', 'true'))
    await page.goto('/my-analyses')
    await expect(page.getByText('Existing analysis', { exact: true })).toBeVisible()
  })
}

for (const mode of ['success', 'denied', 'missing']) {
  test(`N03 Clipboard ${mode} shares the analyzed revision with a fresh context`, async ({ page, browser }) => {
    await page.addInitScript(mode => {
      const writeText = async url => {
        if (mode === 'denied') throw new DOMException('Denied', 'NotAllowedError')
        window.copiedDeckUrl = url
      }
      Object.defineProperty(navigator, 'clipboard', { value: mode === 'missing' ? undefined : { writeText } })
    }, mode)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const name = 'Mana 🐉 — Révision B'
    await page.goto('/analyzer')
    await deckName(page).fill(name)
    await editor(page).fill(deckB)
    await analyze(page)
    await page.getByTestId('tab-analysis').click()
    await share(page).click()
    const success = page.getByText('Share link copied', { exact: false })
    let link
    if (mode === 'success') {
      await expect(success).toBeVisible()
      link = await page.evaluate(() => window.copiedDeckUrl)
    } else {
      const field = page.getByRole('textbox', { name: 'Share link' })
      await expect(field).toBeFocused()
      link = await field.inputValue()
      await expect.poll(() => field.evaluate(input => input.selectionEnd - input.selectionStart)).toBe(link.length)
      await expect(success).toHaveCount(0)
    }
    expect(new URL(link).hash).toMatch(/^#d=/)
    expect(new URL(link).search).toBe('')
    expect(errors).toEqual([])
    const clean = await browser.newContext()
    try {
      const reopened = await clean.newPage()
      await reopened.goto(link)
      await reopened.getByRole('button', { name: 'Edit Deck' }).click()
      await expect(editor(reopened)).toHaveValue(deckB)
      await expect(deckName(reopened)).toHaveValue(name)
      await expect.poll(() => reopened.evaluate(() => {
        const root = localStorage.getItem('persist:root')
        return root ? JSON.parse(JSON.parse(root).analyzer).activeTab : null
      })).toBe(1)
    } finally {
      await clean.close()
    }
  })
}

for (const length of [990, 991, 1000]) {
  test(`F05 a ${length}-unit original name survives saving and exporting the variant`, async ({ page }) => {
    // At 991 and 1000 the suffix boundary falls inside the emoji.
    const originalName = length === 990
      ? 'é'.repeat(988) + '🐉'
      : 'é'.repeat(989) + '🐉' + 'x'.repeat(length - 991)
    const expected = (length === 990 ? originalName : 'é'.repeat(989)) + ' — variant'
    await page.goto('/analyzer')
    await deckName(page).fill(originalName)
    await editor(page).fill(deckA)
    await analyze(page)
    const [a] = await history(page)
    await openCompare(page)
    const variantName = compare(page).getByRole('textbox', { name: 'Variant name' })
    await expect(variantName).toHaveValue(expected)
    if (length === 1000) await variantName.fill('')
    await analyzeVariant(page, deckB)
    await compare(page).getByRole('button', { name: 'Save variant separately' }).click()
    await expect(compare(page)).toContainText('Variant saved separately')
    await page.goto('/my-analyses')
    await page.reload()
    const [b, previous] = await history(page)
    expect(previous).toEqual(a)
    expect(previous.deckName).toBe(originalName)
    expect(b.deckName).toBe(expected)
    expect(b.deckList).toBe(deckB)
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export all as JSON backup' }).click()
    const backup = JSON.parse(await readFile(await (await pending).path(), 'utf8'))
    expect(JSON.stringify(backup)).toContain(expected)
  })
}
