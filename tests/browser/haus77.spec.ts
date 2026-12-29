import { test, expect } from '@playwright/test'
test('living room TV retains one player across remote, zoom, rotation and guide', async ({ page }) => {
  await page.addInitScript({
    content: `localStorage.setItem('24th.opened.4','1');window.YT={Player:class {
 constructor(el,{events}){this.events=events;setTimeout(events.onReady,20)}
 mute(){} unMute(){} setVolume(){} playVideo(){this.events.onStateChange({data:1})}
 getCurrentTime(){return 12} getPlayerState(){return 1} destroy(){}
 }}`,
  })
  await page.route('**/embed/**', (r) => r.fulfill({ contentType: 'text/html', body: '<p>TEST</p>' }))
  await page.goto('/#/home/haus/lounge?panel=tv&ch=1&video=ouFe0tHgnss')
  const tv = page.locator('.hsTV'),
    screen = tv.locator('iframe')
  const click = (name: string) => tv.getByRole('button', { name, exact: true }).click()
  await expect(tv).toHaveAttribute('data-render', /^(2d|3d)$/)
  if ((await tv.getAttribute('data-render')) === '3d')
    await expect(page.locator('.hsCanvas[data-tv-seated]')).toHaveCount(1)
  await expect(tv.getByRole('button', { name: '일시정지' })).toBeVisible()
  await screen.evaluate((n) => n.setAttribute('data-running', 'yes'))
  async function check() {
    await expect(screen).toHaveCount(1)
    await expect(screen).toHaveAttribute('data-running', 'yes')
    await expect
      .poll(() =>
        tv.evaluate((n) => {
          const a = n.querySelector('iframe')!.getBoundingClientRect(),
            b = n.querySelector('.hsRemote,.htDock')!.getBoundingClientRect(),
            c = n.getBoundingClientRect()
          return (
            a.width > 100 &&
            Math.abs(a.height - (a.width * 9) / 16) < 1 &&
            a.top >= c.top &&
            a.left >= c.left &&
            a.right <= c.right &&
            a.bottom <= c.bottom &&
            (a.bottom <= b.top || a.right <= b.left) &&
            getComputedStyle(n.querySelector('.hsDisplay')!).opacity === '1'
          )
        }),
      )
      .toBe(true)
  }
  await check()
  await click('리모컨 접기')
  await click('가까이')
  for (const [width, height] of [
    [844, 390],
    [320, 632],
    [1280, 820],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await check()
    await click('리모컨')
    await check()
    await click('리모컨 접기')
  }
  await click('소파 시점')
  await click('리모컨')
  await click('편성표')
  await expect(tv.getByPlaceholder('영상 검색')).toBeInViewport()
  await click('편성표')
  await check()
  await click('TV 종료')
  await expect(tv).toHaveCount(0)
})
