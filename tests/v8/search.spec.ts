import {readFileSync} from 'node:fs'
import {it,expect} from 'vitest'
import {makeSearchIndex,rankSearch,searchPage} from '../../src/features/command/rank'
import {facets} from '../../src/features/command/scenes'
import looks from '../../src/features/command/looks.json'
const read=(file:string)=>JSON.parse(readFileSync(file+'.json','utf8'))
const core=read('src/data/core')
const before=performance.now()
const index=makeSearchIndex({core,archive:read('public/data/archive'),videos:read('public/data/videos'),latest:read('public/data/latest'),gravity:read('public/data/gravity'),badges:read('public/data/badge-war')})
const elapsed=performance.now()-before
const find=(q:string)=>rankSearch(q,index,true)
it('uses separate artist, era, style and show-date facets across all three locales',()=>{
  expect(index.docs.length).toBeGreaterThan(25000)
  const found=new Set(index.docs.filter(d=>d.type==='photo').map(x=>x.id))
  expect(Object.keys(looks).every(id=>found.has(id))).toBe(true)
  for(const q of ['S21 Andless 2026-10-21 전후 직캠','채원 Andless 2026년 10월 21일 근처 직캠','S21 Andless fancam near 2026-10-21','S21 Andless 2026-10-21 前後 チッケム','김채원 엠카 직캠 2026-10-22']){
    expect(find(q)[0]?.id,JSON.stringify(facets(q,core.members))).toBe('xmU3jQzACEs')
  }
  for(const q of ['S08 ASSEMBLE24 데님 콘셉트','S8 ASSEMBLE24 denim concept','S08 ASSEMBLE24 デニム コンセプト']){
    expect(find(q)[0]?.id,JSON.stringify(facets(q,core.members))).toBe('portrait-88a67455f80af6e187b48ab7')
  }
  for(const q of ['S19 제니스 검정 재킷 사진 2026-11-01 전후','S19 zenith black jacket photo near 2026-11-01','S19 ゼニス 黒 ジャケット 写真 2026-11-01 前後']){
    expect(find(q)[0]?.id).toBe('sony-photo-263ece3e6ad3d174a7a7a0')
  }
  expect(find('S19 제니스 검정 재킷 사진 2026-11-03 ±2일')).toHaveLength(0)
  expect(find('채원이가 앤들리스 활동 때 엠카에 나온 직캠 2026년 10월 21일 전후 찾아줘')[0]?.id).toBe('xmU3jQzACEs')
  expect(find('S21 체크 프로필')[0]?.id).toBe('official-profile-s21')
  expect(find('S21 Andless 직캠 2026-10-21')).toHaveLength(0)
  expect(find('S21 직캠 2026-02-30 전후')).toHaveLength(0)
  expect(find('S25')).toEqual([])
  const pair=find('S20 S21')
  expect(pair.length).toBeGreaterThan(0)
  expect(pair.every(x=>x.members.includes('S20')&&x.members.includes('S21'))).toBe(true)
  expect(find('Black Soul Dress').length).toBeGreaterThan(0)
})
it('retains keyword mode, old semantic prompts, page bounds and lightweight palette payloads',()=>{
  expect(find('발라드 유닛 무대')[0].reasons).toEqual(expect.arrayContaining(['ballad','live']))
  expect(find('배지전쟁 활약 에피소드')[0].type).toBe('episode')
  expect(find('2024년 완전체 첫 활동')[0].reasons).toContain('first')
  expect(rankSearch('S20',index,false)[0].id).toBe('S20')
  expect(find('S21').every(x=>!x.preview)).toBe(true)
  const options={member:'all',kind:'photo',era:'all',year:'all',dimension:'all',record:'',page:1}
  const a=searchPage('',index,true,options),b=searchPage('',index,true,{...options,page:2})
  expect(a.results.length).toEqual(20)
  expect(a.results[0].preview?.kind).toBe('photo')
  expect(b.results.some(row=>a.results.some(first=>first.id===row.id))).toBe(false)
})
it('measures the warm catalogue path',()=>{
  const queries=['S21 Andless 2026-10-21 전후 직캠','S08 ASSEMBLE24 데님 콘셉트','S04','S01 S21','S20 profile','2024년 완전체 첫 활동','S11 fancam','발라드 유닛 무대','배지전쟁 활약 에피소드','S8']
  const times=Array.from({length:100},(_,i)=>{
    const start=performance.now(); find(queries[i%queries.length]);return performance.now()-start
  }).sort((a,b)=>a-b)
  console.log('Index size',index.docs.length,'cold node read + index ms',elapsed.toFixed(2),'warm query median / p95 ms',times[49].toFixed(2),times[94].toFixed(2))
  expect(times.length).toEqual(100)
})

