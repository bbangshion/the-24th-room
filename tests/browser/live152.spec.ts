import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'
const root = 'https://abcdefghijklmnopqrst.supabase.co'
const hour = 3600000
const headers = { 'access-control-allow-origin': '*' }
async function setup(page: Page, corrected = false) {
  const now = Math.floor(Date.now() / 60000) * 60000
  const manifest = JSON.parse(await readFile('public/data/archive-os/current.json', 'utf8'))
  const radar = {
    since: now - 168 * hour,
    through: now,
    rows: [{ key: 'divine02-s21-101z', sent: 15, prior: 23, minted: 27, priorMints: 0, spun: 3 }],
  }
  const music = {
    at: now,
    searched: now,
    series: [
      {
        id: 'uqJ6GDJSyfY',
        title: 'tripleS ‘Andless’ Official MV',
        points: [
          [now - hour, 28800000],
          [now, 28803600],
        ],
      },
    ],
    shows: [{ id: 'abcdefgh123', state: 'live', time: now - 360000, title: 'Official live', viewers: 1274 }],
  }
  let polls = 0
  await page.route('**/data/archive-os/current.json', (r) =>
    r.fulfill({
      json: { ...manifest, pulseBase: root, pagesLive: true },
    }),
  )
  // Page snapshots live outside current.json. A real runner's saved MV count can
  // otherwise look like a downward correction between the two synthetic values.
  const at = now - hour / 2
  const { id, title } = music.series[0]
  await page.route('**/data/archive-os/pages-live.json*', (route) =>
    route.fulfill({
      json: {
        schema: 1,
        activity: null,
        observations: {
          schema: 1,
          music: null,
          ledger: null,
          videos: {
            at: new Date(at).toISOString(),
            until: new Date(at + 72 * hour).toISOString(),
            value: [{ id, title, views: corrected ? 28930456 : 28801800 }],
          },
        },
      },
    }),
  )
  await page.route('**/data/os/mv.json*', (r) => r.fulfill({ json: [] }))
  await page.route(root + '/functions/v1/archive-pulse**', (r) => r.fulfill({ status: 503, headers }))
  await page.route(root + '/functions/v1/objekt-sync**', (r) => r.fulfill({ status: 503, headers }))
  await page.route(
    'https://raw.githubusercontent.com/bbangshion/the-24th-room/wav15-live/snapshot.json**',
    (r) => {
      polls++
      return r.fulfill({ headers, json: { schema: 1, radar, music } })
    },
  )
  await page.route(root + '/functions/v1/super-task**', (r) => {
    const edition = new URL(r.request().url()).searchParams.get('edition')
    const range = { schema: 8, since: radar.since, through: now }
    const points = Object.fromEntries(
      [168, 24, 1, 0].map((h) => {
        const n = { minted: 168 - h, spun: 0, sent: 168 - h }
        return [now - h * hour, { n, m: { S21: n }, s: { Divine02: n } }]
      }),
    )
    return r.fulfill({
      headers,
      json: edition ? { ...range, edition, bins: [[167, 15, 3, 27]] } : { ...range, points, alerts: [] },
    })
  })
  await page.clock.install({ time: new Date(now + 1500) })
  return { polls: () => polls }
}
test('15.1 · visible seconds, no request per tick, verified graph and broadcast', async ({ page }) => {
  const state = await setup(page)
  await page.goto('/#/home/os/pulse?mv=uqJ6GDJSyfY')
  const panel = page.locator('.pacePanel')
  const total = panel.locator('.mvCount')
  // Require both sources before sampling the counter, in either arrival order.
  await expect(page.locator('.osPanel input[type=range]')).toHaveAttribute('max', '2')
  await expect(panel.getByRole('button', { name: '실측만' })).toHaveAttribute('aria-pressed','true')
  await expect(total).toHaveText('28,803,600')
  await panel.getByRole('button', { name: '1초 추정' }).click()
  await expect(panel.locator('.mvOfficial span')).toHaveText('28,803,600')
  const value = Number((await total.innerText()).replaceAll(',', ''))
  const calls = state.polls()
  expect(calls).toBeGreaterThan(0)
  await page.clock.fastForward(3400)
  await expect
    .poll(async () => Number((await total.innerText()).replaceAll(',', '')))
    .toBeGreaterThanOrEqual(value + 3)
  expect(state.polls()).toBe(calls)
  await expect(page.locator('.osBig')).toHaveText('28,803,600')
  await expect(page.locator('.v15Show')).toContainText('1,274명 시청 중')
  await panel.getByRole('button', { name: '실측만' }).click()
  await expect(total).toHaveText('28,803,600')
  await panel.getByRole('button', { name: '1초 추정' }).click()
  await page.clock.fastForward(19 * 60000)
  await expect(total).toHaveText('28,803,600')
  await expect(panel.locator('.mvOfficial')).toHaveCount(0)
  await expect(page.locator('.v15Show')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})
test('15.1 · a downward correction stops estimates but preserves the verified graph', async ({ page }) => {
  await setup(page, true)
  await page.goto('/#/home/os/pulse?mv=uqJ6GDJSyfY')
  const panel = page.locator('.pacePanel')
  await expect(page.locator('.osPanel input[type=range]')).toHaveAttribute('max', '2')
  await panel.getByRole('button', { name: '1초 추정' }).click()
  await expect(panel.locator('.mvCounter')).toHaveAttribute('data-estimate', 'false')
  await expect(panel.locator('.mvCount')).toHaveText('28,803,600')
  await page.clock.fastForward(3400)
  await expect(panel.locator('.mvCount')).toHaveText('28,803,600')
  await expect(panel.locator('.mvOfficial')).toHaveCount(0)
  await expect(page.locator('.osBig')).toHaveText('28,803,600')
})
test('15.2 · periods, all members and one expandable edition trace', async ({ page }) => {
  await setup(page)
  await page.goto('/#/objekt/live')
  const heat = page.locator('.v15Heat')
  await expect(heat.getByRole('button')).toHaveCount(24)
  await heat.locator('button').first().click()
  await expect(page.locator('.v15Detail')).toContainText('S01')
  await page.locator('.v15Map').getByRole('button', { name: '전송', exact: true }).click()
  await page.locator('.market-windows button').last().click()
  await expect(heat.locator('button').nth(20).locator('b')).toHaveText('168')
  const radar = page.locator('.v15Radar')
  await expect(radar.locator('.v15Rise')).toContainText('15배')
  await radar.getByRole('button', { name: '7일 내 첫 민팅' }).click()
  await expect(radar.locator('.v15Rise')).toContainText('민팅 27')
  await radar.locator('.v15Rise').click()
  await expect(radar.locator('.v15Net')).toContainText('+24')
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
})
