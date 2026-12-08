import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fetchDiscovery,fetchDiscoveryPage,normalizeDiscovery,syncInstagram } from '../scripts/sync-instagram.mjs'
import { syncInstagramHistory } from '../scripts/lib/instagram-history.mjs'
import { availableInstagramAsset,instagramAsset,instagramPermalink,parseInstagram,parseInstagramHistory,parseInstagramMonth } from '../src/data/instagramSchema.mjs'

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

const historyPage=(data,after)=>({business_discovery:{username:'triplescosmos',media:{data,
  ...(after?{paging:{next:'https://graph.facebook.com/next',cursors:{after}}}:{})}}})
const earlyReel={id:'7890012',permalink:'https://www.instagram.com/reel/ArchiveTest2/',media_type:'VIDEO',
  caption:'공식 릴스',timestamp:'2023-06-17T10:00:00Z'}

test('history walks cursors, deduplicates posts and writes independently validated monthly files',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'archive-ig-history-'))
  try {
    const requests=[]
    const pages=[historyPage([row],'PageOne=='),historyPage([],'PageTwo=='),historyPage([row,earlyReel])]
    const readPage=({after,signal})=>fetchDiscoveryPage({after,signal,history:true,owner:'12345678',token:'test-access',now,
      fetcher:(url,options)=>{
        assert.equal(options.headers.authorization,'Bearer test-access')
        assert.equal(url.searchParams.has('access_token'),false)
        requests.push(url.searchParams.get('fields'))
        return reply(pages.shift())
      }})
    const first=await syncInstagramHistory({folder,now,scan:true,readPage})
    assert.deepEqual(first,{changed:true,warning:'',count:2,complete:true})
    assert.equal(requests.length,3)
    assert.doesNotMatch(requests[0],/\.after\(/)
    assert.match(requests[1],/\.limit\(100\)\.after\(PageOne==\)/)
    assert.match(requests[2],/\.after\(PageTwo==\)/)
    assert.doesNotMatch(requests[0],/children/)
    const indexBytes=await readFile(join(folder,'index.json'),'utf8')
    assert.doesNotMatch(indexBytes,/PageOne|PageTwo|test-access/)
    const index=parseInstagramHistory(JSON.parse(indexBytes))
    assert.deepEqual(index.months,[{month:'2026-12',count:1},{month:'2023-06',count:1}])
    const reel=parseInstagramMonth(JSON.parse(await readFile(join(folder,'2023-06.json'),'utf8')))
    assert.equal(reel.items[0].permalink,earlyReel.permalink)
    assert.deepEqual(reel.items[0].assets,[])
    const repeated=await syncInstagramHistory({folder,now:new Date(+now+900_000),scan:true,readPage:()=>assert.fail('History scanned again immediately')})
    assert.equal(repeated.changed,false)
  } finally { await rm(folder,{recursive:true,force:true}) }
})

test('partial history survives throttling and expired URLs fall back to the original post',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'archive-ig-retry-'))
  try {
    const latest=normalizeDiscovery(payload(),now)
    const run=await syncInstagramHistory({folder,now,recent:latest,scan:true,readPage:({after})=>{
      assert.equal(after,undefined)
      return {snapshot:normalizeDiscovery(payload(earlyReel),now),after:'FirstPage',nearLimit:true}
    }})
    assert.deepEqual(run,{changed:true,warning:'HISTORY_RATE_LIMIT',count:2,complete:false})
    const retried=await syncInstagramHistory({folder,now:new Date(+now+3600_000),scan:true,readPage:({after})=>{
      assert.equal(after,undefined)
      return {snapshot:normalizeDiscovery(payload(),now),after:undefined,nearLimit:false}
    }})
    assert.equal(retried.complete,true)
    assert.equal(retried.count,2)
    const noChange=await syncInstagramHistory({folder,now:new Date(+now+4000_000),recent:latest})
    assert.equal(noChange.changed,false)
    const past=(Math.floor(+now/1000)-10).toString(16)
    assert.equal(availableInstagramAsset(image+'?oe='+past,+now),undefined)
    assert.equal(availableInstagramAsset(image,+now),image)
  } finally { await rm(folder,{recursive:true,force:true}) }
})

test('a historical Meta carousel replaces its curated copy without inheriting curated asset hosts',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'archive-ig-provenance-'))
  try {
    const curated=parseInstagram(JSON.parse(await readFile(new URL('../content/instagram-posts.json',import.meta.url),'utf8')))
    const original=curated.items.find(post=>post.kind==='carousel' && post.assets.length>1)
    assert.ok(original,'The bundled curation must include a carousel with archived thumbnails')
    const incoming=normalizeDiscovery(payload({media_type:'CAROUSEL_ALBUM',permalink:original.permalink,
      timestamp:original.day+'T02:00:00Z',caption:'Official caption',media_url:image}),now)
    await syncInstagramHistory({folder,now,recent:curated})
    const result=await syncInstagramHistory({folder,now,scan:true,readPage:async()=>({snapshot:incoming})})
    assert.deepEqual(result,{changed:true,warning:'',count:curated.items.length,complete:true})
    const snapshot=parseInstagramMonth(JSON.parse(await readFile(join(folder,original.day.slice(0,7)+'.json'),'utf8')))
    const updated=snapshot.items.find(post=>post.id===original.id)
    assert.equal(updated.source,'meta')
    assert.equal(updated.caption,'Official caption')
    assert.equal(updated.assets.length,1)
    assert.equal(updated.assets[0].original,image)
  } finally { await rm(folder,{recursive:true,force:true}) }
})

test('an invalid staged history snapshot leaves the verified months available for deployment',async()=>{
  const folder=await mkdtemp(join(tmpdir(),'archive-ig-retain-'))
  try {
    const valid=normalizeDiscovery(payload(),now)
    await syncInstagramHistory({folder,now,recent:valid})
    const indexPath=join(folder,'index.json')
    const monthPath=join(folder,valid.items[0].day.slice(0,7)+'.json')
    const before=await Promise.all([readFile(indexPath,'utf8'),readFile(monthPath,'utf8')])
    const invalid={...valid,items:[{...valid.items[0],assets:[{kind:'image',original:'https://example.com/unexpected.jpg'}]}]}
    const result=await syncInstagramHistory({folder,now,scan:true,readPage:async()=>({snapshot:invalid})})
    assert.deepEqual(result,{changed:false,warning:'INVALID_INSTAGRAM_HISTORY_OUTPUT',count:1,complete:false})
    assert.deepEqual(await Promise.all([readFile(indexPath,'utf8'),readFile(monthPath,'utf8')]),before)
  } finally { await rm(folder,{recursive:true,force:true}) }
})
