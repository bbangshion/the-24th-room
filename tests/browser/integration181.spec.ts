import {test,expect,type Page} from '@playwright/test'
const head=77477004,at=1783190375600+head*200
const start=Date.parse('2026-12-31T02:00Z'),end=start+3600000
const hex=(n:number)=>'0x'+n.toString(16)
const word=(n:number)=>n.toString(16).padStart(64,'0')
const stamp=(at:number)=>new Date(at).toISOString()
const source='https://apollo.cafe/gravity/tripleS/264'
const q='https://base-rpc.publicnode.com/'
const poll={id:'cosmo-poll-305',start:stamp(start),end:stamp(end),title:'Test round',source,totalComo:null,choices:[{title:'B',chainId:'two',members:[],como:null},{title:'A',chainId:'one',members:[],como:null}]}
const row={id:'cosmo-264',title:'Test Gravity',number:134,category:'event',start:stamp(start),end:stamp(end),source,polls:[poll],targets:[],members:[]}
async function prepare(page:Page,done=false){
 const block=head+(done?3000:0),ms=at+(block-head)*200
 await page.clock.setFixedTime(ms+5000)
 await page.route('**/data/gravity.json*',r=>r.fulfill({json:{schema:1,items:[row]}}))
 await page.route('**/data/gravity-live.json*',r=>r.fulfill({json:{schema:1,items:[{start,end,at:ms-60000,id:305,como:100,votes:10,revealed:0,bars:[{n:7,c:73},{n:3,c:27}]}]}}))
 let fail=false
 await page.route(q,async r=>{
  if(fail)return r.abort()
  if(r.request().method()==='OPTIONS')return r.fulfill({headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'POST'}})
  const {method,params}=r.request().postDataJSON()
  const encode=(x:string)=>word(x.length)+Buffer.from(x).toString('hex').padEnd(64,'0')
  const calls:Record<string,string>={
   '0xf65f9a7d':word(10),'0xe25afda5':word(0),'0x28833187':[32,2,73,27].map(word).join(''),
   '0x7de14242':[32,2,64,128].map(word).join('')+encode('one')+encode('two'),
   '0x00fdd58e':word(27),'0x70a08231':word(91)}
  const result=method==='eth_getBlockByNumber'?{number:hex(block),timestamp:hex(Math.floor(ms/1000)),timestampMs:hex(ms)}:
   method==='eth_call'?'0x'+calls[params[0].data.slice(0,10)]:null
  await r.fulfill({headers:{'access-control-allow-origin':'*'},json:{jsonrpc:'2.0',id:1,result}})
 })
 return ()=>{fail=true}
}
test('18.1 live counts keep the last good reading on disconnect and hide unrevealed ranks',async({page})=>{
 const disconnect=await prepare(page)
 await page.goto('/#/archive/gravity')
 const panel=page.locator('.gravity181')
 await expect(panel.locator('.fresh181')).toContainText('Base')
 await expect(panel.locator('dd')).toHaveText(['100','10','10.0'])
 await expect(panel.locator('.rank181')).toHaveCount(0)
 await panel.getByRole('button',{name:'투표 건수'}).click()
 await expect(panel.locator('.tr181')).toContainText('27 COMO')
 disconnect();await panel.locator('.retry181').click()
 await expect(panel.locator('.fresh181')).toContainText('갱신 지연')
 await expect(panel.locator('dd').first()).toHaveText('100')
 await expect(page.locator('.gravity-card')).toHaveCount(1)
})
test('18.1 final counts use on-chain IDs, stable after opening details',async({page})=>{
 await prepare(page,true)
 await page.goto('/#/archive/gravity')
 const panel=page.locator('.gravity181')
 await expect(panel.locator('.rank181').first()).toContainText('A')
 await expect(panel.locator('.rank181').first()).toContainText('73.00%')
 await expect(panel.locator('.ranks181 small')).toContainText('46 COMO')
 await panel.locator('h3 a').click()
 await expect(page.getByRole('dialog').locator('.rank181')).toHaveCount(2)
 await expect(page.getByRole('dialog').locator('.tag181')).toContainText('개표 완료')
})
test('18.1 collection pivot and balance lookup do not edit the catalogue',async({page})=>{
 await prepare(page)
 await page.goto('/#/objekt/catalog')
 await page.locator('.objekt-card').first().waitFor()
 const panel=page.locator('.catalog17')
 await expect(panel.locator('.obIssue210')).toHaveAttribute('data-catalog','linked')
 await page.evaluate(()=>document.fonts.ready)
 const pane=panel.locator('.fold181')
 const progress=pane.filter({hasText:'멤버와 시즌, 클래스별 수집률'})
 await progress.locator('summary').click()
 await expect(progress).toHaveJSProperty('open',true)
 await expect(progress.locator('.rows181 button')).toHaveCount(24)
 await page.getByLabel('수집률 분류').selectOption('klass')
 await page.locator('.rows181 button').filter({hasText:'Special'}).first().click()
 await expect(page.locator('.objekt-card').first()).toContainText('Special')
 const balance=pane.filter({hasText:'Base 잔액과 보낸 기록'})
 await balance.locator('summary').click()
 await expect(balance).toHaveJSProperty('open',true)
 const input=page.getByLabel('공개 주소 또는 거래 해시')
 await input.fill('0x'+'1'.repeat(40))
 await page.getByRole('button',{name:'잔액 조회'}).click()
 await expect(balance.locator('dd')).toHaveText(['27','91'])
 await expect(page.locator('#owned-progress')).toHaveAttribute('value','0')
})
test('18.1 the annual link remains reachable without an extra title row',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('24th.opened.4','1'))
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/#/home')
 await page.locator('.doors24 button').first().click()
 await expect(page.locator('.todayCards')).toBeVisible()
 for(const width of [320,390,414,701,980,1440]){
  await page.setViewportSize({width,height:900})
  await page.evaluate(()=>document.fonts.ready)
  await expect.poll(()=>page.evaluate(()=>{
   const rect=(s:string)=>document.querySelector(s)!.getBoundingClientRect()
   const title=rect('.today24-title'),year=rect('.todayHead181 a'),cards=rect('.todayCards')
   return [Math.round(cards.top-title.bottom),year.bottom<=cards.top&&(year.left>=title.right-1||year.bottom<=title.top+1),year.right<=innerWidth+1]
  })).toEqual([Math.round(Math.min(28,Math.max(20,width*.02))),true,true])
 }
 await page.locator('.todayHead181 a').click()
 await expect(page.locator('.year18')).toBeVisible()
})

