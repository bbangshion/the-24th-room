import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {year195} from '../scripts/year195.mjs'

const read=file=>JSON.parse(readFileSync(file,'utf8'))
const {months}=year195()
const rows=months.flat()
const eligible=new Set('signal live badge cam video fanclip short base mv'.split(' '))
const clips=rows.filter(r=>eligible.has(r.k))
const ids=new Set(clips.map(r=>new URL(r.u).searchParams.get('v')))
const review=read('scripts/review1951.json')
const key=u=>u.match(/instagram\.com\/(?:reels?|p)\/([\w-]+)/)?.[1]||u
test('19.5.1 checks both recording and publication dates',()=>{
 assert.equal(new Set(rows.map(r=>r.d)).size,365)
 assert.equal(clips.length,ids.size)
 assert.equal(ids.has(null),false)
 const stageId='0kLCfPDQlfY'
 const linked=rows.flatMap(r=>(r.a||[]).filter(([,u])=>u==='https://www.youtube.com/watch?v='+stageId)
  .map(([label])=>[r.k,r.d,label]))
 assert.deepEqual(linked,[['broadcast','2026-12-31','무대 영상 1/1']])
 const covered=new Set([...ids,stageId])
 for(const row of read('public/data/videos.json').items){
  if(row.unavailable||review.limited.includes(row.id))continue
  const published=Date.parse(row.published)
  const inYear=Number.isFinite(published)&&new Date(published+9*3600000).getUTCFullYear()===2026
  if(!inYear&&!review.dates[row.id]&&!row.date?.startsWith('2026-'))continue
  assert.ok([row.id,...(row.alternateIds||[])].some(i=>covered.has(i)),row.id)
 }
 assert.ok(ids.has('NlpDDSxalmE'))
 assert.ok(!ids.has('0kLCfPDQlfY'))
 assert.ok(rows.find(r=>r.k==='release'&&r.t==='Memoria'&&r.m.includes(9)))
 assert.ok(rows.find(r=>r.k==='release'&&r.t==='Like You'&&r.m.includes(10)))
 assert.ok(rows.some(r=>r.d==='2026-01-17'&&r.k==='fan'&&r.t.includes('상하이')))
})
test('19.5.1 archived Instagram and journal links appear exactly once',()=>{
 const social=rows.filter(r=>r.k==='social'||r.k==='photo')
 const all=new Set(social.map(r=>key(r.u)))
 const ig=social.filter(r=>r.u.includes('instagram.com/'))
 assert.equal(ig.length,new Set(ig.map(r=>key(r.u))).size)
 const dir='public/data/instagram-history/'
 for(const file of readdirSync(dir).filter(f=>/^2026-\d\d\.json$/.test(f))){
  for(const x of read(dir+file).items)if(x.day?.startsWith('2026-'))assert.ok(all.has(key(x.permalink)),x.id)
 }
 for(const x of read('content/official-blog.json').posts){
  if(x.published?.startsWith('2026-'))assert.equal(social.filter(r=>r.u.endsWith('/posts/'+x.slug)).length,1)
 }
 for(const x of review.events.filter(e=>e.k==='social'))assert.ok(all.has(key(x.u)))
})

test('19.5.3 year-end broadcast stays linked once after a date change',()=>{
 const id='0kLCfPDQlfY', stage={id,title:'MBC',kind:'stage',channel:'MBCkpop'}
 const other={...stage,id:'stageTest01',date:'2026-12-31',title:'Other performance'}
 const before=year195([{...stage,date:'2027-01-01',dateBasis:'published'},other])
 const after=year195([{...stage,date:'2026-12-31',dateBasis:'title'},other])
 assert.deepEqual(after.months[11],before.months[11])
 assert.deepEqual(after.index.stats,before.index.stats)
 const december=after.months[11]
 assert.equal(december.filter(r=>r.u.endsWith('='+other.id)).length,1)
 assert.equal(december.filter(r=>r.u.endsWith('='+id)).length,0)
 assert.equal(december.flatMap(r=>r.a||[]).filter(([,url])=>url.endsWith('='+id)).length,1)
})
