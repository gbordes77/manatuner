import { expect, test } from '@playwright/test'

const analyzerChunk = /\/assets\/AnalyzerPage-[^/]+\.js$/
const retryButton = (page) => page.getByRole('button', { name: 'Reload ManaTuner' })
const deckName = (page) => page.getByRole('textbox', { name: 'Deck Name (optional)' })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('manatuner-onboarding-completed', 'true'))
})

test('normal start activates the pre-rendered analyzer and needs no recovery', async ({ page }) => {
  const response = await page.goto('/analyzer')
  expect(await response.text()).toContain('<!-- prerendered -->')
  await expect(deckName(page)).toBeEditable()
  await expect
    .poll(() => page.evaluate(() => performance.getEntriesByName('manatuner:boot:ready').length))
    .toBe(1)
  await expect(retryButton(page)).toBeHidden()
})

test('late route mount dismisses recovery without reloading the document', async ({ page }) => {
  let releaseChunk
  const waitForRelease = new Promise((resolve) => {
    releaseChunk = resolve
  })
  await page.route(analyzerChunk, async (route) => {
    await waitForRelease
    await route.continue()
  })
  await page.clock.install()
  const chunkRequested = page.waitForRequest(analyzerChunk)
  await page.goto('/analyzer', { waitUntil: 'commit' })
  try {
    await chunkRequested
    // The page sent as HTML stays on screen, and no loading screen replaces it.
    await expect(deckName(page)).toBeDisabled()
    await page.clock.runFor(11_000)
    await expect(retryButton(page)).toBeEnabled()
    await expect(page.getByRole('status').filter({ hasText: 'taking longer' })).toBeVisible()
  } finally {
    releaseChunk()
  }
  await expect(deckName(page)).toBeEditable()
  await expect(retryButton(page)).toBeHidden()
  expect(new URL(page.url()).search).toBe('')
})

test('missing entry leaves the disabled snapshot and offers a manual retry', async ({ page }) => {
  await page.route(/\/assets\/.*\.js$/, (route) => route.fulfill({ status: 404, body: '' }))
  const response = await page.goto('/analyzer')
  expect(await response.text()).toContain('<!-- prerendered -->')
  await expect(deckName(page)).toBeDisabled()
  await expect(retryButton(page)).toBeEnabled()
})

test('missing lazy chunk retries once per click and preserves URL and saved data', async ({
  page,
}) => {
  const blockChunk = (route) => route.fulfill({ status: 404, body: '' })
  await page.route(analyzerChunk, blockChunk)
  await page.clock.install()
  const draft = { deckName: 'a'.repeat(201), deckList: '60 Forest' }
  const history = JSON.stringify([{ ...draft, id: 'legacy', timestamp: 0 }])
  await page.goto('/analyzer?source=retry#deck')
  await expect(retryButton(page)).toBeEnabled()
  await page.evaluate(
    ({ draft, history }) => {
      localStorage.setItem(
        'persist:root',
        JSON.stringify({
          analyzer: JSON.stringify(draft),
          _persist: JSON.stringify({ version: 2, rehydrated: true }),
        })
      )
      localStorage.setItem('manatuner-analyses', history)
    },
    { draft, history }
  )

  const navigations = []
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
      navigations.push(request.url())
    }
  })
  await retryButton(page).click()
  await page.waitForURL(/_boot=/)
  await expect(retryButton(page)).toBeEnabled()
  await page.clock.runFor(21_000)
  expect(navigations).toHaveLength(1)
  expect(new URL(page.url()).searchParams.get('source')).toBe('retry')
  expect(new URL(page.url()).hash).toBe('#deck')

  await page.unroute(analyzerChunk, blockChunk)
  await retryButton(page).click()
  await expect(deckName(page)).toHaveValue(draft.deckName)
  await expect(page.getByRole('textbox', { name: /paste your decklist/i })).toHaveValue(
    draft.deckList
  )
  expect(await page.evaluate(() => localStorage.getItem('manatuner-analyses'))).toBe(history)
  expect(navigations).toHaveLength(2)
})

test('offline start keeps the page until reconnection and a manual retry', async ({
  page,
  context,
}) => {
  const loseConnection = async (route) => {
    await page.waitForFunction(() => performance.getEntriesByName('manatuner:boot:watching').length)
    await context.setOffline(true)
    await route.abort('internetdisconnected')
  }
  await page.route(analyzerChunk, loseConnection)
  await page.goto('/analyzer')
  await expect(page.locator('#mt-boot-status')).toContainText('You are offline')
  const url = page.url()
  await retryButton(page).click()
  expect(page.url()).toBe(url)
  await page.unroute(analyzerChunk, loseConnection)
  await context.setOffline(false)
  await expect(page.locator('#mt-boot-status')).toContainText('could not load')
  expect(page.url()).toBe(url)
  await retryButton(page).click()
  await expect(deckName(page)).toBeEditable()
  await expect(retryButton(page)).toBeHidden()
})

test.describe('JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false })

  test('shows static instructions and keeps the snapshot controls disabled', async ({ page }) => {
    await page.goto('/analyzer')
    const instructions = page.locator('noscript')
    await expect(instructions).toBeVisible()
    expect(await instructions.textContent()).toContain('Enable JavaScript and reload this page')
    await expect(deckName(page)).toBeDisabled()
    await expect(retryButton(page)).toBeHidden()
  })
})
