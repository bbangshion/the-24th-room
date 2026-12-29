import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
test('Base 6 · read ahead, switch periods and recover without mixing totals', async({ page }, info)=>{
 const project='https://abcdefghijklmnopqrst.supabase.co'
 const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
 const headers={'access-control-allow-origin':'*'}
 const hour=3600000, edge=Math.floor(Date.now()/60000)*60000-3600000
 const points=Object.fromEntries([168,24,1,0].map(h=>{
  const n={minted:168-h,spun:0,sent:168-h}
  return [edge-h*hour,{n,m:{S21:n},s:{Divine02:n}}]
 }))
 const readings={schema:8,since:edge-168*hour,through:edge,points,alerts:[]}
 const buffer={version:6,at:edge+17400,pos:0,through:edge+hour-20000,asOf:Date.now(),events:489,pending:2,known:487,
  ranges:[1,24,168].map(hours=>({hours,pending:2,sent:190*hours,spun:94*hours,minted:170*hours}))}
 let state='pending'
 await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...manifest,pulseBase:project}}))
 await page.route(project+'/functions/v1/archive-pulse**',r=>r.fulfill({headers,status:503}))
 await page.route(project+'/functions/v1/objekt-sync**',r=>r.fulfill({headers,status:503}))
 await page.route(project+'/functions/v1/super-task**',r=>r.fulfill({headers,json:{...readings,baseQueue:state==='pending'?buffer:
  state==='invalid'?{...buffer,pending:800}:null}}))
 await page.clock.install()
 await page.goto('/#/objekt/live')
 const box=page.getByTestId('base6').first()
 await expect(box).toContainText('487 / 489')
 await expect(box.locator('.b6-stat b').first()).toHaveText('170')
 await expect(page.locator('.market-view dd').first()).toHaveText('+1')
 await page.locator('.market-windows button').last().click()
 await expect(box.locator('.b6-stat b').first()).toHaveText('28,560')
 await expect(page.locator('.market-view dd').first()).toHaveText('+168')
 await expect(box.getByRole('progressbar')).toHaveAttribute('value','487')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 await box.screenshot({path:info.outputPath('queue.png')})
 state='invalid'
 await page.clock.fastForward(16000)
 await expect(box).toHaveCount(0)
 await expect(page.locator('.market-view dd').first()).toHaveText('+168')
 state='confirmed'
 await page.clock.fastForward(16000)
 await expect(box).toHaveCount(0)
})
