import {describe,it,expect} from 'vitest'
import {baseTable182,comparison182,creation182} from '../../src/features/gravity/direct182'
import {word181,time181,hex181,objektAddress} from '../../src/features/live/base181'
import {page182,join182,known182,token182} from '../../src/features/trade/wallet182'
import {group182,picks182,draft182} from '../../src/features/objekt/plan182'
import type {Objekt} from '../../src/data/model'
import {readFileSync} from 'node:fs'
const block=77487308,at=time181(block),created=block-86000,id=500
const start=Math.floor(at/1000)*1000-4200000,end=start+5400000
const w={id,start,end,created,title:'2026 tripleS'}
const s={id,start,end,block,at,votes:6,como:19,revealed:0,complete:false,bars:[{c:4,n:2},{c:8,n:2},{c:7,n:2}]}
const table=(over:Record<string,unknown>={})=>baseTable182({schema:1,items:[{...w,reading:{...s,...over}}]},at+1000)
const label=(v:string)=>word181(v.length)+Buffer.from(v).toString('hex').padEnd(64,'0')
const names=[2,64,128].map(word181).join('')+label('a')+label('b')
const ballot=(i:number,offset=320)=>'0xaabb9612e586'+[1,i,256,offset,start/1000,end/1000,1,1].map(word181).join('')+label(w.title)+names
describe('Independent Gravity',()=>{
 it('joins a public creation to the matching contract candidates',()=>{
  expect(creation182(ballot(id),id,created,word181(32)+names)).toEqual(w)
  for(const input of [ballot(id+1),ballot(id,900),ballot(id).slice(0,-4),'0xdeadbeef']){
   expect(creation182(input,id,created,word181(32)+names)).toBeUndefined()
  }
  expect(creation182(ballot(id),id,created,word181(32)+names.replace('61','64'))).toBeUndefined()
 })
 it('rejects future, stale-format, duplicate and nonconserving data',()=>{
  expect(table()).toHaveLength(1)
  expect(table({at:at+60000})).toHaveLength(0)
  expect(table({como:20})).toHaveLength(0)
  expect(table({votes:5})).toHaveLength(0)
  expect(table({bars:[{c:19,n:6}]})).toHaveLength(0)
  expect(baseTable182({schema:1,items:[w,w]},at)).toHaveLength(1)
 })
 it('never reveals names before close or uses inconsistent results',()=>{
  expect(table({results:[{name:'A',amount:19}]})).toHaveLength(0)
  expect(table({complete:true,revealed:6,results:[{name:'A',amount:19}]})).toHaveLength(0)
  const closed=(a:number,name='B')=>baseTable182({schema:1,items:[{...w,reading:{...s,at:at+1800000,block:block+9000,
   complete:true,revealed:6,results:[{name:'A',amount:9},{name,amount:a}]}}]},at+1800000)
  expect(closed(9)).toHaveLength(0)
  expect(closed(10,'a')).toHaveLength(0)
  expect(closed(10)).toHaveLength(1)
 })
 it('uses only full common intervals and never divides by zero',()=>{
  const other={...s,id:490,bars:[{c:3,n:1},{c:10,n:7},{c:500,n:15}]}
  expect(comparison182(s,other)).toEqual({length:2,a:{como:12,votes:4,peak:1,values:[4,12]},b:{como:13,votes:8,peak:1,values:[3,13]}})
  expect(comparison182(s,{...other,at:start+1799999})).toBeUndefined()
  expect(comparison182(s,{...other,at:start+1800000})?.length).toBe(1)
  expect(comparison182(s,s)).toBeUndefined()
 })
 it('the new source reads public Base events and does not call a fan site or customer account',()=>{
  const code=readFileSync('scripts/base182.mjs','utf8')
  expect(code).toContain('eth_getLogs')
  expect(code).not.toMatch(/apollo\.cafe|objekt\.top|process\.env\.(?!GITHUB_OUTPUT)|eth_send|wallet_connect|personal_sign/i)
 })
})
const owner='0x'+'1'.repeat(40),other='0x'+'2'.repeat(40),zero='0x'+'0'.repeat(40)
const pad=(v:string)=>'0x'+v.slice(2).padStart(64,'0')
const evt=(f:string,t:string,n:number,i:number,b=block)=>({address:objektAddress,removed:false,blockNumber:hex181(b),logIndex:hex181(i),
 transactionHash:'0x'+'a'.repeat(64),blockHash:'0x'+'b'.repeat(64),data:'0x',
 topics:['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',pad(f),pad(t),'0x'+word181(n)]})
