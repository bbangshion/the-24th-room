import { readFile } from 'node:fs/promises'
import { expect,test } from '@playwright/test'
import type { Page } from '@playwright/test'

const origin='https://pulse.example.net'
const measured=new Date()
const at=measured.toISOString()
const until=new Date(+measured+72*3_600_000).toISOString()

async function connect(page:Page, read:()=>unknown) {
  const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
  await page.route('**/data/archive-os/current.json',route=>route.fulfill({json:{...manifest,mediaBase:null,mirrorMonths:{},pulseBase:origin}}))
  await page.route(origin+'/archive-pulse/v1',route=>route.fulfill({json:read(),headers:{'access-control-allow-origin':'*'}}))
}

test('LIVE PULSE refreshes official counts and shows chart rank by storefront',async({page})=>{
  let views=27101
  const chart=(region:string,tracks:unknown[])=>({region,publishedAt:at,checkedAt:at,tracks,
    source:'https://rss.marketingtools.apple.com/api/v2/'+region+'/music/most-played/100/songs.json'})
  await connect(page,()=>({schema:1,videos:{at,until,value:[{id:'bUkg8Tz1_ZU',title:'Official MV Pulse',views}]},objekt:null,
    charts:{schema:1,charts:[chart('kr',[{id:'12345',name:'Pulse track',artist:'tripleS',rank:8,url:'https://music.apple.com/kr/song/pulse/12345'}]),
      chart('jp',[])]}}))
  await page.clock.install({time:measured})
  await page.goto('/#/home')
  await page.locator('.home-pulse-slot').scrollIntoViewIfNeeded()
  const live=page.getByRole('region',{name:'LIVE PULSE'})
  await expect(live.getByText('27,101')).toBeVisible()
  await expect(live.getByRole('link',{name:/8 Pulse track tripleS/})).toBeVisible()
  await live.getByRole('button',{name:'일본',exact:true}).click()
  await expect(live.getByText('이번 Top 100에 진입한 tripleS 곡이 없어요')).toBeVisible()
  views=27109
  await page.clock.fastForward(31_000)
  await expect(live.getByText('27,109')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('Objekt periods separate validated mint, transfer and unavailable spin coverage',async({page})=>{
  const zero={minted:0,sent:0,spun:null}
  const totals={minted:29,sent:13,spun:null}
  await connect(page,()=>({schema:1,videos:null,charts:null,objekt:{schema:1,source:'https://ledger.example.net',
    chain:'Verified Chain',through:at,recent:[],windows:[{period:'24h',totals,previous:{minted:20,sent:10,spun:null},
      buckets:[...Array.from({length:23},()=>zero),totals],members:[{id:'S21',counts:totals}],
      seasons:[{name:'Divine02',counts:totals}]}]}}))
  await page.goto('/#/objekt/live')
  const activity=page.getByRole('region',{name:'Objekt 활동 통계'})
  const metrics=activity.getByRole('group',{name:'활동 종류'})
  await expect(metrics.getByRole('button',{name:/민팅 29/})).toBeVisible()
  await expect(metrics.getByRole('button',{name:/스핀/})).toBeDisabled()
  await metrics.getByRole('button',{name:/전송 13/}).click()
  await expect(activity.getByText('전송 · 24시간',{exact:true})).toBeVisible()
  await expect(activity.getByRole('link',{name:/S21/})).toHaveAttribute('href','#/members/S21')
  await activity.getByRole('button',{name:'7일',exact:true}).click()
  await expect(activity.getByText('이 기간의 집계가 아직 확인되지 않았어요')).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

for (const mode of ['pages','supabase','outage'] as const) {
  test('Portable LIVE PULSE · '+mode,async({page})=>{
    const base='https://abcdefghijklmnopqrst.supabase.co'
    const manifest=JSON.parse(await readFile('public/data/archive-os/current.json','utf8'))
    const slow={at:new Date(+measured-180_000).toISOString(),until:new Date(+measured+3600_000).toISOString(),
      value:[{id:'bUkg8Tz1_ZU',title:'Official MV · Pages observation',views:19122}]}
    await page.route('**/data/archive-os/current.json',route=>route.fulfill({json:{...manifest,mediaBase:null,
      mirrorMonths:{},pagesLive:true,pulseBase:mode==='pages'?undefined:base}}))
    await page.route('**/data/archive-os/pages-live.json',route=>route.fulfill({json:{schema:1,activity:null,
      observations:{schema:1,videos:slow,music:null,ledger:null}}}))
    let hits=0
    await page.route(base+'/functions/v1/archive-pulse',route=>{
      hits++
      return route.fulfill({status:mode==='outage'?503:200,headers:{'access-control-allow-origin':'*'},
        json:{schema:1,videos:{at,until,value:[{id:'bUkg8Tz1_ZU',title:'Official MV · minute observation',views:19230}]},charts:null,objekt:null}})
    })
    await page.goto('/#/home')
    await page.locator('.home-pulse-slot').scrollIntoViewIfNeeded()
    const live=page.getByRole('region',{name:'LIVE PULSE'})
    if (mode!=='pages') await expect.poll(()=>hits).toBeGreaterThan(0)
    await expect(live.getByText(mode==='supabase'?'19,230':'19,122')).toBeVisible()
    if (mode==='pages') expect(hits).toBe(0)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  })
}
