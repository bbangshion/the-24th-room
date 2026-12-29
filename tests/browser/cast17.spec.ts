import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {Video} from '../../src/data/model'
const videos:Video[]=JSON.parse(readFileSync('dist/data/videos.json','utf8')).items
const derived=videos.filter(v=>v.memberBasis==='description')
test('home schedule separates dates from titles and the four counts navigate',async({page,isMobile})=>{
 if(isMobile)await page.setViewportSize({width:360,height:800})
 await page.clock.setFixedTime(new Date('2026-12-29T00:38:00Z'))
 await page.goto('/?lang=ko#/home')
 const rows=page.locator('.home-aside .next121')
 await expect(rows.first()).toBeVisible()
 await page.evaluate(()=>document.fonts.ready)
 for(const row of await rows.all()){
   const layout=await row.evaluate(el=>el.querySelector('strong')!.getBoundingClientRect().top-el.querySelector('time')!.getBoundingClientRect().bottom)
   expect(layout).toBeGreaterThanOrEqual(5)
 }
 await expect(page.locator('.home-additions .figures-strip a')).toHaveCount(4)
 const grid=page.locator('.home-additions')
 await grid.scrollIntoViewIfNeeded()
 expect(await grid.evaluate(el=>[...el.querySelectorAll('.figures-strip strong,.castName')].every(n=>n.scrollWidth<=n.clientWidth+1))).toBe(true)
 await grid.locator('.homeCastLink a').click()
 await expect(page.locator('.media-page .result-count').first()).toContainText(derived.length.toLocaleString('ko-KR'))
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('description credits expand to both names and a two-member browse link',async({page})=>{
 const item=derived.find(v=>v.members.length===2)
 if(!item)return
 await page.goto('/?lang=ko#/media/all?video='+item.id)
 const modal=page.locator('.video-modal .wavCredits')
 await expect(modal).toContainText('설명란 태그')
 const ids=[...item.members]
 for(const id of ids)await expect(modal.locator('a[href*="/members/'+id+'"]')).toBeVisible()
 await modal.locator('a.wavDuo[href*="duet=1"]').click()
 await expect(page.locator('.duo13 input')).toBeChecked()
 const grid=page.locator('.media-grid .video-card').first()
 await expect(grid.locator('.wavFace')).toHaveCount(2)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('uncredited videos are partitioned without changing the count',async({page})=>{
 await page.goto('/?lang=ko#/media/all')
 await page.locator('.recordFold summary').first().click()
 await page.locator('.coverage14').getByRole('button',{name:/출연진 미확인/}).click()
 const controls=page.locator('.castQueue button')
 await expect(controls).toHaveCount(5)
 const numbers=(await controls.locator('b').allTextContents()).map(v=>Number(v.replace(/,/g,'')))
 expect(numbers[0]).toBe(videos.filter(v=>!v.members.length).length)
 expect(numbers.slice(1).reduce((a,b)=>a+b,0)).toBe(numbers[0])
 await controls.nth(3).click()
 await expect(page.locator('.media-page .result-count').first()).toContainText(numbers[3].toLocaleString('ko-KR'))
 await page.goto('/?lang=ko#/archive/photos?mode=video&scope=description')
 await expect(page.locator('.rollBar [aria-live]').first()).toContainText('영상 '+derived.length.toLocaleString('ko-KR'))
})
