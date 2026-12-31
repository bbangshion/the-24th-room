import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { archiveMVIds, regionalMVs, mvSelection, officialChannel, japanChannel, matchesMV, mergeCharts, parseVideoIds } from '../src/data/pulseSources.ts'
import { validMinuteVideos, validPulse } from '../src/data/archivePulse.ts'
import { collectMVMinute } from '../workers/archive-pulse/youtube188.ts'
import { handleArchive } from '../supabase/functions/archive-pulse/index.ts'
import { publicRadar188,fetchCard188 } from '../supabase/functions/objekt-sync/index.ts'
import { combine, pace, projection, recentMV } from '../src/features/pulse15/metrics.ts'

const start=Date.parse('2026-12-31T10:11:00.000Z')
const legacy='ouFe0tHgnss,WkptjgfQA40,uqJ6GDJSyfY'
const old='3TQd2ahq6oU', testKey='not-a-client-secret'
const item=(id,n=50)=>({id,status:{privacyStatus:'public'},snippet:{channelId:regionalMVs.includes(id)?japanChannel:officialChannel,
  title:id===old?'트리플에스(tripleS) ‘Rising’ MV':id+' Official MV',liveBroadcastContent:'none'},
  statistics:{viewCount:String(n)},contentDetails:{duration:'PT3M05S'}})
