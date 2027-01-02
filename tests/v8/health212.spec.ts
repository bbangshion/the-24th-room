import {describe,it,expect} from 'vitest'
import {audit212,editions212,reading212,oldest212,active212,gravity212,mergeGravity212} from '../../src/features/brief/healthChecks212'
import type {GravityRecord} from '../../src/data/competitions'
import type {Release,Video} from '../../src/data/model'
import {releases} from '../../src/data/catalog'

describe('21.2 archive checks',()=>{
 const now=Date.parse('2027-01-01T12:30Z')
 it('distinguishes receipt, age and retained data',()=>{
  const stale=new Date(now-120000).toISOString(),future=new Date(now+5000).toISOString()
  expect(reading212(stale,now,'mv','live')).toBe('delayed')
  expect(reading212(stale,now,'mv','fallback')).toBe('fallback')
  expect(reading212(stale,now,'mv','retained')).toBe('retained')
  expect(reading212(future,now,'mv','live')).toBe('unknown')
  expect(reading212(stale,now,'schedule','live')).toBe('recent')
  expect(oldest212([future,stale,new Date(now).toISOString(),undefined],now)).toBe(stale)
 })
 it('recognizes a wrong portrait and repeated IDs without flagging a duo',()=>{
  const row={id:'a',title:'x',members:['S23']}
  const check=audit212([row,{...row,id:'b',members:['S12','S10']},{...row,id:'c',members:['S00']},
   {...row,id:'d',members:['S01','S01']},{...row,members:['S20'],unavailable:true}],new Map([['a','S23']]))
  expect(check.duplicates.length).toBe(1)
  expect(check.invalid.map(r=>r.id)).toEqual(['c','d','a'])
  expect(check.unavailable.length).toBe(1)
 })
 it('keeps Korean and Japanese singles separate and detects a switched track',()=>{
  const kr='6q8UMVXhXsE',jp='QYJROwbyeHQ'
  const videos=[kr,jp].map(id=>({id,title:'Baby Flower',kind:'official',official:true,members:[]})) as Video[]
  const get=(id:string,albums:Release[],films=videos)=>editions212(films,albums).find(v=>v.id===id)!
  expect(get(kr,releases).issue).toBeUndefined()
  expect(get(jp,releases).issue).toBeUndefined()
  expect(get(kr,releases).reference.cover).not.toBe(get(jp,releases).reference.cover)
  const switched=releases.map(a=>({...a,tracks:a.tracks.map(t=>({...t,video:t.video===kr?jp:t.video===jp?kr:t.video}))}))
  expect(get(jp,switched).issue).toBe('catalogue')
  expect(get(kr,releases,[...videos,videos[0]]).issue).toBe('duplicate')
  expect(get(jp,releases,[videos[0]])?.issue).toBe('unavailable')
 })
 it('accepts only an active dated poll, retaining prior verified observations on rollback',()=>{
  const k={id:268,start:now-60000,end:now+60000}
  const row:GravityRecord={id:'poll',number:1,category:'event',title:'Poll',start:new Date(k.start).toISOString(),members:[],targets:[],source:'fixture',polls:[{id:'cosmo-poll-268',title:'Round',source:'fixture',totalComo:null,start:new Date(k.start).toISOString(),end:new Date(k.end).toISOString(),choices:[]}]}
  expect(active212([row],now)).toEqual([k])
  expect(active212([row],k.end)).toEqual([])
  const s={...k,at:now,votes:2,como:5,revealed:0,bars:[{n:2,c:5}]}
  const read=(items:unknown[])=>gravity212({schema:1,items},[k],now)
  expect(read([s])).toEqual([s])
  expect(read([s,s])).toEqual([])
  expect(read([{...s,at:now+1},{...s,id:269},{...s,como:7}])).toEqual([])
  expect(mergeGravity212([{...s,at:now-1}],[s],[k],now)).toEqual({items:[s],retained:true})
 })
})
