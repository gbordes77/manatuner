import { test, expect } from '@playwright/test'
import limitedCards from '../../fixtures/probability-recovery/limited.json' with { type: 'json' }
import wedding from '../../fixtures/probability-recovery/wedding-announcement.json' with { type: 'json' }
const cards = [...limitedCards, wedding]

test('Selesnya Limited: numeric estimates, play/draw, ramp and operational exact goldfish', async ({
  page,
}) => {
  await analyzeLimited(page)
  await expect(page.getByRole('button', { name: 'Mana estimates', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  const estimates = page.getByTestId('mana-estimate')
  await expect(estimates).toHaveCount(17)
  await expect(page.getByText('2 mana rocks/dorks detected', { exact: true })).toBeVisible()
  await expect(page.getByText('Calculation unavailable', { exact: true })).toHaveCount(0)
  // T1: the two Guildgates enter tapped, so only 8 Plains pay W. 1 - C(32,7)/C(40,7) = 81.946281%.
  const pathRow = page
    .locator('.MuiPaper-root')
    .filter({ has: page.getByText(/^1x Path to Exile/) })
    .last()
  await expect(pathRow.getByText('Mana availability estimate: 82%', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'On the draw', exact: true }).click()
  await expect(pathRow.getByText('Mana availability estimate: 86%', { exact: true })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Count rocks & dorks' }).uncheck()
  await expect(pathRow.getByText(/Lands only: 86%/)).toBeVisible()
  await page.getByRole('checkbox', { name: 'Count rocks & dorks' }).check()
  await page.getByRole('button', { name: 'Exact goldfish potential', exact: true }).click()
  await expect(estimates).toHaveCount(0)
  await expect(
    page.getByText('Exact sequencing currently supports goldfish only (removal rate 0)', {
      exact: true,
    })
  ).toHaveCount(0)
  // Exact T1 on the draw: only the 8 untapped Plains can pay W; gates enter tapped.
  // Independent oracle: 1 - C(32,8)/C(40,8) = 86.322940%.
  await expect(pathRow.getByText('Potential castability: 86%', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Potential castability: \d+%$/)).toHaveCount(17)
  await page.getByRole('button', { name: 'On the play', exact: true }).click()
  // Independent T1 play oracle: 1 - C(32,7)/C(40,7) = 81.946281%.
  await expect(pathRow.getByText('Potential castability: 82%', { exact: true })).toBeVisible()
  await expect(page.getByText(/^Potential castability: \d+%$/)).toHaveCount(17)
  await page.getByRole('button', { name: 'On the draw', exact: true }).click()
  await expect(page.getByText('Calculation unavailable', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Mana estimates', exact: true }).click()
  await expect(estimates).toHaveCount(17)
  await expect(pathRow.getByText('Mana availability estimate: 86%', { exact: true })).toBeVisible()
  await expect(page.getByText('15% removal', { exact: true })).toBeVisible()
})

async function analyzeLimited(page, sideboard = false, deckList = null) {
  await page.addInitScript(() => localStorage.setItem('manatuner-onboarding-completed', 'true'))
  await page.route('https://api.scryfall.com/cards/**', async (route) => {
    const request = route.request()
    if (request.url().includes('/collection')) {
      const names = request.postDataJSON().identifiers.map((x) => x.name)
      return route.fulfill({
        json: {
          object: 'list',
          data: cards.filter(
            (c) => names.includes(c.name) || names.includes(c.card_faces?.[0]?.name)
          ),
          not_found: [],
        },
      })
    }
    const url = new URL(request.url())
    const card = cards.find((c) =>
      [c.name, c.card_faces?.[0]?.name].includes(
        url.searchParams.get('exact') || url.searchParams.get('fuzzy')
      )
    )
    return route.fulfill({
      status: card ? 200 : 404,
      json: card || { object: 'error', details: 'Fixture absent' },
    })
  })
  await page.goto('/analyzer?sample=limited')
  await expect(page.getByTestId('analysis-results')).toBeVisible()
  if (!sideboard && !deckList) return
  await page.getByRole('button', { name: 'Edit Deck', exact: true }).click()
  const editor = page.getByPlaceholder(/paste your decklist/i)
  await expect(editor).toHaveValue(/1 Llanowar Elves[\s\S]*7 Forest/)
  await editor.fill(deckList ?? (await editor.inputValue()) + '\n\nSideboard\n1 Plains')
  await page.getByRole('button', { name: 'Analyze Manabase' }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
}

test('Review: result tabs, JSON export, local history and loading another saved deck', async ({
  page,
}) => {
  await analyzeLimited(page)
  for (const tab of ['analysis', 'mulligan', 'manabase', 'blueprint']) {
    await page.getByTestId(`tab-${tab}`).click()
    await expect(page.getByTestId(`tab-${tab}`)).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByText(/Something went wrong|DataCloneError/)).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Export Blueprint' }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('menuitem', { name: 'JSON (Backup)', exact: true }).click()
  const download = await downloadPromise
  const stream = await download.createReadStream()
  let body = ''
  for await (const chunk of stream) body += chunk
  const exported = JSON.parse(body)
  expect(exported.analysis.totalCards).toBe(40)
  expect(exported.analysis.totalLands).toBe(17)
  expect(exported.analysis.spellAnalysisModel).toBe('physical-v1')
  await page.evaluate(() => {
    const records = JSON.parse(localStorage.getItem('manatuner_analyses'))
    if (records[0].analysis.totalCards !== 40) throw new Error('Analysis was not saved')
    localStorage.setItem(
      'manatuner_analyses',
      JSON.stringify([
        ...records,
        {
          ...records[0],
          id: 'review-other-deck',
          deckName: 'Review other deck',
          deckList: '40 Forest',
        },
      ])
    )
  })
  // SPA navigation deliberately retains the current Redux result: loading must invalidate it.
  const mobileMenu = page.getByRole('button', { name: 'Open navigation menu', exact: true })
  if (await mobileMenu.isVisible()) {
    await mobileMenu.click()
    await page.getByRole('button', { name: 'My Analyses', exact: true }).click()
  } else {
    await page.getByRole('link', { name: 'My Analyses', exact: true }).first().click()
  }
  const saved = page
    .locator('.MuiCard-root')
    .filter({ has: page.getByText('Review other deck', { exact: true }) })
  await saved.getByRole('button', { name: /Load/ }).click()
  await expect(page.getByPlaceholder(/paste your decklist/i)).toBeVisible()
  await expect(page.getByPlaceholder(/paste your decklist/i)).toHaveValue('40 Forest')
  await expect(page.getByTestId('analysis-results')).toHaveCount(0)
  await page.getByRole('button', { name: 'Analyze Manabase' }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
})

test('Post-board estimates use the incoming land and restore main-deck sources', async ({
  page,
}) => {
  await analyzeLimited(page, true)
  const pathRow = page
    .locator('.MuiPaper-root')
    .filter({ has: page.getByText(/^1x Path to Exile/) })
    .last()
  await expect(pathRow.getByText('Mana availability estimate: 82%', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Post-board', exact: true }).click()
  await page.getByText('Post-Board Analysis', { exact: true }).click()
  await expect(
    page.locator('.MuiCollapse-entered').filter({
      has: page.getByRole('button', { name: 'Increase maindeck Oath of Nissa', exact: true }),
    })
  ).toHaveCount(1)
  await page.getByRole('button', { name: 'Increase sideboard Plains', exact: true }).click()
  const removeOath = page.getByRole('button', {
    name: 'Increase maindeck Oath of Nissa',
    exact: true,
  })
  await removeOath.scrollIntoViewIfNeeded()
  await expect(removeOath).toBeInViewport({ ratio: 1 })
  await removeOath.click()
  await expect(page.getByText('Balanced: 1 in / 1 out', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Apply/ }).click()
  // Nine untapped Plains after the swap: 1 - C(31,7)/C(40,7) = 85.90%.
  await expect(pathRow.getByText('Mana availability estimate: 86%', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Main only', exact: true }).click()
  await expect(pathRow.getByText('Mana availability estimate: 82%', { exact: true })).toBeVisible()
})

test('Transform spell front-face cost reaches the table and saved analysis', async ({ page }) => {
  await analyzeLimited(page, false, '17 Plains\n23 Wedding Announcement')
  await expect(page.getByTestId('mana-estimate')).toHaveCount(1)
  await expect(page.getByText('Cost: {2}{W}', { exact: true })).toBeVisible()
  await expect(page.getByText('Mana availability estimate: 84%', { exact: true })).toBeVisible()
  const spell = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('manatuner_analyses'))[0].analysis.cards.find(
      (c) => c.name === 'Wedding Announcement'
    )
  )
  expect(spell.manaCost).toBe('{2}{W}')
  expect(spell.cmc).toBe(3)
})
