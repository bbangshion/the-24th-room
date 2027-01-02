import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {channel} from '../content/curation.mjs'
import {assessUploads,readUploads,rssMetadata} from '../src/features/sources216/probe-video.mjs'
import {plan} from '../scripts/sync-blog.mjs'
import {normalizeDiscovery,syncInstagram} from '../scripts/sync-instagram.mjs'

const now=new Date('2027-01-03T00:00:00Z')
const recent='2027-01-02T12:15:00Z'
const old='2027-01-01T09:10:00Z'
const id='AA8_4-4532z'
const saved=[{id:'AA8_4-4532a',rss:true,published:old,alternateIds:['AA8_4-4532b']}]
const entry=(video=id,date=recent,owner=channel)=>'<entry><yt:videoId>'+video+'</yt:videoId><yt:channelId>'+owner+'</yt:channelId><published>'+date+'</published></entry>'
const feed=body=>'<feed><yt:channelId>'+channel.slice(2)+'</yt:channelId>'+body+'</feed>'
test('Only a fresh previously unseen upload can promote a quick run',()=>{
  const check=body=>assessUploads(rssMetadata(feed(body),channel,now),saved,now)
  assert.deepEqual(check(entry()+entry()),{status:'ok',needed:true})
  assert.equal(rssMetadata(feed(entry()+entry()),channel,now).length,1)
  assert.deepEqual(check(entry(saved[0].id,old)+entry(saved[0].alternateIds[0])+entry(id,'2027-03-10T00:00:00Z')),{status:'ok',needed:false})
  assert.deepEqual(check(entry(id,'2026-12-31T01:00:00Z')),{status:'stale',needed:false})
  assert.equal(check(entry(saved[0].id,old)+entry(id,'2026-12-31T01:00:00Z')).needed,false)
  const atom='<feed><author><uri>https://www.youtube.com/channel/'+channel+'</uri></author>'+entry()+'</feed>'
  assert.equal(rssMetadata(atom,channel,now)[0].id,id)
  assert.throws(()=>rssMetadata(atom.replace('<author>','<yt:channelId>other</yt:channelId><author>'),channel,now))
  for(const body of ['',entry(id,'2026-11-31T00:00:00Z'),entry(id,old,'unexpected'),entry()+entry(id,old),entry().slice(0,-8)])assert.throws(()=>check(body))
})
test('Data API fallback is restricted to the public uploads playlist and keeps the key off URLs',async()=>{
  const requests=[]
  const item={snippet:{title:'A public upload',videoOwnerChannelId:channel},contentDetails:{videoId:id,videoPublishedAt:recent},status:{privacyStatus:'public'}}
  const result=await readUploads({now,key:'fake-key',previous:saved,fetcher:async(url,opts)=>{
    assert.equal(url.includes('fake-key'),false)
    requests.push(url)
    if(requests.length===1){
      assert.equal(opts.headers['X-Goog-Api-Key'],undefined)
      return new Response('Unavailable',{status:503})
    }
    assert.equal(opts.headers['X-Goog-Api-Key'],'fake-key')
    assert.equal(new URL(url).searchParams.get('playlistId'),'UU'+channel.slice(2))
    return Response.json({items:[item,{...item,status:{privacyStatus:'private'}},{...item,snippet:{videoOwnerChannelId:'other'}}]})
  }})
  assert.equal(result.needed,true)
  assert.equal(result.via,'api')
  assert.equal(result.value.length,1)
  assert.equal(requests.length,2)
})
test('Unusable feeds keep the archive, alternate verified playlist RSS can recover',async()=>{
  const retained=await readUploads({now,previous:saved,fetcher:async()=>new Response(feed(entry(id,'2026-12-30T00:00:00Z')))})
  assert.equal(retained.status,'stale')
  assert.equal(retained.needed,false)
  assert.equal((await readUploads({now,fetcher:async()=>new Response('bad')})).status,'failed')
  const r=await readUploads({now,fetcher:async url=>new Response(url.includes('playlist_id=')?feed(entry()):'')})
  assert.equal(r.via,'playlist')
  assert.equal(r.needed,true)
})
test('A cached blog listing cannot replace more recent photos, new edits lead a bounded sync',()=>{
  const previous={id:'123456',slug:'album-123456',modified:'2027-01-02'}
  const older={...previous,modified:'2026-12-30'}
  assert.throws(()=>plan([older],[previous]),/STALE_BLOG/)
  assert.equal(plan([{...older,id:'654321'},previous],[]).jobs[0].id,previous.id)
})
const post={media_type:'IMAGE',permalink:'https://www.instagram.com/p/Demo216test/',timestamp:recent,
  media_url:'https://scontent.cdninstagram.com/v/photo.jpg'}
const page=(...data)=>({business_discovery:{username:'triplescosmos',media:{data}}})
test('Instagram keeps the richest duplicate and rejects conflicting IDs',()=>{
  const result=normalizeDiscovery(page(post,{...post,media_url:undefined}),now)
  assert.equal(result.items.length,1)
  assert.equal(result.items[0].assets.length,1)
  assert.throws(()=>normalizeDiscovery(page(post,{...post,timestamp:old}),now),/DISCOVERY_CONFLICT/)
})
test('Empty and superseded Instagram reads leave the verified snapshot unchanged',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'media216-'))
  try{
    const output=join(dir,'instagram.json')
    const run=(...rows)=>syncInstagram({output,owner:'12345678',token:'fake-token',now,fetcher:async()=>Response.json(page(...rows))})
    assert.equal((await run(post)).synced,true)
    const savedBytes=await readFile(output)
    assert.equal((await run()).warning,'EMPTY_DISCOVERY')
    assert.equal((await run({...post,timestamp:old})).warning,'DISCOVERY_STALE')
    assert.deepEqual(await readFile(output),savedBytes)
  }finally{await rm(dir,{recursive:true,force:true})}
})
