import {expect,test,type Page} from '@playwright/test'

const meta={schema:1,account:'triplescosmos',syncedAt:'2026-12-29T07:00:00.000Z'}
function reel(id:string,day:string,caption:string){
  return {id,day,caption,kind:'video',source:'meta',timestamp:day+'T03:00:00.000Z',
    permalink:'https://www.instagram.com/reel/'+id+'/',assets:[]}
}
const old=reel('Earlier158','2023-07-02','채원 여름 기록')
const next=reel('Later158','2024-01-06','채원 새해 기록')
const photo={...reel('Camera158','2024-01-07','단체 사진'),permalink:'https://www.instagram.com/p/Camera158/',
  kind:'image',assets:[{kind:'image',original:'https://scontent.cdninstagram.com/v/expired.jpg?oe=10000000'}]}
async function setup(page:Page,failOnce=false) {
  let current=0,previous=0,embeds=0
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route('**/data/instagram.json',r=>r.fulfill({json:{...meta,items:[next]}}))
  await page.route('**/data/instagram-history/index.json',r=>r.fulfill({json:{schema:1,account:meta.account,
    completedAt:meta.syncedAt,months:[{month:'2024-01',count:2},{month:'2023-07',count:1}]}}))
  await page.route('**/data/instagram-history/2024-01.json',r=>{
    current++
    return r.fulfill({json:{...meta,month:'2024-01',items:[next,photo]}})
  })
  await page.route('**/data/instagram-history/2023-07.json',r=>{
    previous++
    if(failOnce&&previous===1)return r.fulfill({status:503,body:''})
    return r.fulfill({json:{...meta,month:'2023-07',items:[old]}})
  })
  await page.route('https://www.instagram.com/**',r=>{
    embeds++
    return r.fulfill({contentType:'text/html',body:'<main>Embedded</main>'})
  })
  return ()=>({current,previous,embeds})
}

test('Instagram 158 searches all months, opens the chosen reel in place and releases it on close',async({page})=>{
  const stats=await setup(page)
  await page.goto('/#/media/instagram')
  const period=page.getByRole('combobox',{name:'게시 월'})
  await expect(period.locator('option[value="all"]')).toHaveCount(1)
  expect(stats()).toEqual({current:0,previous:0,embeds:0})
  await period.selectOption('all')
  await expect(page.locator('.instagram-card')).toHaveCount(3)
  await expect(page.locator('.instagram-card').first()).toContainText('단체 사진')
  await page.getByRole('combobox',{name:'정렬'}).selectOption('old')
  await page.locator('.instagram-controls input').fill('채원')
  await expect(page.locator('.instagram-card')).toHaveCount(2)
  await expect(page.locator('.instagram-card').first()).toContainText(old.caption)
  expect(stats().embeds).toBe(0)
  await page.getByRole('button',{name:'릴스 바로 보기'}).first().click()
  const viewer=page.getByRole('dialog',{name:'릴스 모아보기'})
  await expect(viewer.locator('iframe')).toHaveAttribute('src',old.permalink+'embed/')
  await expect(viewer.frameLocator('iframe').locator('main')).toHaveText('Embedded')
  await viewer.getByRole('button',{name:'다음 릴스'}).click()
  await expect(viewer.locator('iframe,video')).toHaveCount(1)
  await expect(viewer.locator('iframe')).toHaveAttribute('src',next.permalink+'embed/')
  await expect(viewer.getByRole('link',{name:'원본 릴스 열기'})).toHaveAttribute('href',next.permalink)
  expect(await viewer.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
  await viewer.getByRole('button',{name:'닫기'}).click()
  await expect(page.locator('iframe[src*="instagram.com"]')).toHaveCount(0)
  await page.locator('.instagram-controls input').fill('단체')
  // The search uses useDeferredValue. The two previous Reel cards can
  // remain in the DOM after fill() resolves, until the filter commits.
  const results=page.locator('.instagram-grid .instagram-card')
  await expect(results).toHaveCount(1)
  const photoButton=results.getByRole('button',{name:'게시물 보기 '+photo.caption,exact:true})
  await expect(photoButton).toBeVisible()
  await photoButton.click()
  const photoDialog=page.getByRole('dialog',{name:photo.caption,exact:true})
  await expect(photoDialog.locator('.instagram-embed')).toHaveAttribute('src',photo.permalink+'embed/captioned/')
})

test('Instagram 158 retries only the missing month, retaining validated posts',async({page})=>{
  const stats=await setup(page,true)
  await page.goto('/#/media/instagram')
  await page.getByRole('combobox',{name:'게시 월'}).selectOption('all')
  await expect(page.locator('.igRetry')).toContainText('2023-07')
  await expect(page.locator('.instagram-card')).toHaveCount(2)
  await page.locator('.igRetry button').click()
  await expect(page.locator('.instagram-card')).toHaveCount(3)
  expect(stats()).toEqual({current:1,previous:2,embeds:0})
  await expect(page.locator('.igRetry')).toHaveCount(0)
  await page.getByRole('button',{name:'게시물 보기 '+old.caption}).click()
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:'동영상 재생'}).click()
  await expect(dialog.locator('iframe')).toHaveCount(0)
  await dialog.locator('.clipMissing button').click()
  await expect(dialog.locator('iframe')).toHaveAttribute('src',old.permalink+'embed/')
})

