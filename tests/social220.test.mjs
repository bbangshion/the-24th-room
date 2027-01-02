import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {refresh216} from '../src/features/sources216/refresh.mjs'

const core=JSON.parse(await readFile(new URL('../src/data/core.json',import.meta.url)))
const base=Date.parse('2027-01-02T04:00:00Z')
const token='do-not-emit-api-key'
const iso=t=>new Date(t).toISOString()
const id=k=>String((BigInt(base+1000*k)-1288834974657n)<<22n)
const handles=['triplescosmos','gapyeonghaus','S21Base']
const authors=handles.map((username,i)=>({username,id:String(i+1),protected:false}))
const tweet=(k,user='1')=>({id:id(k),author_id:user,created_at:iso(base+1000*k+250),text:'270102 COSMO Room #시온 caption_not_for_publication',attachments:{media_keys:[String(k)]}})
const photo=k=>({media_key:String(k),type:'photo',url:'https://pbs.twimg.com/media/PictureMock220'+k+'.jpg'})
function result(keys,user='1',next=null){
 const meta={result_count:keys.length}
 if(next)meta.next_token=next
 return {data:keys.map(k=>tweet(k,user)),includes:{media:keys.map(photo)},meta}
}

async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'social220-'))
 t.after(()=>rm(root,{recursive:true,force:true}))
 const read=async name=>JSON.parse(await readFile(join(root,name+'.json')))
 const write=(name,value)=>writeFile(join(root,name+'.json'),JSON.stringify(value))
 for(const dir of ['src/data','public/data','content'])await mkdir(join(root,dir),{recursive:true})
 const seed=()=>write('public/data/archive',{schema:1,photos:[{
   id:'group',members:core.members.map(m=>m.id),date:'2027-01-01',image:'https://example.org/cover.jpg',source:'https://example.org/'
 }],objekts:[]})
 await seed()
 const latest={asOf:'2027-01-02',events:[],videos:[],photos:[],totals:{photos:1}}
 await write('src/data/core',core)
 await write('src/data/fallback',{latest})
 await write('public/data/latest',latest)
 await write('public/data/videos',{items:[{id:'12345678901',members:core.members.map(m=>m.id)}]})
 await write('content/public-social216',{schema:1,posts:[],cursors:{triplescosmos:id(0)}})
 let now=base+3600000
 async function run(fetcher,credential=token){
   now+=60000
   const status=await refresh216({root,token:credential,now,fetcher})
   const cache=await read('content/public-social216')
   const archive=await read('public/data/archive')
   assert.deepEqual(status,await read('public/data/social-status216'))
   assert.doesNotMatch(JSON.stringify([status,cache,archive]),/do-not-emit-api-key|opaque-page|private-error|caption_not_for_publication/)
   return {status,cache,archive,stamp:iso(now)}
 }
 return {seed,run}
}
const empty=()=>Response.json({meta:{result_count:0}})
for(const n of [151,301]){
 test('22.0 complete a '+n+'-post frozen range without exposing pagination tokens or losing concurrent arrivals',async t=>{
   const {run,seed}=await fixture(t)
   let top=n,requests=0
   const bounds=[]
   const fetcher=async url=>{
     if(url.pathname.endsWith('/by'))return Response.json({data:authors})
     if(!url.pathname.endsWith('/1/tweets'))return empty()
     const q=url.searchParams
     const since=q.get('since_id'),until=q.get('until_id')
     const offset=Number(q.get('pagination_token')?.slice('opaque-page-'.length)??0)
     if(!offset)bounds.push({since,until})
     requests++
     const all=Array.from({length:top},(_,i)=>top-i).filter(k=>id(k)>since&&(!until||id(k)<until))
     const out=all.slice(offset,offset+50)
     return Response.json(result(out,'1',offset+50<all.length?'opaque-page-'+(offset+50):null))
   }
   let first
   for(let page=0;page<Math.ceil(n/150);page++){
     if(page)await seed() // scheduled archive rebuild before each public metadata refresh
     requests=0
     const {cache,status:{x},stamp}=await run(fetcher)
     first??=stamp
     assert.ok(requests<=3)
     assert.equal(cache.posts.length,Math.min(n,(page+1)*150))
     assert.equal(x.added,Math.min(150,n-page*150))
     assert.deepEqual(x.marker,{id:id(n),publishedAt:tweet(n).created_at})
     assert.equal(x.ingestedAt,stamp)
     if(cache.posts.length<n){
       assert.equal(x.status,'partial')
       assert.equal(x.reason,'backlog')
       assert.equal(x.successAt,null)
       assert.equal(cache.cursors.triplescosmos,id(0))
       assert.equal(cache.pending.triplescosmos.before,id(n+1-cache.posts.length))
       assert.equal(cache.pending.triplescosmos.high,id(n))
       assert.equal(cache.pending.triplescosmos.started,first)
     }else{
       assert.equal(cache.cursors.triplescosmos,id(n))
       assert.equal(cache.pending.triplescosmos,undefined)
       assert.equal(x.status,'ok')
       assert.equal(x.throughAt,first)
       assert.equal(x.successAt,stamp)
     }
     top=n+1
   }
   assert.deepEqual(bounds[0],{since:id(0),until:null})
   assert.deepEqual(bounds[1],{since:id(0),until:id(n-149)})
   const newer=await run(fetcher)
   assert.equal(newer.status.x.added,1)
   assert.equal(newer.status.x.marker.id,id(n+1))
   const again=await run(fetcher)
   assert.equal(again.status.x.added,0)
   assert.equal(again.status.x.ingestedAt,newer.stamp)
   assert.equal(again.cache.posts.length,n+1)
   assert.deepEqual(again.cache.posts.map(p=>p.post).sort(),Array.from({length:n+1},(_,i)=>id(i+1)))
   assert.equal(again.archive.photos.length,n+2)
 })
}

