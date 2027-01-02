import {allHausActions} from './haus-actions'
import { test, expect, type Page } from '@playwright/test'

async function enter(page: Page, id: string) {
  await page.addInitScript(() => {
    localStorage.setItem('24th.opened.4', '1')
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(f, t, a) {
        return a[0].startsWith('webgl') ? null : Reflect.apply(f, t, a)
      },
    })
  })
  await page.goto('/#/home/haus/gallery?wing=' + id)
  const room = page.locator('dialog.hs')
  await expect(room).toHaveAttribute('data-wing', id)
  const tap = (name: string) => room.getByRole('button', { name, exact: true }).first().click()
  return { room, tap }
}
test('HAUS stamp trail, physical exhibition catalogue and visitor ticket survive reload', async ({
  page,
}) => {
  const { room, tap } = await enter(page, 'origin')
  for (let i = 0; i < 10; i++) {
    await tap('전시 해설')
    await tap('관람 도장 찍기')
    await expect(room.locator('.hmPass')).toContainText(i + 1 + ' / 10')
    await expect(room.locator('.hsSheet')).toHaveJSProperty('scrollLeft', 0)
    if (i === 0) await expect(room.locator('.hmProfile')).toHaveCount(24)
    if (i === 1) {
      await room.getByLabel('멤버로 좁히기').selectOption('S21')
      await expect(room.locator('.hm details')).not.toHaveCount(0)
    }
    if (i === 2) {
      await room.getByLabel('관내 검색').fill('Generation')
      await expect(room.locator('.hmRow').first()).toBeVisible()
    }
    if (i === 4) {
      await room.locator('.hm details summary').first().click()
      await expect(room.locator('.hmVote').first()).toBeVisible()
    }
    if (i === 5 || i === 6) await expect(room.locator('.hmFilm').first()).toBeVisible()
    if (i === 7 || i === 8) await expect(room.locator('.hm details').first()).toBeVisible()
    if (i === 9) {
      await tap('다시 고르기')
      await room.locator('.hmPeople button').nth(20).click()
      await tap('벽에 걸기 1/4')
      const saving = page.waitForEvent('download')
      await tap('기념권 저장')
      expect((await saving).suggestedFilename()).toBe('HAUS-museum-pass.png')
    }
    await tap('닫기 ×')
    if (i !== 9) await tap('다음 관')
  }
  await page.reload()
  await tap('전시관 지도')
  await expect(room.locator('.hmPass')).toContainText('10 / 10')
  await tap('10 나의 전시대 입장')
  await tap('전시 해설')
  await expect(room.locator('.hmPeople button').nth(20)).toHaveAttribute('aria-pressed', 'true')
})
test('HAUS physical and interpreted wrappers match across the rack, torn flap, card and return', async ({
  page,
}) => {
  const { room, tap } = await enter(page, 'objekt')
  await tap('전시 해설')
  const seasons = [
    'Atom01',
    'Binary01',
    'Cream01',
    'Divine01',
    'Ever01',
    'Atom02',
    'Binary02',
    'Cream02',
    'Divine02',
  ]
  await expect(room.locator('.hmPacks button')).toHaveCount(9)
  await expect(room.locator('.hmPacks [data-source=true]')).toHaveCount(2)
  await expect(room.locator('.hmPacks')).toContainText(/도감 [0-9]/)
  for (const s of seasons) {
    await room.getByLabel('팩 전시 멤버').selectOption('S01')
    await tap(s + ' 개봉 체험')
    await expect(room.locator('.hsPack .hsFoil')).toHaveAttribute('data-season', s)
    await tap('절취선 열기')
    await expect(room.locator('.hsTorn')).toHaveAttribute('data-season', s)
    await tap('버튼으로 뜯기')
    await expect(room.locator('.hsPack .hsFoil')).toHaveAttribute('data-season', s)
    await tap('버튼으로 꺼내기')
    await tap('뒤집기')
    await expect(room.locator('.hsSerial')).toHaveAttribute(
      'data-objekt',
      new RegExp('^' + s.toLowerCase() + '-seoyeon-'),
    )
    await tap('체험 종료')
  }
  await room.getByLabel('팩 전시 멤버').selectOption('S21')
  await tap('Atom01 개봉 체험')
  await expect(room.locator('.hmPackChoice')).toContainText('카드가 없어요')
  await expect(room.getByRole('button', { name: '절취선 열기' })).toBeDisabled()
  await room.getByLabel('개봉 멤버').selectOption('S01')
  await tap('절취선 열기')
  const strip = room.locator('.hsPack')
  const rect = (await strip.boundingBox())!
  await page.mouse.move(rect.x + 6, rect.y + 22)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width - 6, rect.y + 22, { steps: 5 })
  await page.mouse.up()
  await expect(strip).toHaveAttribute('data-step', '2')
  await tap('체험 종료')
  await tap('닫기 ×')
  await tap('내 방')
  await allHausActions(page); await tap('비밀 서랍')
  await expect(room.locator('.hsSheet')).toContainText('바인더 0')
})