test('WAV TV 158 opens a historical Instagram Reel without navigating out',async({page})=>{
  await setup(page)
  await page.goto('/#/media/tv')
  await page.locator('nav.genres118 button').last().click()
  const select=page.locator('select[aria-label="Instagram Reels"]')
  await expect(page.getByRole('button',{name:new RegExp(next.caption)})).toBeVisible()
  await select.selectOption('2023-07')
  await page.getByRole('button',{name:new RegExp(old.caption)}).click()
  await expect(page.getByRole('dialog').locator('iframe')).toHaveAttribute('src',old.permalink+'embed/')
  await expect(page).toHaveURL(/#\/media\/tv/)
})

test('Instagram 158 browses originals across post types, in order, using one frame at a time',async({page})=>{
  const stats=await setup(page)
  await page.goto('/#/media/instagram')
  await page.getByRole('button',{name:'전체 기간 검색'}).click()
  await expect(page.locator('.igRange')).toBeVisible()
  expect(stats().embeds).toBe(0)
  await page.getByRole('button',{name:'원본 피드 보기'}).click()
  const reader=page.getByRole('dialog',{name:'원본 피드'})
  await expect(reader.locator('iframe')).toHaveAttribute('src',photo.permalink+'embed/')
  await expect(reader.getByRole('button',{name:'이전 게시물'})).toBeDisabled()
  await reader.getByRole('button',{name:'다음 게시물'}).click()
  await expect(reader.locator('iframe')).toHaveAttribute('src',next.permalink+'embed/')
  await reader.getByRole('button',{name:'다음 게시물'}).click()
  await expect(reader.locator('iframe')).toHaveAttribute('src',old.permalink+'embed/')
  await expect(reader.getByRole('button',{name:'다음 게시물'})).toBeDisabled()
  await expect(reader.locator('iframe,video')).toHaveCount(1)
  await reader.getByRole('button',{name:'닫기'}).click()
  await expect(page.locator('iframe[src*="instagram.com/"]')).toHaveCount(0)
  await expect(page.getByRole('combobox',{name:'게시 월'})).toHaveValue('all')
})

test('18.8 · minute Instagram posts merge with the full archive without exposing Meta credentials',async({page})=>{
  await setup(page)
  const {readFile}=await import('node:fs/promises')
  const root='https://abcdefghijklmnopqrst.supabase.co'
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  const now=new Date('2026-12-31T11:00:00.000Z')
  await page.clock.setFixedTime(now)
  const syncedAt=now.toISOString()
  const day=new Date(+now+32400000).toISOString().slice(0,10)
  const record={...reel('Fresh188',day,'방금 올라온 게시물'),timestamp:syncedAt}
  const outbound:string[]=[]
  page.on('request',req=>{if(/graph\.facebook|\/rest\/v1\//.test(req.url()))outbound.push(req.url())})
  await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...manifest,pulseBase:root}}))
  await page.route(root+'/functions/v1/archive-pulse?view=instagram',r=>r.fulfill({
    json:{...meta,syncedAt,items:[record]},headers:{'access-control-allow-origin':'*'}}))
  await page.goto('/#/media/instagram')
  await expect(page.locator('.instagram-card').filter({hasText:'방금 올라온 게시물'})).toHaveCount(1)
  await expect(page.locator('.instagram-card').filter({hasText:'채원 새해 기록'})).toHaveCount(1)
  expect(outbound).toEqual([])
})
