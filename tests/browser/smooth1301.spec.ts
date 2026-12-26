import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

test('all five routes share one photo sheet without stretching the viewport',async({page})=>{
 const requests:string[]=[]
 page.on('request',req=>{if(req.url().includes('door-photos'))requests.push(req.url())})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/#/home')
 const images=page.locator('.doors24 .doorPhoto[aria-hidden=true]')
 await expect(images).toHaveCount(5)
 await expect(images.first()).toHaveCSS('background-image',/door-photos/)
 await images.first().evaluate(async el=>{
  const image=new Image()
  image.src=getComputedStyle(el).backgroundImage.slice(5,-2)
  await image.decode()
 })
 expect(new Set(requests).size).toBe(1)
 await expect(page.locator('.doors24 .doorPhoto-objekt').locator('..')).toHaveAttribute('href','#/objekt/catalog')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
test('rapid pair changes keep the wheel, album index and final selection',async({page})=>{
 let loads=0
 page.on('request',r=>{if(r.url().endsWith('/data/blog.json'))loads++})
 await page.goto('/#/lab/chemistry')
 await expect(page.locator('.pairWheel .wavFace')).toHaveCount(24)
 await expect.poll(()=>loads).toBe(1)
 const wheel=page.locator('.pairWheel')
 await wheel.evaluate(w=>{
  w.setAttribute('data-test-moves','0')
  new MutationObserver(rows=>{
   if(rows.some(r=>r.addedNodes.length||r.removedNodes.length))w.setAttribute('data-test-moves','1')
  }).observe(w.querySelector('svg')!,{subtree:true,childList:true})
 })
 for(const i of [11,18,19,20,11,18,19,20])await wheel.locator('button').nth(i).dispatchEvent('click')
 await expect(wheel.locator('path[data-level="3"]')).toHaveAttribute('data-pair','S20S21')
 await page.locator(".pairSections button").last().click()
 await expect(page.locator('.chemistry-sheet')).toHaveAttribute('data-chemistry-pair','S20-S21')
 await expect(wheel).toHaveAttribute('data-test-moves','0')
 expect(loads).toBe(1)
})
for(const route of ['media','objekt/catalog']){
 test('quick query reset on '+route,async({page})=>{
  await page.goto('/#/'+route)
  const count=page.locator('.result-count').first()
  const totals=JSON.parse(readFileSync('dist/data/latest.json','utf8')).totals
  await expect(count).toContainText(Number(route==='media'?totals.videos:totals.objekts).toLocaleString('ko-KR'))
  const initial=await count.innerText()
  const input=page.locator('main input[type=search],main input[type=text]').first()
  await input.fill('S12')
  await input.fill('S21')
  await expect(count).toHaveText(/\d/)
  await expect(count).not.toHaveText(initial)
  await expect(count).toHaveText(/[1-9]/)
  await input.fill('')
  await expect(count).toHaveText(initial)
 })
}
test('one map carries both members into annual records and activity details',async({page})=>{
 await page.goto('/#/lab/chemistry?left=S20&right=S21')
 await page.locator('.pairSections button').nth(1).click()
 await expect(page.locator('.yearRecords .muBar').first()).toBeVisible()
 await page.locator('.yearRecords .muTools button').last().click()
 const count=await page.locator('.pairInfo dd').first().innerText()
 await expect(page.locator('.yearRecords .wavSplit .muBtn')).toHaveText('전체 · '+count)
 await page.locator('.pairSections button').last().click()
 await expect(page.locator('[data-chemistry-pair="S20-S21"]')).toBeVisible()
 await expect(page.locator('.pairWheel,.wavOrbit')).toHaveCount(1)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
