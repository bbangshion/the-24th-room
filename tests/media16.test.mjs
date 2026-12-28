import {test} from 'node:test'
import assert from 'node:assert/strict'
import {titleMembers,validRoster,blocked} from '../scripts/lib/castRules.mjs'
import {growMedia,makePhoto} from '../scripts/lib/mediaGrowth.mjs'
import {discoverPictures,discoverClips,mediaDiscovery} from '../scripts/lib/mediaDiscovery.mjs'
import {parseRss} from '../scripts/lib/records.mjs'
import data from '../content/media16.json' with {type:'json'}
import core from '../src/data/core.json' with {type:'json'}
const day='2026-12-29',members=core.members
const roster=new Map(members.map(m=>[m.id,m]))
const mockResponse=x=>new Response(JSON.stringify(x))
const plan={schema:1,asOf:day,photos:[],videos:[],credits:{}}
const credits={id:'k3LiIFG2gJY',title:'#채채챌린지 is everything',kind:'official',official:true,
  date:data.credits.k3LiIFG2gJY[3],members:['S17']}

test('Korean words and other artists never turn into a Lynn or Chaewon credit',()=>{
  for(const title of ['챌린지','그린룸으로 모여','어린이 두 명','날린 공','프린세스','클라씨 #김채원','Season S17'])
    assert.deepEqual(titleMembers(title,members,day,true),[])
  assert.deepEqual(titleMembers('트리플에스 정혜린 #설린 직캠',members,day),['S02','S22'])
  assert.deepEqual(titleMembers('트리플에스 린 직캠',members,day),['S17'])
  assert.deepEqual(titleMembers('트리플에스 #하연 #시온',members,day),['S19','S20'])
  assert.deepEqual(titleMembers('tripleS チッケム キム・チェウォン',members,day),['S21'])
  assert.deepEqual(titleMembers('tripleS S21 Chaewon focus',members,day),['S21'])
  assert.deepEqual(titleMembers('tripleS S20 Chaewon focus',members,day),[])
  assert.deepEqual(titleMembers('tripleS S21 focus',members,'2023-01-01'),[])
  assert.deepEqual(titleMembers('S21',members,day,true),[])
})
test('official RSS uses token boundaries for new releases',()=>{
  const feed=title=>'<feed><yt:channelId>abc</yt:channelId><entry><yt:channelId>abc</yt:channelId><yt:videoId>abcdefghijk</yt:videoId><published>2026-12-20T10:00:00Z</published><title>'+title+'</title></entry></feed>'
  const run=t=>parseRss(feed(t),'abc',s=>s,()=>({}),members)[0]
  assert.deepEqual(run('어린이 챌린지').members,[])
  assert.deepEqual(run('정혜린 #S02').members,['S02'])
  assert.equal(run('#하연').memberBasis,'title')
})
test('reviewed updates are bound to the specific ID, date and previous cast',()=>{
 const row=structuredClone(credits)
 const edit=v=>growMedia({photos:[]},{items:[v]},core,day,{plan:{...plan,credits:data.credits}})
 assert.equal(edit(row).reviewed,1)
 assert.deepEqual(row.members,['S04','S21'])
 assert.equal(edit(row).reviewed,0)
 assert.equal(edit({...credits,members:['S23']}).conflicts,1)
 assert.equal(edit({...credits,date:'2026-01-01'}).reviewed,0)
 assert.equal(edit({...credits,memberBasis:'official'}).reviewed,0)
 assert.equal(edit({...credits,fanFocus:true}).reviewed,0)
})
test('an unverified mention is searchable but has no cast credit',()=>{
 const item={id:'abcdefghijk',kind:'fan',members:[],title:'tripleS #김채원 인터뷰'}
 growMedia({photos:[]},{items:[item]},core,day,{plan})
 assert.deepEqual(item.members,[])
 assert.deepEqual(item.tagged,['S21'])
 for(const bad of [['S00'],['S25'],['S1'],['S17','S17'],['S21\u0000'],['__proto__'],['<script>'],[21],null])assert.equal(validRoster(bad),false)
})
test('catalog entries have public file attribution and exclude Instagram and merchandise',()=>{
 const names=new Set(),hashes=new Set(),ids=new Set()
 for(const tuple of data.photos){
  const photo=makePhoto(tuple,roster,day)
  assert.ok(photo,tuple[0])
  assert.ok(photo.source.startsWith('https://triples.fandom.com/wiki/File:'))
  assert.equal(blocked.test(photo.title),false)
  assert.equal(names.has(tuple[0].toLowerCase()),false);names.add(tuple[0].toLowerCase())
  assert.equal(hashes.has(tuple[2]),false);hashes.add(tuple[2])
 }
 for(const [id,title,channel] of data.videos){
  assert.match(id,/^[\w-]{11}$/);assert.ok(!ids.has(id));ids.add(id)
  assert.equal(blocked.test(title+' '+channel),false)
 }
})
test('a resync keeps previous additions and rejects alternate IDs, duplicate files and hostile paths',()=>{
 const tuple=data.photos[0],clip=data.videos[0]
 const a={photos:[]},v={items:[{id:'12345678901',title:'test',members:[],alternateIds:[clip[0]]}]}
 const opts={plan:{...plan,photos:[tuple,tuple],videos:[clip]}}
 const stats=growMedia(a,v,core,day,opts)
 assert.equal(stats.photos,1);assert.equal(stats.videos,0)
 assert.equal(growMedia(a,v,core,day,opts).photos,0)
 const next={photos:[]}
 growMedia(next,v,core,day,{plan,oldPhotos:a.photos})
 assert.deepEqual(next.photos,a.photos)
 for(const value of ['../../other.jpg','https://invalid.example/image','a/aa/%2E%2E/revision/latest?cb=20260101212121']){
   const mock=[...tuple];mock[1]=value
   assert.equal(makePhoto(mock,roster,day),undefined)
 }
})
test('gallery discovery reads only its assigned member and drops IG captions and unrelated files',async()=>{
 let calls=0
 const row={ns:6,title:'File:YSY jacket 240712.jpg',imageinfo:[{mime:'image/jpeg',width:1024,height:1400,size:240000,sha1:'a'.repeat(40),
  url:'https://static.wikia.nocookie.net/triples/images/a/ab/YSY_jacket_240712.jpg/revision/latest?cb=20240901210101'}]}
 const fetcher=async (u,options)=>{
  assert.equal(u.hostname,'triples.fandom.com');assert.equal(options.redirect,'error')
  if(++calls===1)return mockResponse({query:{pages:[{title:'Yoon SeoYeon/Gallery',revisions:[{slots:{main:{content:'<gallery>YSY jacket 240712.jpg\nYSY photo shoot.jpg|Instagram\nKYY jacket 240712.jpg\n</gallery>'}}}]}]}})
  assert.equal(u.searchParams.get('titles'),'File:YSY_jacket_240712.jpg')
  return mockResponse({query:{pages:[row]}})
 }
 const fresh=await discoverPictures([],members,0,day,fetcher)
 assert.equal(fresh.length,1)
 assert.deepEqual(fresh[0][3],['S01'])
 assert.equal((await discoverPictures([makePhoto(fresh[0],roster,day)],members,0,day,async()=>mockResponse({query:{pages:[{
  title:'Yoon SeoYeon/Gallery',revisions:[{slots:{main:{content:'<gallery>YSY jacket 240712.jpg</gallery>'}}}]}]}}))).length,0)
})
test('historical search is bounded and only accepts public, embeddable videos with matched identity',async()=>{
 let calls=0
 const fetcher=async(url,options)=>{
  assert.equal(options.headers['X-Goog-Api-Key'],'fake-key')
  assert.equal(url.searchParams.has('key'),false)
  if(++calls===1)return mockResponse({items:['abcdefghijk','12345678901','abcdefgh123'].map(videoId=>({id:{videoId}}))})
  const video={id:'abcdefghijk',status:{privacyStatus:'public',embeddable:true,uploadStatus:'processed'},
    snippet:{title:'tripleS 윤서연 직캠',channelId:'test',channelTitle:'WAV',publishedAt:'2022-11-30T05:00:00Z',liveBroadcastContent:'none'}}
  return mockResponse({items:[video,{...video,id:'12345678901',status:{...video.status,embeddable:false}},
    {...video,id:'abcdefgh123',snippet:{...video.snippet,title:'tripleS 김채연 직캠'}}]})
 }
 const result=await discoverClips([],members,0,day,'fake-key',fetcher)
 assert.equal(calls,2);assert.equal(result.length,1);assert.equal(result[0].memberBasis,'title')
 assert.deepEqual(await discoverClips([],members,0,day,null,fetcher),[])
 const fail=async()=>{throw Error('Upstream unreachable')}
 assert.deepEqual(await mediaDiscovery({photos:[]},{items:[]},members,day,'fake-key',fail,0),[[],[]])
})
