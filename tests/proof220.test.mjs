import test from 'node:test'
import assert from 'node:assert/strict'
import {audit220,load220} from '../src/features/proof220/build.mjs'
import {readFileSync} from 'node:fs'
const d=load220()
const pinned=JSON.parse(readFileSync(new URL('../src/features/proof220/cohort.json',import.meta.url)))
const mutate=async (row,field,value,pattern)=>{
 const old=row[field]
 try{ row[field]=value;await assert.rejects(()=>audit220(d),pattern) }
 finally{row[field]=old}
}

test('22.0 local comparison of 240 fixed records, 20 separate MV bindings and 85 fixed historical IDs never certifies human review',async()=>{
 const {sample,queue,films,summary}=await audit220(d)
 assert.equal(summary.members,24)
 assert.ok(films.length>=20)
 assert.notEqual(films.find(x=>x.id==='6q8UMVXhXsE').cover,films.find(x=>x.id==='QYJROwbyeHQ').cover)
 assert.ok(summary.polls>=152)
 assert.equal(summary.sample.confirmed,0)
 assert.equal(summary.sample.manual,240)
 assert.equal(summary.sample.matched,sample.filter(r=>r.agreement).length)
 assert.deepEqual(sample.map(x=>x.id),pinned.cohort.map(x=>x[2]))
 for(const m of d.core.members){
  const rows=sample.filter(x=>x.member===m.id)
  assert.deepEqual(['photo','video','objekt'].map(kind=>rows.filter(r=>r.kind===kind).length),[4,3,3])
 }
 assert.equal(queue.length,85)
 assert.equal(queue.filter(q=>q.reason==='date').length,62)
 assert.equal(summary.queue.pending,queue.filter(x=>x.undated||x.unavailable).length)
})
test('22.0 missing publication evidence, date-only guesses and a KST rollover',async()=>{
 const [id]=pinned.queue.find(x=>x[1]==='date')
 const row=d.video.find(x=>x.id===id),before={...row}
 try{
  Object.assign(row,{published:'2026-12-01T15:05:00.000Z',date:'2026-12-01',dateBasis:'published'})
  const result=async()=>(await audit220(d,Date.UTC(2028,0))).queue.find(q=>q.id===id)
  assert.equal((await result()).undated,true)
  row.date='2026-12-02'
  assert.equal((await result()).undated,false)
  delete row.published
  assert.equal((await result()).undated,true)
 }finally{for(const k of Object.keys(row))delete row[k];Object.assign(row,before)}
})
test('22.0 empty, truncated and duplicate lists fail closed even if someone edits the displayed total',async()=>{
 await mutate(d,'video',[],/video.short/)
 await mutate(d,'photos',d.photos.slice(0,100),/photo.short/)
 await mutate(d,'objekts',[...d.objekts,d.objekts[0]],/objekt.key/)
 await mutate(d.latest.totals,'photos',1,/totals.photo/)
})
test('22.0 a valid but wrong S number or member identity fails',async()=>{
 await mutate(d.core.members[19],'ko',d.core.members[20].ko,/member.identity.S20/)
 const [, ,id]=pinned.cohort.find(([mid,t])=>mid==='S20'&&t==='photo')
 await mutate(d.photos.find(x=>x.id===id),'members',['S21'],/sample.member.S20/)
 await mutate(d.objekts.find(x=>x.id.includes('-s1-x-s20-')),'members',['S01','S21'],/objekt.members/)
 await mutate(d.objekts.find(x=>x.id.split('-')[1]==='shion'),'members',['S24'],/objekt.member/)
})
test('22.0 valid but wrong footage, swapped Baby Flower covers and a missing official edition block release',async()=>{
 const read=d.artwork
 await mutate(d,'artwork',name=>read(name==='media/albums/baby-flower-jp.webp'?'media/albums/love-pop-pt1.webp':name),/mv.artwork.QYJROwbyeHQ/)
 const film=d.video.find(v=>v.id==='6q8UMVXhXsE')
 await mutate(film,'title','Baby Flower -Japanese Ver.-',/mv.source/)
 await mutate(film,'official',false,/mv.total/)
})
test('22.0 disappearing candidate, mislabeled ID and mismatched vote total cannot pass as valid',async()=>{
 const polls=d.gravity.flatMap(g=>g.polls)
 const p=polls.find(x=>x.id==='cosmo-poll-308')
 await mutate(p,'choices',p.choices.filter(c=>c.chainId!=='shion'),/choice.missing/)
 await mutate(p.choices.find(c=>c.chainId==='shion'),'members',['S21'],/choice.identity/)
 const old=polls.find(x=>x.id==='cosmo-poll-1')
 await mutate(old,'totalComo',old.totalComo+1,/poll.sum/)
})

test('22.0 fresh items do not replace frozen sample or force an automatic certification',async()=>{
 const next={...d,video:[{id:'Q9999rew000',title:'New',channel:'Other',kind:'official',members:['S02']},...d.video]}
 next.latest={...d.latest,totals:{...d.latest.totals,videos:next.video.length}}
 const result=await audit220(next)
 assert.equal(result.sample.length,240)
 assert.equal(result.summary.sample.manual,240)
 assert.equal(result.sample.some(x=>x.id==='Q9999rew000'),false)
 const example=result.sample.find(x=>x.id==='ZqMbCIoPVPY')
 const video=next.video.find(v=>v.id===example.id)
 if(video&&example.agreement==='youtube.title'){
  const changed={...next,video:next.video.map(r=>r===video?{...r,channel:'Unverified'}:r)}
  const review=await audit220(changed)
  assert.equal(review.sample.find(x=>x.id===example.id).agreement,null)
 }
})
