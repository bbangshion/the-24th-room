import { test, expect } from '@playwright/test'
test('ten museum doors, fallback, member routes and main hall', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('24th.opened.4', '1')
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(f, t, a) {
        return a[0].startsWith('webgl') ? null : Reflect.apply(f, t, a)
      },
    })
  })
  await page.goto('/#/home/haus/gallery')
  const room = page.locator('dialog.hs')
  const tap = (name: string) => room.getByRole('button', { name, exact: true }).first().click()
  await tap('전시관 지도')
  await expect(room.locator('.hmPeople button')).toHaveCount(24)
  await expect(room.locator('.hmGrid button')).toHaveCount(10)
  await tap('01 시작의 방 입장')
  for (const id of [
    'origin',
    'dimension',
    'discography',
    'objekt',
    'gravity',
    'signal',
    'stage',
    'world-tour',
    'achievement',
    'wav',
  ]) {
    await expect(room).toHaveAttribute('data-wing', id)
    await tap('다음 관 ›')
  }
  await expect(room).toHaveAttribute('data-wing', 'origin')
  await tap('‹ 이전 관')
  await expect(room).toHaveAttribute('data-wing', 'wav')
  await tap('본관으로')
  await expect(room).not.toHaveAttribute('data-wing')
  await tap('전시관 지도')
  await room.locator('.hmPeople button').nth(20).click()
  await expect(room).toHaveAttribute('data-suite', 'S21')
  await tap('전시실')
  await expect(room).toHaveAttribute('data-room', 'gallery')
  await page.goto('/#/home/haus/gallery?wing=stage')
  await page.reload()
  await expect(room).toHaveAttribute('data-wing', 'stage')
})
