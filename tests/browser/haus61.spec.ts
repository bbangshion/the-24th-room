import {allHausActions} from './haus-actions'
import { test, expect, type Page } from '@playwright/test'

const home = 'wav15.haus.v1.device'
const room = async (p: Page) => p.evaluate((key) => JSON.parse(localStorage.getItem(key)!), home)
const btn = (p: Page, name: string | RegExp) =>
  p.getByRole('button', { name, exact: typeof name === 'string' }).first()
test.beforeEach(async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.route('https://www.youtube-nocookie.com/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Stage fixture</title>' }),
  )
  await p.addInitScript(() => {
    localStorage.setItem('24th.opened.4', '1')
    const w = window as any
    w.YT = {
      Player: class {
        seconds = 84.91
        ev: any
        constructor(el: HTMLIFrameElement, o: any) {
          this.ev = o.events
          w.fixture = this
          setTimeout(() => this.ev.onReady(), 20)
        }
        playVideo() {
          this.ev.onStateChange({ data: 1 })
        }
        pauseVideo() {
          this.ev.onStateChange({ data: 2 })
        }
        getCurrentTime() {
          return this.seconds
        }
        getVolume() {
          return 60
        }
        isMuted() {
          return false
        }
        setVolume() {}
        mute() {}
        unMute() {}
        destroy() {}
      },
    }
  })
})
test('HAUS 6.0 · independent moment, undo, pin, restore and quota denial', async ({ page: p }) => {
  await p.goto('/#/home/haus/lobby?panel=arena')
  await btn(p, '오프닝부터 재생').click()
  const frame = p.locator('.arPlayer iframe')
  await expect(frame).toHaveAttribute('src', /qdRzNrGKsGg/)
  const save = btn(p, '이 순간 남기기')
  await save.click()
  await expect(p.getByText(/내 방에 남겼어요/)).toBeVisible()
  await btn(p, '취소').click()
  expect((await room(p)).moments.length).toBe(0)
  await save.click()
  await expect(btn(p, '일시정지')).toBeVisible()
  await p.evaluate(() => {
    ;(window as any).fixture.seconds = 120
  })
  await btn(p, '일시정지').click()
  await expect
    .poll(async () => Object.values((await room(p)).concerts).map((v: any) => v.seconds))
    .toContain(120)
  await btn(p, '시청 종료').click()
  await btn(p, 'B2 171').click()
  await btn(p, '플로어 중앙').click()
  await btn(p, '공연장 나가기').click()
  await btn(p, '내 방').click()
  await allHausActions(p); await btn(p, '티켓').click()
  await expect(p.locator('.hsFields')).toContainText('01:24')
  await btn(p, '고정').click()
  await btn(p, '여기부터 보기').click()
  await expect(frame).toHaveAttribute('src', /qdRzNrGKsGg.*start=84/)
  await expect(btn(p, 'B2 171')).toBeVisible()
  await p.goto('/#/home')
  await p.reload()
  const quick = p.locator('.hsAgain')
  await expect(quick).toContainText('01:24')
  await quick.click()
  await expect(frame).toHaveAttribute('src', /start=84/)
  await save.click()
  await expect(p.getByText(/갱신했어요/)).toBeVisible()
  const m = (await room(p)).moments
  expect(m.length).toBe(1)
  expect(m[0].pinned).toBe(true)
  await btn(p, '취소').click()
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await save.click()
  await expect(p.getByText(/저장하지 못했어요/)).toBeVisible()
})
test('HAUS 6.1 · map, seat change during play, pre-show, blocked replay and held frame', async ({
  page: p,
}) => {
  await p.goto('/#/home/haus/lobby?panel=arena')
  await expect(btn(p, /B2 입장 통로/)).toHaveCount(0)
  await btn(p, '좌석도 보기').click()
  await expect(p.locator('.arPlan button')).toHaveCount(5)
  await btn(p, '좌석도 플로어 중앙').click()
  await btn(p, '내 티켓').click()
  await btn(p, '4개 목록 연속').click()
  await p.getByLabel('사운드체크 포함').check()
  await p.getByLabel('같은 영상 건너뛰기').check()
  await btn(p, '사운드체크부터 재생').click()
  const frame = p.locator('.arPlayer iframe')
  await expect(frame).toHaveAttribute('src', /48CkLrPzfpY/)
  await expect(btn(p, '일시정지')).toBeVisible()
  await p.evaluate(() => {
    ;(window as any).initial = (window as any).fixture
  })
  await btn(p, '플로어').click()
  await btn(p, /좌석도 2층 B2/).click()
  if (await btn(p, '대형 화면').count()) {
    await btn(p, '대형 화면').click()
    await btn(p, '좌석 시야').click()
  }
  expect(await p.evaluate(() => (window as any).initial === (window as any).fixture)).toBe(true)
  await p.evaluate(() => {
    const f = (window as any).fixture
    f.pauseVideo()
    f.ev.onAutoplayBlocked()
    f.pauseVideo()
    f.ev.onAutoplayBlocked()
  })
  await btn(p, '재생하기').click()
  await expect(btn(p, '일시정지')).toBeVisible()
  await p.evaluate(() => (window as any).fixture.ev.onStateChange({ data: 0 }))
  await expect(frame).toHaveAttribute('src', /qdRzNrGKsGg/)
  await btn(p, '이 순간 남기기').click()
  await btn(p, '시청 종료').click()
  await btn(p, '내 티켓').click()
  await btn(p, '여기부터 보기').click()
  await expect(btn(p, '일시정지')).toBeVisible()
  await p.evaluate(() => (window as any).fixture.ev.onError({ data: 100 }))
  await expect(p.getByRole('alert')).toContainText('기록은 남겨뒀으니 다른 무대를 골라도 돼요')
  await btn(p, '다음 무대').click()
  await expect(frame).toHaveAttribute('src', /0v9aOqmXs2k/)
  expect((await room(p)).moments[0].video).toBe('qdRzNrGKsGg')
})
