import { test,expect } from '@playwright/test'
test('daily cards recover after a failed response and show collection status',async({page})=>{
  let calls=0
  await page.route('**/data/daily-objekt/*.json',async route=>{
    if(++calls===1)return route.fulfill({status:503})
    return route.continue()
  })
  await page.goto('/#/home')
  const slot=page.locator('.today-slot')
  await slot.scrollIntoViewIfNeeded()
  await slot.getByRole('button',{name:'다시 불러오기'}).click()
  const cards=slot.locator('.todayRow > button')
  await expect(cards).toHaveCount(3)
  await cards.first().click()
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:/소장 등록/}).first().click()
  await page.keyboard.press('Escape')
  await expect(cards.first().locator('small')).toHaveText('소장')
  await expect(slot).toBeVisible()
})

test('minute filters retain confirmed data on manual retry', async({page})=>{
 const {readFile}=await import('node:fs/promises')
 const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
 const fixture=JSON.parse(await readFile('tests/data/objekt-verified.json','utf8'))
 const base='https://abcdefghijklmnopqrst.supabase.co'
 const headers={'access-control-allow-origin':'*'}
 let reads=0
 await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...manifest,pulseBase:base}}))
 await page.route(base+'/functions/v1/archive-pulse',r=>r.fulfill({headers,status:503}))
 await page.route(base+'/functions/v1/objekt-sync**',r=>r.fulfill({headers,json:++reads===1?fixture:[]}))
 await page.clock.setFixedTime(new Date(Date.parse(fixture.through)+11*60000))
 await page.goto('/#/objekt/live')
 const bar=page.locator('.sync23')
 await expect(bar.locator('time')).toHaveAttribute('datetime',fixture.through)
 await expect(bar).toContainText('11분 전')
 const before=reads
 await bar.getByRole('button',{name:'다시 확인'}).click()
 await expect.poll(()=>reads).toBeGreaterThan(before)
 await expect(page.locator('.minute-list li')).toHaveCount(3)
})
