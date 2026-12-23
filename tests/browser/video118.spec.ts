import {test,expect} from '@playwright/test'
test('WAV TV category navigation and responsive queue',async({page})=>{
 await page.goto('/#/media/tv')
 const genres=page.locator('nav.genres118 button')
 await expect(genres).toHaveCount(8)
 for(const i of [0,2,3,4,5,6,1]){
  await genres.nth(i).click()
  await expect(page.locator('.queue118 button.track70').first()).toBeVisible()
 }
 const date=page.locator('.track70 small').first()
 expect(await date.evaluate(e=>e.getBoundingClientRect().height<24&&e.scrollWidth<=e.clientWidth+1)).toBeTruthy()
 const player=await page.locator('.player118').boundingBox()
 const queue=await page.locator('.queue118').boundingBox()
 if(page.viewportSize()!.width>=900)expect(queue!.x).toBeGreaterThan(player!.x+player!.width)
 else expect(queue!.y).toBeGreaterThan(player!.y+player!.height)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 await genres.last().click()
 await expect(page.locator('select[aria-label="Instagram Reels"]')).toBeVisible()
})
test('desktop site at 980px keeps dates and navigation inside viewport',async({page})=>{
 await page.setViewportSize({width:980,height:1120})
 await page.goto('/#/media/tv?custom=1')
 await page.locator('nav.genres118 button').nth(5).click()
 await page.locator('.units118').getByText('LOVElution',{exact:true}).click()
 await expect(page.locator('.track70').first()).toBeVisible()
 await expect(page.locator('.tv70 select[aria-label="Format"]')).toHaveValue('LOVElution')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
