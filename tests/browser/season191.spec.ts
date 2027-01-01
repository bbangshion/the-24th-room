import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'

test('19.1 Tokyo sessions, calendar end times and S20 selections stay separate from birthdays',async({page})=>{
 await page.goto('/#/archive/schedule?date=2027-02-13')
 const root=page.locator('.schedule')
 const rows=root.locator('.calendar-result')
 await expect(rows.filter({hasText:'TFT Hall 1000'})).toHaveCount(7)
 await expect(rows.filter({hasText:'생일'})).toHaveCount(1)
 await root.getByLabel('특전회 멤버').selectOption('S20')
 await expect(rows).toHaveCount(3)
 await expect(rows.nth(0)).toContainText('16:20')
 await expect(rows.nth(1)).toContainText('17:40')
 await expect(rows.nth(2)).toContainText('배웅회')
 const download=page.waitForEvent('download')
 await root.getByRole('button',{name:'선택 일정 .ics'}).click()
 const text=await readFile(await (await download).path(),'utf8')
 expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(3)
 expect(text).toContain('DTEND:20270213T110000Z')
 await page.goto('/#/archive/schedule?date=2027-02-14')
 await root.getByLabel('특전회 멤버').selectOption('S21')
 await expect(rows).toHaveCount(1)
 await expect(rows).toContainText('김채원')
 const link=await rows.getByText('Google Calendar',{exact:true}).getAttribute('href')
 expect(new URL(link!).searchParams.get('dates')).toBe('20270214T050000Z/20270214T063000Z')
 const second=page.waitForEvent('download')
 await rows.locator('.calendar-export').click()
 const one=await readFile(await (await second).path(),'utf8')
 expect(one).toContain('DTEND:20270214T063000Z')
 await page.setViewportSize({width:320,height:720})
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})
test('19.1 official entries, result and performance links appear only once',async({page})=>{
 await page.goto('/#/archive/schedule?date=2027-01-08')
 const rows=page.locator('.calendar-result')
 await expect(rows.filter({hasText:'3차 응모 마감'})).toHaveCount(1)
 await expect(rows.filter({hasText:'18:00 이후'})).toHaveCount(1)
 await page.goto('/#/archive/schedule?date=2026-12-18')
 const festival=rows.filter({hasText:'Chowall'})
 await expect(festival).toHaveCount(1)
 await expect(festival.getByText('공식 무대',{exact:true})).toHaveAttribute('href',/video=H3-JWriM7vg/)
 await expect(festival.getByText('단체 직캠',{exact:true})).toHaveAttribute('href',/video=BmzLocJLKtU/)
})
test('19.1 event and reception copy is localized in English and Japanese',async({page})=>{
 await page.goto('/#/archive/schedule?date=2027-02-13')
 const rows=page.locator('.calendar-result')
 for(const [lang,name,entry] of [['English','Two-shot photo','Check-in'],['日本語','2ショット撮影会','受付']]){
  await page.getByRole('button',{name:lang,exact:true}).first().click()
  await expect(rows.filter({hasText:name})).toHaveCount(3)
  await expect(rows.filter({hasText:entry})).toHaveCount(7)
 }
})
test('19.1 shows aggregate leadership separately from an official selection',async({page})=>{
 const source='https://apollo.cafe/gravity/tripleS/264'
 const title='Example ballot'
 const poll={id:'cosmo-poll-305',title,source,start:'2026-12-31T02:00:00Z',end:'2027-01-01T00:00:00Z',tallyVotes:3,tallyBlock:77872765,
  totalComo:8,choices:[{title:'A',members:[],como:3},{title:'B',members:[],como:5}]}
 await page.clock.setFixedTime(new Date('2027-01-01T03:00Z'))
 await page.route('**/data/gravity.json*',r=>r.fulfill({json:{schema:1,items:[{id:'cosmo-264',number:134,title,category:'event',start:poll.start,end:poll.end,source,polls:[poll],members:[],targets:[]}]}}))
 await page.goto('/#/archive/gravity')
 const result=page.locator('.gravity-card .competition-result')
 await expect(result).toContainText('개표 1위')
 await expect(result.locator('strong')).toHaveText('B')
 await expect(page.locator('.gravity-card')).toContainText('62.5%')
 await expect(result).not.toContainText('최종 선정')
})
