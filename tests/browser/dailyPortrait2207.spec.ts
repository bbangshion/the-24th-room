import {expect,test,type Page} from '@playwright/test'

async function visit(page:Page,reduced=false){
  await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
  await page.clock.install({time:new Date('2027-01-02T12:00:00Z')})
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
  await page.goto('/?lang=ko#/home')
  await page.locator('.doors24 button').first().click()
  const album=page.locator('.album2207')
  await album.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await expect(album.locator('.hold2207')).toBeVisible()
  return album
}
test('the daily letter keeps one member and rotates three photographs every five seconds',async({page})=>{
  const album=await visit(page)
  const front=album.locator('[data-plane=front]')
  await expect(album).toHaveAttribute('data-running','true')
  await expect.poll(()=>album.locator('img').evaluateAll(ns=>ns.filter(n=>(n as HTMLImageElement).naturalWidth>0).length)).toBe(3)
  await expect(front).toHaveAttribute('src',/andless-s11-1-hd\.webp$/)
  const words=page.locator('.letter207 .note207')
  await expect(words.locator('.actions207 button')).toBeVisible()
  const initial=await words.innerText()
  const rect=await album.boundingBox()
  for(const no of [2,3,1]){
    await page.clock.fastForward(5100)
    await expect(front).toHaveAttribute('data-shot',String(no))
    expect(await words.innerText()).toBe(initial)
    expect((await album.boundingBox())?.height).toBe(rect?.height)
  }
  await album.locator('.hold2207').click()
  await expect(album).toHaveAttribute('data-running','false')
  await page.clock.fastForward(12000)
  await expect(front).toHaveAttribute('data-shot','1')
  await album.locator('.index2207').click()
  await expect(front).toHaveAttribute('data-shot','2')
  await album.locator('.hold2207').click()
  await expect(album).toHaveAttribute('data-running','true')
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await expect(album).toHaveAttribute('data-running','false')
  await page.clock.fastForward(11000)
  await expect(front).toHaveAttribute('data-shot','2')
  await album.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await expect(album).toHaveAttribute('data-running','true')
  await page.clock.fastForward(5100)
  await expect(front).toHaveAttribute('data-shot','3')
  await expect(album.locator('a')).toHaveAttribute('href','#/members/S11')
})
test('reduced motion starts still, failed photos are skipped and the member link still opens',async({page,isMobile})=>{
  await page.route(/\/andless-s11-2-(hd|m)\.webp$/,r=>r.abort())
  const album=await visit(page,true)
  const front=album.locator('[data-plane=front]')
  await expect(album.locator('img')).toHaveCount(2)
  await expect(album).toHaveAttribute('data-running','false')
  await page.clock.fastForward(11000)
  await expect(front).toHaveAttribute('data-shot','1')
  if(isMobile){
    const box=(await album.boundingBox())!
    const client=await page.context().newCDPSession(page)
    const y=box.y+box.height/2
    for(const [type,x] of [['touchStart',.8],['touchMove',.45],['touchMove',.23],['touchEnd',0]] as const){
      await client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:box.x+box.width*x,y}]:[]})
    }
    await client.detach()
  }else await album.locator('a').press('ArrowLeft')
  await expect(front).toHaveAttribute('data-shot','3')
  await expect(page).toHaveURL(/#\/home/)
  await album.locator('a').click()
  await expect(page).toHaveURL(/#\/members\/S11/)
})
