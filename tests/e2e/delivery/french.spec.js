import { expect, test } from '@playwright/test'
import edh from '../../fixtures/scryfall-persona-edh.json' with { type: 'json' }
import personas from '../../fixtures/scryfall-personas.json' with { type: 'json' }
import samples from '../../fixtures/scryfall-sample-audit.json' with { type: 'json' }
import { createEnglishDetector, readableTexts } from '../../../scripts/i18n/english.mjs'

const cards = [...edh, ...personas, ...samples]
// Card names stay in English: they identify the card in every tool.
const basics = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']
const names = ['Unknown Homemade Card', 'Steam Vents', ...basics].concat(
  cards.flatMap((card) => [card.name, ...card.name.split(' // ')])
)
const deck = [
  'Deck',
  '4 Counterspell',
  '4 Lightning Bolt',
  '4 Force of Will',
  '3 The Great Henge',
  '4 Tolarian Terror',
  '4 Llanowar Elves',
  '2 Unknown Homemade Card',
  '9 Island',
  '9 Mountain',
  '9 Forest',
  '8 Steam Vents',
  '',
  'Sideboard',
  '2 Rift Bolt',
].join('\n')
const cleanDeck = deck.replace('2 Unknown Homemade Card\n', '2 Rift Bolt\n')

test.describe.configure({ mode: 'parallel' })

// Simulations and exact calculations take longer on a loaded build machine.
const slow = { timeout: 30_000 }

let english
test.beforeAll(async () => {
  english = await createEnglishDetector()
})
test.beforeEach(async ({ page }) => {
  await page.route('https://api.scryfall.com/**', (route) => {
    const url = new URL(route.request().url())
    const find = (name) => cards.find((card) => card.name.toLowerCase() === name?.toLowerCase())
    if (url.pathname === '/cards/collection') {
      const { identifiers } = route.request().postDataJSON()
      return route.fulfill({
        json: { data: identifiers.map(({ name }) => find(name)).filter(Boolean) },
      })
    }
    const card = find(url.searchParams.get('exact') ?? url.searchParams.get('fuzzy'))
    return route.fulfill({ json: card ?? {}, status: card ? 200 : 404 })
  })
})

