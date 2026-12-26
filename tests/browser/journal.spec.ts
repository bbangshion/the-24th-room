import {expect,test} from '@playwright/test'

test('WAV journal navigation and mobile layout',async({page,isMobile})=>{
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort())
  if(isMobile)await page.setViewportSize({width:320,height:780})
  await page.goto('/#/home')
  const hero=page.locator('.hero')
  await expect(hero.locator('.contact-strip i')).toHaveCount(24)
  await expect(hero.getByRole('link',{name:'24개의 방'})).toHaveAttribute('href',/#\/exhibition$/)
  await expect(hero.getByRole('link',{name:/아카이브/})).toHaveAttribute('href',/#\/archive\/search$/)
  await expect(hero).not.toContainText(/[·•↗→]/)
  for(const part of ['members','exhibition','archive','media','lab','objekt','my','home/os']){
    await page.goto('/#/'+part)
    await expect(page.locator(part==='home/os'?'.osHead':'.page-heading')).toBeVisible()
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),part).toBeLessThanOrEqual(1)
  }
})