const all=archiveMVIds.map(id=>item(id))
const simulate=(items,extras=[],calls=[])=>async url=>{
  const u=new URL(url)
  assert.equal(u.searchParams.get('key'),testKey)
  if(!u.pathname.endsWith('/videos'))return Response.json({items:extras.map(videoId=>({contentDetails:{videoId}}))})
  const ids=u.searchParams.get('id').split(',')
  calls.push(ids)
  return Response.json({items:items.filter(x=>ids.includes(x.id))})
}
const minute=(prev,items,n=0,extra=[],calls=[])=>collectMVMinute(archiveMVIds,prev,testKey,new Date(start+n*60000),simulate(items,extra,calls))
test('18.8 upgrades both deployed trios and counts 20 canonical releases in one statistics call',async()=>{
  assert.equal(archiveMVIds.length,20)
  assert.equal(new Set(archiveMVIds).size,20)
  for(const ids of [undefined,'',legacy,archiveMVIds.slice(0,3).join(',')])assert.deepEqual(mvSelection(ids),archiveMVIds)
  assert.equal(parseVideoIds(archiveMVIds.join(',')).length,20)
  assert.throws(()=>parseVideoIds(Array.from({length:51},(_,n)=>String(n).padStart(11,'0')).join(',')))
  const calls=[]
  const a=await minute(null,all,0,[],calls)
  assert.deepEqual(calls,[archiveMVIds])
  assert.equal(a.value.length,20)
  assert.ok(validMinuteVideos(a))
  assert.ok(matchesMV(old,item(old).snippet.title))
  assert.equal(matchesMV('ouFe0tHgnss','Official Dance Practice'),false)
  assert.equal(matchesMV('WkptjgfQA40','Special Visual Clip'),false)
  assert.equal(matchesMV('abcde123456','unverified MV'),false)
})
test('18.8 partial, hidden and corrected videos retain their own clocks and expire',async()=>{
  const a=await minute(null,all)
  const ids=archiveMVIds
  const b=await minute(a,[item(ids[0],49),{...item(ids[1]),status:{privacyStatus:'private'}},
    {...item(ids[2]),snippet:{...item(ids[2]).snippet,channelId:'wrong'}},item(ids[3],51)],2)
  assert.equal(b.value[0].views,49)
  assert.equal(b.value[3].views,51)
  assert.equal(b.value[1].at,a.at)
  assert.equal(b.value[2].at,a.at)
  assert.ok(validMinuteVideos(b))
  assert.equal(recentMV(b.value[1].at,start+120000),false)
  const rows=combine([a,b].map(x=>({...x.value[0],at:x.at})),start+120000)
  assert.equal(projection(pace(rows),start+121000),null)
  await assert.rejects(minute(b,[],3))
  const c=await minute(b,[item(ids[0],52)],4)
  assert.equal(c.value[1].at,a.at)
  const d=await minute(c,[item(ids[0],55)],4326)
  assert.equal(d.value.length,1)
  assert.ok(validMinuteVideos(d))
  assert.equal(validMinuteVideos({...b,value:[{...b.value[0],at:d.at}]}),false)
})
test('18.8 public streams, newly found MVs and short clips stay separate',async()=>{
  const live='11111111abc',next='11111111def',clip='11111111ghi',dup='11111111jkl'
  const on={...item(live),snippet:{...item(live).snippet,liveBroadcastContent:'live'},
    liveStreamingDetails:{actualStartTime:new Date(start-600000).toISOString(),concurrentViewers:'183'}}
  const snap=await minute(null,[...all,on,item(next),{...item(clip),contentDetails:{duration:'PT10S'}},
    {...item(dup),snippet:all[0].snippet}],0,[live,next,clip,dup])
  assert.equal(snap.onAir.shows[0].viewers,183)
  assert.equal(snap.value.length,21)
  assert.equal(snap.value.at(-1).id,next)
  const ended=await minute(snap,[...all,item(next,81),{...on,liveStreamingDetails:{actualEndTime:new Date(start+30000).toISOString()}}],1)
  assert.equal(ended.onAir.shows[0].state,'ended')
  assert.equal(ended.value.at(-1).views,81)
  assert.ok(validMinuteVideos(ended))
})
test('18.8 readings remain bounded on first visit and carry a measured hourly trend',async()=>{
  let snap=null
  for(let n=0;n<=84;n++){
    const items=archiveMVIds.map(id=>item(id,n+200))
    snap=await minute(snap,items,n)
    assert.ok(validMinuteVideos(snap))
  }
  const points=snap.trail.find(s=>s.id===old).points
  const rows=combine([...points,[Date.parse(snap.at),284]].map(([at,views])=>({id:old,title:item(old).snippet.title,views,at:new Date(at).toISOString()})),Date.parse(snap.at))
  assert.equal(pace(rows).rate,60)
  assert.ok(Buffer.byteLength(JSON.stringify(snap))<25000)
})
test('18.8 dashboard build uses the existing minute ticket and never calls YouTube on GET',async()=>{
  const origin='https://abcdefghijklmnopqrst.supabase.co',url=origin+'/functions/v1/archive-pulse'
  const settings={SUPABASE_URL:origin,SUPABASE_SERVICE_ROLE_KEY:'service-test',ARCHIVE_YOUTUBE_API_KEY:testKey,ARCHIVE_YOUTUBE_VIDEO_IDS:legacy}
  const db=new Map(),calls=[]
  let feed=all
  const request=async (url,opts)=>{
    const u=new URL(url)
    if(u.hostname==='www.googleapis.com')return simulate(feed,[],calls)(url)
    if(u.origin!==origin)return Response.json({}, {status:503})
    if(u.pathname.endsWith('claim'))return Response.json(true)
    if(opts.method==='GET')return Response.json([...db.values()])
    const doc=JSON.parse(opts.body)
    const id=doc.id??u.searchParams.get('id').slice(3)
    db.set(id,{...doc,id})
    return Response.json([{version:doc.version}])
  }
  const run=(write,n)=>handleArchive(new Request(url,write?{method:'POST',headers:{'x-archive-cron':crypto.randomUUID()}}:{}),name=>settings[name],request,new Date(start+n*60000))
  await run(true,0)
  feed=[item(old,71)]
  await run(true,1)
  const payload=await (await run(false,1)).json()
  assert.ok(validPulse(payload))
  assert.equal(payload.videos.value.length,20)
  assert.equal(payload.videos.value.find(r=>r.id===old).views,71)
  assert.equal(payload.videos.value[0].at,new Date(start).toISOString())
  assert.doesNotMatch(JSON.stringify(payload),/not-a-client-secret|service-test|googleapis/)
  assert.equal(calls.length,2)
})
test('18.8 chart rechecks advance check time without changing publication or accepting older results',()=>{
  const a={region:'kr',publishedAt:new Date(start).toISOString(),checkedAt:new Date(start).toISOString(),tracks:[]}
  const b={...a,checkedAt:new Date(start+60000).toISOString()}
  assert.deepEqual(mergeCharts(mergeCharts({schema:1,charts:[a]},[b]),[a]).charts,[b])
})
test('18.8 retries transient metadata in the same lease and respects rate limiting and invalid IDs',async()=>{
  const card={attributes:[{trait_type:'Artist',value:'tripleS'},{trait_type:'Season',value:'Divine02'}],name:'Card #123'}
  let calls=0
  const pause=async()=>{}
  const result=await fetchCard188('123',async()=>++calls===1?Response.json({}, {status:503}):Response.json(card),Date.now()+30000,pause)
  assert.equal(calls,2)
  assert.equal(result.label,'Card')
  for(const status of [429,200]){
    calls=0
    await assert.rejects(fetchCard188('123',async()=>{calls++;return Response.json({}, {status})},Date.now()+30000,pause))
    assert.equal(calls,1)
  }
})
test('18.8 radar returns closed minutes only with service-role access and bounded fields',async()=>{
  const db=new PGlite()
  try{
    await db.exec('create role service_role;create role anon;create role authenticated;create schema archive24_private;create table archive24_private.os8_clock(id boolean,since_ms bigint,at_ms bigint);create table archive24_private.os8_flow(edition text,ms bigint,minted integer,sent integer,spun integer)')
    const sql=readFileSync('supabase/functions/objekt-sync/live188.sql','utf8')
    await db.exec(sql)
    await db.exec(sql)
    const now=Math.floor(Date.now()/60000)*60000
    await db.query('insert into archive24_private.os8_clock values(true,$1,$2)',[now-604800000,now+10000])
    await db.query("insert into archive24_private.os8_flow values('a',$1,1,9,1),('a',$2,99,99,99)",[now-60000,now])
    const query="select public.os10_radar188() as data,has_function_privilege('anon','public.os10_radar188()','execute') as viewer,has_function_privilege('service_role','public.os10_radar188()','execute') as server"
    const {rows:[{data,viewer,server}]}=await db.query(query)
    assert.equal(viewer,false)
    assert.equal(server,true)
    data.rows[0].address='omitted'
    const clean=publicRadar188(data)
    assert.equal(clean.through,now)
    assert.deepEqual(clean.rows,[{key:'a',sent:9,prior:0,minted:1,priorMints:0,spun:1}])
  }finally{await db.close()}
})

