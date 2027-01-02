import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {officialPhotos} from '../scripts/lib/xPortraits189.mjs'
import {roomPhotos} from '../scripts/lib/cosmoRoom190.mjs'
import {newYear192} from '../scripts/lib/social192.mjs'
import {readPost,refresh216} from '../src/features/sources216/refresh.mjs'
import {buildSocial192} from '../src/data/socialIndex192.ts'
const now=Date.parse('2027-01-02T08:00:00Z')
const core=JSON.parse(await readFile(new URL('../src/data/core.json',import.meta.url)))
const media=key=>({media_key:key,type:'photo',url:'https://pbs.twimg.com/media/TestPicture000'+key+'.jpg'})
function row(author,text,key){
 const time=now-1000*key
 return {id:String((BigInt(time)-1288834974657n)<<22n),author_id:author,text,created_at:new Date(time).toISOString(),attachments:{media_keys:[key]}}
}
test('21.6 accepts public metadata only with matching dates, hosts and explicit Room credits',()=>{
 const input=row('2','270102 COSMO Room #다현',3)
 const parse=(changes={},frame=media(3))=>readPost({...input,...changes},new Map([[3,frame]]),'2','gapyeonghaus',core.members,now)
 assert.equal(parse().owner,'S10')
 for(const text of ['270102 COSMO Room #다현 #시온','270102 COSMO Room #다현 private','COSMO Room #다현','261208 COSMO Room #다현','270102 #다현','270102 COSMO Room'])assert.equal(parse({text}),undefined)
 for(const change of [{possibly_sensitive:true},{withheld:{}},{author_id:'4'},{referenced_tweets:[{}]},{created_at:'2026-11-20'}])assert.equal(parse(change),undefined)
 for(const frame of [{...media(3),type:'video'},{...media(3),url:'https://other.example/media/ExamplePicture01.jpg'}])assert.equal(parse({},frame),undefined)
})
test('21.6 public records survive another full sync, a rate limit and disabled credentials',async t=>{
 const root=await mkdtemp(join(tmpdir(),'social216-'))
 t.after(()=>rm(root,{recursive:true,force:true}))
 const read=async name=>JSON.parse(await readFile(join(root,name+'.json')))
 const write=(name,value)=>writeFile(join(root,name+'.json'),JSON.stringify(value))
 for(const dir of ['src/data','public/data'])await mkdir(join(root,dir),{recursive:true})
 const day='2027-01-01'
 const photos=newYear192(roomPhotos(officialPhotos([],core.members,day),core.members,day),day)
 const reset=async()=>{
   const latest={asOf:day,events:[],videos:[],photos:[],totals:{photos:photos.length}}
   await write('public/data/archive',{schema:1,photos,objekts:[]})
   await write('public/data/latest',latest)
   await write('src/data/fallback',{latest})
 }
 await reset()
 await write('src/data/core',core)
 await write('public/data/videos',{items:[{id:'12345678901',members:core.members.map(m=>m.id)}]})
 const off=await refresh216({root,now,fetcher:()=>assert.fail()})
 assert.equal(off.x.status,'off')
 assert.equal(off.x.checkedAt,null)
 const calls=[]
 const token='no-public-credentials'
 const fetcher=async(url,init)=>{
   calls.push(url.pathname)
   assert.equal(init.redirect,'error')
   assert.equal(init.headers.Authorization,'Bearer '+token)
   assert.equal(url.origin,'https://api.x.com')
   if(url.pathname.endsWith('/users/by'))return Response.json({data:['triplescosmos','gapyeonghaus','S21Base'].map((username,i)=>({username,id:String(i+1),protected:i===2}))})
   assert.ok(url.searchParams.has('since_id'))
   if(url.pathname.endsWith('/1/tweets'))return Response.json({data:[row('1','#시온 only_mocks',1),row('1','#시온 #다현',2)],includes:{media:[media(1),media(2)]}})
   return Response.json({data:[row('2','270102 COSMO Room #다현',3),row('2','270102 COSMO Room #시온',4)],includes:{media:[media(3),{...media(4),url:media(1).url}]}})
 }
 const added=await refresh216({root,now,token,fetcher})
 assert.equal(calls.length,3)
 assert.equal(added.x.added,2)
 assert.equal(added.room.added,1)
 assert.equal(added.room.status,'partial')
 assert.equal(added.accounts.S21Base.status,'error')
 assert.equal(added.x.photos,off.x.photos+2)
 assert.equal(added.room.photos,off.room.photos+1)
 assert.equal(added.x.latest,'2027-01-02')
 assert.equal(added.x.successAt,new Date(now).toISOString())
 const check=async()=>{
   const archive=await read('public/data/archive')
   const index=buildSocial192(archive.photos,'2027-01-02')
   assert.equal(index.posts.find(p=>p.images.includes('TestPicture0001.jpg')).owner,'S20')
   assert.equal(index.posts.find(p=>p.images.includes('TestPicture0003.jpg')).owner,'S10')
   assert.equal(archive.photos.find(p=>p.image.includes('TestPicture0002')).title,'tripleS　1/1')
   assert.equal(archive.photos.length,photos.length+3)
   assert.equal((await read('public/data/latest')).totals.photos,photos.length+3)
   assert.equal((await read('src/data/fallback')).latest.totals.photos,photos.length+3)
   const cache=await read('content/public-social216')
   assert.doesNotMatch(JSON.stringify(cache),/only_mocks|no-public-credentials|https:/)
   assert.equal(cache.posts.length,3)
 }
 await check()
 await reset()
 const delayed=await refresh216({root,now:now+3000,token,fetcher:async()=>new Response('',{status:429})})
 assert.equal(delayed.x.status,'error')
 assert.equal(delayed.x.successAt,added.x.successAt)
 assert.equal(delayed.x.added,0)
 await check()
 await reset()
 const disabled=await refresh216({root,now:now+5000})
 assert.equal(disabled.x.status,'off')
 assert.equal(disabled.x.checkedAt,delayed.x.checkedAt)
 await check()
 const repeated=await refresh216({root,now,token,fetcher})
 assert.equal(repeated.x.added,0)
 await check()
})
