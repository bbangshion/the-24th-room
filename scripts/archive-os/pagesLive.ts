import { emptyObservations, liveLimit, liveRoot, publicHttps } from '../../src/data/archiveLive.ts'
import { latestActivity, pagesLiveFile, validPagesReading } from '../../src/data/archivePulse.ts'
import type { PagesReading } from '../../src/data/archivePulse.ts'
import { fetchActivity } from '../../workers/archive-pulse/index.ts'
import { atomic, fetchJson, optionalJson, serialize } from './io.ts'
import { collectObservations } from './observations.ts'

export const pagesCache = '.sync-work/' + pagesLiveFile
const blank: PagesReading = {schema:1,observations:emptyObservations,activity:null}

export async function priorPages(path:string, base:string|undefined, fetcher:typeof fetch = fetch) {
  const cached = await optionalJson(path).catch(()=>null)
  if (validPagesReading(cached) && Buffer.byteLength(serialize(cached)) <= liveLimit) return cached
  if (publicHttps(base) && base.endsWith('/')) {
    const url = new URL(liveRoot+pagesLiveFile,base)
    const deployed = await fetchJson(url,undefined,fetcher,liveLimit).catch(()=>null)
    if (validPagesReading(deployed)) return deployed
  }
  return blank
}

export async function updatePages(env:NodeJS.ProcessEnv, editions:ReadonlyMap<string,{title:string;season:string}>,
  now:Date, fetcher:typeof fetch=fetch, path=pagesCache) {
  const activityEnabled = Boolean(env.ARCHIVE_OBJEKT_ACTIVITY_URL && env.ARCHIVE_OBJEKT_CHAIN)
  if (Boolean(env.ARCHIVE_OBJEKT_ACTIVITY_URL) !== Boolean(env.ARCHIVE_OBJEKT_CHAIN)) {
    console.warn('::warning title=Objekt::Set both activity URL and chain to enable verified activity')
  }
  if (!env.ARCHIVE_YOUTUBE_API_KEY && !env.ARCHIVE_MUSIC_URL && !env.ARCHIVE_LEDGER_URL && !activityEnabled) {
    return {enabled:false,changed:false}
  }
  const [prior,merge,fresh] = await Promise.all([
    priorPages(path,env.ARCHIVE_PAGES_URL,fetcher),
    collectObservations(env,editions,now,fetcher),
    fetchActivity({OBJEKT_ACTIVITY_URL:env.ARCHIVE_OBJEKT_ACTIVITY_URL,
      OBJEKT_CHAIN:env.ARCHIVE_OBJEKT_CHAIN,OBJEKT_ACTIVITY_TOKEN:env.ARCHIVE_OBJEKT_ACTIVITY_TOKEN},
      now,fetcher).catch(()=>{console.warn('::warning title=Objekt::No verified new activity');return undefined}),
  ])
  const priorActivity = activityEnabled && prior.activity?.chain===env.ARCHIVE_OBJEKT_CHAIN ? prior.activity : null
  const next:PagesReading = {schema:1,observations:merge(prior.observations),
    activity:latestActivity(fresh,priorActivity,+now)}
  const json = serialize(next)
  if (!validPagesReading(next) || Buffer.byteLength(json)>liveLimit) throw new Error('Invalid Pages observations')
  await atomic(path,json)
  const views = next.observations.videos
  if (env.ARCHIVE_YOUTUBE_API_KEY) console.log('YouTube · '+(views ? views.value.length+' official MV(s) · '+views.at : 'no verified observation'))
  if (activityEnabled) console.log('Objekt · '+(next.activity?.through ?? 'no verified observation'))
  return {enabled:true,changed:json!==serialize(prior)}
}
