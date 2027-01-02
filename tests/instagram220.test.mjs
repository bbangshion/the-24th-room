import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {instagramStatus220,syncInstagram} from '../scripts/sync-instagram.mjs'

const row=k=>({id:String(k),media_type:'IMAGE',permalink:'https://www.instagram.com/p/Photo220_'+k+'/',
  timestamp:'2027-01-0'+k+'T03:00:00Z',media_url:'https://scontent.cdninstagram.com/v/photo.jpg'})
const response=(...keys)=>Response.json({business_discovery:{username:'triplescosmos',media:{data:keys.map(row)}}})
const received={synced:true,warning:''}
const complete={warning:'',complete:true,partial:0}
async function fixture(t){
 const folder=await mkdtemp(join(tmpdir(),'ig220-'))
 t.after(()=>rm(folder,{recursive:true,force:true}))
 const output=join(folder,'instagram.json'),options={owner:'1234567',token:'fixture',output,now:new Date('2027-01-03T04:00:00Z')}
 return {run:fetcher=>syncInstagram({...options,fetcher}),saved:()=>readFile(output,'utf8')}
}

test('22.0 Instagram reports current feed health independently of history backfill, quota, and invalid results',()=>{
 for(const [history,reason] of [[{warning:'HISTORY_PAGE_BUDGET'},'history'],[{warning:'HISTORY_RATE_LIMIT'},'rate'],
  [{warning:'DISCOVERY_END_UNCONFIRMED'},'invalid'],[{warning:'HISTORY_NETWORK'},'unavailable'],
  [{complete:false},'history'],[{...complete,partial:2},'history']]){
   assert.deepEqual(instagramStatus220(received,history),{recent:'ok',status:'partial',reason})
 }
 assert.deepEqual(instagramStatus220(received,complete),{recent:'ok',status:'ok',reason:'ok'})
 assert.deepEqual(instagramStatus220({...received,nearLimit:true},complete),{recent:'ok',status:'partial',reason:'rate'})
 assert.equal(instagramStatus220({synced:false},complete).status,'unconfigured')
 assert.equal(instagramStatus220({warning:'DISCOVERY_STALE'},complete).status,'stale')
})
test('22.0 Instagram retries a transient read only once, never retries 429/authorization and retains valid posts',async t=>{
 const {run,saved}=await fixture(t)
 let tries=0
 const resumed=await run(async()=>++tries===1?new Response('',{status:503}):response(2,1))
 assert.equal(tries,2)
 assert.equal(resumed.synced,true)
 const initial=await saved()
 for(const [code,reason,budget] of [[429,'rate',1],[401,'auth',1],[403,'auth',1],[503,'unavailable',2]]){
   let calls=0
   const failed=await run(async()=>{calls++;return new Response('redacted',{status:code})})
   assert.equal(calls,budget)
   assert.equal(instagramStatus220(failed,complete).reason,reason)
   assert.equal(await saved(),initial)
 }
})
test('22.0 Instagram keeps a good prior tail but does not label a short current page complete',async t=>{
 const {run,saved}=await fixture(t)
 await run(async()=>response(2,1))
 const current=await run(async()=>response(3))
 assert.equal(current.changed,true)
 assert.equal(instagramStatus220(current,complete).recent,'partial')
 assert.deepEqual(JSON.parse(await saved()).items.filter(p=>p.source==='meta').map(p=>p.id),['Photo220_3','Photo220_2','Photo220_1'])
})
