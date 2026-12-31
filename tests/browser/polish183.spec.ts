import {test,expect,type Locator} from '@playwright/test'
import {readFileSync} from 'node:fs'
const home='/#/home/haus/'
const address='0x'+'5'.repeat(40),block=77487308,ms=1783190375600+block*200
const hex=(n:number)=>'0x'+n.toString(16)
const word=(n:number)=>'0x'+n.toString(16).padStart(64,'0')
const rpc='https://base-rpc.publicnode.com/'
const key='wav.device.objekt.alias.183'
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.addInitScript(()=>{
  if(self!==top)return
  localStorage.setItem('24th.opened.4','1')
  HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{apply(f,t,a){return a[0].startsWith('webgl')?null:Reflect.apply(f,t,a)}})
 })
})
async function clean(el:Locator){
 await expect(el).toBeVisible()
 expect(await el.evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1)
 expect(await el.innerText()).not.toMatch(/[↗·]/)
}
test('18.3 nickname is local, recent partial tokens stay distinct from balances and the manual catalogue',async({page})=>{
 await page.clock.setFixedTime(ms+2500)
 const events=[1,2].map((n)=>({address:'0xfff1b07ea8439d571c35dd36e942c66e3f63f56c',blockNumber:hex(block-n),
  blockHash:word(n),logIndex:hex(n),data:'0x',removed:false,transactionHash:word(n+5),
  topics:['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',word(0),'0x'+'0'.repeat(24)+address.slice(2),word(n+1830)]}))
 const out:string[]=[]
 await page.route(rpc,async r=>{
  if(r.request().method()!=='POST')return r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-headers':'content-type'}})
  out.push(r.request().postData()!)
  const {method,params}=r.request().postDataJSON()
  const d=params[0]?.data||''
  const result=method==='eth_getBlockByNumber'?{number:hex(block),timestamp:hex(Math.floor(ms/1000))}:
    method==='eth_call'?d.startsWith('0x6352211e')?events[0].topics[2]:word(d.startsWith('0x00')?27:params[1]===hex(block)?3:1):
    params[0].topics[1]===null&&params[0].toBlock===hex(block)?events:[]
  await r.fulfill({headers:{'access-control-allow-origin':'*'},json:{id:1,jsonrpc:'2.0',result}})
 })
 const item=JSON.parse(readFileSync('dist/data/archive.json','utf8')).objekts[0]
 const queries:string[]=[]
 await page.route('**/functions/v1/objekt-labels?*',r=>{
  const url=new URL(r.request().url());queries.push(url.href)
  return r.fulfill({headers:{'access-control-allow-origin':'*'},json:url.searchParams.get('ids')!.split(',').map(id=>({name:item.title+' #'+id,attributes:[{trait_type:'Artist',value:'tripleS'}]}))})
 })
 await page.goto('/#/objekt/owned?wallet=1')
 const box=page.locator('.wallet183')
 await clean(box)
 await box.getByPlaceholder('닉네임').fill('MyWav183')
 await box.getByPlaceholder('0x…').fill('0x'+'1'.repeat(64))
 await expect(box.locator('.submit183')).toBeDisabled()
 await box.getByPlaceholder('0x…').fill(address)
 await box.locator('.submit183').click()
 await expect(box.locator('h4')).toContainText('2 / 3')
 await expect(box.locator('.info183 strong')).toHaveText(['3','27'])
 await expect(page.locator('#owned-progress')).toHaveAttribute('value','0')
 await expect(box).toContainText('#1831')
 await box.getByPlaceholder('Token ID').fill('1777')
 const submit=box.getByRole('button',{name:'한 장 확인하기'})
 await expect(submit).toBeEnabled()
 // A thumbnail can replace the serial labels while this field has focus.
 // The input and the submit button must keep their place above that changing area.
 expect(await submit.evaluate(el=>{
  const grid=el.closest('.wallet183')?.querySelector('.numbersList183,.shelf183')
  return Boolean(grid&&el.getBoundingClientRect().bottom<=grid.getBoundingClientRect().top)
 })).toBe(true)
 await submit.click()
 await expect(box.locator('h4')).toContainText('3 / 3')
 await clean(box)
 await expect(page.locator('.siteSources183')).toBeVisible()
 await page.locator('.siteSources183>summary').click()
 await expect(page.locator('.siteSources183 a[href*="basescan.org/block"]')).toHaveCount(1)
 await page.reload()
 await box.getByPlaceholder('닉네임').fill('mywav183')
 await expect(box.getByPlaceholder('0x…')).toHaveCount(0)
 await box.locator('.submit183').click()
 await expect(box.locator('h4')).toContainText('2 / 3')
 expect(out.join('')).not.toMatch(/mywav183/i)
 expect(queries.join('')).not.toContain(address)
 if(queries.length)await expect(box.locator('.shelf183 button').first()).toContainText('× 2')
 await box.getByRole('button',{name:'이 기기에서 지우기'}).click()
 await box.getByRole('button',{name:'삭제 확인'}).click()
 await expect(box.locator('.info183')).toHaveCount(0)
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull()
 await expect(page.locator('.siteSources183')).toHaveCount(0)
})
test('18.3 HAUS room panels keep photos and actions aligned at small widths',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:690})
 const sheet=page.locator('.hsSheet')
 for(const [part,selector] of [['lounge?panel=deck18','.tracks18'],['lounge?panel=album-access','.hpTracks'],['mine?panel=prints18','.prints183'],['mine?panel=frames','.hsFrames'],['gallery?panel=collection18','.storeHead183'],['mine?panel=year18&chapter=2','.year18']]){
  await page.goto(home+part)
  await expect(sheet.locator(selector).first()).toBeVisible()
  await clean(sheet)
  expect(await sheet.innerText()).not.toMatch(/[→←]/)
  if(selector==='.tracks18'){
   const buttons=sheet.locator('.modes18 button')
   expect(await buttons.evaluateAll(nodes=>Math.abs(nodes[0].getBoundingClientRect().top-nodes[1].getBoundingClientRect().top))).toBeLessThan(1)
  }
 }
 await page.goto(home+'mine?panel=frames')
 await sheet.getByRole('link',{name:'내 지갑 보기'}).click()
 await expect(page.locator('.wallet183')).toBeVisible()
 await page.goBack()
 await expect(sheet.locator('.hsFrames')).toBeVisible()
})
test('18.3 references follow the active section and stay out of the working controls',async({page})=>{
 await page.goto('/#/archive/dimensions')
 const shelf=page.locator('.siteSources183')
 await expect(shelf).toBeVisible()
 await expect(page.locator('.dimension-list a[target=_blank]')).toHaveCount(0)
 await shelf.locator('summary').click()
 await expect(shelf.locator('a').first()).toBeVisible()
 const urls=await shelf.locator('a').evaluateAll(links=>links.map(a=>a.getAttribute('href')))
 expect(new Set(urls).size).toBe(urls.length)
 await clean(shelf)
 await page.locator('.site-footer .footer-links a[href*="/sources"]').click()
 await expect(page.locator('.index183 h3')).toHaveCount(3)
 await expect(shelf).toHaveCount(0)
 await clean(page.locator('.index183'))
 await page.goto('/#/objekt/catalog')
 await page.locator('summary').filter({hasText:'세트 완성 도우미'}).click()
 await clean(page.locator('.plan182'))
 await page.locator('.pool182>div button').first().click()
 const dialog=page.locator('dialog.objekt-modal')
 await expect(dialog.locator('.credits183>summary')).toBeVisible()
 await expect(dialog.locator('.inline-actions').filter({hasText:'출처'})).toHaveCount(0)
 await dialog.locator('.credits183>summary').click()
 await expect(dialog.locator('.credits183 a').first()).toBeVisible()
})
