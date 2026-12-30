import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
})

test('new Objekt sets combine with search and reset at narrow widths',async({page,isMobile},info)=>{
  const items=JSON.parse(readFileSync('dist/data/archive.json','utf8')).objekts
  const first=items.find((r:any)=>r.date&&r.members.length)
  const second=items.find((r:any)=>r.date&&r.members.length&&r.members[0]!==first.members[0])
  const keys=[first.id,second.id]
  await page.route('**/data/objekt-changes.json',r=>r.fulfill({json:{schema:1,day:first.date,baseline:false,seasons:[first.season],keys}}))
  await page.route('https://media.objekt.top/**',r=>r.fulfill({path:'public/portraits/s21-320.webp',contentType:'image/webp'}))
  if(isMobile)await page.setViewportSize({width:320,height:700})
  await page.goto('/#/objekt/catalog')
  const banner=page.getByTestId('objekt-arrivals')
  await expect(banner).toContainText('새 시즌')
  await expect(banner).toHaveAttribute('aria-pressed','false')
  await banner.click()
  await expect(page.locator('.objekt-grid article')).toHaveCount(2)
  await expect(banner).toHaveAttribute('aria-pressed','true')
  expect(await banner.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBeTruthy()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy()
  if(process.env.WAV_166_PROOF)await banner.screenshot({path:info.outputPath('arrival.png')})
  await page.locator('.objekt-filter input[type=search],.objekt-filter input[type=text]').first().fill(first.members[0])
  await expect(page.locator('.objekt-grid article')).toHaveCount(1)
  await page.locator('.objekt-filter').getByText('필터 초기화',{exact:true}).click()
  await expect(banner).toHaveAttribute('aria-pressed','false')
  await expect(page.locator('.result-count').first()).toContainText(items.length.toLocaleString('ko-KR'))
})

test('out-of-sync arrival keys safely use the latest issue instead of a false new season',async({page})=>{
  await page.route('**/data/objekt-changes.json',r=>r.fulfill({json:{schema:1,day:'2099-01-01',baseline:false,seasons:['no-such-season'],keys:['not-an-edition']}}))
  await page.goto('/#/objekt/catalog')
  const banner=page.getByTestId('objekt-arrivals')
  await expect(banner).toContainText('최근 발행')
  await expect(banner).not.toContainText('no-such-season')
  await banner.click()
  await expect(page.locator('.objekt-grid article').first()).toBeVisible()
})

test('reader uses a light copy with data saver and opens the master when enlarged',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00+09:00'))
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true},configurable:true}))
  const ids=Array.from({length:16},(_,n)=>'core166_'+n)
  const items=Object.fromEntries(ids.map((id,i)=>[id,{member:'S21',key:String(i).padStart(24,'0'),title:'Winter',kind:'photo',date:'2026-12-21',mid:840,w:1610,h:2200}]))
  await page.route('**/data/monthly164.json',r=>r.fulfill({json:{v:1,items,months:{'2026-12':{S21:ids}}}}))
  await page.route('**/media/press164/*.webp',r=>r.fulfill({path:'public/portraits/dec26/andless-s21-1-hd.webp',contentType:'image/webp'}))
  await page.goto('/#/my?volume=2026-12')
  const issue=page.getByTestId('personal-issue')
  await issue.locator('.pvMode button').nth(1).click()
  await issue.locator('.pvMode select').selectOption('S21')
  await expect(issue.locator('nav button')).toHaveCount(16)
  await expect(issue.locator('.pvOpen img')).toHaveAttribute('src',/-m\.webp$/)
  await issue.locator('.pvOpen').click()
  await expect(issue.locator('.pvZoom img')).toHaveAttribute('src',/0{24}\.webp$/)
  await page.keyboard.press('Escape')
  await issue.locator('.mfActions button').first().click()
  const cover=page.locator('dialog.mfReader .mfPhoto').first()
  await expect(cover.locator('img')).toHaveAttribute('src',/-m\.webp$/)
  await cover.click()
  await expect(page.locator('dialog.mfZoom img')).toHaveAttribute('src',/0{24}\.webp$/)
})

test.describe('Offline shell',()=>{
  test.use({serviceWorkers:'allow'})
  test('uses the new shell, keeps other scopes, and can reopen offline',async({page,context})=>{
    await page.addInitScript(()=>{
      const register=navigator.serviceWorker.register.bind(navigator.serviceWorker)
      navigator.serviceWorker.register=async (url,opts)=>{
        await caches.open('24th-room-platform:'+location.origin+'/:old')
        await caches.open('24th-room-platform:'+location.origin+'/museum/:keep')
        return register(url,opts)
      }
    })
    await page.goto('/#/home')
    await page.evaluate(async()=>{await navigator.serviceWorker.ready})
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    const root=await page.evaluate(()=>location.origin+'/')
    const keys=await page.evaluate(()=>caches.keys())
    expect(keys).not.toContain('24th-room-platform:'+root+':old')
    expect(keys).toContain('24th-room-platform:'+root+'museum/:keep')
    const key=keys.find(k=>k.startsWith('24th-room-platform:'+root+':'))!
    const urls=await page.evaluate(async k=>(await (await caches.open(k)).keys()).map(r=>r.url),key)
    expect(urls).toContain(root+'index.html')
    expect(urls.some(u=>u.includes('/data/'))).toBeFalsy()
    await context.setOffline(true)
    try{
      const html=await page.goto('/?offline166=1#/home',{waitUntil:'domcontentloaded'})
      expect(html?.fromServiceWorker()).toBeTruthy()
      expect(html?.status()).toBe(200)
      expect(await html?.text()).toContain('id="root"')
    }finally{await context.setOffline(false)}
  })
})