test('22.0 recover after interrupt, rate limit, credentials disabled and malformed mid-page with zero skips',async t=>{
 const {run}=await fixture(t)
 let mode=0
 const fetcher=async url=>{
   if(url.pathname.endsWith('/by'))return Response.json({data:authors})
   if(url.pathname.endsWith('/2/tweets'))return Response.json(mode===0?result([21],'2'):result([]))
   if(!url.pathname.endsWith('/1/tweets'))return empty()
   if(mode===0)return Response.json(result([1]))
   if(mode===1){
     if(!url.searchParams.has('pagination_token'))return Response.json(result([5,4],'1','opaque-page-1'))
     return new Response('private-error',{status:429})
   }
   if(mode===2){
     const bad=result([3,2])
     bad.includes.media.pop()
     return Response.json(bad)
   }
   if(mode===3)throw new Error('private-error')
   assert.equal(url.searchParams.get('since_id'),id(1))
   assert.equal(url.searchParams.get('until_id'),id(4))
   return Response.json(result([3,2]))
 }
 const first=await run(fetcher)
 assert.equal(first.status.room.marker.id,id(21))
 mode=1
 const paused=await run(fetcher)
 assert.equal(paused.status.x.reason,'rate')
 assert.equal(paused.status.x.status,'partial')
 assert.equal(paused.status.x.successAt,first.stamp)
 assert.equal(paused.cache.pending.triplescosmos.before,id(4))
 assert.equal(paused.cache.cursors.triplescosmos,id(1))
 const off=await run(()=>assert.fail('no fetch without credentials'),'')
 assert.equal(off.status.x.reason,'disabled')
 assert.equal(off.status.x.checkedAt,paused.stamp)
 assert.deepEqual(off.cache,paused.cache)
 for(const [n,reason] of [[2,'invalid'],[3,'unavailable']]){
   mode=n
   const blocked=await run(fetcher)
   assert.equal(blocked.status.x.reason,reason)
   assert.equal(blocked.status.x.successAt,first.stamp)
   assert.deepEqual(blocked.cache,paused.cache)
   assert.equal(blocked.status.room.status,'ok')
 }
 mode=4
 const done=await run(fetcher)
 assert.equal(done.status.x.status,'ok')
 assert.equal(done.cache.cursors.triplescosmos,id(5))
 assert.equal(done.status.x.throughAt,paused.stamp)
 assert.equal(done.status.x.added,2)
 assert.deepEqual(done.cache.posts.map(r=>r.post).sort(),[1,2,3,4,5,21].map(id))
})
test('22.0 public errors are redacted, cached records survive and no retries are made on credits or authorization failures',async t=>{
 const {run}=await fixture(t)
 const initial=await run(async url=>{
   if(url.pathname.endsWith('/by'))return Response.json({data:authors})
   if(url.pathname.endsWith('/1/tweets'))return Response.json(result([2]))
   return empty()
 })
 for(const [code,reason] of [[401,'auth'],[402,'credits'],[403,'auth'],[429,'rate'],[503,'unavailable'],[200,'invalid']]){
   let calls=0
   const failed=await run(()=>{calls++;return new Response('private-error',{status:code})})
   assert.equal(calls,1)
   assert.equal(failed.status.x.reason,reason)
   assert.equal(failed.status.room.reason,reason)
   assert.equal(failed.status.x.successAt,initial.stamp)
   assert.equal(failed.status.x.ingestedAt,initial.stamp)
   assert.deepEqual(failed.status.x.marker,initial.status.x.marker)
   assert.deepEqual(failed.cache,initial.cache)
 }
})
