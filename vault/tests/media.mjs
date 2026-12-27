// Synthetic, silent fixtures only. Serve a build made with VITE_ARCHIVE_API=same-origin.
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const tmp = mkdtempSync(tmpdir() + '/wav15-')
const file = tmp + '/qa.mp4'
execFileSync('ffmpeg', [
  '-v',
  'error',
  '-f',
  'lavfi',
  '-i',
  'testsrc2=size=320x240:duration=4',
  '-pix_fmt',
  'yuv420p',
  '-movflags',
  'faststart',
  '-an',
  file,
])
const server = await preview({
  configFile: false,
  root: process.cwd(),
  preview: { host: '127.0.0.1', port: 4759 },
})
const root = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
const br = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined })
const p = await br.newPage({
  viewport: { width: 390, height: 844 },
  locale: 'ko-KR',
  hasTouch: true,
  serviceWorkers: 'block',
})
p.setDefaultTimeout(5500)
const movie = readFileSync(file)
const photo = {
  kind: 'IMAGE',
  seq: 0,
  url: 'media/entrance-group-640.jpg',
  tags: { hair: ['pinkHair'], outfit: ['white'], era: ['test'] },
}
const clip = { kind: 'VIDEO', seq: 0, url: '/v1/assets/test/0/original', backed: true, tags: {} }
const posts = [0, 1].map((i) => ({
  id: 'owned:angle' + i,
  key: 'angle' + i,
  platform: 'owned',
  title: 'Camera ' + i,
  day: '2026-11-23',
  stage: 'qa',
  song: 'test',
  program: 'QA',
  official: true,
  angle: i ? 'focus' : 'stage',
  offset_ms: i * 200,
  fps: 25,
  assets: [clip],
  members: [i ? 'S21' : 'S20'],
  kind: 'video',
  expected: 1,
}))
const album = {
  ...posts[0],
  id: 'instagram:album1',
  key: 'album1',
  day: '2025-01-02',
  platform: 'instagram',
  kind: 'carousel',
  stage: null,
  assets: [photo, { ...clip, seq: 1 }],
  expected: 2,
  official: false,
}
const mock = {
  ig: [album],
  photo: [],
  video: posts,
  cues: [{ post: posts[0].id, ms: 1250, text: 'silent QA', lang: 'ko' }],
}
let media = 0
try {
  await p.route('**/*', async (r) => {
    const u = r.request().url()
    if (!u.startsWith(root)) return r.abort()
    if (u.includes('/v1/catalog/')) return r.fulfill({ json: mock[u.split('/').at(-1)] || [] })
    if (u.includes('/v1/assets/')) {
      media++
      const start = Number(
        r
          .request()
          .headers()
          .range?.match(/bytes=(\d+)/)?.[1] || 0,
      )
      return r.fulfill({
        status: 206,
        contentType: 'video/mp4',
        headers: {
          'accept-ranges': 'bytes',
          'content-range': 'bytes ' + start + '-' + (movie.length - 1) + '/' + movie.length,
        },
        body: movie.subarray(start),
      })
    }
    return r.continue()
  })
  const go = (tab) => p.goto(root + '#/media/vault?tab=' + tab, { waitUntil: 'domcontentloaded' })
  await go('feed')
  await p.locator('.vTile').first().click()
  await p.locator('[aria-label=확대]').click()
  assert.equal(await p.locator('.vImage').getAttribute('data-zoom'), 'true')
  assert.equal(media, 0)
  await p.locator('[aria-label="2번"]').click()
  const ready = () => p.waitForFunction(() => document.querySelector('.vFrame video')?.readyState >= 2)
  await ready()
  assert(media > 0)
  await p.locator('[aria-label=음소거]').click()
  assert(await p.locator('video').evaluate((e) => e.muted))
  await p.locator('[aria-label="반복 재생"]').click()
  assert(!(await p.locator('video').evaluate((e) => e.loop)))
  await p.keyboard.press('Escape')
  await go('stage')
  await p.locator('.vQueue button').first().click()
  await ready()
  await p.locator('.vFrame video').evaluate((e) => {
    e.pause()
    e.currentTime = 1
  })
  await p.locator('.vQueue button').nth(1).click()
  await ready()
  const t = await p.locator('.vFrame video').evaluate((e) => e.currentTime)
  assert(t >= 1.18 && t < 2.2, 'offset ' + t)
  await p.locator('.vSplit select').last().selectOption({ index: 1 })
  await p.waitForFunction(() => document.querySelectorAll('.vSplit video')[1]?.readyState >= 2)
  await p.locator('.vFrame video').evaluate((e) => {
    e.pause()
    e.currentTime = 2
  })
  await p.waitForFunction(
    () => Math.abs(document.querySelectorAll('.vSplit video')[1]?.currentTime - 1.8) < 0.05,
  )
  await go('chapters')
  await p.locator('.vCue').first().click()
  await ready()
  assert(await p.locator('.vFrame video').evaluate((e) => e.currentTime >= 1.23))
  await p.keyboard.press('Escape')
  await go('radio')
  await p.locator('.vFilters button').first().click()
  await p.locator('.vPrimary').click()
  await ready()
  await p.locator('video.vSound').evaluate(async (e) => {
    e.muted = true
    e.currentTime = 3.8
    await e.play()
  })
  await p.waitForFunction(() => document.querySelector('.vSplit h3')?.textContent === 'Camera 1')
  console.log(
    'PASS · photo zoom, deferred video, mixed slides, mute/loop, offsets, paired sync, subtitle seek, audio queue',
  )
} finally {
  await br.close()
  await server.close()
  rmSync(tmp, { recursive: true, force: true })
}
