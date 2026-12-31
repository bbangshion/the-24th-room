import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
test('the stage archive filters real air dates and the first fancam page represents every member',async({page})=>{
  await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'<video controls></video>'}))
  await page.goto('/#/media/stage')
  await expect(page.locator('.show-days time').first()).toBeVisible({timeout:15000})
  await page.getByLabel('연도',{exact:true}).selectOption('2023')
  await page.getByLabel('방송 월',{exact:true}).selectOption('02')
  await page.getByLabel('활동곡',{exact:true}).selectOption('Rising')
  await expect(page.locator('.show-days time[datetime="2023-02-18"]')).toBeVisible()
  await page.getByRole('button',{name:'전체 조건 초기화'}).click()
  await page.getByLabel('직캠이 있는 멤버').selectOption('S24')
  await expect(page.locator('.show-days .show-screen').first()).toBeVisible()
  await page.locator('.show-days .show-screen').first().click()
  await expect(page.getByRole('dialog').locator('iframe')).toHaveAttribute('src',/youtube-nocookie\.com\/embed\//)
  await page.getByRole('button',{name:'닫기',exact:true}).click()
  await page.goto('/#/media/fancam')
  const list=page.locator('.video-card')
  await expect(list).toHaveCount(24)
  const source=JSON.parse(await readFile('public/data/videos.json','utf8'))
  const expected=new Set<string>()
  const names:string[]=[]
  for (const row of source.items) {
    if (row.kind==='fancam'&&row.members.length===1&&!expected.has(row.members[0])) {
      names.push(row.id);expected.add(row.members[0])
    }
  }
  expect(expected.size).toBe(24)
  expect(await list.evaluateAll(cards=>cards.map(card=>card.getAttribute('data-video-id')))).toEqual(names)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('uncropped reel cover and automatic official embed on expired photos',async({page})=>{
  const base='https://scontent.cdninstagram.com/v/'
  const common={source:'meta',timestamp:'2026-12-08T08:00:00Z',day:'2026-12-08',caption:'Cover'}
  const feed={schema:1,account:'triplescosmos',syncedAt:'2026-12-09T08:00:00Z',items:[
    {...common,id:'CoverReel',permalink:'https://www.instagram.com/reel/CoverReel/',kind:'video',assets:[{kind:'video',preview:base+'tall.jpg'}]},
    {...common,id:'OldPhoto',permalink:'https://www.instagram.com/p/OldPhoto/',kind:'image',assets:[{kind:'image',original:base+'expired.jpg?oe=10000000'}]},
  ]}
  await page.route('**/data/instagram.json',r=>r.fulfill({json:feed}))
  await page.route(base+'tall.jpg',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><rect width="1080" height="1920" fill="#555"/></svg>'}))
  await page.route('https://www.instagram.com/**',r=>r.fulfill({contentType:'text/html',body:'<article></article>'}))
  await page.goto('/#/media/instagram')
  const image=page.locator('.instagram-card[data-kind="video"] img')
  await image.scrollIntoViewIfNeeded()
  await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).naturalHeight)).toBe(1920)
  const result=await image.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=el.parentElement!.getBoundingClientRect()
    return {fit:getComputedStyle(el).objectFit,ratio:a.width/a.height,inside:a.height<=b.height+1&&a.width<=b.width+1}
  })
  expect(result.fit).toBe('contain')
  expect(result.ratio).toBeCloseTo(9/16,2)
  expect(result.inside).toBe(true)
  await page.locator('.instagram-card[data-kind="image"] .instagram-hit').click()
  await expect(page.locator('.instagram-embed')).toHaveAttribute('src','https://www.instagram.com/p/OldPhoto/embed/captioned/')
})
test('MV count opens the matching player and excludes practices and visual clips',async({page})=>{
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  const at=new Date().toISOString(),until=new Date(Date.now()+3600000).toISOString()
  const base='https://abcdefghijklmnopqrst.supabase.co'
  await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...manifest,pagesLive:undefined,pulseBase:base}}))
  await page.route(base+'/functions/v1/archive-pulse',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},
    json:{schema:1,videos:{at,until,value:[
      {id:'ouFe0tHgnss',title:'Official Dance Practice',views:573086},
      {id:'WkptjgfQA40',title:'Special Visual Clip',views:122764},
      {id:'uqJ6GDJSyfY',title:'Andless Official MV',views:28811835},
    ]},charts:null,objekt:null}}))
  await page.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'<video controls></video>'}))
  await page.goto('/#/home')
  await page.locator('.home-pulse-slot').scrollIntoViewIfNeeded()
  const row=page.locator('.pulse-mvs li').filter({hasText:'28,811,835'})
  await expect(row).toBeVisible()
  // Compact home rows now include the song name alongside the count.
  const list=page.locator('.pulse-mvs')
  await expect(row.locator('.homeMVName')).toHaveText('Andless')
  await expect(list.getByText('Andless',{exact:true})).toHaveCount(1)
  await expect(list).not.toContainText(/573,086|122,764|Official Dance Practice|Special Visual Clip|Andless Official MV/)
  await expect(list.getByRole('button',{name:/Dance Practice|Visual Clip/})).toHaveCount(0)
  await row.getByRole('button').click()
  await expect(page.getByRole('dialog').locator('iframe')).toHaveAttribute('src',/embed\/uqJ6GDJSyfY\?autoplay=1/)
})
