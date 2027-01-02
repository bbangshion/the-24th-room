import {allHausActions} from './haus-actions'
import { test, expect } from '@playwright/test'
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('24th.opened.4', '1')
  })
})
test('HAUS entry, 24 suites, member schedule, day progress and return', async ({ page, isMobile }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto('/#/home')
  const home = page.locator('.hausGate')
  await expect(home).toBeVisible()
  const door = page.locator(isMobile ? '.hausDock' : '.hausTop')
  await expect(door).toBeVisible()
  if (isMobile) {
    const bounds = (await door.boundingBox())!
    expect(Math.abs(bounds.x + bounds.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(3)
  }
  await door.click()
  const hs = page.locator('dialog.hs')
  const button = (name: string | RegExp) =>
    hs.getByRole('button', { name, exact: typeof name === 'string' }).first()
  await button('복도').click()
  await expect(hs.locator('footer button').filter({ hasText: /준비 중/ })).toHaveCount(0)
  await expect(hs.locator('footer button').filter({ hasText: /S[0-9]{2} .*입장/ })).toHaveCount(24)
  await allHausActions(page); await button(/S01 .*입장/).click()
  await button('멤버 일정').click()
  await expect(hs.locator('.hsSheet')).toContainText('08-06')
  await button(/닫기/).click()
  for (const room of ['로비', '거실', '내 방']) {
    await button(room).click()
    await button('시그널 발견').click()
    await button(/닫기/).click()
  }
  await expect(button(/택배 3/)).toBeVisible()
  await button(/돌아가기/).click()
  await expect(home).toContainText('시그널 3/3')
  await home.click()
  await expect(hs).toBeVisible()
  expect(errors).toEqual([])
})
test('HAUS 2D fallback, one-time unboxing, capture and guestbook', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(f, t, a) {
        return a[0].startsWith('webgl') ? null : Reflect.apply(f, t, a)
      },
    })
  })
  await page.goto('/#/home/haus/mine')
  const hs = page.locator('dialog.hs')
  const click = (name: string | RegExp) =>
    hs
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  await expect(hs.locator('.hsFlat')).toContainText('2D')
  await click(/택배 1/)
  await click(/가상 카드 팩 열기/)
  await expect(hs.locator('.hsReveal')).toContainText('실제 Objekt 지급 없음')
  await click('연출 건너뛰기')
  await click('뒤집기')
  await click('바인더에 보관')
  // Check the pending state independently of the exact wording of the empty message.
  const empty = hs.locator('.hsSheet [data-parcel-state="empty"]')
  await expect(empty).toBeVisible()
  await expect(empty).toContainText('비밀 서랍')
  await expect(hs.locator('.hsSheet').getByRole('button', { name: /가상 카드 팩 열기/ })).toHaveCount(0)
  await page.reload()
  await allHausActions(page); await click('비밀 서랍')
  await expect(hs.locator('.hsSheet')).toContainText('바인더 1')
  await click(/닫기/)
  await allHausActions(page); await click('포토존')
  await click('사진 찍기')
  await expect(hs.getByAltText('공유 전 미리보기')).toBeVisible()
  await click(/닫기/)
  await click('로비')
  await allHausActions(page); await click('방명록')
  await hs.getByPlaceholder('한 줄 남기기').fill('First visit')
  await click('등록')
  await expect(hs.locator('.hsNote')).toHaveCount(1)
  await click('삭제')
  await expect(hs.locator('.hsNote')).toHaveCount(0)
})
test('HAUS TV remote, channel changes and resume using a simulated iframe API', async ({ page }) => {
  // Keep the network and media stream out of CI. The adapter still receives real iframe parameters.
  await page.addInitScript({
    content: `window.YT={Player:class {
     constructor(el,{events}){
       this.events=events; this.state=0;
       this.time=Number(new URL(el.src).searchParams.get("start"));
       setTimeout(()=>events.onReady(),10);
     }
     mute(){} unMute(){} setVolume(n){window.hausVolume=n}
     playVideo(){this.state=1;this.events.onStateChange({data:1})}
     pauseVideo(){this.state=2;this.events.onStateChange({data:2})}
     getCurrentTime(){if(this.state===1) this.time+=1; return this.time}
     getPlayerState(){return this.state}
     destroy(){}
  }}`,
  })
  await page.route('**/embed/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>Test player</p>' }),
  )
  await page.goto('/#/home/haus/lounge?panel=tv&ch=1&video=ouFe0tHgnss')
  const tv = page.locator('.hsTV')
  const button = (name: string) => tv.getByRole('button', { name, exact: true })
  const iframe = tv.locator('iframe')
  await expect(iframe).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/ouFe0tHgnss/)
  await button('일시정지').click()
  await expect(button('재생')).toBeVisible()
  await button('소리 켜기').click()
  await tv.getByRole('slider', { name: '볼륨' }).press('ArrowRight')
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'hausVolume'))).toBe(61)
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await button('전체화면').click()
    await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true)
    await page.evaluate(() => document.exitFullscreen())
  }
  await button('+ 목록').click()
  await button('02').click()
  await expect(tv).toContainText('직캠')
  await expect(iframe).toBeVisible()
  await button('04').click()
  await expect(iframe).toHaveAttribute('src', /ouFe0tHgnss.*start=[1-9]/)
  await button('편성표').click()
  await expect(tv.getByPlaceholder('영상 검색')).toBeVisible()
  await button('전원 끄기').click()
  await expect(iframe).toHaveCount(0)
  await button('전원 켜기').click()
  await expect(button('일시정지')).toBeVisible()
  await button('TV 종료').click()
  await expect(tv).toHaveCount(0)
  const history = await page.evaluate(
    () => JSON.parse(localStorage.getItem('wav15.haus.v1.device')!).history.ouFe0tHgnss,
  )
  expect(history.watchedSec).toBeGreaterThan(0)
  expect(history.channelId).toBe(4)
})
test('HAUS desk connects to the data room, Badge War and MV charts', async ({ page }) => {
  await page.goto('/#/home/haus/mine?panel=desk')
  const panel = page.locator('dialog.hs .hsSheet')
  await expect(panel.getByRole('link', { name: '데이터룸', exact: true })).toHaveAttribute('href', '#/lab')
  await expect(panel.getByRole('link', { name: 'BADGE WAR', exact: true })).toHaveAttribute(
    'href',
    '#/media/badge-war',
  )
  await expect(panel.getByRole('link', { name: 'WAV+', exact: true })).toHaveAttribute(
    'href',
    '#/media/vault',
  )
  await panel.getByRole('searchbox').fill('뮤비')
  await panel.getByRole('link', { name: '뮤비 랭킹과 추이', exact: true }).click()
  await expect(page).toHaveURL(/#\/home\/os\/pulse$/)
  await expect(page.locator('dialog.hs')).toHaveCount(0)
  await expect(page.locator('main .os')).toBeVisible()
})
test('HAUS private frame survives reload and opens the matching fancam', async ({ page }) => {
  await page.route('**/embed/**', (r) => r.fulfill({ contentType: 'text/html', body: '<p>Test player</p>' }))
  await page.goto('/#/home/haus/mine?panel=wall')
  const hs = page.locator('dialog.hs')
  await hs.getByRole('button', { name: '김채원', exact: true }).click()
  await hs.getByAltText('S21 사진 1', { exact: true }).click()
  await hs.getByRole('button', { name: '인생네컷', exact: true }).click()
  await hs.locator('input[type="file"]').setInputFiles('public/portraits/s21-320.webp')
  await expect(hs.locator('.hsFrame img').first()).toHaveAttribute('src', /^blob:/)
  await page.reload()
  await expect(hs.locator('.hsFrame img')).toHaveCount(4)
  await expect(hs.locator('.hsFrame img').first()).toHaveAttribute('src', /^blob:/)
  await expect(hs.getByRole('checkbox', { name: /공유용 캡처/ })).not.toBeChecked()
  await hs.locator('.hsFrame').click()
  await expect(hs.locator('.hsRemote')).toContainText('CH.02 직캠 S21')
  await expect(hs.locator('.hsDisplay iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//)
})
test('HAUS album and portrait walls, credits, navigation and member room', async ({ page }) => {
  await page.goto('/#/home/haus/gallery')
  const hs = page.locator('dialog.hs')
  const click = (name: string | RegExp) =>
    hs
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  await click('음반 목록')
  const albums = hs.locator('[data-release]')
  await expect.poll(() => albums.count()).toBeGreaterThanOrEqual(47)
  await hs.getByLabel('발매곡 검색').fill('Generation')
  await hs.locator('[data-release="access"]').click()
  await expect(hs.locator('.hpTracks')).toContainText('Generation')
  await click(/닫기/)
  await click('24명 보기')
  await expect(hs.locator('[data-member]')).toHaveCount(24)
  await hs.locator('[data-member="S21"]').click()
  await click('사진 크게 보기')
  await expect(hs.locator('.hpImage')).toHaveAttribute('data-zoom', 'true')
  await click('김채원의 방 입장')
  await expect(hs).toHaveAttribute('data-suite', 'S21')
  await click('참여 음반')
  await hs.locator('[data-release="dna"]').click()
  await expect(hs.locator('.hpTracks')).toContainText('DNA')
  await click(/닫기/)
  await click('다른 멤버의 방')
  await hs.locator('[data-member="S24"]').click()
  await click(/의 방 입장/)
  await expect(hs).toHaveAttribute('data-suite', 'S24')
})
test('HAUS seasonal preview leaves the binder and delivery intact, stick colour', async ({ page }) => {
  await page.goto('/#/home/haus/mine')
  const hs = page.locator('dialog.hs')
  const click = (name: string | RegExp) =>
    hs
      .getByRole('button', { name, exact: typeof name === 'string' })
      .first()
      .click()
  await click(/택배 1/)
  const select = hs.getByLabel('팩 시즌')
  await expect(select.locator('option')).toHaveCount(9)
  await expect(hs.locator('.hsFoil')).toHaveAttribute('data-season', 'Binary01')
  await select.selectOption('Divine02')
  await click('Divine02 팩 체험')
  await expect(hs.locator('.hsFoil')).toHaveAttribute('data-season', 'Divine02')
  for (const step of ['절취선 열기', '버튼으로 뜯기', '버튼으로 꺼내기', '뒤집기', '체험 종료'])
    await click(step)
  await click(/닫기/)
  await expect(hs.getByRole('button', { name: /택배 1/ }).first()).toBeVisible()
  await allHausActions(page); await click('비밀 서랍')
  await expect(hs.locator('.hsSheet')).toContainText('바인더 0')
  await click(/닫기/)
  await allHausActions(page); await click('응원봉')
  await click('S21')
  await expect(hs.locator('.hsSwatches button')).toHaveCount(24)
  await expect(hs.locator('.hsWand .hsPrism')).toBeVisible()
})
