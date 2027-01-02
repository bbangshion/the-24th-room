import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {api223, atom223, sync223} from '../src/features/desk221/sync223.mjs'

const playlist='PLNvNnMPXeHEDrG9RFLGoyNcDnXBsqLS2V'
const owner='UC5CR5fN2QtsKMnGXqr0UgVA'
const now=Date.parse('2027-01-03T10:00:00Z')
const id='3HTZLO2740c'
const stamp='2027-01-02T12:23:47+00:00'
const title='270102 &#x1f497; &amp; WAV | 시온 서아 코스모 라이브 | ShiOn SeoAh Cosmo LIVE'
const entry=(video=id,published=stamp)=>`<entry><yt:channelId>${owner}</yt:channelId><yt:videoId>${video}</yt:videoId><title>${title}</title><published>${published}</published><media:description>Hosts / 호스트: ShiOn (시온), SeoAh (서아)\nprivate link</media:description></entry>`
const feed=entries=>`<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"><yt:channelId>${owner}</yt:channelId><yt:playlistId>${playlist}</yt:playlistId>${entries}</feed>`
const api=(videoId=id,videoPublishedAt=stamp)=>({
  status:{privacyStatus:'public'},
  snippet:{playlistId:playlist,channelId:owner,videoOwnerChannelId:owner,title:'270102 반가워 | 시온 서아 코스모 라이브 | ShiOn SeoAh Cosmo LIVE',resourceId:{videoId},publishedAt:'2027-01-03T10:00:00Z'},
  contentDetails:{videoId,videoPublishedAt}
})
async function tmp(t) {
  const dir=await mkdtemp(join(tmpdir(),'cosmo-replay-'))
  t.after(()=>rm(dir,{force:true,recursive:true}))
  return join(dir,'replay.json')
}

test('Feed decodes metadata and rejects invalid owners, dates, duplicates and incomplete XML',()=>{
  const xml=feed(entry()+entry()+entry('bad')+entry('a1234567890','2026-11-31T10:00:00Z')+entry('b1234567890','2031-01-01T00:00:00Z'))
  const result=atom223(xml,now)
  assert.equal(result.length,1)
  assert.match(result[0].title,/💗 & WAV/)
  assert.deepEqual(result[0].hosts,['S20','S23'])
  assert.equal(result[0].publishedAt,'2027-01-02T12:23:47.000Z')
  for(const bad of [xml.slice(0,-5),xml.replace(playlist,'other'),xml.replace(owner,'other'),feed(entry().replace(owner,'other')),xml.replace('</entry>',''),'<html>blocked</html>']){
    assert.deepEqual(atom223(bad,now),[])
  }
})
test('API accepts public entries from the expected owner and uses publication, not playlist-add time',()=>{
  const wrong=api('a1234567890')
  wrong.snippet.videoOwnerChannelId='wrong'
  const hidden=api('b1234567890')
  hidden.status.privacyStatus='unlisted'
  const data=api223({items:[wrong,hidden,api(),api()]},now)
  assert.equal(data.length,1)
  assert.equal(data[0].publishedAt,'2027-01-02T12:23:47.000Z')
})
test('API outage falls back to Atom, keeps recent older rows only and skips unchanged writes',async t=>{
  const file=await tmp(t)
  const first=await sync223({file,key:'test-only',now,fetcher:async(url,opts)=>{
    assert.ok(!url.includes('test-only') && opts.headers['X-Goog-Api-Key']==='test-only')
    return Response.json({items:[api(),api('b1234567890','2027-01-01T00:00:00Z'),api('a1234567890','2026-11-01T00:00:00Z')]})
  }})
  assert.deepEqual(first,{changed:true,source:'api',count:3})
  const opts={file,now,key:'test-only',fetcher:async(url,{headers})=>{
    if(url.includes('googleapis.com')) return new Response('unavailable',{status:403})
    assert.deepEqual(headers,{})
    return new Response(feed(entry('e1234567890')))
  }}
  assert.deepEqual(await sync223(opts),{changed:true,source:'atom',count:2})
  const saved=await readFile(file,'utf8')
  assert.deepEqual(JSON.parse(saved).items.map(x=>x.id),['e1234567890','b1234567890'])
  assert.doesNotMatch(saved,/private link|test-only|description/)
  assert.equal((await sync223({...opts,now:now+5000})).changed,false)
  for(const fetcher of [async()=>{throw Error('offline')},async()=>new Response(feed('')),async()=>new Response('denied',{status:429})]){
    assert.equal((await sync223({...opts,fetcher})).source,'unavailable')
  }
  assert.equal(await readFile(file,'utf8'),saved)
})