import { updateSocial188,readSocial188 } from '../workers/archive-pulse/instagram188.ts'
import { parseInstagram } from '../src/data/instagramSchema.mjs'
test('18.8 Meta stays opt-in, projects public items, pauses on usage limits and never sends tokens to the user',async()=>{
  const now=new Date(start),state={resume_ms:0}
  const settings={ARCHIVE_IG_TOKEN:'only-server-credential',ARCHIVE_IG_USER_ID:'1234512345'}
  const db=async(route,method,body)=>{
    if(method==='PATCH'){Object.assign(state,body);return Response.json([{id:1}])}
    return Response.json([state])
  }
  let calls=0
  const request=async(u,opts)=>{
    calls++
    assert.equal(opts.headers.authorization,'Bearer only-server-credential')
    assert.equal(new URL(u).hostname,'graph.facebook.com')
    const card={media_type:'CAROUSEL_ALBUM',timestamp:now.toISOString(),permalink:'https://instagram.com/p/test188/',caption:'official',
      children:{data:[{media_type:'IMAGE',media_url:'https://scontent.cdninstagram.com/a.jpg'},{media_type:'IMAGE',media_url:'https://scontent.cdninstagram.com/b.jpg'}]}}
    return Response.json({business_discovery:{username:'triplescosmos',media:{data:[card],paging:{next:'only-server-credential'}}}},
      {headers:{'x-app-usage':'{"call_count":81}'}})
  }
  await updateSocial188(db,()=>undefined,now,request)
  assert.equal(calls,0)
  await updateSocial188(db,k=>settings[k],now,request)
  await updateSocial188(db,k=>settings[k],new Date(start+60000),request)
  assert.equal(calls,1)
  const data=await readSocial188(db,k=>settings[k],now)
  assert.equal(parseInstagram(data).items[0].assets.length,2)
  assert.doesNotMatch(JSON.stringify(data),/only-server-credential|1234512345/)
  assert.equal(await readSocial188(db,k=>settings[k],new Date(start+1860000)),null)
})
