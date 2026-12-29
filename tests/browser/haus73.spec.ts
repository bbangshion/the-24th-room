import { test, expect } from '@playwright/test'

test('room layout, reversible drafts, finishes and local presets', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('24th.opened.4', '1')
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(f, t, a) {
        return a[0].startsWith('webgl') ? null : Reflect.apply(f, t, a)
      },
    })
  })
  await page.goto('/#/home/haus/mine')
  const view = page.locator('dialog.hs')
  const button = (name: string) => view.getByRole('button', { name, exact: true }).first()
  const tap = (name: string) => button(name).click()
  await tap('방 꾸미기')
  await tap('오른쪽 5cm')
  await tap('되돌리기')
  await tap('다시 실행')
  await tap('마감')
  await tap('숲의 오후')
  await expect(button('침구 7')).toHaveAttribute('aria-pressed', 'true')
  await tap('포스터')
  await view.getByLabel('포스터 사진').selectOption('S21')
  await tap('아이보리')
  await tap('보관함')
  await view.getByLabel('프리셋 이름').fill('메이플')
  await tap('저장 0/6')
  await tap('기본값')
  await tap('불러오기')
  await tap('적용')
  await page.reload()
  await tap('방 꾸미기')
  await tap('포스터')
  await expect(view.getByLabel('포스터 사진')).toHaveValue('S21')
  await expect(button('아이보리')).toHaveAttribute('aria-pressed', 'true')
  await tap('기본값')
  await tap('닫기 ×')
  await tap('방 꾸미기')
  await tap('마감')
  await expect(button('침구 7')).toHaveAttribute('aria-pressed', 'true')
  expect(await view.locator('.hr').evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(3)
})
test('album, binder, signed display, light, wall and virtual seat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    localStorage.setItem('24th.opened.4', '1')
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(f, t, a) {
        return a[0].startsWith('webgl') ? null : Reflect.apply(f, t, a)
      },
    })
  })
  await page.route('https://www.youtube-nocookie.com/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Test player</title>' }),
  )
  await page.goto('/#/home/haus/mine')
  const root = page.locator('dialog.hs')
  const tap = (name: string) => root.locator('.hg').getByRole('button', { name, exact: true }).click()
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('wav15.haus.v1.device')!))
  await root.getByRole('button', { name: '굿즈 꺼내기' }).click()
  await expect(root.locator('footer')).toHaveAttribute('inert', '')
  await tap('뒤집기')
  await tap('앨범 펼치기')
  await expect(root.locator('.hgTracks li').first()).toBeVisible()
  await tap('바인더')
  await tap('다음 장')
  await root.locator('.hgCard').first().click()
  await tap('뒤집기')
  await expect(root.locator('.hgFocus .hgCard')).toHaveAttribute('data-reverse', 'true')
  await expect(root.locator('.hgFocus')).not.toContainText('대표 액자')
  await tap('폴라')
  const jpeg = await page.evaluate(
    () => document.createElement('canvas').toDataURL('image/jpeg').split(',')[1],
  )
  const prints = ['S12', 'S20'].map((memberId) => ({ memberId, jpeg, quad: [0, 0, 1, 0, 1, 1, 0, 1] }))
  await root.getByLabel('사인 폴라 묶음').setInputFiles({
    name: 'pair.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ format: 'haus-pair-1', prints })),
  })
  await tap('좌우 교체')
  await root.getByLabel('수납장 위 폴라 위치').selectOption('2')
  expect((await read()).stand).toBe(2)
  expect((await read()).signed[0].memberId).toBe('S20')
  await tap('응원봉')
  await root.locator('.hgLight').getByText('들고 흔들기').click()
  await expect(root.locator('.hgLight')).toHaveAttribute('data-lit', 'true')
  await tap('슬로건')
  await root.getByLabel('슬로건 멤버').selectOption('S21')
  await tap('펼치기')
  await tap('벽에 걸기')
  expect((await read()).slogan).toBe('S21')
  await tap('티켓')
  await root.getByLabel('공연 선택').selectOption('1')
  await root.getByLabel('좌석 선택').selectOption('2')
  await tap('이 좌석에서 오프닝 보기')
  await expect(root.locator('.arPlayer iframe')).toHaveAttribute('src', /qdRzNrGKsGg/)
  await expect(root.getByRole('button', { name: '플로어', exact: true }).first()).toBeVisible()
})
