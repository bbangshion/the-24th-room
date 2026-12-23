import {test,expect} from '@playwright/test'
test('direct member discography keeps artwork square and opens tracks',async({page})=>{
 await page.goto('/#/members/S05/objekt')
 const list=page.locator('.member-detail .release-list')
 await expect(list).toBeVisible({timeout:6000})
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:860})
  await expect(list.locator('summary').first()).toHaveCSS('display','grid')
  await expect.poll(()=>list.locator('summary .image-frame').evaluateAll(els=>els.length>1&&els.every(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)<0.1&&Math.abs(r.width-(innerWidth<=640?50:64))<0.1}))).toBe(true)
  const row=list.locator('details').filter({has:page.locator('ol')}).first()
  await row.locator('summary').click()
  await expect(row.locator('ol')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  await row.locator('summary').click()
 }
})
