import { readFile } from 'node:fs/promises'
import { expect,test } from '@playwright/test'
import type { Page } from '@playwright/test'

const image='https://scontent.cdninstagram.com/v/preview.webp'
const high='https://scontent.cdninstagram.com/v/original.webp'
const fixture={schema:1,account:'triplescosmos',syncedAt:'2026-12-07T08:20:00.000Z',items:[
  { id:'ArchiveTest1',kind:'carousel',source:'meta',day:'2026-12-07',timestamp:'2026-12-07T08:00:00.000Z',
    permalink:'https://www.instagram.com/p/ArchiveTest1/',caption:'채원 공식 피드\n#tripleS.',
    assets:[{kind:'image',preview:image,original:high},{kind:'image',preview:image,original:high}] },
  { id:'ArchiveTest2',kind:'video',source:'meta',day:'2026-12-06',timestamp:'2026-12-06T08:00:00.000Z',
    permalink:'https://www.instagram.com/reel/ArchiveTest2/',caption:'미디어 공개 기록',assets:[] },
]}

async function mockInstagram(page:Page){
  const body=await readFile('public/portraits/s21-320.webp')
  await page.route('**/data/instagram.json',route=>route.fulfill({json:fixture}))
  await page.route('https://scontent.cdninstagram.com/**',route=>route.fulfill({contentType:'image/webp',body}))
  await page.route('https://www.instagram.com/**',route=>route.fulfill({contentType:'text/html',body:'<p>Instagram</p>'}))
}

test('Home defers Instagram and shows the new caption when the feed enters view',async({page})=>{
  await mockInstagram(page)
  const resources:string[]=[]
  page.on('request',request=>resources.push(request.url()))
  await page.goto('/#/home')
  await expect(page.locator('#platform-title')).toBeVisible()
  expect(resources.some(url=>/InstagramPosts-|EraReplay-|data\/instagram(?:\.json|-history)|instagram\.com/.test(url))).toBe(false)
  await page.locator('.home-social-slot').scrollIntoViewIfNeeded()
  await expect(page.getByRole('heading',{name:'채원 공식 피드'})).toBeVisible()
  await expect(page.getByText('최근 반영 2026.12.07 17:20 KST')).toBeVisible()
})

test('Instagram fetches only the selected month and handles an archived reel without a media URL',async({page})=>{
  await mockInstagram(page)
  const requests:string[]=[]
  page.on('request',request=>requests.push(request.url()))
  const months=[{month:'2024-07',count:1},{month:'2023-06',count:1}]
  const archived={...fixture.items[1],id:'HistoricReel1',permalink:'https://www.instagram.com/reel/HistoricReel1/',
    day:'2023-06-17',timestamp:'2023-06-17T00:00:00Z',caption:'과거 공식 릴스'}
  await page.route('**/data/instagram-history/index.json', route=>route.fulfill({json:{schema:1,account:'triplescosmos',completedAt:fixture.syncedAt,months}}))
  await page.route('**/data/instagram-history/2023-06.json', route=>route.fulfill({json:{...fixture,month:'2023-06',items:[archived]}}))
  await page.route('**/data/instagram-history/2024-07.json', route=>route.fulfill({status:503,body:''}))
  await page.goto('/#/media/instagram')
  const period=page.getByRole('combobox',{name:'게시 월'})
  await expect(period).toBeVisible()
  expect(requests.some(url=>/instagram-history\/\d{4}-\d{2}\.json/.test(url))).toBe(false)
  await period.selectOption('2023-06')
  await expect(page.getByText('과거 게시물 2개 보관',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'릴스 영상',exact:true}).click()
  await page.getByRole('searchbox',{name:'인스타그램 검색'}).fill('과거')
  await page.getByRole('button',{name:'게시물 보기 과거 공식 릴스'}).click()
  const dialog=page.getByRole('dialog',{name:'과거 공식 릴스'})
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await dialog.getByRole('button',{name:'동영상 재생'}).click()
  await expect(dialog.getByText('아직 연결된 영상이 없어요.')).toBeVisible()
  await expect(dialog.locator('iframe,video')).toHaveCount(0)
  await expect(dialog.getByRole('link',{name:'원본 릴스 열기'})).toHaveAttribute('href',archived.permalink)
  await expect(dialog.locator('input[type=file]')).toHaveAttribute('accept','video/*')
  await expect(dialog.getByRole('link',{name:'원문 게시물 열기'})).toHaveAttribute('href',archived.permalink)
  await dialog.getByRole('button',{name:'미리보기로 돌아가기'}).click()
  await expect(dialog.getByRole('button',{name:'동영상 재생'})).toBeVisible()
  await expect(dialog.locator('iframe,video,.clipMissing')).toHaveCount(0)
  expect(requests.some(url=>url.includes('/embed/'))).toBe(false)
  expect(requests.some(url=>url.endsWith('/2024-07.json'))).toBe(false)
  await dialog.getByRole('button',{name:'닫기'}).click()
  await period.selectOption('2024-07')
  await expect(page.getByText('이 달의 게시물을 불러오지 못했어요')).toBeVisible()
})