/** Every English text on screen, once all folded sections are open. */
async function englishOn(page) {
  await page.evaluate(() =>
    document.querySelectorAll('details').forEach((details) => (details.open = true))
  )
  const texts = await page.evaluate(`(${readableTexts})(document)`)
  return [...new Set(texts)].filter((text) => english(text, names).length)
}
async function analyze(page, list) {
  await page.goto('/fr/analyseur')
  await page.locator('#deck-editor textarea').first().fill(list)
  await page.getByRole('button', { name: 'Analyser la base de mana' }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
}
const switcher = (page) => page.getByTestId('language-switch')

test('one click changes the language and keeps the deck, the results and the open tab', async ({
  page,
}) => {
  const lookups = []
  page.on('request', (request) => {
    if (request.url().includes('api.scryfall.com')) lookups.push(request.url())
  })
  await page.goto('/analyzer')
  await expect(switcher(page)).toHaveAttribute('href', '/fr/analyseur')
  await page.locator('#deck-editor textarea').first().fill(cleanDeck)
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  await expect(page.getByTestId('quick-verdict')).toContainText('Health Score')
  const odds = () =>
    page
      .getByTestId('mana-estimate')
      .evaluateAll((cells) => cells.map((cell) => cell.textContent.replace(/\D/g, '')))
  await expect(page.getByTestId('mana-estimate')).toHaveCount(7)
  const before = await odds()
  const score = (await page.getByTestId('quick-verdict').textContent()).match(/(\d+)%/)[1]
  await page.getByTestId('tab-mulligan').click()
  await expect(page.getByTestId('opening-hands')).toBeVisible(slow)
  const hands = await page.getByTestId('opening-hands').textContent()
  const requests = lookups.length

  await switcher(page).click()
  await expect(page).toHaveURL(/\/fr\/analyseur$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.getByTestId('quick-verdict')).toContainText(`Note de mana ${score}`)
  await expect(page.getByTestId('tab-mulligan')).toHaveAttribute('aria-selected', 'true')
  // Same random hands: the simulation was not started again.
  const digits = (text) => text.replace(/\D/g, '')
  expect(digits(await page.getByTestId('opening-hands').textContent())).toBe(digits(hands))
  await page.getByTestId('tab-castability').click()
  await expect(page.getByTestId('mana-estimate')).toHaveCount(7)
  expect(await odds()).toEqual(before)
  expect(lookups).toHaveLength(requests)

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await page.goto('/guide')
  await expect(page).toHaveURL(/\/fr\/guide$/)
  await switcher(page).click()
  await expect(page).toHaveURL(/\/guide$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
})

test('a shared deck gives the same numbers in both languages', async ({ page }) => {
  const encoded = Buffer.from(cleanDeck).toString('base64url')
  const read = async (path) => {
    await page.goto(`${path}#d=${encoded}&name=Test`)
    // A shared link opens on its result.
    await expect(page.getByTestId('quick-verdict')).toBeVisible(slow)
    const cells = page.getByTestId('spell-odds').getByRole('listitem')
    await expect(cells.first()).toBeVisible()
    return cells.evaluateAll((rows) =>
      rows.map((row) => [
        row.querySelector('strong').textContent,
        ...[...row.querySelectorAll('[data-testid$="estimate"], [data-testid="best-case"]')].map(
          (cell) => cell.textContent.replace(/\D/g, '')
        ),
      ])
    )
  }
  expect(await read('/fr/analyseur')).toEqual(await read('/analyzer'))
})

for (const [device, viewport] of [
  ['desktop', { width: 1366, height: 900 }],
  ['phone', { width: 360, height: 780 }],
]) {
  test(`the French analyzer holds no English and fits the screen, ${device}`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize(viewport)
    const fits = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    const check = async (state) => {
      expect.soft(await englishOn(page), state).toEqual([])
      expect.soft(await fits(), `${state}: width`).toBe(true)
    }
    await page.goto('/fr/analyseur')
    await expect(page.locator('#deck-editor textarea').first()).toBeEnabled()
    await check('empty analyzer')
    await analyze(page, deck)
    await check('unresolved card')

    await analyze(page, cleanDeck)
    for (const tab of ['castability', 'analysis', 'mulligan', 'manabase', 'blueprint']) {
      await page.getByTestId(`tab-${tab}`).click()
      const panel = page.locator('[role="tabpanel"]:visible').first()
      await expect(panel).toBeVisible()
      if (tab === 'mulligan') await expect(page.getByTestId('opening-hands')).toBeVisible(slow)
      await check(tab)
      if (tab === 'castability') {
        await page.getByRole('button', { name: 'Réglages', exact: true }).click()
        await page.getByRole('button', { name: 'Potentiel exact en goldfish' }).click()
        await expect(page.getByText('Calcul exact en cours…')).toHaveCount(0, slow)
        await page.getByRole('button', { name: 'Après side', exact: true }).click()
        await page.getByRole('button', { name: /Recherches et mana particulier/ }).click()
        await expect(page.getByText('Coût de mana visé').first()).toBeVisible()
        await check('castability, every option open')
      }
      if (tab === 'analysis' || tab === 'manabase') {
        await panel.getByRole('tab').nth(1).click()
        await check(`${tab}, second view`)
      }
      if (tab === 'blueprint') {
        await page.getByRole('button', { name: 'Exporter la fiche' }).click()
        await check('export menu')
        await page.getByRole('menuitem', { name: /Rapport texte/ }).click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await check('text report')
        await page.getByRole('button', { name: 'Fermer', exact: true }).click()
      }
    }
    await page.getByRole('button', { name: 'Comparer un changement' }).click()
    const dialog = page.getByRole('dialog')
    await dialog
      .getByRole('textbox', { name: /modifiez la liste/ })
      .fill(cleanDeck.replace('9 Island', '8 Island').replace('9 Forest', '10 Forest'))
    await dialog.getByRole('button', { name: 'Analyser la variante' }).click()
    await expect(dialog.getByTestId('comparison-spell').first()).toBeVisible(slow)
    await check('comparison')
    await dialog.getByRole('button', { name: /Tempo · simulation/ }).click()
    await expect(dialog.getByText(/Marge d’échantillonnage/).first()).toBeVisible(slow)
    await check('comparison, Tempo')
    await dialog.getByRole('button', { name: 'Enregistrer la variante à part' }).click()

    await page.goto('/fr/mes-analyses')
    await expect(
      page.getByRole('button', { name: 'Ouvrir dans l’analyseur' }).first()
    ).toBeVisible()
    await check('saved analyses')
  })
}

test('the Commander example, the guided tour and a refused list hold no English', async ({
  page,
}) => {
  test.setTimeout(90_000)
  await page.goto('/fr/analyseur')
  await page.getByRole('button', { name: 'Montrez-moi' }).click()
  for (const step of ['Suivant', 'Compris']) {
    const button = page.getByRole('button', { name: step })
    await expect(button).toBeVisible(slow)
    expect.soft(await englishOn(page), `tour, ${step}`).toEqual([])
    await button.click()
  }
  await page.goto('/fr/analyseur?sample=edh')
  await expect(page.getByTestId('commander-verdict')).toBeVisible(slow)
  expect.soft(await englishOn(page), 'Commander').toEqual([])
  await page.getByRole('button', { name: 'Vérifier l’identité couleur' }).click()
  await expect(page.getByText(/^Identité couleur du commandant · (?!Vérif)/)).toBeVisible(slow)
  expect.soft(await englishOn(page), 'color identity').toEqual([])
  await page.goto('/fr/analyseur')
  await page
    .getByRole('button', { name: 'Modifier le deck' })
    .or(page.locator('#deck-editor textarea').first())
    .first()
    .click()
  await page.locator('#deck-editor textarea').first().fill('Unknown Homemade Card')
  await page.getByRole('button', { name: 'Analyser la base de mana' }).click()
  await expect(page.getByText(/Analyse impossible/)).toBeVisible(slow)
  expect.soft(await englishOn(page), 'refused list').toEqual([])
})

test('every French page fits a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  for (const path of [
    '/fr',
    '/fr/guide',
    '/fr/mathematiques',
    '/fr/glossaire-terrains',
    '/fr/bibliotheque',
    '/fr/bibliotheque/karsten-how-many-lands-2022',
    '/fr/bibliotheque/auteur/frank-karsten',
    '/fr/a-propos',
    '/fr/confidentialite',
    '/fr/calculateur-terrains',
  ]) {
    await page.goto(path)
    await expect(page.locator('#root button').first()).toBeEnabled()
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    expect.soft(wide, path).toBe(false)
    // Both must stay reachable: the header hides what overflows.
    await expect(switcher(page)).toBeInViewport({ ratio: 1 })
    await expect(page.locator('header button').last()).toBeInViewport({ ratio: 1 })
    expect.soft(await englishOn(page), path).toEqual([])
  }
})

