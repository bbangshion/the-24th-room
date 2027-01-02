import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {Video} from '../../src/data/model'
const movies:Video[]=JSON.parse(readFileSync('dist/data/videos.json','utf8')).items
const stamp=JSON.parse(readFileSync('dist/data/release220.json','utf8'))
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{if(self===top)localStorage.setItem('24th.opened.4','1')})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.route(/^https:\/\//,r=>r.abort())
})
test('22.0 health shows only matching reports, with per-kind member counts and working drill-down',async({page})=>{
 await page.goto('/?lang=ko#/my/health')
 await expect(page.locator('.status220')).toHaveAttribute('data-receipt','verified')
 await expect(page.locator('.status220')).toContainText(stamp.release)
 const card=page.locator('.castAudit220')
 await expect(card.locator('meter')).toHaveCount(5)
 const total=await card.locator('meter').evaluateAll((items:HTMLMeterElement[])=>items.reduce((n,v)=>n+v.value,0))
 expect(total).toBe(movies.filter(v=>v.members.length).length)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 await card.locator('[href*="linked220"]').click()
 await expect(page.locator('.media-page .result-count').first()).toContainText(movies.filter(v=>v.members.length&&v.credit220).length.toLocaleString('ko-KR'))
})
test('22.0 changed bytes cannot get a healthy receipt',async({page})=>{
 await page.route('**/data/proof220.json*',r=>r.fulfill({json:{schema:1,generated:'2020-01-01T00:00:00Z'}}))
 await page.goto('/?lang=ko#/my/health')
 await expect(page.locator('.status220')).toHaveAttribute('data-receipt','conflict')
 await expect(page.locator('.status220')).not.toContainText('점검표 일치')
})
