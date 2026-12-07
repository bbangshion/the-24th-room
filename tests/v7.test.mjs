import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fetchDiscovery,normalizeDiscovery,syncInstagram } from '../scripts/sync-instagram.mjs'
import { instagramAsset,instagramPermalink,parseInstagram } from '../src/data/instagramSchema.mjs'

const now=new Date('2026-12-07T08:20:00Z')
const image='https://scontent.cdninstagram.com/v/sample.webp'
const row={id:'7890011',permalink:'https://www.instagram.com/p/ArchiveTest1/',media_type:'CAROUSEL_ALBUM',
  caption:'사진과 문구\n#tripleS',timestamp:'2026-12-06T15:40:00+0000',
  children:{data:[{media_type:'IMAGE',media_url:image+'?oe=1111'},{media_type:'VIDEO',thumbnail_url:image}]}}
const payload=(item=row)=>({business_discovery:{username:'triplescosmos',media:{data:[item]}}})
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}})

test('official discovery preserves captions, KST dates, carousel order and omitted video URLs',()=>{
  const feed=normalizeDiscovery(payload(),now)
  assert.equal(feed.syncedAt,now.toISOString())
  assert.equal(feed.items[0].day,'2026-12-07')
  assert.equal(feed.items[0].caption,row.caption)
  assert.deepEqual(feed.items[0].assets.map(asset=>asset.kind),['image','video'])
  assert.equal(feed.items[0].assets[1].preview,image)
  assert.equal(feed.items[0].assets[1].original,undefined)
  assert.throws(()=>normalizeDiscovery({business_discovery:{username:'another_account',media:{data:[]}}},now))
  assert.throws(()=>normalizeDiscovery(payload({...row,timestamp:'invalid'}),now))
})

test('snapshot matches provider hosts and discards authentication URLs and arbitrary post links',()=>{
  assert.equal(instagramAsset('https://cdninstagram.com.example.org/image.webp'),undefined)
  assert.equal(instagramAsset(image+'?access_token=secret'),undefined)
  assert.equal(instagramPermalink('https://www.instagram.com:3000/p/ArchiveTest1/'),null)
  assert.equal(instagramPermalink(row.permalink+'?utm_source=test')?.url,row.permalink)
  const feed=normalizeDiscovery(payload(),now)
  assert.equal(parseInstagram({...feed,items:[feed.items[0],feed.items[0]]}),null)
})

test('discovery retries optional fields once and keeps the token out of URL parameters',async()=>{
  const requests=[]
  const result=await fetchDiscovery({owner:'12345678',token:'test-access',now,
    fetcher:(url,options)=>{
      requests.push({url,options})
      return requests.length===1?reply({error:{code:100}},400):reply(payload())
    }})
  assert.equal(result.items.length,1)
  assert.equal(requests.length,2)
  for(const request of requests) {
    assert.equal(request.url.hostname,'graph.facebook.com')
    assert.ok(!request.url.href.includes('test-access'))
    assert.equal(request.options.headers.authorization,'Bearer test-access')
    assert.equal(request.options.redirect,'error')
  }
  assert.match(requests[0].url.searchParams.get('fields'),/children/)
  assert.doesNotMatch(requests[1].url.searchParams.get('fields'),/children/)
})

test('identical polls avoid rebuilds, caption edits publish and API outages retain the last snapshot',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'archive-ig-'))
  try {
    const output=join(folder,'instagram.json')
    const options={output,owner:'12345678',token:'test-access',now}
    const first=await syncInstagram({...options,fetcher:()=>reply(payload())})
    assert.deepEqual(first,{changed:true,warning:'',count:3,synced:true})
    const bytes=await readFile(output)
    const repeated=await syncInstagram({...options,now:new Date(+now+900_000),fetcher:()=>reply(payload())})
    assert.equal(repeated.changed,false)
    const failure=await syncInstagram({...options,fetcher:()=>reply({error:{code:190}},401)})
    assert.deepEqual(failure,{changed:false,warning:'META_190',count:3,synced:false})
    assert.deepEqual(await readFile(output),bytes)
    const edited=await syncInstagram({...options,fetcher:()=>reply(payload({...row,caption:'새 문구'}))})
    assert.equal(edited.changed,true)
    assert.equal(JSON.parse(await readFile(output,'utf8')).items.find(post=>post.id==='ArchiveTest1').caption,'새 문구')
  } finally { await rm(folder,{recursive:true,force:true}) }
})
