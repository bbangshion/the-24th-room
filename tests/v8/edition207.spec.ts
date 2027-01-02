import {expect,it} from 'vitest'
import core from '../../src/data/core.json'
import type {Member,Activity} from '../../src/data/model'
import {covers207,events207,slot207} from '../../src/features/home/edition207'
import {turn} from '../../src/features/home/dailyPick'
const roster=core.members as Member[]
const covers=(date:string)=>covers207(date,roster)
it('keeps every birthday and debut even when there are two on the same day',()=>{
 for(const m of roster){
  for(const [date,key] of [[m.birth,'birthday'],[m.reveal,'intro']] as const)
   expect(covers('2027'+date.slice(4)).some(c=>c.member===m&&c.type===key)).toBe(true)
 }
 expect(covers('2027-01-02').map(c=>[c.member.id,c.years])).toEqual([['S11',4]])
 expect(covers('2027-01-08').map(c=>c.member.id)).toEqual(['S10','S12','S17'])
 expect(covers('2027-04-03').map(c=>c.member.id)).toEqual(['S20','S23','S06'])
 for(let i=0;i<365;i++){
  const day=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10)
  const shown=covers(day).map(c=>c.member.id)
  expect(shown).toContain(turn(day).member)
  expect(shown).toEqual([...new Set(shown)])
 }
})
it('changes at 06:00 and 18:00 Korean time, omits withdrawn events',()=>{
 expect(['05:59','06:00','17:59','18:00','23:59','00:00'].map(t=>slot207('2027-01-11T'+t))).toEqual(['night','day','day','night','night','night'])
 const date='2027-01-11'
 const e:Activity={id:'concert',title:'concert',type:'tour',status:'announced',date,members:[],source:''}
 const release:Activity={...e,id:'release',type:'release',countdown:true}
 expect(events207(date,[e,e,{...e,status:'cancelled'},release,release,{...e,id:'later',status:'postponed'}])).toEqual([release])
})
