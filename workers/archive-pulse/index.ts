import { collectMVMinute } from './youtube188.ts'
import { mediaBase, publicHttps } from '../../src/data/archiveLive.ts'
import { chartRegions, validMinuteVideos, liveMeasurement, pulseLimit, pulsePath, validCharts, validObjektActivity } from '../../src/data/archivePulse.ts'
import type { ActivityCounts, ChartSnapshot, ObjektActivity, PulseSnapshot } from '../../src/data/archivePulse.ts'
import { fetchAppleChart, fetchOfficialViews, mergeCharts, mvSelection, archiveMVIds, pulseJson } from '../../src/data/pulseSources.ts'

interface R2Object {
  readonly size: number
  readonly httpEtag: string
  json(): Promise<unknown>
}

interface PulseBucket {
  get(key: string): Promise<R2Object | null>
  put(key: string, value: string, options: { onlyIf: Headers; httpMetadata: {contentType: string} }): Promise<unknown>
}

export interface Env {
  readonly PULSE_STORE: PulseBucket
  readonly YOUTUBE_KEY?: string
  readonly VIDEO_IDS?: string
  readonly OBJEKT_ACTIVITY_URL?: string
  readonly OBJEKT_ACTIVITY_TOKEN?: string
  readonly OBJEKT_CHAIN?: string
  readonly SITE_ORIGIN?: string
}

const keys = {
  videos:'archive-os/pulse/v1/videos.json',
  charts:'archive-os/pulse/v1/charts.json',
  objekt:'archive-os/pulse/v1/objekt.json',
} as const
const jsonHeaders = {httpMetadata:{contentType:'application/json'}}

async function saved<T>(bucket: PulseBucket, key: string, valid: (value: unknown) => value is T) {
  const row = await bucket.get(key)
  if (!row || row.size>pulseLimit) return {row,value:null}
  const value = await row.json().catch(()=>null)
  return {row,value:valid(value)?value:null}
}

async function commit<T>(bucket: PulseBucket, key: string, valid:(value: unknown) => value is T, make: (old: T|null) => T|null) {
  for (let attempt=0; attempt<3; attempt++) {
    const previous = await saved(bucket,key,valid)
    const next = make(previous.value)
    if (!next || next===previous.value) return
    if (!valid(next)) throw new Error('Invalid pulse snapshot')
    const body = JSON.stringify(next)
    if (new TextEncoder().encode(body).byteLength>pulseLimit) throw new Error('Pulse snapshot exceeds limit')
    const onlyIf = previous.row ? new Headers({'If-Match':previous.row.httpEtag}) : new Headers({'If-None-Match':'*'})
    if (await bucket.put(key,body,{...jsonHeaders,onlyIf})!==null) return
  }
  throw new Error('Pulse snapshot is busy')
}

const counts = (value: ActivityCounts): ActivityCounts => ({minted:value.minted,sent:value.sent,spun:value.spun})

function projectActivity(value: ObjektActivity): ObjektActivity {
  return {schema:1,source:value.source,chain:value.chain,through:value.through,
    recent:value.recent.map(({id,at,metric,units,editionId,label})=>({id,at,metric,units,editionId,label})),
    windows:value.windows.map(row=>({period:row.period,totals:counts(row.totals),previous:row.previous?counts(row.previous):null,
      buckets:row.buckets.map(counts),members:row.members.map(member=>({id:member.id,counts:counts(member.counts)})),
      seasons:row.seasons.map(season=>({name:season.name,counts:counts(season.counts)}))}))}
}

async function updateVideos(env:Env, now: Date, fetcher: typeof fetch) {
  if (!env.YOUTUBE_KEY || !env.VIDEO_IDS) return
  const ids=mvSelection(env.VIDEO_IDS)
  const catalogue=archiveMVIds.every(id=>ids.includes(id))
  const previous=await saved(env.PULSE_STORE,keys.videos,validMinuteVideos)
  if(previous.value && previous.value.at>=now.toISOString())return
  const views=catalogue
    ?await collectMVMinute(ids,previous.value,env.YOUTUBE_KEY,now,fetcher)
    :await fetchOfficialViews(ids,env.YOUTUBE_KEY,now,fetcher)
  await commit(env.PULSE_STORE,keys.videos,validMinuteVideos,old=>old && old.at>views.at?old:views)
}

async function updateCharts(env:Env, now:Date, fetcher: typeof fetch) {
  const results = await Promise.allSettled(chartRegions.map(region=>fetchAppleChart(region,now,fetcher)))
  const charts = results.flatMap(result=>result.status==='fulfilled'?[result.value]:[])
  if (!charts.length) throw new Error('Apple Music chart refresh unavailable')
  await commit(env.PULSE_STORE,keys.charts,validCharts,old=>{
    const next = mergeCharts(old,charts)
    return JSON.stringify(old)===JSON.stringify(next)?old:next
  })
}

