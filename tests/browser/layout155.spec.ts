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

