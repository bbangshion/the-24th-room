import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
test('member journals switch identities with keep-all on every profile',async({page})=>{
 await page.goto('/#/members/S01')
 for(let i=1;i<=24;i++){
  const id='S'+String(i).padStart(2,'0')
  if(i!==1)await page.evaluate(x=>location.hash='/members/'+x,id)
  const journal=page.locator('.journal40[data-member="'+id+'"]')
  await expect(journal).toBeVisible()
  await expect(journal.locator('h2')).toHaveCSS('word-break','keep-all')
  await expect(journal.locator('.stats40 a')).toHaveCount(3)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 }
})
test('cup exports a PNG file with blocked remote images, falls back to download',async({page})=>{
 const rows=JSON.parse(readFileSync('public/data/archive.json','utf8')).objekts.filter((x:{members:string[]})=>x.members.length===1).slice(0,4)
 await page.route(/^https:/,r=>r.abort())
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true})
  Object.defineProperty(navigator,'share',{configurable:true,value:async(data:ShareData)=>{
   const f=data.files?.[0]
   document.body.dataset.shared=f?.type+' '+f?.size
  }})
 })
 await page.goto('/#/objekt/worldcup?top='+rows.map((x:{id:string})=>x.id).join(','))
 await expect(page.locator('.cupPrint')).toHaveJSProperty('naturalWidth',1080)
 const share=page.locator('.cupExport .primary')
 await share.click()
 await expect(page.locator('body')).toHaveAttribute('data-shared',/^image\/png [1-9]\d+$/)
 await page.evaluate(()=>Object.defineProperty(navigator,'canShare',{value:()=>false}))
 const pending=page.waitForEvent('download')
 await share.click()
 const bytes=readFileSync(await (await pending).path())
 expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([1080,1920])
})