export async function fetchActivity(env: Pick<Env, 'OBJEKT_ACTIVITY_URL' | 'OBJEKT_ACTIVITY_TOKEN' | 'OBJEKT_CHAIN'>,
  now: Date, fetcher: typeof fetch) {
  if (!env.OBJEKT_ACTIVITY_URL || !env.OBJEKT_CHAIN) return
  if (!publicHttps(env.OBJEKT_ACTIVITY_URL)) throw new Error('Objekt source address is invalid')
  const headers = new Headers({accept:'application/json'})
  if (env.OBJEKT_ACTIVITY_TOKEN) headers.set('authorization','Bearer '+env.OBJEKT_ACTIVITY_TOKEN)
  const response = await fetcher(env.OBJEKT_ACTIVITY_URL,{headers,redirect:'error',signal:AbortSignal.timeout(8000)})
  const data = await pulseJson(response,pulseLimit)
  if (!validObjektActivity(data) || data.chain!==env.OBJEKT_CHAIN || Date.parse(data.through)>+now+60_000
    || Date.parse(data.through)<+now-6*3_600_000) throw new Error('Objekt activity coverage is unverified')
  return projectActivity(data)
}

async function updateObjekt(env: Env, now: Date, fetcher: typeof fetch) {
  const fresh = await fetchActivity(env, now, fetcher)
  if (!fresh) return
  await commit(env.PULSE_STORE,keys.objekt,validObjektActivity,old=>old && old.chain===fresh.chain && old.through>=fresh.through?old:fresh)
}

export async function collectPulse(env: Env, now: Date, fetcher: typeof fetch = fetch) {
  const work: [source:string,job:Promise<void>][] = [['YouTube',updateVideos(env,now,fetcher)]]
  work.push(['Apple Music',updateCharts(env,now,fetcher)])
  if(env.OBJEKT_ACTIVITY_URL)work.push(['Objekt',updateObjekt(env,now,fetcher)])
  const results = await Promise.allSettled(work.map(([,job])=>job))
  results.forEach((result,index)=>{
    if (result.status==='rejected') console.warn(work[index][0]+' refresh failed; the last verified snapshot is retained')
  })
}

export async function readPulse(env: Env, now: number): Promise<PulseSnapshot> {
  const [videos,charts,objekt] = await Promise.all([
    saved(env.PULSE_STORE,keys.videos,validMinuteVideos),
    saved(env.PULSE_STORE,keys.charts,validCharts),
    saved(env.PULSE_STORE,keys.objekt,validObjektActivity),
  ])
  const activity = objekt.value
  return {schema:1,videos:liveMeasurement(videos.value,now),charts:charts.value,
    objekt:activity && env.OBJEKT_CHAIN===activity.chain && Date.parse(activity.through)<=now+60_000
      && Date.parse(activity.through)>now-24*3_600_000 ? activity : null}
}

export default {
  scheduled(controller:{scheduledTime:number},env:Env,ctx:{waitUntil(work:Promise<unknown>):void}) {
    ctx.waitUntil(collectPulse(env,new Date(controller.scheduledTime)))
  },
  async fetch(request: Request, env:Env, ctx:{waitUntil(work:Promise<unknown>):void}) {
    const url = new URL(request.url)
    if (url.pathname!==pulsePath) return new Response('Not found',{status:404})
    if (request.method!=='GET' && request.method!=='HEAD') return new Response(null,{status:405,headers:{allow:'GET, HEAD'}})
    const cors = mediaBase(env.SITE_ORIGIN)?env.SITE_ORIGIN:'*'
    const headers = new Headers({
      'access-control-allow-origin':cors,
      'cache-control':'public, max-age=20',
      'content-type':'application/json; charset=utf-8',
      'x-content-type-options':'nosniff',
    })
    if (request.method==='HEAD') return new Response(null,{headers})
    const edge = typeof caches==='undefined' ? undefined : (caches as CacheStorage & {default?:Cache}).default
    const key = new Request(url.origin+pulsePath)
    try {
      const cached = await edge?.match(key).catch(()=>undefined)
      if (cached) return cached
      const value = await readPulse(env,Date.now())
      const response = new Response(JSON.stringify(value),{headers})
      if (edge && (value.videos || value.charts || value.objekt)) ctx.waitUntil(edge.put(key,response.clone()).catch(()=>{}))
      return response
    } catch {
      headers.set('cache-control','no-store')
      return new Response('Archive observations unavailable',{status:503,headers})
    }
  },
}
