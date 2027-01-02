import {test,expect} from '@playwright/test'
const route='/#/media/vault'
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
 await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
 await page.emulateMedia({reducedMotion:'reduce'})
})
test('WAV+ keeps deep links independent of the chosen start page',async({page})=>{
 await page.goto(route+'?tab=replay')
 const hub=page.locator('.vStudio2206')
 const active=hub.locator('.vNav a[aria-current=page]')
 const toggle=hub.locator('.vRoute2206 button')
 await expect(hub.locator('h1')).toHaveText('WAV+')
 await expect(hub.locator('.vNav a')).toHaveCount(11)
 await expect(hub.locator('.vPrints2206 a')).toHaveCount(3)
 await expect(active).toHaveAttribute('data-leaf','replay')
 await toggle.click()
 await expect(toggle).toHaveAttribute('aria-pressed','true')
 await hub.locator('.vNav a[data-leaf="feed"]').click()
 await expect(active).toHaveAttribute('data-leaf','feed')
 await expect(toggle).toHaveAttribute('aria-pressed','false')
 await page.goto(route)
 await expect(active).toHaveAttribute('data-leaf','replay')
 await page.reload()
 await expect(active).toHaveAttribute('data-leaf','replay')
 await toggle.click()
 await expect(toggle).toHaveAttribute('aria-pressed','false')
 await expect(active).toHaveAttribute('data-leaf','replay')
 await page.reload()
 await expect(active).toHaveAttribute('data-leaf','feed')
})
test('WAV+ covers and eleven destinations fit each language',async({page})=>{
 for(const lang of ['ko','en','ja']){
   await page.goto('/?lang='+lang+'#/media/vault?tab=replay')
   const hub=page.locator('.vStudio2206')
   await expect(hub).toHaveAttribute('lang',lang)
   await expect(hub.locator('.vNav a')).toHaveCount(11)
   await expect(hub.locator('.vRoute2206 a')).toHaveAttribute('href','#/media/vault?tab=health')
   await expect.poll(()=>hub.evaluate(async el=>{
     await document.fonts.ready
     const hero=el.querySelector<HTMLElement>('.vFolio2206')!
     const nav=el.querySelector<HTMLElement>('.vNav2206')!
     return hero.scrollWidth<=hero.clientWidth+1&&nav.scrollWidth<=nav.clientWidth+1
   })).toBe(true)
 }
})