describe('Wallet history',()=>{
 const a=evt(zero,owner,1,0),b=evt(owner,other,1,1),c=evt(other,owner,1,2)
 it('orders receipts and keeps only last incoming tokens',()=>{
  const ss=page182(owner,block-10,block,4,5,[[c,a],[b]])
  expect(ss.events.map(x=>x.kind)).toEqual(['in','out','mint'])
  expect([...known182(ss)]).toEqual(['1'])
 })
 it('excludes self transfers and avoids inventing ownership for tokens outside the interval',()=>{
  const same=evt(owner,owner,1,1)
  const d=page182(owner,block-10,block,40,40,[[same],[same]])
  expect(d.events).toHaveLength(0)
  expect(known182(d).size).toBe(0)
  expect(token182('1')).toBe(true)
  expect(token182('0001')).toBe(false)
  expect(token182('1.1')).toBe(false)
 })
 it('fails closed on duplicates, gaps, wrong events or an unmatched balance',()=>{
  for(const rows of [[[a,a],[]],[[{...a,removed:true}],[]],[[b],[]],[[{...a,address:owner}],[]],[[],[]],[[a,c],[]]]){
   expect(()=>page182(owner,block-10,block,2,3,rows)).toThrow()
  }
 })
 it('joins only adjacent windows of one owner with matching opening balance',()=>{
  const x=page182(owner,block,block,1,0,[[],[b]])
  const y=page182(owner,block-34,block-1,0,1,[[evt(other,owner,1,0,block-1)],[]])
  expect(join182(x,y).events).toHaveLength(2)
  expect(known182(join182(x,y)).size).toBe(0)
  for(const d of [{...y,last:block-2},{...y,after:2},{...y,owner:other}])expect(()=>join182(x,d)).toThrow()
 })
})
describe('Solo and number sets',()=>{
 const cards=['S01','S02','S03','S01','S02'].map((m,i)=>({id:'card'+i,season:'A',members:[m],klass:'Special',serial:i<3?'301Z':'302Z'} as Objekt))
 const stock={owned:{card0:'2026-12-31',card1:'2026-12-31'},copies:{card1:3},wish:{card2:'2026-12-30'}}
 it('a member filter does not shrink a number set or count duplicates as unique',()=>{
  const line=group182(cards,stock,'line','S01','A')[0]
  expect(line.cards).toHaveLength(3)
  expect(line.copies).toBe(4)
  expect(line.missing).toEqual([cards[2]])
  expect(line.wishes).toBe(1)
  expect(group182(cards,stock,'solo','S01','')[0].cards).toEqual([cards[0],cards[3]])
 })
 it('trades list only spares and missing editions and do not alter quantities',()=>{
  const line=group182(cards,stock,'line','','')[0]
  expect(picks182(line,cards,stock).extras.map(c=>c.id)).toEqual(['card1'])
  expect(draft182(['card2'],['card1'],line,cards,stock)).toEqual({wish:['card2'],owned:['card1']})
  expect(()=>draft182(['card2'],['card0'],line,cards,stock)).toThrow()
  expect(()=>draft182(['card1'],[],line,cards,stock)).toThrow()
  expect(stock.copies.card1).toBe(3)
 })
})
