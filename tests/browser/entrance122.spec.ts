import {test,expect} from '@playwright/test'

test('one opening sheet, skip, return and all services',async({page,isMobile})=>{
 let sheets=0
 page.on('request',r=>{if(r.url().includes('divine02-101z'))sheets++})
 await page.goto('/#/home',{waitUntil:'domcontentloaded'})
 const intro=page.locator('.opening24')
 await expect(intro.locator('i')).toHaveCount(24,{timeout:2500})
 expect(await intro.locator('i').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-member')))).toEqual(Array.from({length:24},(_,i)=>'S'+String(i+1).padStart(2,'0')))
 expect(await intro.evaluate(n=>n.getAnimations()[0].effect?.getTiming().duration)).toBeLessThanOrEqual(1500)
 if(isMobile)await page.touchscreen.tap(50,90)
 else await page.mouse.click(50,90)
 await expect(intro).toHaveCount(0,{timeout:500})
 await expect(page.locator('.doors24 > *')).toHaveCount(5)
 expect(sheets).toBe(1)
 await page.reload({waitUntil:'domcontentloaded'})
 await expect(page.locator('.doors24')).toBeVisible()
 await expect(intro).toHaveCount(0)
 expect(sheets).toBe(1)
 await page.locator('.inside24 summary').first().click()
 await expect(page.locator('.inside24 .quick-item:visible')).toHaveCount(8)
 await page.locator('.doors24 button').click()
 await expect(page.locator('#today24')).toBeFocused()
})
test('reduced motion bypasses artwork and dialog',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 const sheets:string[]=[]
 page.on('request',r=>{if(r.url().includes('divine02-101z'))sheets.push(r.url())})
 await page.goto('/#/home',{waitUntil:'domcontentloaded'})
 await expect(page.locator('.doors24')).toBeVisible()
 await expect(page.locator('.opening24')).toHaveCount(0)
 expect(sheets).toEqual([])
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})
