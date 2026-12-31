import { test, expect } from '@playwright/test'

test('One brand mark, reachable HAUS and a clear gap above the daily Objekt', async ({page,isMobile})=>{
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#/home')
  const brand=page.locator('.site-header .wordmark .brand-seal')
  await expect(brand).toBeVisible()
  await expect.poll(()=>brand.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.site-header .hsSeal')).toHaveCount(0)
  await expect(page.locator('.site-header .wordmark')).toHaveAttribute('href','#/home')
  await expect(page.locator('.header-actions .hausTop')).toHaveAttribute('href','#/home/haus/lobby')
  for (const width of (isMobile?[320,390,414]:[1440,1261,1152,1061,980,701])) {
    await page.setViewportSize({width,height:900})
    await page.evaluate(()=>document.fonts.ready)
    await expect(page.locator(isMobile?'.hausDock':'.header-actions .hausTop>span')).toBeVisible()
    await expect.poll(()=>page.locator('.header-inner').evaluate(el=>{
      const actions=el.querySelector('.header-actions')!.getBoundingClientRect()
      return actions.right-el.getBoundingClientRect().right
    }), {message:`Right edge of the actions at ${width}px`}).toBeLessThanOrEqual(1)
  }
  await page.locator('.doors24 button').first().click()
  await expect(page.locator('.todayCards')).toBeVisible()
  await expect.poll(()=>page.evaluate(()=>{
    const title=document.querySelector('.today24-title')!.getBoundingClientRect()
    const cards=document.querySelector('.todayCards')!.getBoundingClientRect()
    return Math.round(cards.top-title.bottom)
  })).toBe(20)
})

test('Home shortcuts stay under the five doors and Live Pulse links stay together', async ({page,isMobile})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#/home')
  const shortcuts=page.locator('.access17')
  const pulse=page.locator('.live-pulse .pulse-links')
  await expect(shortcuts.locator('a')).toHaveText(['MY WAV DESKTOP','STAGE REPLAY','TIMELINE'])
  await page.locator('.home-pulse-slot').scrollIntoViewIfNeeded()
  await expect(pulse).toBeVisible()
  await expect(page.locator('.bar17')).toHaveCount(1)
  expect(await page.locator('.home-links > a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))))
    .toEqual(['#/home/desk','#/home/replay','#/home/day','#/archive/gravity','#/objekt/live'])
  for(const width of isMobile?[320,390,430]:[768,980,1079,1080,1440,1920,2560]){
    await page.setViewportSize({width,height:920})
    await expect(page.locator('.bar17 a:visible')).toHaveCount(0)
    // A mobile resize can update innerWidth before the breakpoint styles settle.
    await expect.poll(()=>page.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const box=(s:string)=>document.querySelector(s)!.getBoundingClientRect()
      const doors=box('.doors24'),nav=box('.access17'),title=box('#live-pulse-title'),group=box('.pulse-links')
      const failures:string[]=[]
      if(Math.abs(doors.left-nav.left)>1||Math.abs(doors.right-nav.right)>1||nav.top<doors.bottom||nav.top-doors.bottom>16)failures.push('misaligned shortcuts')
      if(group.left<title.right||Math.abs(group.top+group.height/2-title.top-title.height/2)>2)failures.push('detached Live Pulse links')
      for(const links of document.querySelectorAll('.home-links')){
        let previous:DOMRect|undefined
        for(const a of links.querySelectorAll('a')){
          const r=a.getBoundingClientRect()
          if(r.height<43||r.left<0||r.right>innerWidth+1||a.scrollWidth>a.clientWidth+1)failures.push('clipped '+a.hash)
          if(previous&&(Math.abs(previous.top-r.top)>1||Math.abs(previous.right-r.left)>1))failures.push('separated '+a.hash)
          previous=r
        }
      }
      return failures
    }),{message:`Home at ${width}px`}).toEqual([])
  }
  await pulse.getByRole('link',{name:'Gravity'}).click()
  await expect(page).toHaveURL(/#\/archive\/gravity/)
  if(!isMobile)await expect(page.locator('.bar17 a:visible')).toHaveCount(3)
})

test('18.6 compact activity controls and KST changeover',async({page,isMobile})=>{
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.clock.setFixedTime(new Date('2026-12-31T09:52:15Z'))
  await page.emulateMedia({reducedMotion:'reduce'})
  // Pin the small rolling feed so future uploads cannot change the test day.
  await page.route('**/data/latest.json',async route=>{
    const response=await route.fetch()
    const feed=await response.json()
    feed.videos=[{date:'2026-12-31',published:'2026-12-31T09:00:01Z',title:'OOTD',id:'qyDSwAdCwDY',kind:'official',members:[],official:true,channel:'tripleS official'}]
    await route.fulfill({json:feed})
  })
  await page.goto('/?lang=ko#/home')
  const rows=page.locator('.recent186 .activity-line')
  const all=page.locator('.recent186 .section-heading a')
  const next=page.locator('.home-aside')
  await expect(all).toHaveAttribute('href','#/archive/schedule')
  await expect(rows).toHaveCount(5)
  await expect(rows.first().locator('h3')).toHaveText('OOTD')
  await expect(rows.first().locator('time')).toContainText('18:00 KST')
  await expect(next).toContainText('20:50 KST')
  await expect(page.locator('.recent186')).not.toContainText('가요대제전')
  for(const width of isMobile?[320,390]:[980,1440]){
    await page.setViewportSize({width,height:950})
    await expect.poll(()=>page.evaluate(async()=>{
      await document.fonts.ready
      const errors:string[]=[]
      for(const link of document.querySelectorAll<HTMLElement>('.home-overview .text-link,.home-additions .section-heading a')){
        const box=link.getBoundingClientRect(),s=getComputedStyle(link)
        if(box.height<30 || box.left<0 || box.right>innerWidth+1 || link.scrollWidth>link.clientWidth+1 ||
          parseFloat(s.borderTopWidth)<1 || parseFloat(s.borderRadius)<4 || s.textDecorationLine.includes('underline'))errors.push(link.innerText)
      }
      return errors
    })).toEqual([])
  }
  await page.locator('.more186 button').last().click()
  await expect(rows).toHaveCount(15)
  await page.locator('.more186 button').first().click()
  await expect(rows).toHaveCount(5)
  await page.clock.setFixedTime(new Date('2026-12-31T11:50:00Z'))
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  await expect(rows.first()).toContainText('가요대제전')
  await expect(next).not.toContainText('가요대제전')
  await page.locator('.recent186 .clip186 > a').first().click()
  await expect(page).toHaveURL(/#\/home\/day\?date=2026-12-31&view=official/)
  await expect(page.locator('.line17 button[aria-pressed=true]')).toContainText('공식 영상')
  await expect(page.locator('.days17 a[href*="qyDSwAdCwDY"]')).toHaveCount(1)
})
