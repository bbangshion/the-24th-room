// Run after npm run build. A URL points to the API build. No URL uses a local Vite preview.
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const srv = process.env.TEST_ROOT
  ? null
  : await preview({ configFile: false, root: process.cwd(), preview: { host: '127.0.0.1', port: 5173 } })
const root = process.env.TEST_ROOT || 'http://127.0.0.1:' + srv.httpServer.address().port + '/'
const br = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--enable-unsafe-swiftshader'],
})
const shot = process.env.SHOTS
if (shot) mkdirSync(shot, { recursive: true })
let failures = 0
const tabs = {
  feed: '.vScroll .vTile',
  style: '.vScroll .vTile',
  stage: '.vQueue button',
  chemi: '.vHeat button',
  chapters: '.vFilters',
  journey: '.vJourney',
  radio: '.vQueue button',
  calendar: '.vMonth',
  complete: '.vCards b',
  replay: '.vChart',
  health: '.vMetrics',
}
try {
  for (const width of [390, 1440]) {
    const ctx = await br.newContext({
      locale: 'ko-KR',
      timezoneId: 'Asia/Seoul',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      hasTouch: width < 500,
      viewport: { width, height: 920 },
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(11000)
    await p.route('**/*', (r) =>
      r.request().url().startsWith(root) || !r.request().url().startsWith('http') ? r.continue() : r.abort(),
    )
    p.on('pageerror', (e) => {
      console.error('PAGE ERROR', e)
      failures++
    })
    p.on('response', (r) => {
      if (r.url().includes('/v1/') && !r.ok()) console.error('API', r.status(), r.url())
    })
    await p.goto(root + '#/media/vault?tab=feed', { waitUntil: 'domcontentloaded' })
    for (const [tab, target] of Object.entries(tabs)) {
      try {
        const url = root + '#/media/vault?tab=' + tab
        if (p.url() !== url) await p.goto(url)
        await p.locator('.vNav [aria-current=page][href$="=' + tab + '"]').waitFor()
        await p
          .locator('.v15 ' + target)
          .first()
          .waitFor()
        await p.locator('.vNav').evaluate((e) => e.scrollIntoView({ block: 'start' }))
        await p.waitForTimeout(240)
        const metrics = await p
          .locator('section.v15')
          .first()
          .evaluate((el) => ({
            width: document.documentElement.scrollWidth,
            overflow: el.scrollWidth - el.clientWidth,
            elements: el.querySelectorAll('.vTile').length,
            players: el.querySelectorAll('iframe,video').length,
            results: el.querySelector('.vCount,.vMetrics,.vQueue strong')?.innerText.slice(0, 100),
            short: [...el.querySelectorAll('button,a')].filter((x) => x.offsetHeight && x.offsetHeight < 43)
              .length,
          }))
        console.log(width, tab, JSON.stringify(metrics))
        if (shot) await p.screenshot({ path: shot + '/' + width + '-' + tab + '.png', timeout: 6000 })
        assert(
          metrics.width <= width + 1 &&
            metrics.overflow <= 1 &&
            metrics.elements < 90 &&
            metrics.players === 0 &&
            metrics.short === 0,
        )
        if (tab === 'feed') {
          await p.locator('.vTile').first().click()
          await p.locator('dialog.vDialog').waitFor()
          await p.locator('dialog.vDialog button').filter({ hasText: '시청 체크' }).first().click()
          await p.locator('dialog.vDialog button').filter({ hasText: '시청 완료' }).first().waitFor()
          await p.locator('dialog.vDialog button').filter({ hasText: '보관' }).first().click()
          await p.locator('dialog.vDialog button').filter({ hasText: '보관됨' }).first().waitFor()
          await p.keyboard.press('Escape')
          await p.locator('dialog.vDialog').waitFor({ state: 'hidden' })
          await p.locator('.vScroll').evaluate((e) => (e.scrollTop = 30000))
          await p.waitForTimeout(150)
          assert(await p.locator('.vScroll').evaluate((e) => e.scrollTop > 10000))
        }
        if (tab === 'style') {
          await p.locator('.vFilters select').nth(2).selectOption({ index: 1 })
          await p.waitForTimeout(300)
          assert((await p.locator('.vTile').count()) > 0)
        }
        if (tab === 'stage' || tab === 'radio') {
          await p.locator('.vQueue button').first().click()
          await p.locator('.vFrame iframe,.vFrame video').first().waitFor({ state: 'attached' })
          assert.equal(await p.locator('.vFrame iframe,.vFrame video').count(), 1)
        }
        if (tab === 'complete') {
          await p.locator('.vCards button').nth(1).click()
          await p.waitForFunction(() => document.querySelectorAll('.vMetrics dd')[1].textContent === '1')
        }
        if (tab === 'replay') {
          assert.equal(await p.locator('.vMetrics dd').nth(0).innerText(), '1')
          assert.equal(await p.locator('.vMetrics dd').nth(1).innerText(), '1')
        }
      } catch (e) {
        failures++
        console.error(
          'ERROR',
          width,
          tab,
          e.message.slice(0, 600),
          (await p.locator('body').innerText()).slice(0, 350),
        )
        if (shot) await p.screenshot({ path: shot + '/fail-' + width + '-' + tab + '.png' }).catch(() => {})
        await p.keyboard.press('Escape')
        if (!(await p.locator('.vNav').count())) break
      }
    }
    await ctx.close()
  }
} finally {
  await br.close()
  if (srv) await srv.close()
}
console.log('Failures:', failures)
if (failures) process.exitCode = 1
