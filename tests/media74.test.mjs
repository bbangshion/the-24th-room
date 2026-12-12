import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fetchDiscoveryPage} from '../scripts/sync-instagram.mjs'
import {keepInstagramAssets} from '../scripts/lib/instagram-history.mjs'
import {classifyBroadcast,readBroadcasts,withBroadcasts} from '../scripts/archive-os/broadcasts.ts'
import {isOfficialMusicVideo} from '../src/data/pulseSources.ts'

const core=JSON.parse(await readFile(new URL('../src/data/core.json',import.meta.url),'utf8'))
test('full archive asks for carousel children and retains photos if the upstream projection shrinks',async()=>{
  const now=new Date('2026-12-12T14:00:00.000Z')
  const host='https://scontent.cdninstagram.com/v/'
  const result=await fetchDiscoveryPage({token:'test-access',owner:'12345678',history:true,expanded:true,now,
    fetcher:async url=>{
      assert.match(url.searchParams.get('fields'),/children\.limit\(20\)/)
      return Response.json({business_discovery:{username:'triplescosmos',media:{data:[{
        media_type:'CAROUSEL_ALBUM',permalink:'https://www.instagram.com/p/Album2023/',timestamp:'2023-04-09T10:00:00Z',
        children:{data:[1,2,3].map(n=>({media_type:'IMAGE',media_url:host+n+'.jpg'}))}
      }]}}})
    }})
  const post=result.snapshot.items[0]
  assert.equal(post.assets.length,3)
  const reduced=keepInstagramAssets(post,{...post,assets:[{kind:'image',original:host+'new.jpg'}]},now)
  assert.equal(reduced.assets[0].original,host+'new.jpg')
  assert.deepEqual(reduced.assets.slice(1),post.assets.slice(1))
  assert.deepEqual(keepInstagramAssets(post,{...post,assets:[]},now).assets,post.assets)
})
test('the broadcast index covers all 24 members, groups and stages and merges without duplicates on network errors',async()=>{
  const index=await readBroadcasts()
  assert.deepEqual([...new Set(index.map(v=>v.member).filter(Boolean))].sort(),core.members.map(m=>m.id))
  assert.equal(index.find(v=>v.id==='M3pgzCONv7U')?.date,'2023-02-18')
  assert.deepEqual([...new Set(index.map(v=>v.cut))].sort(),['focus','group','stage'])
  assert.deepEqual([...new Set(index.map(v=>v.date.slice(0,4)))].sort().slice(0,5),['2022','2023','2024','2025','2026'])
  const first=await withBroadcasts([],'2026-12-13',core.members,[])
  const prior=first.find(v=>v.id==='bscJoTwnLQI')
  const merged=await withBroadcasts([{...prior,official:true,channel:'tripleS official',broadcast:undefined,dimension:'assemble26'}],'2026-12-13',core.members,[])
  assert.equal(merged.filter(v=>v.broadcast).length,index.length)
  assert.equal(merged.find(v=>v.id===prior.id)?.dimension,'assemble26')
  assert.deepEqual(await withBroadcasts(first,'2026-12-13',core.members,[],'test',async()=>new Response('offline',{status:503})),first)
})
test('broadcaster discovery requires the uploader, program, air date, artist and song',()=>{
  const title='[#최애직캠] tripleS YOON SEOYEON (트리플에스 윤서연) – Baby Flower | 쇼! 음악중심 | MBC260606'
  const check=(s,id='UCe52oeb7Xv_KaJsEzcKXJJg')=>classifyBroadcast(id,'Bh2T-E0oOsg',s,'2026-12-13',core.members,['Baby Flower'])
  assert.equal(check(title).date,'2026-06-06')
  assert.equal(check(title).member,'S01')
  assert.equal(check(title,'other'),null)
  assert.equal(check(title.replace('260606','')),null)
  assert.equal(check(title+' Interview'),null)
  assert.equal(isOfficialMusicVideo('tripleS Official MV'),true)
  for(const bad of ['Official Dance Practice','Special Visual Clip','Official MV Teaser','Official MV Reaction']) assert.equal(isOfficialMusicVideo(bad),false)
})
