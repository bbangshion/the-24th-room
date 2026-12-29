import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('Base preview clears on absent or invalid queues and recovers without a worker', async ({ page }) => {
  const manifest = JSON.parse(await readFile('public/data/archive-os/current.json', 'utf8'))
  const project = 'https://abcdefghijklmnopqrst.supabase.co'
  const headers = { 'access-control-allow-origin': '*' }
  const now = Date.now(), hour = 3600000
  const edge = Math.floor(now / 60000) * 60000 - hour
  const points = Object.fromEntries([168, 24, 1, 0].map(h => {
    const n = { minted: 168 - h, sent: 0, spun: 0 }
    return [edge - h * hour, { n, m: { S21: n }, s: { Divine02: n } }]
  }))
  const confirmed = { schema: 8, since: edge - 168 * hour, through: edge, points, alerts: [] }
  const valid = { version: 6, at: edge + 2000, pos: 0, through: now - 30000, asOf: now,
    events: 100, pending: 33, known: 45, ranges: [] }
  let queue: typeof valid | null = valid
  let offline = false
  await page.addInitScript(() => Object.defineProperty(window, 'Worker', { value: undefined }))
  await page.route('**/data/archive-os/current.json', route =>
    route.fulfill({ json: { ...manifest, pulseBase: project } }))
  for (const path of ['archive-pulse', 'objekt-sync'])
    await page.route(project + '/functions/v1/' + path + '**', route => route.fulfill({ headers, status: 503 }))
  await page.route(project + '/functions/v1/super-task**', route => offline
    ? route.fulfill({ headers, status: 503 })
    : route.fulfill({ headers, json: { ...confirmed, baseQueue: queue } }))
  await page.goto('/#/objekt/live')
  const panel = page.locator('.market-view').first()
  const preview = panel.getByTestId('base6')
  const net = panel.locator('dd').first()
  const refresh = async () => {
    const reply = page.waitForResponse(r => r.url().includes('/super-task?view=market'))
    await panel.locator('.baseState button, .b6 button').first().click()
    await reply
    await expect(panel.locator('.baseState button, .b6 button').first()).toBeEnabled()
  }
  await expect(preview).toContainText('67 / 100')
  await expect(net).toHaveText('+1')
  offline = true
  await refresh()
  await expect(preview).toHaveAttribute('data-late', 'true')
  await expect(preview).toContainText('67 / 100')
  offline = false
  queue = { ...valid, asOf: now - 5000, pending: 44 }
  await refresh()
  await expect(preview).toHaveAttribute('data-late', 'false')
  await expect(preview).toContainText('67 / 100')
  for (const missing of [null, { ...valid, pending: 101 }]) {
    queue = missing
    await refresh()
    await expect(preview).toHaveCount(0)
    await expect(net).toHaveText('+1')
    queue = { ...valid, pending: 12 }
    await refresh()
    await expect(preview).toContainText('88 / 100')
    await expect(net).toHaveText('+1')
  }
})

