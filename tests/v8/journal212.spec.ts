import {describe,expect,it} from 'vitest'
import type {MemberId, Video} from '../../src/data/model'
import {appendPlay212,observePlay212,parsePlays212,playLimit212} from '../../src/features/brief/journalPlay212'
import {index212,interest212,pickUnseen212,sixMonths212,visits212} from '../../src/features/brief/journalStats212'

const clip=(n:number,members:MemberId[],other:Partial<Video>={}):Video=>({
 id:'abcdefghij'+n,kind:'signal',title:'Film '+n,members,official:true,date:'2026-12-31',...other
})
const a=clip(1,['S20','S23'],{alternateIds:['abcdefghij0']}),b=clip(2,['S12']),c=clip(3,['S10'])
const jan=Date.parse('2026-12-31T15:00:00Z')

describe('21.2 device viewing journal',()=>{
 it('counts a ten second visible play only once, ignoring seeks, stalls and hidden gaps',()=>{
  let n=0
  const sample=observePlay212(()=>n++)
  sample(30,0);sample(125,200);sample(125,5200);sample(null,5400);sample(200,14000);sample(250,40000)
  for(let i=1;i<=9;i++)sample(250+i,40000+i*1000)
  expect(n).toBe(0)
  sample(260,50000);sample(0,51000)
  for(let i=1;i<=20;i++)sample(i,51000+i*1000)
  expect(n).toBe(1)
 })
 it('does not overwrite invalid history and bounds retained physical sessions',()=>{
  expect(()=>parsePlays212('{}')).toThrow()
  expect(()=>parsePlays212('[{"id":"invalid","at":1000}]')).toThrow()
  expect(()=>parsePlays212('[{"id":"abcdefghij0","at":-2}]')).toThrow()
  const rows=Array.from({length:playLimit212},(_,i)=>({id:a.id,at:i*60_000+1}))
  expect(appendPlay212(rows,a.id,rows.at(-1)!.at+500)).toBe(rows)
  const next=appendPlay212(rows,b.id,jan)
  expect(next.length).toBe(playLimit212)
  expect(next[0]).toBe(rows[1])
  expect(parsePlays212(JSON.stringify(next)).at(-1)).toEqual({id:b.id,at:jan})
 })
 it('keeps marked completions separate from plays and resolves KST rollover and alternate IDs',()=>{
  const index=index212([a,b,c])
  const rows=visits212(index,[{id:a.id,at:jan-1},{id:'abcdefghij0',at:jan},{id:a.id,at:jan+61000},{id:b.id,at:jan+130000}],
   {[a.id]:'2027-01-01',abcdefghij0:'2026-11-01'},{[c.id]:'2027-01-02'},[
    {event_id:'A',action:'favorite',occurred_at:'2026-12-31T15:00:00Z',member:'S23',duration_ms:0},
    {event_id:'B',action:'unfavorite',occurred_at:'2026-12-31T11:00:00Z',member:'S20',duration_ms:0}
   ],'2027-01-02')
  const result=interest212(rows.events,'play','2027-01')
  expect(result.total).toBe(3)
  expect(result.credits).toBe(5)
  expect(result.repeat.map(x=>[x.row.id,x.count])).toEqual([[a.id,2]])
  expect(result.ranked).toEqual([['S20',2],['S23',2],['S12',1]])
  expect(result.first.map(x=>x.id)).toEqual([b.id])
  expect(result.monthly.get('2026-12')?.get('S23')).toBe(1)
  expect(interest212(rows.events,'watched','2026-11').total).toBe(1)
  expect(interest212(rows.events,'watched','2027-01').total).toBe(0)
  expect(rows.all.filter(e=>e.kind.endsWith('favorite')).map(e=>e.day)).toEqual(['2027-01-01','2026-12-31'])
  expect(sixMonths212('2027-01')).toEqual(['2026-08','2026-09','2026-10','2026-11','2026-12','2027-01'])
 })
 it('selects only public, available, individually credited videos not already played or marked',()=>{
  const group=Array.from({length:24},(_,n)=>('S'+String(n+1).padStart(2,'0')) as MemberId)
  const list=[a,b,c,clip(4,['S23'],{unavailable:true}),clip(5,['S20'],{memberBasis:'title'}),
   clip(6,['S23'],{date:'2027-12-31'}),clip(7,group),clip(8,['S23'],{official:false}),clip(9,['S20','S23'])]
  const rows=visits212(index212(list),[{id:'abcdefghij0',at:jan}],{[b.id]:'2027-01-01'},{},[],'2027-01-02')
  const unseen=pickUnseen212(list,rows.events,['S23','S20','S12','S10'],'2027-01-02T10:00')
  expect(unseen.map(x=>x.video.id)).toEqual(['abcdefghij9',c.id])
 })
})
