import { expect, test, type Page } from '@playwright/test'
import { gzipSync } from 'node:zlib'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first()
test.beforeEach(async ({ page: p }) => {
  await p.addInitScript(() => localStorage.setItem('24th.opened.4', '1'))
  await p.emulateMedia({ reducedMotion: 'reduce' })
})
test('weekly cover, verified cuts, album leaves and private provenance', async ({ page: p }) => {
  await p.goto('/#/home')
  const weekly = p.getByTestId('wav-weekly')
  await weekly.scrollIntoViewIfNeeded()
  await expect
    .poll(() => weekly.locator('img').evaluate((n) => (n as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  await weekly.locator('.weFront').click()
  await expect(p.locator('.weIndex a')).toHaveCount(24)
  await p.locator('.weHead select').first().selectOption('S21')
  await p.locator('.weSection select').first().selectOption('look')
  await expect(p.locator('.wePhotos').first().locator('button')).toHaveCount(3)
  await p.locator('.weHero a[href*="collection"]').click()
  const leaf = p.getByTestId('we-album')
  // Keep the page-turn exercise on an established season even during a new season's first drop.
  const season = p.getByRole('combobox', { name: '시즌', exact: true })
  await season.selectOption('Divine02')
  await expect(leaf.locator('.wePocket')).toHaveCount(6)
  await button(p, '다음').click()
  await expect(p.locator('.wePager select')).toHaveValue('1')
  await button(p, '이전').click()
  await button(p, '24인 배열').click()
  await expect(p.locator('.wePager option')).toHaveCount(4)
  await expect(p.locator('.wePager select')).toHaveValue('3')
  const memberCard = leaf.locator('.wePocket[data-member="S21"]')
  await expect(memberCard).toBeVisible()
  const edition = await memberCard.getAttribute('data-objekt')
  expect(edition).toBeTruthy()
  await memberCard.click()
  await p.locator('.weNote summary').click()
  await p.locator('.weNote textarea').fill('PERSONAL-TEST-157')
  await button(p, '기록 저장').click()
  await expect(p.locator('.weNote [role=status]')).toContainText('저장')
  await p.keyboard.press('Escape')
  await p.reload()
  await season.selectOption('Divine02')
  await expect(p.getByTestId('we-album').locator('.wePocket')).toHaveCount(6)
  await button(p, '24인 배열').click()
  await expect(memberCard).toHaveAttribute('data-objekt', edition!)
  await memberCard.click()
  await p.locator('.weNote summary').click()
  await expect(p.locator('.weNote textarea')).toHaveValue('PERSONAL-TEST-157')
})
test('partial releases keep empty slots and open the right page for each series and deep link', async ({
  page: p, context,
}) => {
  const cards = (serial: string, numbers: number[]) => numbers.map((n) => {
    const member = 'S' + String(n).padStart(2, '0')
    return {
      id: 'release-' + serial + '-' + member, title: member + ' ' + serial, kind: 'objekt',
      season: 'TestDrop', klass: 'Double', serial, members: [member], source: 'https://example.org/',
    }
  })
  const feed = JSON.stringify({
    schema: 1, photos: [],
    objekts: [...cards('323Z', [19, 20, 21, 22, 23, 24]), ...cards('324Z', [8, 21])],
  })
  await context.route((u) => /\/data\/archive\.json(?:\.gz)?$/.test(u.pathname), (route) =>
    route.fulfill(route.request().url().endsWith('.gz')
      ? { contentType: 'application/gzip', body: gzipSync(feed) }
      : { contentType: 'application/json', body: feed }))
  await p.goto('/#/home/collection')
  await expect(p.locator('.weCollection progress')).toHaveAttribute('max', '8')
  const leaf = p.getByTestId('we-album')
  const pager = p.locator('.wePager select')
  const series = p.getByRole('combobox', { name: '시리즈', exact: true })
  await button(p, '24인 배열').click()
  await expect(pager).toHaveValue('3')
  await expect(leaf.locator('.wePocket')).toHaveCount(6)
  await expect(leaf.locator('.wePocket').first()).toHaveAttribute('data-member', 'S19')
  await pager.selectOption('0')
  await expect(leaf.locator('.weBlank')).toHaveCount(6)
  await expect(leaf.locator('.wePocket')).toHaveCount(0)
  await button(p, '카드가 있는 4쪽으로').click()
  await expect(pager).toHaveValue('3')
  await series.selectOption('324Z/Double')
  await expect(pager).toHaveValue('1')
  await expect(leaf.locator('.wePocket')).toHaveAttribute('data-member', 'S08')
  await expect(leaf.locator('.weBlank')).toHaveCount(5)
  await p.goto('/#/home/collection?edition=release-324Z-S21')
  await expect(pager).toHaveValue('3')
  await expect(leaf.locator('.wePocket')).toHaveAttribute('data-objekt', 'release-324Z-S21')
  await leaf.locator('.wePocket').click()
  await expect(p.locator('.weNote summary')).toBeVisible()
})
test('local diary persists an uploaded image, edits and deletes it without network storage', async ({
  page: p,
}) => {
  let leaked = false
  p.on('request', (r) => {
    if (r.url().includes('PRIVATE-DIARY-157') || r.postData()?.includes('PRIVATE-DIARY-157')) leaked = true
  })
  await p.goto('/#/my/memories')
  await p.locator('.weJournal .wePrimary').click()
  await p.locator('.weForm input[placeholder]').fill('B2 171')
  await p.locator('.weForm textarea').fill('PRIVATE-DIARY-157')
  await p.locator('.weForm input[type=file]').setInputFiles('public/portraits/dec26/andless-s21-1-m.webp')
  await button(p, '일기 저장').click()
  await expect(p.locator('.weTicket')).toContainText('B2 171')
  await p.reload()
  await expect(p.locator('.weTicket')).toContainText('PRIVATE-DIARY-157')
  await expect
    .poll(() => p.locator('.weTicket img').evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  await p.locator('.weTicket .weRow button').first().click()
  await p.locator('.weForm textarea').fill('수정')
  await button(p, '일기 저장').click()
  await expect(p.locator('.weTicket p')).toHaveText('수정')
  await p.locator('.weTicket .weRow button').last().click()
  await button(p, '사진과 일기 삭제').click()
  await expect(p.locator('.weTicket')).toHaveCount(0)
  expect(leaked).toBe(false)
})
test('same-day angle respects a manual offset, original queue and saved scene', async ({ page: p }) => {
  await p.route('**/embed/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>stage fixture</title>' }),
  )
  await p.addInitScript({
    content:
      'window.YT={Player:class{constructor(el,{events}){this.ev=events;setTimeout(events.onReady,15)}playVideo(){this.ev.onStateChange({data:1})} pauseVideo(){this.ev.onStateChange({data:2})}mute(){}unMute(){}setVolume(){}getVolume(){return 63}getCurrentTime(){return 84.3}isMuted(){return false}destroy(){}}}',
  })
  await p.goto('/#/home/haus/lobby?panel=arena')
  await p.locator('.arPane').getByRole('button', { name: '무대 선택' }).click()
  await p
    .locator('.arSet button')
    .filter({ hasText: /Capitalism/i })
    .first()
    .click()
  const frame = p.locator('.arPlayer iframe')
  await expect(frame).toHaveAttribute('src', /tZAP_b_lLLA/)
  await button(p, '카메라 전환').click()
  await button(p, '+5 s').click()
  await p.locator('.weAngles .arAccent').click()
  await expect(frame).toHaveCount(1)
  await expect(frame).toHaveAttribute('src', /1O4kMGsrpTM.*start=89/)
  await button(p, '다음 영상').click()
  await expect(frame).toHaveAttribute('src', /vjkFRDWE8vw/)
  await button(p, '이 순간 남기기').click()
  await expect(p.getByText(/내 방에 남겼어요/)).toBeVisible()
  await p.goto('/#/my/memories')
  await p.locator('.weJournal .wePrimary').click()
  await p.locator('.weForm button').filter({ hasText: '01:24' }).click()
  await button(p, '일기 저장').click()
  await p.locator('.weTicket .weFilm').click()
  await expect(frame).toHaveAttribute('src', /vjkFRDWE8vw.*start=84/)
})
