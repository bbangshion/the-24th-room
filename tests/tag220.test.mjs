import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {changes220,mentions220,reconcile220,collectKeywords220,fallback220} from '../src/features/video220/index.mjs'
const core=JSON.parse(readFileSync('src/data/core.json'))
const raw=()=>({id:'wAvViDeo220',title:'tripleS #박시온',date:'2026-01-03',kind:'fan',official:false,members:[]})
test('22.0 keyword mentions never promote a tag to a personal appearance',()=>{
 const r=raw()
 const report=reconcile220([r],core)
 assert.equal(report.tagged,0)
 assert.deepEqual(r.tagged,['S20']);assert.deepEqual(r.members,[])
 assert.deepEqual(mentions220({...r,descriptionState:'roster'},core),[])
 assert.deepEqual(mentions220({...r,title:'트리플에스 #S23박시온'},core),[])
 assert.deepEqual(mentions220({...r,title:'tripleS #혜린이랑 #린다'},core),[])
 assert.deepEqual(mentions220({...r,title:'tripleS'},core,core.members.map(m=>m.en)),[])
})
test('22.0 existing episode and camera locks, dates and invalid S codes cannot be bypassed by a tag proposal',()=>{
 for(const row of [{memberBasis:'episode'},{fanFocus:true},{broadcast:{cut:'focus'}},{unavailable:true},{date:'2022-05-12'}]){
  const v={...raw(),...row}
  assert.ok(!changes220(v,{members:['S20'],basis:'title',mode:'add'},core))
  assert.deepEqual(v.members,[])
 }
 const r=raw();assert.ok(!changes220(r,{members:['S25'],basis:'title',mode:'add'},core))
 assert.throws(()=>reconcile220([r,r],core),/Invalid video/)
 assert.throws(()=>reconcile220([{...r,members:['S01','S01']}],core),/Invalid video/)
 const backup={latest:{videos:[raw()]},videos:{items:[raw()]}}
 assert.ok(changes220(r,{members:['S20'],basis:'title',mode:'add'},core))
 fallback220(backup,[r])
 assert.deepEqual(backup.latest.videos[0].members,['S20'])
 assert.deepEqual(backup.videos.items[0].members,['S20'])
})
test('22.0 the existing metadata call is reused, and a foreign or nonpublic result is ignored',async()=>{
 const out=new Map(),r=raw()
 let calls=0
 const call=collectKeywords220(out,async u=>{
  calls++
  assert.ok(u.searchParams.get('fields').includes('description,tags'))
  return Response.json({items:[r.id,'wAvViDeo221','wAvViDeo222'].map((id,i)=>({id,snippet:{tags:['박시온']},status:{privacyStatus:i===1?'private':'public'}}))})
 })
 const response=await call('https://www.googleapis.com/youtube/v3/videos?part=snippet&id='+r.id+',wAvViDeo221&fields=items(id,snippet(channelId,description))')
 assert.equal((await response.json()).items.length,3)
 assert.equal(calls,1);assert.deepEqual([...out.keys()],[r.id])
})
test('22.0 full cast pass is stable when replayed, with no duplicate or out-of-range cast',()=>{
 const rows=JSON.parse(readFileSync('public/data/videos.json')).items
 const result=reconcile220(rows,core)
 const stable=JSON.stringify(rows)
 const again=reconcile220(rows,core)
 assert.equal(result.total,rows.length);assert.equal(again.updates.length,0)
 assert.equal(JSON.stringify(rows)===stable,true)
 assert.ok(rows.every(v=>!v.fanFocus||v.members.length===1))
})
