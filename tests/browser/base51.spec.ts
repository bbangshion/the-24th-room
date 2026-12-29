import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('Base · visible 15s poll, suspend, reconnect and retain last verified reading',async({page})=>{
  const project='https://abcdefghijklmnopqrst.supabase.co'
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  const fixture=JSON.parse(await readFile('tests/data/objekt-verified.json','utf8'))
  const headers={'access-control-allow-origin':'*'}
  let reads=0
  await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...manifest,pulseBase:project}}))
  await page.route(project+'/functions/v1/archive-pulse',r=>r.fulfill({status:503,headers}))
  await page.route(project+'/functions/v1/objekt-sync?view=recent',r=>{
    reads++
    const shift=reads===1?0:reads===4?-60000:60000
    const sample=JSON.parse(JSON.stringify(fixture).replace(/2026-12-12T[0-9:.]+Z/g,(s)=>new Date(Date.parse(s)+shift).toISOString()))
    return r.fulfill({headers,json:{...sample,retrying:reads===1}})
  })
  const at=Date.parse(fixture.through)
  await page.clock.install({time:new Date(at+65000)})
  await page.goto('/#/objekt/live')
  const feed=page.locator('section.minute')
  await expect(feed.locator('.minute-status')).toContainText('수집 재시도 중')
  await page.clock.fastForward(15500)
  await expect(feed.locator('.minute-status')).toContainText('15초마다 확인')
  const stamp=feed.locator('.sync23 time')
  const through=new Date(at+60000).toISOString()
  await expect(stamp).toHaveAttribute('datetime',through)
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  await page.clock.fastForward(63000)
  expect(reads).toBe(2)
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
  await expect.poll(()=>reads).toBe(3)
  await page.evaluate(()=>window.dispatchEvent(new Event('offline')))
  await page.clock.fastForward(32000)
  expect(reads).toBe(3)
  await page.evaluate(()=>window.dispatchEvent(new Event('online')))
  await expect.poll(()=>reads).toBe(4)
  await expect(stamp).toHaveAttribute('datetime',through)
  await expect(feed.locator('.minute-status')).toContainText('최근 확인 값')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy()
})
