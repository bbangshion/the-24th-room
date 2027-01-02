import {expect,test} from '@playwright/test'

test('21.0 a selection opens its own discography entry and the active tab stays visible',async({page})=>{
  await page.route(/^https:/,route=>route.abort())
  await page.goto('/?lang=ko#/archive/discography')
  const shelf=page.locator('.shelf210')
  await expect(shelf.locator('button')).toHaveCount(5)
  await expect(page.locator('.archive-page > nav [aria-current=page]')).toBeInViewport({ratio:0.95})
  await shelf.locator('button').nth(2).click()
  await expect(page.locator('.sleeveText210 h2')).toHaveText(/Dream Drip/i)
  const link=page.locator('.sleeveText210 > a')
  await expect(link).toHaveAttribute('href',/release=dream-drip/)
  await link.click()
  await expect(page.locator('.release-row[open] > summary')).toContainText(/Dream Drip/i)
  await expect(page.locator('.release-row[open] .release-tracks')).toBeVisible()
})

test('21.0 portrait navigation wraps from S01 to S24 and back',async({page})=>{
  await page.route(/^https:/,route=>route.abort())
  await page.goto('/?lang=ko#/members/S01')
  const siblings=page.locator('.also210 a')
  await expect(siblings.first()).toHaveAttribute('href','#/members/S24')
  await siblings.first().click()
  await expect(page.locator('.portrait209')).toHaveAttribute('data-id','S24')
  await siblings.last().click()
  await expect(page.locator('.portrait209')).toHaveAttribute('data-id','S01')
})

test('21.0 narrow catalogue can browse all 24 covers with no network',async({page})=>{
  await page.route(/^https:/,route=>route.abort())
  await page.setViewportSize({width:320,height:790})
  await page.goto('/?lang=ko#/objekt/catalog')
  const cards=page.locator('.obLeaves210 button')
  await expect(cards).toHaveCount(4)
  await expect(cards.first()).toContainText('서아')
  const names=new Set<string>()
  for(let i=0;i<6;i++){
    await expect(page.locator('.obTurn210 span')).toHaveText('0'+(i+1)+' / 06')
    for(const card of await cards.all())names.add(await card.innerText())
    await page.locator('.obTurn210 button').click()
  }
  expect(names.size).toBe(24)
  await page.locator('.obSet210').click()
  await expect(page.locator('.coverLabel210')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
})

test('21.0 MY WAV deep link uses the same mobile rail on a cold start',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/?lang=ko#/my/trade')
  const active=page.locator('.my-page > nav [aria-current=page]')
  await expect(active).toHaveAttribute('href','#/my/trade')
  await expect(active).toBeInViewport({ratio:.95})
  await expect(page.locator('.my-page > nav')).toHaveCSS('flex-wrap','nowrap')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
})
