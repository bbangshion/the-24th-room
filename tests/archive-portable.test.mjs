import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { updatePages, priorPages } from '../scripts/archive-os/pagesLive.ts'
import { supabaseStorageCredentials, signedR2Request } from '../scripts/archive-os/r2.ts'
import { officialChannel } from '../src/data/pulseSources.ts'
import { validPagesReading, validPulse } from '../src/data/archivePulse.ts'
import { storageBase } from '../src/data/archiveLive.ts'
import { edgeSource, targetEdge } from '../scripts/archive-os/exportEdge.mjs'
import { setupSql, handleArchive } from '../supabase/functions/archive-pulse/index.ts'

const origin='https://abcdefghijklmnopqrst.supabase.co'
const at=new Date('2026-12-01T03:01:00.000Z')
const settings={ARCHIVE_YOUTUBE_API_KEY:'local-test-key',ARCHIVE_YOUTUBE_VIDEO_IDS:'ouFe0tHgnss'}
const item={id:settings.ARCHIVE_YOUTUBE_VIDEO_IDS,snippet:{title:'Official MV',channelId:officialChannel},
  status:{privacyStatus:'public'},statistics:{viewCount:'21562'}}
async function temp(t) {
  const dir=await mkdtemp(join(tmpdir(),'archive-24-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  return join(dir,'reading.json')
}
const read=async file=>JSON.parse(await readFile(file,'utf8'))
const official=async ()=>Response.json({items:[item]})
const empty=async ()=>Response.json({items:[]})

test('GitHub Pages checks video IDs and retains the earlier count on invalid, blank or expired responses',async t=>{
  const path=await temp(t)
  const update=(date,fetcher,env=settings)=>updatePages(env,new Map(),date,fetcher,path)
  assert.deepEqual(await update(at,official),{enabled:true,changed:true})
  const data=await read(path)
  assert.ok(validPagesReading(data))
  assert.equal(data.observations.videos.value[0].views,21562)
  assert.ok(!JSON.stringify(data).includes(settings.ARCHIVE_YOUTUBE_API_KEY))
  for (const fail of [empty,async()=>Response.json({items:[{...item,id:'01234567890'}]}),async()=>{throw new Error('timeout')}]) {
    assert.deepEqual(await update(new Date(+at+900000),fail),{enabled:true,changed:false})
    assert.deepEqual(await read(path),data)
  }
  await update(new Date(+at+73*3600000),empty)
  assert.equal((await read(path)).observations.videos,null)
  await update(at,official)
  await update(at,empty,{...settings,ARCHIVE_YOUTUBE_VIDEO_IDS:'WkptjgfQA40'})
  assert.equal((await read(path)).observations.videos,null)
  assert.deepEqual(await update(at,official,{}),{enabled:false,changed:false})
})

test('Pages restores a validated deployment when the runner cache is missing or broken',async t=>{
  const path=await temp(t)
  await updatePages(settings,new Map(),at,official,path)
  const good=await read(path)
  await writeFile(path,'{bad')
  const fromRemote=await priorPages(path,'https://example.org/sub/',async (url,init)=>{
    assert.equal(url.href,'https://example.org/sub/data/archive-os/pages-live.json')
    assert.equal(init.headers.has('authorization'),false)
    return Response.json(good)
  })
  assert.deepEqual(fromRemote,good)
  assert.equal((await priorPages(path,'https://example.org/',empty)).observations.videos,null)
})

test('Verified Objekt windows strip raw fields, reject empty data, and stay isolated by chain',async t=>{
  const path=await temp(t)
  const totals={minted:3,sent:null,spun:null}
  const zero={minted:0,sent:null,spun:null}
  const data={schema:1,chain:'Verified',through:at.toISOString(),source:'https://example.org',recent:[],privateField:'drop-me',
    windows:[{period:'24h',members:[],seasons:[],previous:null,buckets:[totals,...Array(23).fill(zero)],totals}]}
  const config={ARCHIVE_OBJEKT_ACTIVITY_URL:'https://example.org/feed',ARCHIVE_OBJEKT_CHAIN:data.chain}
  const update=(value,cfg=config)=>updatePages(cfg,new Map(),at,async()=>Response.json(value),path)
  await update(data)
  const first=await read(path)
  assert.equal(first.activity.windows[0].totals.minted,3)
  assert.ok(!JSON.stringify(first).includes('drop-me'))
  await update([])
  assert.deepEqual(await read(path),first)
  await update(data,{...config,ARCHIVE_OBJEKT_CHAIN:'Other'})
  assert.equal((await read(path)).activity,null)
})

test('Supabase S3 requests bind bucket, project, time and region without disclosing secrets in public paths',()=>{
  const env={ARCHIVE_SUPABASE_URL:origin,ARCHIVE_SUPABASE_BUCKET:'archive24-media',ARCHIVE_SUPABASE_REGION:'ap-northeast-2',
    ARCHIVE_SUPABASE_ACCESS_KEY_ID:'supabase-demo-id',ARCHIVE_SUPABASE_SECRET_ACCESS_KEY:'test-signing-only'}
  const cfg=supabaseStorageCredentials(env)
  assert.ok(storageBase(cfg.publicBase))
  assert.equal(cfg.publicBase,origin+'/storage/v1/object/public/archive24-media')
  assert.equal(storageBase(cfg.publicBase+'/../other'),false)
  assert.throws(()=>supabaseStorageCredentials({...env,ARCHIVE_SUPABASE_URL:origin+'.other.net'}))
  const request=signedR2Request(cfg,'PUT','archive-os/media/sample.mp4',at,Buffer.from('data'))
  assert.equal(request.url.href,'https://abcdefghijklmnopqrst.storage.supabase.co/storage/v1/s3/archive24-media/archive-os/media/sample.mp4')
  assert.match(request.headers.get('authorization'),/20261201\/ap-northeast-2\/s3\/aws4_request/)
  assert.ok(!cfg.publicBase.includes(cfg.secret))
})

test('Dashboard source is current. Generated SQL points to this project, uses RLS and consumes tickets once',async()=>{
  assert.equal(await readFile(targetEdge,'utf8'),await edgeSource())
  assert.throws(()=>setupSql(origin+"/'"))
  const sql=setupSql(origin)
  assert.ok(sql.includes(origin+'/functions/v1/archive-pulse'))
  assert.match(sql,/enable row level security/)
  assert.match(sql,/delete from archive24_private.tickets where id=\$1/)
  assert.match(sql,/cron\.schedule\('archive24-refresh','\* \* \* \* \*'/)
  assert.doesNotMatch(sql,/SUPABASE_SECRET_KEYS|ARCHIVE_YOUTUBE_API_KEY|service_role_key/i)
})

test('Supabase GET never runs ingestion. POST needs a single-use ticket, writes conditionally and retains the last good sample',async()=>{
  const secrets={...settings,SUPABASE_URL:origin,SUPABASE_SECRET_KEYS:JSON.stringify({default:'not-public'})}
  const url=origin+'/functions/v1/archive-pulse'
  const used=new Set()
  let stored, polls=0, feed=official, calls=0, patches=0
  async function simulate(input,init) {
    calls++
    const uri=new URL(input)
    if (uri.hostname==='www.googleapis.com') {
      polls++
      assert.equal(uri.searchParams.get('id'),item.id)
      return feed()
    }
    assert.equal(uri.origin,origin)
    assert.equal(init.headers.get('apikey'),'not-public')
    const body=init.body?JSON.parse(init.body):null
    if (uri.pathname.endsWith('/rpc/archive24_claim')) {
      if (used.has(body.ticket)) return Response.json(false)
      used.add(body.ticket)
      return Response.json(true)
    }
    assert.equal(uri.pathname,'/rest/v1/archive24_readings')
    if (init.method==='GET') return Response.json(stored?[stored]:[])
    if (init.method==='PATCH') {
      patches++
      assert.equal(uri.searchParams.get('version'),'eq.'+stored.version)
      if (patches===1) return Response.json([])
    }
    stored={...stored,...body}
    return Response.json([{version:stored.version}])
  }
  const invoke=(ticket,when=at)=>handleArchive(new Request(url,ticket===undefined?{}:{method:'POST',headers:{'x-archive-cron':ticket}}),
    name=>secrets[name],simulate,when)
  assert.equal((await invoke('')).status,403)
  assert.equal(calls,0)
  const installer=await handleArchive(new Request(url+'/setup.sql'),n=>secrets[n],simulate)
  assert.equal(await installer.text(),setupSql(origin))
  assert.equal(calls,0)
  assert.equal((await (await invoke()).json()).videos,null)
  assert.equal(polls,0)
  const first=crypto.randomUUID()
  assert.equal((await invoke(first)).status,204)
  assert.equal((await invoke(first)).status,403)
  assert.equal(polls,1)
  assert.equal((await invoke(crypto.randomUUID(),new Date(+at+60000))).status,204)
  assert.equal(patches,2)
  feed=empty
  await invoke(crypto.randomUUID(),new Date(+at+120000))
  const result=await invoke(undefined,new Date(+at+180000))
  const payload=await result.json()
  assert.ok(validPulse(payload))
  assert.equal(payload.videos.at,new Date(+at+60000).toISOString())
  assert.equal(payload.videos.value[0].views,21562)
  assert.doesNotMatch(JSON.stringify(payload),/not-public|local-test-key|archive24_readings/)
  assert.equal(result.headers.get('access-control-allow-origin'),'*')
  assert.equal((await (await invoke(undefined,new Date(+at+73*3600000))).json()).videos,null)
})
