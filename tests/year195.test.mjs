import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {year195} from '../scripts/year195.mjs'

test('19.5 annual catalogue is linked, bounded and preserves eligible 2026 videos',()=>{
 const {index,months}=year195(),rows=months.flat()
 assert.equal(index.names.length,24)
 assert.equal(months.length,12)
 assert.equal(rows[0].d,'2026-01-01')
 assert.equal(rows.at(-1).d,'2026-12-31')
 months.forEach((list,i)=>{
  assert.ok(list.length>0)
  assert.equal(Object.values(index.stats[i]).reduce((a,n)=>a+n,0),list.length)
  for(const r of list){
   assert.equal(r.d.slice(0,7),'2026-'+String(i+1).padStart(2,'0'))
   assert.ok(r.t.trim())
   for(const link of [r.u,...(r.a||[]).map(pair=>pair[1])])assert.equal(new URL(link).protocol,'https:')
   assert.ok(!r.m||r.m.every(n=>Number.isInteger(n)&&n>=1&&n<=24))
  }
 })
 const types=new Set(['cam','video','base','mv','fanclip','live','signal','badge','short'])
 const clips=rows.filter(x=>types.has(x.k)).map(x=>x.u.split('v=')[1])
 const ids=new Set(clips)
 assert.equal(ids.size,clips.length)
 const mbc=rows.filter(r=>r.k==='broadcast'&&r.t.includes('가요대제전')&&r.d==='2026-12-31')
 assert.equal(mbc.length,1)
 const attached=mbc[0].a.filter(([label])=>label==='무대 영상 1/1').map(([,url])=>new URL(url).searchParams.get('v'))
 assert.deepEqual(attached,['0kLCfPDQlfY'])
 const covered=new Set([...clips,...attached])
 assert.equal(covered.size,clips.length+attached.length)
 const source=JSON.parse(readFileSync('public/data/videos.json','utf8')).items
 for(const v of source)if(v.date?.startsWith('2026-')&&!v.unavailable){
  assert.ok([v.id,...(v.alternateIds||[])].some(id=>covered.has(id)),v.id)
 }
 const shows=rows.filter(r=>r.k==='tour')
 assert.equal(shows.length,16)
 assert.equal(shows.filter(r=>r.d==='2026-10-31').length,2)
 assert.equal(shows.filter(r=>/취소|첫 무대/.test(r.t)).length,0)
 assert.ok(rows.find(r=>r.k==='stage'&&r.d==='2026-07-18').a.some(([,u])=>u.endsWith('L9BR_We8anw')))
 assert.equal(rows.filter(r=>r.k==='date'&&r.t.endsWith(' 생일')).length,24)
})
