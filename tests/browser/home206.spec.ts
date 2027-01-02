import {expect,test} from '@playwright/test'
const storage='wav.os.9.life.resume14'
const film='uqJ6GDJSyfY'
test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
})

test('20.6 first visit, all portraits and deep links',async({page})=>{
  await page.goto('/#/home')
  const cover=page.locator('.front206')
  await expect(cover).toHaveAttribute('data-view','group')
  await expect(cover.locator('.proof206')).toHaveCount(0)
  await expect(cover.locator('.mat206 img')).toHaveCSS('object-fit','contain')
  await cover.getByRole('button',{name:'한 명씩'}).click()
  const cards=cover.locator('.proof206 a')
  await expect(cards).toHaveCount(24)
  const ids=Array.from({length:24},(_,i)=>'S'+String(i+1).padStart(2,'0'))
  expect(await cards.allTextContents()).toEqual(ids)
  expect(await cards.evaluateAll(ls=>ls.map(a=>(a as HTMLAnchorElement).hash))).toEqual(ids.map(n=>'#/members/'+n))
  await expect.poll(()=>cards.evaluateAll(ls=>ls.filter(a=>a.querySelector('img')?.naturalWidth).length)).toBe(24)
  await cards.nth(19).click()
  await expect(page.locator('.portrait205')).toContainText('박시온')
  await page.goBack()
  await expect(page.locator('.doors24 > *')).toHaveCount(5)
})

test('20.6 five primary tabs, one HAUS entry and the eight section index',async({page})=>{
  await page.goto('/#/home')
  await expect(page.locator('.front206')).toBeVisible()
  for(const width of [390,700,701,1440]){
    await page.setViewportSize({width,height:920})
    await expect(page.locator('.mobile-dock a:visible')).toHaveCount(width<=700?5:0)
    await expect(page.locator('.hausTop:visible,.hausDock:visible')).toHaveCount(1)
    await expect(page.locator('.mobile-dock a').nth(2)).toHaveClass(/hausDock/)
    await page.locator('.menu-toggle').click()
    await expect(page.locator('.index206 .menu-list a')).toHaveCount(8)
    await expect(page.locator('.index206 [aria-current="page"]')).toHaveAttribute('href','#/home')
    await page.keyboard.press('Escape')
    await expect(page.locator('.menu-toggle')).toBeFocused()
  }
})

test('20.6 the video and its time remain paired when the cover changes',async({page})=>{
  await page.addInitScript(({storage,film})=>localStorage.setItem(storage,JSON.stringify({id:film,sec:82})),{storage,film})
  await page.goto('/#/home')
  const resume=page.locator('.continue206')
  await expect(resume).toHaveText('01:22부터 이어 보기')
  await expect(page.locator('.film206 img')).toHaveAttribute('src',/media\/albums\/andless\.webp$/)
  await page.locator('.switch206 button').first().click()
  await expect(resume).toHaveCount(0)
  await page.locator('.switch206 button').last().click()
  await expect(resume).toHaveAttribute('href','#/media/all?video='+film+'&at=82')
  await resume.click()
  await expect(page.locator('iframe.video-embed')).toHaveAttribute('src',new RegExp(film+'.*start=82'))
})

test('20.6 a bookmark or unplayed seek never overwrites the last playback time',async({page})=>{
  await page.goto('/#/media/all?video='+film+'&at=71')
  await expect(page.locator('iframe.video-embed')).toHaveAttribute('src',/start=71/)
  await page.keyboard.press('Escape')
  await page.goto('/#/home')
  await expect(page.locator('.front206')).toHaveAttribute('data-view','group')
  expect(await page.evaluate(k=>localStorage.getItem(k),storage)).toBeNull()
  await page.evaluate(k=>{
    localStorage.setItem(k,JSON.stringify({id:'missing0000',sec:32}))
    dispatchEvent(new Event('wav:resume'))
  },storage)
  await page.locator('.life-slot').scrollIntoViewIfNeeded()
  await expect(page.locator('.return14')).toBeVisible()
  await expect(page.locator('.front206 .continue206')).toHaveCount(0)
})
