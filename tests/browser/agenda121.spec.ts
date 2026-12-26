import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
test('verified appearances, KST conversion and one event per performance',async({page})=>{
 for(const [date,name,time] of [['2026-12-29','케이팝업','17:40'],['2026-12-31','가요대제전','20:50'],['2027-01-31','KOREA HOT','19:00'],['2027-02-11','COMPLETE STAGE','16:00']]){
  await page.goto('/#/archive/schedule?date='+date)
  const row=page.locator('.calendar-result').filter({hasText:name})
  await expect(row).toHaveCount(1)
  await expect(row).toContainText(time+' KST')
  if(date==='2027-01-31'){
   const download=page.waitForEvent('download')
   await row.locator('.calendar-export').click()
   expect(readFileSync(await (await download).path(),'utf8')).toContain('DTSTART:20270131T100000Z')
  }
 }
})
test('upcoming dates and member picks',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-26T00:00:00Z'))
 await page.goto('/#/home')
 await expect(page.locator('.next121').first()).toContainText('케이팝업')
 await page.goto('/#/members/S20/profile')
 await expect(page.locator('.nextMember121')).toContainText('KOREA HOT')
 await page.goto('/#/members/S17/profile')
 await expect(page.locator('.nextMember121')).not.toContainText('KOREA HOT')
 await page.goto('/#/members/S20/gallery')
 await page.getByRole('group',{name:'갤러리 자료'}).getByRole('button',{name:'영상',exact:true}).click()
 await page.locator('.rec121 summary').click()
 await expect(page.locator('.rec121 button')).toHaveCount(3)
})
