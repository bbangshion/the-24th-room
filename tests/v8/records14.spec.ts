import {readFileSync} from 'node:fs'
import {it,expect} from 'vitest'
import {makeSearchIndex,rankSearch,searchPage} from '../../src/features/command/rank'
import type {Member,Video} from '../../src/data/model'

const read=(k:string)=>JSON.parse(readFileSync(k+'.json','utf8'))
const core=read('src/data/core')
const videos=read('public/data/videos')
const index=makeSearchIndex({core,archive:read('public/data/archive'),videos,latest:read('public/data/latest'),gravity:read('public/data/gravity'),badges:read('public/data/badge-war')})
const rank=(q:string)=>rankSearch(q,index,true).slice(0,5)
it('finds each of 24 profiles in all three display languages',()=>{
 for(const member of core.members as Member[]){
  for(const name of [member.ko,member.en,member.ja]){
   expect(rank(name).some(x=>x.type==='member'&&x.id===member.id),name).toBe(true)
  }
 }
})
it('two-tag search excludes 24-member records, extra people and unrelated subjects',()=>{
 const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10)
 const candidates=(videos.items as Video[]).filter(v=>!v.unavailable&&v.members.length===2&&(!v.date||v.date<=today))
 for(const [a,b] of [[20,21],[12,19]]){
  const left=core.members[a-1],right=core.members[b-1]
  const expected=candidates.filter(v=>v.members.includes(left.id)&&v.members.includes(right.id))
  for(const q of [left.ko.slice(-2)+' '+right.ko.slice(-2)+' 두 명만 태그',left.en+' '+right.en+' two tags only',left.ja+' '+right.ja+' 2人タグのみ']){
   const {results,total}=searchPage(q,index,true)
   expect(total,q).toEqual(expected.length)
   expect(results.length,q).toBeGreaterThan(0)
   expect(results.every(row=>row.type==='video'&&expected.some(v=>v.id===row.id)),q).toBe(true)
  }
 }
})
it('preserves exact card, broadcast, concept and outfit lookups across languages',()=>{
 const cases:[string,string[]][]=[
  ['divine02-chaewon-315z',['S21 Divine02 315Z','ChaeWon Divine02 315Z','チェウォン Divine02 315Z']],
  ['xmU3jQzACEs',['채원 Andless 직캠 2026-10-21 전후','S21 Andless fancam near 2026-10-21','S21 Andless 2026-10-21 前後 チッケム']],
  ['portrait-88a67455f80af6e187b48ab7',['S08 ASSEMBLE24 데님 콘셉트','S8 ASSEMBLE24 denim concept','S08 ASSEMBLE24 デニム コンセプト']],
  ['sony-photo-263ece3e6ad3d174a7a7a0',['S19 제니스 검정 재킷 사진 2026-11-01 전후','S19 zenith black jacket photo near 2026-11-01','S19 ゼニス 黒 ジャケット 写真 2026-11-01 前後']]
 ]
 for(const [id,names] of cases)for(const q of names)
  expect(rank(q).some(row=>row.id===id),q).toBe(true)
})
