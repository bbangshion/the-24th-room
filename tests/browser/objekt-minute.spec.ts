import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('Objekt mobile · 60s refresh, card identity, exact minute filters and last good snapshot',async({page})=>{
  const base='https://abcdefghijklmnopqrst.supabase.co'
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  const sample=JSON.parse(await readFile('tests/data/objekt-verified.json','utf8'))
  const cors={'access-control-allow-origin':'*'}
  let reads=0
  const unexpected:string[]=[]
  page.on('request',r=>{if(/api\.cosmo\.fans|base-rpc\.|\/rest\/v1\/rpc/.test(r.url()))unexpected.push(r.url())})
  await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...manifest,pulseBase:base}}))
  await page.route(base+'/functions/v1/archive-pulse',r=>r.fulfill({status:503,headers:cors}))
  await page.route(base+'/functions/v1/objekt-sync**',r=>{
    expect(new URL(r.request().url()).searchParams.get('view')).toBe('recent')
    reads++
    return r.fulfill({headers:cors,json:reads===1?sample:[]})
  })
  await page.clock.install()
  await page.goto('/#/objekt/live')
  const feed=page.getByRole('region',{name:'Objekt 전송·스핀'})
  const rows=feed.locator('.minute-list li')
  await expect(rows).toHaveCount(3)
  await expect(rows.first()).toContainText('S09 카에데')
  await expect(rows.nth(1)).toContainText('S22 설린')
  await expect(rows.last()).toContainText('S05 김유연')
  await expect(rows.last()).toContainText('Token #32026423')
  await expect(rows.last()).toContainText('103Z')
  await expect(rows.last()).toContainText('Divine02 · First Class')
  await rows.last().getByRole('button').click()
  const dialog=page.getByRole('dialog',{name:'S05 김유연 · 103Z'})
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('link',{name:'사진 크게 보기'})).toHaveAttribute('href',sample.recent[2].detail.image)
  await expect(dialog.getByRole('link',{name:'도감에서 보기'})).toHaveAttribute('href',/^#\/objekt\/catalog\?q=/)
  await dialog.getByRole('button',{name:'닫기'}).click()
  await feed.getByRole('button',{name:/스핀 투입 기록/}).click()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('101Z')
  await feed.getByRole('button',{name:/전송 기록/}).click()
  await expect(feed).toContainText('이 1분 동안 해당 활동이 없었어요')
  await feed.getByRole('button',{name:'전체 보기'}).click()
  await expect(rows).toHaveCount(3)
  await page.clock.fastForward(61000)
  await expect.poll(()=>reads).toBeGreaterThan(1)
  await expect(rows).toHaveCount(3)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  expect(unexpected).toEqual([])
})
