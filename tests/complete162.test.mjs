import { test } from 'node:test'
import assert from 'node:assert/strict'
import {fetchDiscoveryPage} from '../scripts/sync-instagram.mjs'
import {compareEditions,connectPrints,corroborate} from '../scripts/lib/complete162.mjs'
import book from '../src/features/exhibition/prints.json' with {type:'json'}
import core from '../src/data/core.json' with {type:'json'}
const first='https://scontent.cdninstagram.com/media/cover.jpg'
const opts={token:'test_ig_token',owner:'1234567',history:true,expanded:true,now:new Date('2026-12-30T00:00:00Z')}
async function read(shift=false){
  const item={id:'30333332',permalink:'https://www.instagram.com/p/Album_162/',timestamp:'2026-12-21T00:00:00Z',media_type:'CAROUSEL_ALBUM',media_url:first}
  let n=0
  const r=await fetchDiscoveryPage({...opts,fetcher:async url=>{
    n++
    const data=n===1?[item]:[{...item,id:shift?'00001':item.id,children:{data:[
      {id:'1',media_type:'IMAGE',media_url:first},{id:'2',media_type:'VIDEO',media_url:'https://scontent.cdninstagram.com/media/two.mp4'}]}}]
    return Response.json({business_discovery:{username:'triplescosmos',media:{data,paging:{cursors:{after:n===1?'first':'second'}}}}})
  }})
  assert.equal(n,2);assert.equal(r.after,'first')
  return r.snapshot.items[0].assets
}
test('16.1 keeps the original cursor and refuses mismatched children',async()=>{
  assert.deepEqual((await read()).map(x=>x.kind),['image','video'])
  assert.equal((await read(true)).length,1)
})
test('16.1 exact ANDLESS match and safe partial source comparison',()=>{
  const all=Object.keys(book).map(m=>{
    const [,date,source]=book[m].find(p=>p[5]==='concept')
    return {members:[m],date,source,id:'andless-reference-'+m.toLowerCase()}
  })
  const wrong={...all[0],source:'https://example.com/other'}
  assert.equal(connectPrints([...all,wrong]),24);assert.equal(wrong.image,undefined)
  assert.equal(connectPrints(all),0)
  assert.deepEqual(compareEditions([{id:'new'}],[{id:'old'}]),{added:['new'],retained:['old']})
})
test('16.1 full shots, mismatched tags, rosters and uncertain videos stay uncredited',()=>{
  const title='트리플에스 카에데 Kaede MOON 세로크롭 직캠'
  const rows=[{}, {tagged:['S02']},{title:'풀샷 '+title},{descriptionState:'roster'},{title:'tripleS Chicago group B fancam'}].map(x=>({members:[],id:'fancam00001',date:'2026-10-11',title,kind:'fancam',...x}))
  assert.equal(corroborate(rows,core.members,'2026-12-30'),1)
  assert.deepEqual(rows[0].members,['S09'])
  assert.ok(rows.slice(1).every(x=>!x.members.length))
})
