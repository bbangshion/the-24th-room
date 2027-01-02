import {test,expect} from '@playwright/test'

const playlist='PLNvNnMPXeHEDrG9RFLGoyNcDnXBsqLS2V'
const src='**/data/cosmo-replay223.json'
const ep={title:'시온 서아 코스모 라이브',label:'함께한 밤',id:'3HTZLO2740c',publishedAt:'2027-01-02T12:23:47Z',day:'2027-01-02',hosts:['S20','S23'],guests:[],voices:[]}
const other={...ep,id:'DKNpWs23eb8',title:'연지 코스모 라이브',label:'연지',hosts:['S12'],voices:['S08'],publishedAt:'2026-12-27T09:32:09Z',day:'2026-12-27'}
const list={schema:1,playlist,items:[other,ep,ep,{...ep,id:'unsafe'},{...ep,hosts:[],id:'xxxxxxxxxxx'}]}
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
 await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/,r=>r.abort())
 await page.emulateMedia({reducedMotion:'reduce'})
})
test('Public replay shortcut, cast, voice filter, external link and device notes stay separate',async({page})=>{
 await page.route(src,r=>r.fulfill({json:list}))
 await page.goto('/?lang=ko#/home')
 const home=page.locator('.short221 a').first()
 await expect(home).toContainText('박시온')
 await home.click()
 const panel=page.locator('.public223')
 await expect(panel.locator('article')).toHaveCount(2)
 await expect(panel.locator('.cover223')).toContainText('박시온')
 await expect(panel.locator('.cover223')).toContainText('서아')
 await expect(panel.locator('.cover223')).toContainText('21:23 KST')
 await expect(panel.locator('.watch223')).toHaveAttribute('href','https://www.youtube.com/watch?v=3HTZLO2740c&list='+playlist)
 await expect(panel.locator('.source223 a')).toHaveAttribute('href','https://www.youtube.com/playlist?list='+playlist)
 await panel.locator('select').selectOption('S08')
 await expect(panel.locator('article')).toHaveCount(1)
 await expect(panel.locator('.credit223').filter({hasText:'목소리 출연'})).toContainText('공유빈')
 await expect(page.locator('.automatic221 [data-id], .notes221 [data-id]')).toHaveCount(0)
 await panel.locator('select').selectOption('S01')
 await expect(panel.locator('article')).toHaveCount(0)
 await panel.locator('select').selectOption('four')
 await expect(panel.locator('article')).toHaveCount(2)
})
test('Playlist refresh shows fresh guests, keeps good rows on failure and fits narrow screens',async({page})=>{
 let step=0
 const fresh={...ep,id:'kF8TXFsRq0w',hosts:['S01'],guests:['S11','S20'],label:'WAV'.repeat(24),publishedAt:'2027-01-02T14:23:47Z'}
 await page.route(src,r=>step===2?r.abort():r.fulfill({json:step?{...list,items:[fresh,...list.items]}:list}))
 await page.goto('/?lang=ko#/home?desk=live')
 const panel=page.locator('.public223')
 await expect(panel.locator('article')).toHaveCount(2)
 step=1
 await panel.locator('.check223').click()
 await expect(panel.locator('article')).toHaveCount(3)
 await expect(panel.locator('.cover223 .credit223').filter({hasText:'함께 출연'})).toContainText('코토네')
 step=2
 await panel.locator('.check223').click()
 await expect(panel.locator('.hint223')).toContainText('최근에')
 await expect(panel.locator('.cover223')).toContainText('윤서연')
 await page.setViewportSize({width:320,height:850})
 await expect.poll(()=>panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
})
