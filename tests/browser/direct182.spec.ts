import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const rpc='https://base-rpc.publicnode.com/'
const at=(block:number)=>1783190375600+block*200
const hex=(i:number)=>'0x'+i.toString(16)
const word=(i:number)=>i.toString(16).padStart(64,'0')
const block=77487308,ms=at(block),t=ms-4200000
const token='0x'+'1'.repeat(40)
const store='the-24th-room:platform:1'
test('18.2 direct-only totals survive missing legacy feeds and compare complete windows',async({page})=>{
 await page.clock.setFixedTime(ms+10000)
 const row=(id:number,start:number,amount:number)=>({id,created:block-990000,start,end:start+7200000,title:'Independent '+id,
   reading:{id,start,end:start+7200000,at:ms,block,votes:3,como:amount+12,revealed:0,complete:false,
   bars:[{n:1,c:10},{n:1,c:amount},{n:1,c:2},{n:0,c:0}]}})
 await page.route('**/data/gravity.json*',r=>r.abort())
 await page.route('**/data/gravity-live.json*',r=>r.abort())
 await page.route('**/data/gravity-base.json*',r=>r.fulfill({json:{schema:1,items:[row(1902,t,15),row(1901,t-86400000,9)]}}))
 await page.route(rpc,r=>r.abort())
 await page.goto('/#/archive/gravity')
 const p=page.locator('.gravity181')
 await expect(p.locator('h3')).toContainText('Independent 1902')
 await expect(p.locator('dd').first()).toHaveText('27')
 await expect(p.locator('.rank181')).toHaveCount(0)
 await expect(p.locator('a[href*="apollo.cafe"]')).toHaveCount(0)
 await p.locator('.compare182 summary').click()
 await expect(p.locator('.compare182')).toContainText('+6 COMO')
 await expect(p.locator('.legend182')).toContainText('25 COMO')
 await expect(p.locator('.legend182')).toContainText('19 COMO')
 await p.getByLabel('집계 회차').selectOption('1901')
 await expect(p.locator('dd').first()).toHaveText('21')
 await expect(p.locator('.fresh181')).toContainText('갱신 지연')
})
test('18.2 wallet delta check, token lookup and failed older page leave the previous page intact',async({page})=>{
 await page.clock.setFixedTime(ms+10000)
 const hashes=['0x'+'a'.repeat(64),'0x'+'b'.repeat(64)]
 const tx={address:'0xfff1b07ea8439d571c35dd36e942c66e3f63f56c',blockNumber:hex(block-1),logIndex:'0x0',removed:false,
   blockHash:hashes[0],transactionHash:hashes[1],data:'0x',topics:['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
    '0x'+word(0),'0x'+'0'.repeat(24)+token.slice(2),'0x'+word(9182)]}
 const requests:string[]=[]
 await page.route(rpc,async r=>{
  if(r.request().method()!=='POST')return r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-headers':'content-type'}})
  const {method,params}=r.request().postDataJSON()
  requests.push(method)
  const d=params[0]?.data||''
  const result=method==='eth_getBlockByNumber'?{number:hex(block),timestamp:hex(Math.floor(ms/1000))}:
   method==='eth_call'?d.startsWith('0x6352211e')?tx.topics[2]:'0x'+word(d.startsWith('0x00')?42:params[1]===hex(block)?8:7):
   params[0].topics[1]===null?[tx]:[]
  await r.fulfill({headers:{'access-control-allow-origin':'*'},json:{id:1,jsonrpc:'2.0',result}})
 })
 await page.goto('/#/objekt/catalog')
 await page.locator('.catalog17 .fold181').nth(1).locator('summary').click()
 await page.getByLabel('공개 주소 또는 거래 해시').fill(token)
 await page.getByRole('button',{name:'잔액 조회'}).click()
 const p=page.locator('.wallet182')
 await p.getByRole('button',{name:'최근 2시간 조회'}).click()
 await expect(p.locator('.flow182')).toContainText('이전 7 이후 8')
 await p.getByRole('button',{name:'#9182'}).click()
 await p.getByRole('button',{name:'보유 확인'}).click()
 await expect(p).toContainText('이 주소에서 보유 중')
 await p.getByRole('button',{name:'이전 2시간 추가'}).click()
 await expect(p).toContainText('검증하지 못했어요')
 await expect(p.locator('ol li')).toHaveCount(1)
 await expect(p.locator('.flow182')).toContainText('이전 7 이후 8')
 expect(requests.every(x=>['eth_getBlockByNumber','eth_call','eth_getLogs'].includes(x))).toBe(true)
 expect(await page.evaluate(v=>JSON.stringify([localStorage,sessionStorage]).includes(v),token)).toBe(false)
})
test('18.2 set goal persists, uses spare copies and never edits inventory or wish list',async({page})=>{
 const cards=JSON.parse(readFileSync('dist/data/archive.json','utf8')).objekts
 const sets=new Map<string,string[]>()
 for(const c of cards){
  const k=JSON.stringify([c.season,c.klass,c.serial])
  if(!sets.has(k))sets.set(k,[])
  sets.get(k)!.push(c.id)
 }
 const [a,b]=[...sets.values()].find(x=>x.length===2)!
 const seed={version:1,owned:{[a]:'2026-12-30'},copies:{[a]:2},wish:{}}
 await page.addInitScript(({k,s})=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(s))},{k:store,s:seed})
 await page.goto('/#/objekt/catalog')
 await page.locator('summary').filter({hasText:'세트 완성 도우미'}).click()
 const p=page.locator('.plan182')
 await p.getByRole('button',{name:/한 장 남음/}).click()
 await expect(p.locator('.pool182 input')).toHaveCount(2)
 await p.getByRole('button',{name:'이 기기에 목표 고정'}).click()
 await page.reload()
 await page.locator('summary').filter({hasText:'세트 완성 도우미'}).click()
 await expect(p.getByRole('button',{name:'목표 고정 해제'})).toBeVisible()
 await p.locator('.pool182 input').first().check()
 await p.locator('.pool182 input').last().check()
 await p.getByRole('button',{name:/교환표 만들기/}).click()
 await expect(page.locator('.trade-studio')).toBeVisible()
 const [draft,wav]=await page.evaluate(k=>[JSON.parse(sessionStorage.getItem('wav.catalog.selection.14')||'{}'),JSON.parse(localStorage.getItem(k)||'{}')],store)
 expect(draft).toEqual({owned:[a],wish:[b]})
 expect(wav.owned).toEqual(seed.owned)
 expect(wav.copies).toEqual(seed.copies)
 expect(wav.wish).toEqual({})
})
