import { test, expect } from '../../fixtures/audit-browser.js'
import { readFile } from 'node:fs/promises'

test('Independent board plans, private replay with fresh analysis and hostile settings', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/analyzer')
  const original = '24 Mountain\n36 Lightning Bolt\nSideboard\n2 Island\n2 Counterspell'
  await page.getByPlaceholder(/paste your decklist/i).fill(original)
  await page.getByRole('button', { name: 'Analyze Manabase' }).click()
  const open = page.getByRole('button', { name: 'Compare a change' })
  await open.click()
  const d = page.getByRole('dialog', { name: 'Compare a change' })
  const swap = async (side, name) => {
    await d.getByText(side + ' · Main · plan sideboard swaps').click()
    await d.getByRole('combobox', { name: side + ' · IN', exact: true }).selectOption(name)
    await d.getByRole('combobox', { name: side + ' · OUT', exact: true }).selectOption('Mountain')
    await d.getByRole('combobox', { name: side + ' · Copies', exact: true }).selectOption('2')
    await d.getByRole('button', { name: 'Add exchange to ' + side }).click()
  }
  const calculate = d.getByRole('button', { name: 'Analyze variant' })
  await swap('A', 'Counterspell')
  await calculate.click()
  await expect(d).toContainText('A · Post-board · 60 library cards · 22 lands')
  await expect(d).toContainText('B · Main · 60 library cards · 24 lands')
  await swap('B', 'Island')
  await expect(d.getByRole('region', { name: 'Saved build comparison' })).toHaveCount(0)
  await calculate.click()
  await expect(d).toContainText('B · Post-board · 60 library cards · 24 lands')
  const download = async () => {
    const event = page.waitForEvent('download')
    await d.getByRole('button', { name: /Private JSON/ }).click()
    return JSON.parse(await readFile(await (await event).path(), 'utf8'))
  }
  const file = await download()
  expect(file.plans.map((p) => p.swaps[0].quantity)).toEqual([2, 2])
  expect(file.revisions[0].deck).toContain('Sideboard\n2 Island\n2 Mountain')
  expect(file.revisions[1].deck).toContain('Sideboard\n2 Counterspell\n2 Mountain')
  expect(file.rows.map((r) => r.name)).toEqual(['Lightning Bolt'])
  const delta = file.rows[0].delta
  expect(delta).toBe(0)
  file.rows[0].delta = 123
  file.revisions[0].cards[0].cmc = 99
  await d.getByRole('button', { name: 'Discard variant' }).click()
  await open.click()
  await d.getByText('Restore a Compare recipe').click()
  const restore = () =>
    d.getByLabel('Import Compare JSON').setInputFiles({
      name: 'compare.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(file)),
    })
  await restore()
  await expect(d).toContainText('Card metadata or order changed')
  const restored = await download()
  expect(restored.rows[0].delta).toBe(delta)
  expect(restored.plans).toEqual(file.plans)
  expect(await d.evaluate((x) => x.scrollWidth <= x.clientWidth + 1)).toBe(true)
  file.plans[0].swaps[0].quantity = 99999
  await restore()
  await expect(d).toContainText('Invalid Compare recipe')
  await expect(d.getByRole('region', { name: 'Saved build comparison' })).toHaveCount(0)
  await d.getByRole('button', { name: 'Discard variant' }).click()
  await page.getByRole('button', { name: 'Edit Deck' }).click()
  await expect(page.getByPlaceholder(/paste your decklist/i)).toHaveValue(original)
})