test('18.1 transfer evidence and private notes survive reload, no automatic inventory changes',async({page})=>{
 await prepare(page)
 const hash='0x'+'b'.repeat(64)
 await page.route('https://base-rpc.publicnode.com/',async r=>{
  if(r.request().method()!=='POST'||r.request().postDataJSON().method!=='eth_getTransactionReceipt')return r.fallback()
  const log={address:'0xfff1b07ea8439d571c35dd36e942c66e3f63f56c',blockNumber:hex(head),removed:false,logIndex:'0x1',transactionHash:hash,
   topics:['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef','0x'+word(1),'0x'+word(2),'0x'+word(182)]}
  await r.fulfill({headers:{'access-control-allow-origin':'*'},json:{id:1,jsonrpc:'2.0',result:{transactionHash:hash,status:'0x1',blockNumber:hex(head),logs:[log]}}})
 })
 await page.goto('/#/my/trade')
 await page.locator('.trade-studio .fold181 summary').click()
 await page.getByLabel('공개 주소 또는 거래 해시').fill(hash)
 await page.getByRole('button',{name:'전송 확인',exact:true}).click()
 await expect(page.locator('.mov181')).toContainText('#182')
 await page.getByRole('button',{name:'기록에 해시 첨부'}).click()
 await page.getByLabel('교환 메모').fill('MY NOTE')
 await page.getByRole('button',{name:'교환 기록 저장'}).click()
 await page.getByRole('button',{name:'완료로 표시'}).click()
 await page.reload()
 await page.locator('.trade-studio .fold181 summary').click()
 const item=page.locator('.draft181 article')
 await expect(item).toContainText('MY NOTE')
 await expect(item.getByRole('link')).toHaveAttribute('href','https://basescan.org/tx/'+hash)
 await expect(item.getByRole('button',{name:'완료 표시됨'})).toHaveAttribute('aria-pressed','true')
 await item.getByRole('button',{name:'기록 삭제'}).click()
 await item.getByRole('button',{name:'삭제 확인'}).click()
 await expect(item).toHaveCount(0)
 expect(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('the-24th-room:platform:1')||'{}').owned||{}))).toEqual([])
})

test('18.1 Special and Premier mint-day estimates are opt-in and retained',async({page})=>{
 const {readFileSync}=await import('node:fs')
 const cards=JSON.parse(readFileSync('dist/data/archive.json','utf8')).objekts
 const id=cards.find((o:{klass:string})=>o.klass==='Premier').id
 await page.addInitScript(id=>{if(!localStorage.getItem('the-24th-room:platform:1'))
  localStorage.setItem('the-24th-room:platform:1',JSON.stringify({version:1,owned:{[id]:'2026-11-30'}}))},id)
 await page.goto('/#/objekt/owned')
 await page.getByText('월별 COMO 예상 달력',{exact:true}).click()
 const field=page.getByLabel('민팅일 UTC')
 await field.selectOption('31')
 await expect(page.locator('.calendar181')).toContainText('+2 COMO')
 await page.reload()
 await page.getByText('월별 COMO 예상 달력',{exact:true}).click()
 await expect(page.locator('.calendar181')).toContainText('+2 COMO')
 await field.selectOption('0')
 await expect(page.locator('.calendar181 time')).toHaveCount(0)
})

test('22.1.1 cold catalogue keeps progress in place while linking the covers',async({page})=>{
 // Delay the main-thread archive path deterministically, without changing its data
 await page.addInitScript(()=>{Reflect.deleteProperty(window,'Worker')})
 let resume!:()=>void
 const gate=new Promise<void>(resolve=>{resume=resolve})
 await page.route('**/data/archive.json*',async route=>{await gate;await route.continue()})
 const issue=page.locator('.catalog17 .obIssue210')
 const pane=page.locator('.catalog17 .fold181').first()
 const y=()=>pane.locator('summary').evaluate(el=>el.getBoundingClientRect().top+window.scrollY)
 let top=0
 try{
  await page.goto('/?lang=ko#/objekt/catalog',{waitUntil:'domcontentloaded'})
  await expect(issue).toHaveAttribute('data-catalog','preview')
  await expect(issue.locator('.obLeaves210 button')).toHaveCount(4)
  await page.evaluate(()=>document.fonts.ready)
  top=await y()
  await pane.locator('summary').click()
  await expect(pane.locator('.rows181 button')).toHaveCount(24)
 }finally{resume()}
 await expect(issue).toHaveAttribute('data-catalog','linked')
 await expect(issue.locator('.obLeaves210 button').first()).toBeEnabled()
 await expect(pane).toHaveJSProperty('open',true)
 await expect(pane.locator('.rows181 button')).toHaveCount(24)
 expect(Math.abs((await y())-top)).toBeLessThanOrEqual(2)
 await expect(page.locator('#owned-progress')).toHaveAttribute('value','0')
})