test('an unknown address answers in both languages', async ({ page }) => {
  await page.goto('/fr/adresse-inconnue')
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible()
  await page.getByRole('link', { name: 'Ouvrir l’analyseur' }).click()
  await expect(page).toHaveURL(/\/fr\/analyseur$/)
})

test('a deck typed in French gives the English result, swaps and comparison file included', async ({
  page,
}) => {
  test.setTimeout(90_000)
  const french = {
    Contresort: 'Counterspell',
    Foudre: 'Lightning Bolt',
    'Elfes de Llanowar': 'Llanowar Elves',
    'Terreur tolariane': 'Tolarian Terror',
    'Éclair de faille': 'Rift Bolt',
  }
  const searches = []
  await page.route('https://api.scryfall.com/cards/search**', (route) => {
    const q = new URL(route.request().url()).searchParams.get('q')
    searches.push(q)
    const data = Object.entries(french)
      .filter(([printed]) => q.includes(`!"${printed}"`))
      .map(([printed_name, name]) => ({ ...cards.find((c) => c.name === name), printed_name }))
    return route.fulfill({ json: { data }, status: data.length ? 200 : 404 })
  })
  const lands = (island, mountain, forest) => `8 ${island}\n8 ${mountain}\n8 ${forest}`
  const list = [
    'Créatures (20)\n10 Elfes de Llanowar\n10 Terreur tolariane',
    'Éphémères (16)\n8 Contresort\n8 Foudre',
    `Terrains (24)\n${lands('Île', 'Montagne', 'Forêt')}`,
    'Réserve (4)\n4 Éclair de faille',
  ].join('\n\n')
  const english =
    `10 Llanowar Elves\n10 Tolarian Terror\n8 Counterspell\n8 Lightning Bolt\n` +
    `${lands('Island', 'Mountain', 'Forest')}\n\nSideboard\n4 Rift Bolt`
  const read = async (typed) => {
    await analyze(page, typed)
    await expect(page.getByText('Chance à son tour').first()).toBeVisible(slow)
    return page.getByTestId('analysis-results').innerText()
  }
  // English first: the comparison below starts from the French list.
  const expected = await read(english)
  expect(await read(list)).toBe(expected)
  expect(searches).toHaveLength(1)

  await page.getByRole('button', { name: 'Comparer un changement' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('B · Principal · prévoir des échanges de side').click()
  await dialog.getByRole('combobox', { name: /^B · .*entr/i }).selectOption('Éclair de faille')
  await dialog.getByRole('combobox', { name: /^B · .*sort/i }).selectOption('Contresort')
  await dialog
    .getByRole('button', { name: /^Ajouter/ })
    .last()
    .click()
  await dialog.getByRole('button', { name: 'Analyser la variante' }).click()
  await expect(dialog.getByTestId('comparison-spell').first()).toBeVisible(slow)
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: /^JSON privé/ }).click(),
  ])
  await dialog.locator('input[type=file]').setInputFiles(await file.path())
  await expect(dialog.getByText(/Les cartes enregistrées sont identiques/)).toBeVisible(slow)
})
