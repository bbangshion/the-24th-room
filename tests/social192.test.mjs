import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {gzipSync} from 'node:zlib'
import {officialPhotos} from '../scripts/lib/xPortraits189.mjs'
import {roomPhotos} from '../scripts/lib/cosmoRoom190.mjs'
import {greeting192,newYear192} from '../scripts/lib/social192.mjs'
import {buildSocial192,parseSocial192,socialPhotos192,kst192} from '../src/data/socialIndex192.ts'
import {makeTagReader192,mergeInstagram192} from '../src/data/socialTags192.ts'
import {taggedPosts} from '../scripts/lib/albums.mjs'
import {syncInstagram} from '../scripts/sync-instagram.mjs'

const {members}=JSON.parse(readFileSync(new URL('../src/data/core.json',import.meta.url)))
const day='2027-01-01'
const photos=newYear192(roomPhotos(officialPhotos([],members,day),members,day),day)
const index=buildSocial192(photos,day)
test('19.2 social posts reconstruct validated frames with their original IDs, dates, order and credits',()=>{
 const originals=new Map(photos.map(p=>[p.id,p]))
 const rebuilt=index.posts.flatMap(row=>{
   const owner=members.find(m=>m.id===row.owner)
   const frames=socialPhotos192(row,owner?.en??'',owner?.ko??'')
   for(const frame of frames)assert.deepEqual(frame,originals.get(frame.id))
   return frames.map(p=>p.id)
 })
 assert.equal(rebuilt.length,photos.length)
 assert.equal(new Set(rebuilt).size,photos.length)
 assert.equal(index.posts.find(p=>p.post===greeting192).owner,null)
 assert.equal(kst192(greeting192),day)
 assert.deepEqual(newYear192(photos,day),photos)
 assert.equal(newYear192(photos,'2026-12-31').some(p=>p.source.endsWith(greeting192)),false)
 assert.ok(index.posts.filter(p=>p.day==='2026-12-31'&&p.handle==='triplescosmos').length>=8)
 assert.ok(gzipSync(JSON.stringify(index)).length<100000)
})
test('Room posts separate video-only shares, mixed posts, captions and guest tags',()=>{
 const clips=index.posts.filter(p=>p.clips)
 const only=clips.find(p=>p.post==='2138158419995680802')
 assert.equal(only.owner,'S09')
 assert.equal(only.clips,6)
 assert.deepEqual(only.images,[])
 assert.ok(clips.filter(p=>p.images.length&&p.clips===1).length>=2)
 assert.ok(index.posts.some(p=>p.guests.length>0))
 assert.ok(!buildSocial192(photos,'2026-12-29').posts.some(r=>r.post===only.post))
})
test('Social parsing rejects conflicting source, unsafe frame, invalid tag and duplication',()=>{
 const post=index.posts.find(p=>p.handle==='triplescosmos'&&p.owner)
 const parse=(...posts)=>parseSocial192({schema:1,posts})
 for(const wrong of [{post:'bad'},{day:'2026-10-35'},{images:['../test.jpg']},{images:[null]},{handle:'another'},{guests:['S25']},{guests:[post.owner]},{clips:1}]){
   assert.equal(parse({...post,...wrong}),null)
 }
 assert.equal(parse(post,post),null)
 assert.equal(parse({...post,images:[post.images[0],post.images[0]]}),null)
})
const id='ExampleReel192'
const reel={id,source:'meta',kind:'video',day:'2026-12-30',permalink:'https://www.instagram.com/reel/'+id+'/',caption:'#ShiOn #시온 #정하연',assets:[]}
test('24 member tags match explicit names or matching number and name, once per reel',()=>{
 const tags=makeTagReader192(members)
 for(const member of members)assert.deepEqual(tags('#'+member.ko+' #'+member.en+' '+member.id+' '+member.en),[member.id])
 assert.deepEqual(tags('S20 ShiOn S19 ShiOn #시온이 #시온_팬 #린다'),['S20'])
 assert.deepEqual(tags('S20 Hayeon #시온이 #린다'),[])
 assert.deepEqual(tags('#카에데 #코토네 #니엔 #린'),['S09','S11','S13','S17'])
 const group=taggedPosts([reel,reel],members,'reel')
 assert.equal(group.unique,1)
 assert.deepEqual(group.byId.get('S19'),[reel])
 assert.deepEqual(group.byId.get('S20'),[reel])
 assert.equal(taggedPosts([reel],members).unique,0)
})
test('An Instagram update preserves the full carousel, refreshes its cover and ignores a conflicting permalink',()=>{
 const asset={kind:'image',preview:undefined,original:'https://scontent.cdninstagram.com/v/cover.jpg'}
 const album={...reel,id:'Album192',kind:'carousel',permalink:'https://www.instagram.com/p/Album192/',assets:[asset,asset]}
 const next={...album,assets:[{...asset,original:asset.original+'?oe=ffffffff'}]}
 const rows=mergeInstagram192([album,reel],[next,{...reel,permalink:album.permalink}])
 assert.equal(rows.length,2)
 assert.deepEqual(rows.find(p=>p.id===album.id).assets,[next.assets[0],asset])
 assert.deepEqual(rows.find(p=>p.id===reel.id),reel)
 assert.deepEqual(mergeInstagram192(rows,[next]),rows)
})
test('Short discovery pages retain the valid tail and a repeated response leaves the snapshot unchanged',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'ig192-'))
 try{
   const output=join(folder,'instagram.json')
   const post=n=>({permalink:'https://www.instagram.com/p/Demo192id'+n+'/',media_type:'IMAGE',caption:'#ShiOn',timestamp:'2026-12-2'+n+'T08:00:00Z',media_url:'https://scontent.cdninstagram.com/v/sample.jpg'})
   const run=ids=>syncInstagram({output,owner:'12345678',token:'test',now:new Date('2027-01-01T00:00:00Z'),
    fetcher:async()=>Response.json({business_discovery:{username:'triplescosmos',media:{data:ids.map(post)}}})})
   assert.equal((await run([2,1])).warning,'')
   assert.equal((await run([3])).changed,true)
   assert.deepEqual(JSON.parse(await readFile(output,'utf8')).items.filter(p=>p.source==='meta').map(p=>p.id),['Demo192id3','Demo192id2','Demo192id1'])
   assert.equal((await run([3])).changed,false)
 }finally{await rm(folder,{recursive:true,force:true})}
})
