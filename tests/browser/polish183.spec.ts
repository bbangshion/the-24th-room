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
 await page.route('**/functions/v1/objekt-wallet',r=>r.abort())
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
 await box.locator('.direct185>summary').click()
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
 await box.locator('.direct185>summary').click()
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

const wallet184='**/functions/v1/objekt-wallet'
const candidate184=(id:number,i:number,artist='triples')=>{
 const c=(catalog184??=JSON.parse(readFileSync('dist/data/archive.json','utf8')).objekts)[i]
 return {id:String(id),slug:c.id,artist,serial:24700+id,collectionId:c.title,receivedAt:'2024-05-12T09:00:00Z'}
}
let catalog184:{id:string;title:string}[]|undefined
async function setup184(page:import('@playwright/test').Page,balance:number){
 await page.clock.setFixedTime(ms+2000)
 const rpcCalls:string[]=[]
 await page.addInitScript(({key,address})=>localStorage.setItem(key,JSON.stringify([{name:'MyWAV184',address},{name:'OtherWAV',address:'0x'+'7'.repeat(40)}])),{key,address})
 await page.route('**/data/archive-os/current.json',route=>{
  const doc=JSON.parse(readFileSync('dist/data/archive-os/current.json','utf8'))
  return route.fulfill({json:{...doc,pulseBase:'https://abcdefghijklmnopqrst.supabase.co'}})
 })
 await page.route(rpc,r=>{
  const body=r.request().postDataJSON()
  rpcCalls.push(JSON.stringify(body))
  const headers={'access-control-allow-origin':'*'}
  if(Array.isArray(body))return r.fulfill({headers,json:body.map(({id,params})=>{
    const out=Number('0x'+params[0].data.slice(10))===9999
    const good=params[1]===hex(block)&&params[0].data.startsWith('0x6352211e')
    return {id,jsonrpc:'2.0',result:'0x'+'0'.repeat(24)+(good&&!out?address.slice(2):'8'.repeat(40))}
  }).reverse()})
  const {method,params,id}=body
  const d=params[0]?.data||''
  const result=method==='eth_getBlockByNumber'?{number:hex(block),timestamp:hex(Math.floor(ms/1000))}:
   method==='eth_call'?word(d.startsWith('0x00fdd58e')?69:d.endsWith('7'.repeat(40))?0:balance):[]
  return r.fulfill({headers,json:{id,jsonrpc:'2.0',result}})
 })
 await page.goto('/#/objekt/catalog?wallet=1')
 await page.locator('.wallet183 .aliases183 button').first().click()
 return rpcCalls
}
test('18.4 an old 182-copy wallet opens directly in the real catalogue and owned tab',async({page,isMobile})=>{
 const submitted:unknown[]=[]
 const rows=Array.from({length:182},(_,i)=>candidate184(i+1,i===1?0:i,i===180?'other':'triples'))
 await page.route(wallet184,r=>{
   submitted.push(r.request().postDataJSON())
   return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{address,objekts:[candidate184(9999,200),...rows,rows[1]]}})
 })
 const calls=await setup184(page,182),box=page.locator('.wallet183')
 await expect(box.locator('h4')).toContainText('182 / 182')
 await expect(page.locator('.held184')).toContainText('181장')
 await expect(page.locator('.held184')).toContainText('180종')
 await expect(box).toContainText('다른 아티스트 1')
 await expect(page.locator('.cards17 .objekt-card')).toHaveCount(20)
 await expect(page.locator('.copy184').first()).toContainText('× 2')
 await expect(page.locator('.copy184').first()).toContainText('#24701, #24702')
 await expect(page.locator('#owned-progress')).toHaveAttribute('value','0')
 expect(submitted).toEqual([{address}])
 expect(calls.join('')).not.toMatch(/MyWAV184|eth_getLogs/i)
 await box.locator('.jump184').click()
 const search=page.locator('.objekt-filter input[type=search],.objekt-filter input[type=text],.objekt-filter .search-field input').first()
 await search.fill('24702')
 await expect(page.locator('.cards17 .objekt-card')).toHaveCount(1)
 await search.fill('')
 await page.locator('.objekt-page .route-tabs a[href="#/objekt/owned"]').click()
 await expect(page.locator('.held184')).toContainText('181장')
 await page.locator('.source184 button').last().click()
 await expect(page.locator('.cards17 .objekt-card')).toHaveCount(0)
 await page.locator('.source184 button').first().click()
 await expect(page.locator('.cards17 .objekt-card')).toHaveCount(20)
 for(const width of (isMobile?[320,390]:[980,1080,1440])){
   await page.setViewportSize({width,height:920})
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 }
 await page.locator('.cosmo183 summary').first().click()
 await page.getByRole('button',{name:'OtherWAV'}).click()
 await expect(page.locator('.held184')).toContainText('OtherWAV')
 await expect(page.locator('.cards17 .objekt-card')).toHaveCount(0)
 await expect(page.locator('.wallet183')).not.toContainText('#24701')
})
test('18.4 an unavailable index can be replaced by a public file, with proof for every copy',async({page})=>{
 await page.route(wallet184,r=>r.fulfill({status:404,headers:{'access-control-allow-origin':'*'},json:{error:'missing'}}))
 await setup184(page,2)
 const box=page.locator('.wallet183')
 await expect(box.locator('h4')).toContainText('0 / 2')
 await expect(page.locator('.held184')).toContainText('지갑 전체')
 await expect(page.locator('.held184')).toContainText('2장')
 await expect(page.locator('.held184')).not.toContainText('0장')
 await box.locator('.import184 summary').click()
 await expect(box.locator('.import184 a')).toHaveAttribute('href','https://objekt.top/api/v1/objekts/owned-by/'+address)
 await box.locator('input[type=file]').setInputFiles({name:'cards.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({objekts:[candidate184(9999,8),candidate184(1,0),candidate184(2,1)]}))})
 await expect(box.locator('h4')).toContainText('2 / 2')
 await expect(page.locator('.cards17 .objekt-card')).toHaveCount(2)
 await expect(page.locator('.cards17')).not.toContainText('ID 9999')
 await expect(page.locator('#owned-progress')).toHaveAttribute('value','0')
})

test('18.5 exact COSMO search, collection history, wallet matching and linked draft',async({page})=>{
 const other='0x'+'8'.repeat(40)
 const calls:Record<string,unknown>[]=[]
 await page.clock.setFixedTime(ms+2000)
 const manual=Object.fromEntries(JSON.parse(readFileSync('dist/data/archive.json','utf8')).objekts.slice(40,66).map(c=>[c.id,'2026-09-01']))
 await page.addInitScript(owned=>localStorage.setItem('the-24th-room:platform:1',JSON.stringify({version:1,owned})),manual)
 const headers={'access-control-allow-origin':'*'}
 await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...JSON.parse(readFileSync('dist/data/archive-os/current.json','utf8')),pulseBase:'https://abcdefghijklmnopqrst.supabase.co'}}))
 await page.route(rpc,r=>{
  const q=r.request().postDataJSON()
  const result=Array.isArray(q)?q.map(v=>({jsonrpc:'2.0',id:v.id,
    result:'0x'+'0'.repeat(24)+(Number('0x'+v.params[0].data.slice(10))>3?other:address).slice(2)})):
    {jsonrpc:'2.0',id:1,result:q.method==='eth_getBlockByNumber'?{number:hex(block),timestamp:hex(Math.floor(ms/1000))}:word(q.params[0].data.startsWith('0x00fdd58e')?69:3)}
  return r.fulfill({headers,json:result})
 })
 const card=(id:number,i:number)=>({...candidate184(id,i),transferable:true,mintedAt:'2026-12-18T09:00:00Z'})
 await page.route(wallet184,r=>{
  const q=r.request().postDataJSON()
  calls.push(q)
  const body=q.nickname?{profile:q.nickname==='None'?null:{nickname:q.nickname,address:q.nickname==='Peer'?other:address}}:
   q.locks?{address:q.address,locked:[]}:
   {address:q.address,at:q.at,objekts:q.at?[card(1,0),card(11,5)]:q.address===other?[card(4,2),card(5,2),card(6,1)]:[card(1,0),card(2,0),card(3,1)]}
  return r.fulfill({headers,json:body})
 })
 await page.goto('/#/objekt/owned?wallet=1')
 const input=page.locator('.identity185 input')
 await input.fill('None')
 await input.press('Enter')
 await expect(page.locator('.wallet183')).toContainText('일치하는 계정')
 await input.fill('@WAV185')
 await page.locator('.identity185 form button').click()
 const panel=page.locator('.cards17>.desk185')
 await expect(page.locator('.wallet183 h4')).toContainText('3 / 3')
 await expect(page.locator('.profile185')).toContainText('WAV185')
 await expect(page.locator('#owned-progress')).toHaveAttribute('value','26')
 await expect(panel).toBeVisible()
 await panel.getByText('지난 소장',{exact:true}).click()
 await panel.locator('input[type=date]').fill('2026-11-30')
 await panel.getByText('그날 보기').click()
 await expect(panel.locator('.past185 .tile185')).toHaveCount(2)
 await panel.getByText('그때만',{exact:false}).click()
 await expect(panel.locator('.past185 .tile185')).toHaveCount(1)
 expect(calls.some(q=>q.at==='2026-11-30T14:59:59.999Z')).toBe(true)
 const prior=calls.length
 const file={savedAt:'2026-11-29T00:12:00.000Z',objekts:[card(1,0)]}
 await panel.locator('input[type=file]').setInputFiles({name:'saved.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))})
 await expect(panel.locator('.past185')).toContainText('직접 불러온 파일')
 await expect(panel.locator('.past185 .tile185')).toHaveCount(1)
 expect(calls).toHaveLength(prior)
 await panel.getByText('연결과 백업',{exact:true}).click()
 await panel.getByText('이 지갑 연결',{exact:true}).click()
 await expect(page.locator('.linked185')).toContainText('WAV185')
 await page.locator('.controls17 .fold181').first().locator('summary').click()
 await expect(page.locator('.fig181')).toContainText('소장 종류')
 await page.locator('.controls17 .fold181').first().locator('summary').click()
 await panel.getByText('소장 비교',{exact:true}).click()
 await panel.locator('input').fill('Peer')
 await panel.locator('form button').click()
 await expect(panel.locator('.comparison185 .tile185')).toHaveCount(2)
 await panel.getByText('위시 우선 자동 선택').click()
 await expect(panel.getByText('교환표 만들기 1 / 1')).toBeVisible()
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 await panel.getByText('교환표 만들기 1 / 1').click()
 await expect(page.locator('.trade-studio .linked185')).toContainText('WAV185')
 await expect(page.locator('.trade-picks button')).toHaveCount(1)
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('the-24th-room:platform:1')!).owned)).toEqual(manual)
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull()
 expect(calls.filter(q=>q.nickname)).toEqual([{nickname:'None'},{nickname:'WAV185'},{nickname:'Peer'}])
})
test('18.5 per-edition asking prices, periods, watchlist and empty history',async({page})=>{
 const headers={'access-control-allow-origin':'*'}
 const edition=JSON.parse(readFileSync('dist/data/archive.json','utf8')).objekts[0]
 await page.route('**/data/archive-os/current.json',r=>r.fulfill({json:{...JSON.parse(readFileSync('dist/data/archive-os/current.json','utf8')),pulseBase:'https://abcdefghijklmnopqrst.supabase.co'}}))
 await page.route(wallet184,r=>{
  const {slug,range}=r.request().postDataJSON()
  return r.fulfill({headers,json:{slug,range,at:'2026-12-31T04:00:00Z',current:{floorPrice:2,medianPrice:3.45,total:12,sellers:4},
   points:range==='7d'?[]:[{date:'2026-12-28',floorUsd:2,medianUsd:4,listingCount:10},{date:'2026-12-30',floorUsd:3,medianUsd:4,listingCount:12}]}})
 })
 await page.goto('/#/objekt/catalog')
 const finder=page.locator('.foldPrice185')
 await finder.locator('summary').click()
 await finder.locator('input[type=search]').fill(edition.id)
 await finder.locator('.choices185 button').first().click()
 await expect(finder.locator('.figures185')).toContainText('$3.45')
 await expect(finder.locator('.curve185')).toContainText('2026-12-30')
 await finder.locator('.quoteName185 button').click()
 await expect(finder.locator('.pills185 button')).toHaveCount(1)
 await finder.getByText('7일',{exact:true}).click()
 await expect(finder).toContainText('기록된 가격이 없어요')
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})
