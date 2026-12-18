import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadIndex,titleDay,identify,consolidateVideos,discoverFanFocus} from '../scripts/lib/focus.mjs'
import {reconcilePhotos,taggedPosts} from '../scripts/lib/albums.mjs'
const file=path=>JSON.parse(readFileSync(path,'utf8'))
const {members}=file('src/data/core.json')
const day='2026-12-18'
const row={id:'ABCdef12345',title:'261011 트리플에스 설린 직캠',channel:'X'}
test('Fan titles require a single named member and reject unrelated, ambiguous and official uploads',()=>{
  assert.equal(identify(row,members,day).member,'S22')
  for(const title of ['트리플에스 설린 린 직캠','트리플에스 정하연 직캠 S21','LE SSERAFIM 김채원 직캠','김채원 직캠','트리플에스 채원 교차편집 직캠','트리플에스 윤서연 직캠 #shorts','트리플에스 설린 직캠 221111']){
    assert.equal(identify({...row,title},members,day),undefined,title)
  }
  for(const patch of [{channel:'SBSKPOP ZOOM'},{broadcast:{}},{official:true},{id:'invalid'}])assert.equal(identify({...row,...patch},members,day),undefined)
  assert.equal(titleDay('260229'),undefined)
  assert.equal(titleDay('261010 - 261011'),undefined)
  assert.equal(titleDay('2024.2.29'),'2024-02-29')
})
test('All original YouTube IDs are unique including alternate uploads. Member assignments persist on replay',async()=>{
  const index=await loadIndex(members,day)
  const v=file('public/data/videos.json').items
  const all=v.flatMap(v=>[v.id,...(v.alternateIds??[])])
  const ids=new Set(all)
  assert.equal(all.length,ids.size)
  assert.ok(index.every(x=>ids.has(x.id)))
  assert.ok(members.every(m=>v.some(i=>i.fanFocus&&i.members.length===1&&i.members[0]===m.id)))
  const a=consolidateVideos([],index,members,day)
  assert.deepEqual(consolidateVideos(a,index,members,day),a)
  const hit=identify(row,members,day)
  const entries=consolidateVideos([],[hit,{...hit,id:'BCDdef12345'},{...hit,channel:'Y',id:'CDEdef12345'}],members,day)
  assert.equal(entries.length,2)
  assert.equal(entries[0].alternateIds.length,1)
})
test('Two YouTube searches per scheduled slot, only public playable videos, skip or retain on failure',async()=>{
 const at=Date.parse('2026-12-18T07:00:00Z')
 const first=members[(2*Math.floor(at/21600000))%members.length]
 let calls=0
 const mock=async(url,options)=>{
   calls++
   assert.ok(!url.href.includes('test-key'))
   assert.equal(options.headers['X-Goog-Api-Key'],'test-key')
   const entry={id:row.id,snippet:{title:'261011 트리플에스 '+first.ko+' 직캠',channelTitle:'X',publishedAt:'2026-10-11T09:00:00Z',liveBroadcastContent:'none'},status:{privacyStatus:'public',embeddable:true,uploadStatus:'processed'},contentDetails:{duration:'PT2M05S'}}
   const bad='BCDdef12345'
   if(url.pathname.endsWith('/search'))return Response.json({items:[{id:{videoId:entry.id}},{id:{videoId:bad}}]})
   return Response.json({items:[entry,{...entry,id:bad,status:{...entry.status,embeddable:false}}]})
 }
 assert.deepEqual(await discoverFanFocus(members,at,'',mock),[])
 assert.equal(calls,0)
 const result=await discoverFanFocus(members,at,'test-key',mock)
 assert.equal(calls,4);assert.equal(result.length,1);assert.equal(result[0].member,first.id)
 assert.deepEqual(await discoverFanFocus(members,at,'test-key',async()=>new Response(null,{status:503})),[])
})
test('Repeated gallery file URLs merge, season numbers are not members and Instagram counts posts only once',()=>{
 const p={id:'gallerytest',title:'[[Album]]',members:['S15'],source:'https://triples.fandom.com/wiki/File:SGBW-S3_BTS-3_S15_S19_S21.jpg'}
 const q={...p,id:'second',members:['S19'],source:'https://triples.fandom.com/wiki/Gallery?image=File%3ASGBW-S3_BTS-3_S15_S19_S21.jpg'}
 const photos=reconcilePhotos([p,q],members)
 assert.equal(photos.length,1)
 assert.deepEqual(photos[0].members,['S15','S19','S21'])
 const post={id:'one',caption:'#설린 #Sullin #채원',kind:'carousel',assets:[{kind:'image'}],permalink:'https://www.instagram.com/p/one/'}
 const ads=taggedPosts([post,post,{...post,id:'two',kind:'video'}],members)
 assert.equal(ads.unique,1);assert.equal(ads.byId.get('S17').length,0);assert.equal(ads.byId.get('S22').length,1);assert.equal(ads.byId.get('S21').length,1)
})
