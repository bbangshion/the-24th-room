import {expect,test} from '@playwright/test'

test('full menu keeps all links, splits only on desktop and preserves a wide Universe',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
  await page.goto('/#/home')
  const menu=page.locator('details.inside24')
  await menu.locator(':scope > summary').click()
  await expect(menu.locator('.quick-item:visible')).toHaveCount(8)
  await expect(menu.locator('.archive-shortcuts a:visible')).toHaveCount(5)
  await expect(menu.locator('.hubTools a:visible')).toHaveCount(4)
  await expect(menu.locator('.hubRail a:visible')).toHaveCount(24)
  await menu.locator('.archive-shortcuts').scrollIntoViewIfNeeded()
  await expect(menu.locator('.muTitle')).toBeVisible()
  for(const width of [390,1023,1024,1920]){
    await page.setViewportSize({width,height:900})
    const layout=await menu.evaluate(node=>{
      const rect=(s:string)=>node.querySelector(s)!.getBoundingClientRect()
      const first=rect('.home-sections'),second=rect('.hub91')
      return {
        twoColumns:first.right <= second.left && Math.abs(first.top-second.top)<2,
        singleColumn:second.top>=rect('.mu').bottom-1,
        fits:node.scrollWidth<=node.clientWidth+1
      }
    })
    expect(layout).toEqual({twoColumns:width>=1024,singleColumn:width<1024,fits:true})
  }
  await menu.locator('.muTitle').click()
  await expect(menu.locator('.muTitle')).toHaveAttribute('aria-expanded','true')
  const full=await menu.evaluate(node=>node.querySelector('.mu')!.clientWidth>=node.querySelector('.directory2204')!.clientWidth-4)
  expect(full).toBe(true)
  await page.locator('.menu-toggle').click()
  const links=page.locator('.room-index .menu-list a')
  await expect(links).toHaveCount(8)
  expect(await links.evaluateAll(nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().left))).size)).toBe(2)
  await page.keyboard.press('Escape')
  await expect(page.locator('.menu-toggle')).toBeFocused()
})
