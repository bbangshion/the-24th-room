import {it,expect} from 'vitest'
import {velocity,marketSnapshot,HOUR,WEEK} from '../../src/features/market/rolling'
import {apply} from '../../supabase/functions/objekt-sync/index'

const through=Math.floor(Date.now()/60000)*60000
const point=(minted:number,spun:number,sent:number)=>{
  const n={minted,spun,sent}
  return {n,m:{S20:n},s:{Divine02:n}}
}
const points={
  [through-WEEK]:point(0,0,0), [through-24*HOUR]:point(120,40,52),
  [through-HOUR]:point(120,55,55),[through]:point(122,66,72),
}
const alert={ms:through-1,metric:'spun',units:5,tx:'0x'+'f'.repeat(64),edition:'divine02-s20-101z'}
const sample={schema:8,through,since:through-WEEK,points,alerts:[alert]}
it('computes 1h, 24h and 7d movement from completed prefixes without counting transfers as new supply',()=>{
  const out=marketSnapshot(sample)
  if(out.type!=='overview')throw Error()
  expect(out.periods.map(x=>x.totals.net)).toEqual([-9,-24,56])
  expect(out.periods.map(x=>x.members[0].net)).toEqual([-9,-24,56])
  expect(out.periods.map(x=>x.seasons[0].net)).toEqual([-9,-24,56])
  expect(out.periods[0].perHour).toBe(30)
  expect(out.periods.every(x=>x.complete)).toBe(true)
  expect(out.alerts).toHaveLength(1)
})
it('labels warmup windows with true coverage, including negative net and multiple members',()=>{
  const out=marketSnapshot({...sample,since:through-HOUR})
  if(out.type!=='overview')throw Error()
  expect(out.periods.map(x=>x.complete)).toEqual([true,false,false])
  expect(out.periods[2].observedMs).toBe(HOUR)
  const b=point(1,3,0),c=point(1,0,0)
  const counts=velocity(point(0,0,0),{...b,m:{S19:c.n,S21:b.n,S20:b.n}},1,HOUR/2)
  expect(counts.members.map(x=>x.id)).toEqual(['S19','S20','S21'])
  expect(counts.totals.net).toBe(-2)
  expect(counts.perHour).toBe(8)
})
it('rejects nonmonotone counters, coverage gaps, forged links, duplicates and low-volume alerts',()=>{
  for(const value of [[],null,{points:{}},{through:through+120000},{since:through},
    {points:{...points,[through-HOUR]:point(124,55,55)}},{alerts:[{...alert,tx:'javascript:bad'}]},
    {alerts:[alert,alert]},{alerts:[{...alert,units:4}]},{alerts:[{...alert,metric:'sent',units:9}]}])
    expect(()=>marketSnapshot(value===null?value:{...sample,...value,...(Array.isArray(value)?{schema:0}:{})})).toThrow()
})
it('zero fills sparse covered hours only and validates edition scores',()=>{
  const item={...sample,edition:alert.edition,bins:[[0,1,0,2],[167,9,2,8]]}
  const out=marketSnapshot(item,item.edition)
  if(out.type!=='edition')throw Error()
  expect(out.bins.length).toBe(168)
  expect(out.bins[1].minted).toBe(0)
  expect(out.liquidity).toBe(50)
  expect(out.scarcity).toBe(50)
  expect(()=>marketSnapshot(item,'unknown')).toThrow()
  expect(()=>marketSnapshot({...item,bins:[[168,1,1,1]]},item.edition)).toThrow()
  expect(()=>marketSnapshot({...item,bins:[...item.bins,item.bins[0]]},item.edition)).toThrow()
})
it('limits a pass to 900 logs, carries over a block cursor and keeps full counts beyond the 32-card UI cap',()=>{
  const first=Math.floor((through-6*HOUR)/300000)*300000
  const doc:Parameters<typeof apply>[0]={first,at:first,cursor:0,anchor:null,totals:{n:point(0,0,0).n,m:{},s:{}},last:[]}
  const logs=Array.from({length:917},(_,i)=>({ms:first+65000,id:'x-'+i,index:i,metric:'sent' as const,tx:alert.tx,anchor:String(i),token:'1'}))
  const card=new Map([['1',{editionId:alert.edition,label:'101Z',members:['S20'],season:'Divine02'}]])
  const one=apply(doc,logs,first+120000,card,true)
  expect(doc.cursor).toBe(900)
  expect(one.delta.trades[0].units).toBe(900)
  const two=apply(doc,logs,first+120000,card,false)
  expect(two.delta.trades[0].units).toBe(17)
  expect(two.delta.prefixes.at(-1)?.value.n.sent).toBe(917)
  expect(doc.minute?.complete?.events.length).toBe(32)
  expect(doc.cursor).toBe(0)
})