test('Instagram video playback offers the original link without an iframe when its signed source fails',async({page})=>{
  await mockInstagram(page)
  const video='https://scontent.cdninstagram.com/v/reel.mp4'
  const reel={...fixture.items[1],assets:[{kind:'video',preview:image,original:video}]}
  await page.route('**/data/instagram.json',route=>route.fulfill({json:{...fixture,items:[reel]}}))
  await page.route(video,route=>route.fulfill({status:403,body:''}))
  await page.goto('/#/media/instagram')
  await page.getByRole('button',{name:'게시물 보기 미디어 공개 기록'}).click()
  const dialog=page.getByRole('dialog',{name:'미디어 공개 기록'})
  await expect(dialog.locator('video,iframe')).toHaveCount(0)
  const mediaRequest=page.waitForRequest(video)
  await dialog.getByRole('button',{name:'동영상 재생'}).click()
  await mediaRequest
  await expect(dialog.getByText('영상을 재생할 수 없어요.')).toBeVisible()
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await expect(dialog.getByRole('link',{name:'원문 게시물 열기'})).toHaveAttribute('href',reel.permalink)
  await expect(dialog.locator('video')).toHaveCount(0)
})

test('Instagram searches captions, loads original resolution in the carousel and opens embeds on demand',async({page})=>{
  await mockInstagram(page)
  const resources:string[]=[]
  page.on('request',request=>resources.push(request.url()))
  await page.goto('/#/media/instagram')
  const search=page.getByRole('searchbox',{name:'인스타그램 검색'})
  await expect(page.getByText('게시물 2개')).toBeVisible()
  expect(resources.some(url=>url.endsWith('/original.webp') || url.includes('/embed/'))).toBe(false)
  await search.fill('채원')
  await expect(page.getByText('게시물 1개')).toBeVisible()
  await page.getByRole('button',{name:'게시물 보기 채원 공식 피드'}).click()
  const dialog=page.getByRole('dialog',{name:'채원 공식 피드'})
  await expect(dialog.locator('.instagram-full img')).toHaveAttribute('src',high)
  await expect(dialog.locator('.instagram-caption p')).toHaveText(/채원 공식 피드\s+#tripleS$/)
  await dialog.getByRole('button',{name:'다음 사진'}).click()
  await expect(dialog.getByRole('status')).toHaveText('슬라이드 2 / 2')
  await expect(dialog.getByRole('link',{name:'원문 게시물 열기'})).toHaveAttribute('href',fixture.items[0].permalink)
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await dialog.getByRole('button',{name:'원본 게시물 불러오기'}).click()
  await expect(dialog.locator('iframe')).toHaveAttribute('src',fixture.items[0].permalink+'embed/captioned/')
  await dialog.getByRole('button',{name:'닫기'}).click()
  await page.getByRole('button',{name:'릴스 영상',exact:true}).click()
  await expect(page.getByText('일치하는 게시물이 없어요')).toBeVisible()
})

test('the guide leads to an era, filters scenes and saves the selected chapter in MY WAV',async({page})=>{
  await page.goto('/#/archive/era?view=guide')
  await expect(page.getByRole('heading',{name:'입덕 가이드'})).toBeVisible()
  await page.getByRole('link',{name:'Beyond Beauty',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Beyond Beauty',exact:true})).toBeVisible()
  const cover=page.getByRole('img',{name:'Beyond Beauty 앨범 표지'})
  await cover.scrollIntoViewIfNeeded()
  await expect(cover).toHaveJSProperty('naturalWidth',440)
  await page.getByRole('link',{name:'장면 찾기',exact:true}).click()
  await page.getByRole('searchbox',{name:'장면 검색어'}).fill('Bubble Gum Girl')
  await page.getByRole('link',{name:/sun Bubble Gum Girl/}).click()
  await expect(page.getByRole('heading',{name:'sun Bubble Gum Girl'})).toBeVisible()
  await page.getByRole('button',{name:'기록 완료',exact:true}).click()
  await expect(page.getByText('1 / 19 기록 완료')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button',{name:'완료 취소',exact:true})).toHaveAttribute('aria-pressed','true')
  await page.goto('/#/my')
  const journal=page.locator('.era-journal')
  await expect(journal.getByRole('link',{name:/Beyond Beauty sun Bubble Gum Girl/})).toBeVisible()
  await journal.getByRole('link',{name:/Beyond Beauty sun Bubble Gum Girl/}).click()
  await expect(page.getByRole('heading',{name:'sun Bubble Gum Girl'})).toBeVisible()
})

test('Seoul dates and encore records stay separate and the new controls render in English and Japanese',async({page})=>{
  await page.goto('/#/archive/era?edition=andless&view=compare')
  await expect(page.getByRole('heading',{name:'서울 DAY 1'})).toBeVisible()
  await expect(page.getByRole('heading',{name:'서울 DAY 2'})).toBeVisible()
  const comparison=page.locator('.era-show-grid')
  await expect(comparison.getByText('Midnight Flower',{exact:true})).toHaveCount(2)
  await expect(comparison.getByText('24',{exact:true})).toHaveCount(1)
  await page.goto('/?lang=en#/archive/era?view=guide')
  await expect(page.getByRole('heading',{name:'First visit'})).toBeVisible()
  await page.route('**/data/instagram.json',route=>route.fulfill({status:503,body:''}))
  await page.goto('/?lang=ja#/media/instagram')
  await expect(page.getByRole('heading',{name:'公式Instagram',exact:true})).toBeVisible()
  await expect(page.getByText('前回のフィードを表示中')).toBeVisible()
  await expect(page.getByRole('heading',{name:'S20 MAKEOVER'})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('Japanese introductions wrap within the mobile viewport without clipped text',async({page})=>{
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
  await page.goto('/?lang=ja#/members')
  await expect(page.locator('html')).toHaveAttribute('lang','ja')
  for(const part of ['members','media/instagram','lab/daily','home','archive','exhibition','objekt','my']){
    await page.goto('/?lang=ja#/'+part)
    const intro=page.locator(part==='home'?'.hero-copy p':'.page-heading p').first()
    await expect(intro).toBeVisible()
    for(const width of [320,390]){
      await page.setViewportSize({width,height:810})
      await page.evaluate(async()=>{await document.fonts.ready})
      await expect.poll(()=>intro.evaluate(p=>Math.max(p.scrollWidth-p.clientWidth,document.documentElement.scrollWidth-innerWidth)),{message:part+' at '+width}).toBeLessThanOrEqual(1)
    }
  }
})

test('Reel uses an inline video with real playback and no social frame',async({page,browserName})=>{
  await mockInstagram(page)
  const url='https://scontent.cdninstagram.com/v/sample.webm'
  const reel={...fixture.items[1],assets:[{kind:'video',preview:image,original:url}]}
  await page.route('**/data/instagram.json',r=>r.fulfill({json:{...fixture,items:[reel]}}))
  await page.route(url,r=>r.fulfill({contentType:'video/webm',body:Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAN+EU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggNo7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAp3AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIWXmq2t8tNyKcgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4JCwgVq6gaCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIWXmq2t8tNyJnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAzLjAwMDAwMDAwMAAfQ7Z1Qb/ngQCjz4EAAICwBQCdASpaAKAAAEcIhYWIhYSIAgICdaoCBnmcYQ1VJruIdVSa7iHVUmu4h1VJruIdVSa7iG8A/lMf+47A3Xi3/6tD/1aH/q0P27CjmIEAyAARAgAFEKwAGAAYWC/0AAiFa2AAAKOYgQGQABECAAUQrAAYABhYL/QACIVrYAAAo5iBAlgAEQIABRCsABgAGFgv9AAIhWtgAACjmIEDIAARAgAFEKwAGAAYWC/0AAiFa2AAAKOYgQPoABECAAUQrAAYABhYL/QACIVrYAAAo5iBBLAAEQIABRCsABgAGFgv9AAIhWtgAACjl4EFeADxAQAFEBAUYABhYL/QACIVrYAAo5iBBkAAEQIABRCsABgAGFgv9AAIhWtgAACjmIEHCAARAgAFEKwAGAAYWC/0AAiFa2AAAKOYgQfQABECAAUQrAAYABhYL/QACIVrYAAAo5iBCJgAEQIABRCsABgAGFgv9AAIhWtgAACjmIEJYAARAgAFEKwAGAAYWC/0AAiFa2AAAKOYgQooABECAAUQrAAYABhYL/QACIVrYAAAo5iBCvAAEQIABRCsABgAGFgv9AAIhWtgAAAcU7trkbuPs4EAt4r3gQHxggGj8IED','base64')}))
  await page.goto('/#/media/instagram')
  await page.getByRole('button',{name:'게시물 보기 미디어 공개 기록'}).click()
  const d=page.getByRole('dialog')
  const hit=page.waitForRequest(url)
  await d.getByRole('button',{name:'동영상 재생'}).click()
  await hit
  await expect(d.locator('iframe')).toHaveCount(0)
  if(browserName==='chromium'){
    await expect.poll(()=>d.locator('video').evaluate(v=>v.currentTime)).toBeGreaterThan(0)
  }else await expect(d.locator('video, .clipMissing')).toHaveCount(1)
  await d.getByRole('button',{name:'닫기'}).click()
  await expect(page.locator('video')).toHaveCount(0)
})
