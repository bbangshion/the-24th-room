import { boundedText, iso, object, publicHttps, toCount, videoId } from './archiveLive.ts'
import type { Measurement, VideoStat } from './archiveLive.ts'
import { appleChartFeed, validAppleChart } from './archivePulse.ts'
import type { AppleChart, ChartRegion, ChartSnapshot, ChartTrack } from './archivePulse.ts'

export const officialChannel = 'UCJnL-TBcsYrF2SLs7tmiC8Q'

export async function pulseJson(response: Response, limit: number): Promise<unknown> {
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new Error('Source response unavailable')
  }
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8',{fatal:true})
  const text: string[] = []
  let length = 0
  try {
    while (true) {
      const row = await reader.read()
      if (row.done) break
      length += row.value.byteLength
      if (length > limit) throw new Error('Source response exceeds limit')
      text.push(decoder.decode(row.value,{stream:true}))
    }
    text.push(decoder.decode())
    return JSON.parse(text.join('')) as unknown
  } finally {
    await reader.cancel().catch(()=>{})
    reader.releaseLock()
  }
}

export function parseVideoIds(ids: string) {
  const rows = [...new Set(ids.split(',').map(value=>value.trim()))]
  if (!rows.length || rows.length>50 || !rows.every(videoId)) throw new Error('Invalid official MV ID list')
  return rows
}

// Lead tracks can point to practices, teasers or visual clips. Use verified full-length uploads.
export const featuredMusicVideos=[
  {id:'eznv4iznl_w',title:'Aura · Dream Drip'},
  {id:'uqJ6GDJSyfY',title:'tripleS · Andless'},
  {id:'6q8UMVXhXsE',title:'tripleS · Baby Flower'},
] as const

// Canonical full videos. Keep regional uploads distinct and use the original
// release ID for older titles ending in “MV” without the word “Official”.
export const japanChannel = 'UCry8pBq7XHRFjsF6ykJpTrQ'
export const regionalMVs = ['2EtFv4apgvo','m25wQkLg1jc','QYJROwbyeHQ']
export const archiveMVIds:string[] = [
  ...featuredMusicVideos.map(row=>row.id),
  'vpXtzSpyV_8','With0YDpuWQ','LfS0-022cq8','TvmLPQ7iBLQ',
  'pTycfmVzdl8','aKyt6Ahxwss','2tda_TCjz8w',
  'PqKZctzEW1o','KMythzAnNK0','OvtoY0lfYJ8','xYXqVV4biGY',
  'uE_T_t6s_Go','3TQd2ahq6oU','0cZ7o0Wn_dc',...regionalMVs,
]
export function officialUpload(id:string,channel:unknown) {
  if (regionalMVs.includes(id)) return channel===japanChannel
  return channel===officialChannel || (!archiveMVIds.includes(id)&&channel===japanChannel)
}
export function mvSelection(setting?:string) {
  if (!setting?.trim()) return [...archiveMVIds]
  const ids=parseVideoIds(setting)
  // Upgrade old auto-selected leads, including the deployed dance/clip/Andless trio.
  if(ids.some(id=>archiveMVIds.includes(id))){
    const extra=ids.filter(id=>!['ouFe0tHgnss','WkptjgfQA40'].includes(id))
    return [...new Set([...archiveMVIds,...extra])].slice(0,50)
  }
  return ids
}
export function releaseVideoIds(core: unknown) {
  if (!object(core) || !Array.isArray(core.releases)) throw new Error('Official release index is invalid')
  return [...archiveMVIds]
}

export function isOfficialMusicVideo(title:string) {
  return /\bofficial\s+(?:m\/?v|music\s+video)\b/i.test(title)
    && !/\b(?:teaser|shorts?|practice|reaction|behind|making|trailer|challenge|performance|preview|clip)\b|비하인드|티저|안무/i.test(title)
}

export function matchesMV(id:string,title:string) {
  return isOfficialMusicVideo(title.normalize('NFC')) ||
    archiveMVIds.includes(id) && /(?:^|\s)m\/?v\s*$/i.test(title)
}
export async function fetchOfficialViews(
  ids: readonly string[], key: string, now: Date, fetcher: typeof fetch = fetch, partial=false,
): Promise<Measurement<readonly VideoStat[]>> {
  if (!key || !ids.length || ids.length>50 || !ids.every(videoId)) throw new Error('Official MV source not configured')
  const payload = await youtubeRows('videos',{
    part:'snippet,status,statistics',id:ids.join(','),
    fields:'items(id,snippet(title,channelId,liveBroadcastContent),status(privacyStatus),statistics(viewCount))',
  },key,fetcher)
  return verifiedViews(ids,payload,now,partial,ids.every(id=>archiveMVIds.includes(id))||archiveMVIds.every(id=>ids.includes(id)))
}

export async function youtubeRows(method:'videos'|'search'|'playlistItems',params:Record<string,string>,key:string,fetcher:typeof fetch){
  const url=new URL('https://www.googleapis.com/youtube/v3/'+method)
  url.search=new URLSearchParams({...params,key}).toString()
  const data=await pulseJson(await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(method==='videos'?10500:4800)}),128000)
  if(!object(data)||!Array.isArray(data.items)||data.items.length>50)throw Error('Invalid YouTube results')
  return data.items as unknown[]
}

export function verifiedViews(ids:readonly string[],items:unknown[],now:Date,partial:boolean,onlyMV:boolean):Measurement<readonly VideoStat[]> {
  if (partial ? items.length > ids.length : items.length !== ids.length) {
    throw new Error('Incomplete YouTube response')
  }
  const rows = new Map<string,VideoStat>()
  for (const row of items) {
    if (!object(row) || !videoId(row.id) || !ids.includes(row.id) || rows.has(row.id)
      || !object(row.snippet) || !officialUpload(row.id,row.snippet.channelId) || !object(row.status)
      || row.status.privacyStatus !== 'public' || !boundedText(row.snippet.title,180)
      || row.snippet.liveBroadcastContent==='live' || row.snippet.liveBroadcastContent==='upcoming'
      || (onlyMV&&!matchesMV(row.id,row.snippet.title))
      || !object(row.statistics) || typeof row.statistics.viewCount !== 'string'
      || !/^\d{1,16}$/.test(row.statistics.viewCount) || !Number.isSafeInteger(Number(row.statistics.viewCount))) {
      if(partial)continue
      throw new Error('Unverified official MV')
    }
    rows.set(row.id,{id:row.id,title:row.snippet.title,views:toCount(Number(row.statistics.viewCount))})
  }
  if(!rows.size)throw new Error('No verified MV readings')
  return {at:iso(now),until:iso(new Date(+now+72*3_600_000)),value:ids.filter(id=>rows.has(id)).map(id=>rows.get(id)!)}
}

export function retainMVTimes(fresh:Measurement<readonly VideoStat[]>,previous:Measurement<readonly VideoStat[]>|null,ids:readonly string[]){
  const rows=new Map(fresh.value.map(v=>[v.id,v]))
  if(previous&&previous.at<=fresh.at)for(const row of previous.value){
    const at=row.at??previous.at
    if(!rows.has(row.id)&&ids.includes(row.id)&&matchesMV(row.id,row.title)&&Date.parse(at)>Date.parse(fresh.at)-72*3600000)
      rows.set(row.id,{id:row.id,title:row.title,views:row.views,at})
  }
  return {...fresh,value:ids.flatMap(id=>rows.get(id)??[]).slice(0,50)}
}

const knownUnits = new Set(['acid angel from asia','+(kr)ystal eyes','acid eyes'])

function tripleSArtist(name: string, artistId: unknown) {
  const normalized = name.normalize('NFKC').trim().toLowerCase()
  return artistId==='1814127819' || /^triples(?:$|[ \-·:∞])/.test(normalized) || knownUnits.has(normalized)
}

export function parseAppleChart(value: unknown, region: ChartRegion, now: Date): AppleChart {
  if (!object(value) || !object(value.feed) || value.feed.country!==region || typeof value.feed.updated!=='string'
    || !Array.isArray(value.feed.results) || value.feed.results.length !== 100) throw new Error('Incomplete Apple Music chart')
  const latest = Date.parse(value.feed.updated)
  if (!Number.isFinite(latest) || latest>+now+300_000 || latest<=+now-7*86_400_000) throw new Error('Apple Music chart time is outside coverage')
  const ids = new Set<string>()
  const tracks: ChartTrack[] = []
  for (const [index, row] of value.feed.results.entries()) {
    if (!object(row) || typeof row.id!=='string' || !/^\d{1,24}$/.test(row.id) || ids.has(row.id)
      || !boundedText(row.artistName,160) || !boundedText(row.name,220)
      || !publicHttps(row.url) || new URL(row.url).hostname!=='music.apple.com') throw new Error('Invalid Apple Music chart row')
    ids.add(row.id)
    if (!tripleSArtist(row.artistName,row.artistId)) continue
    tracks.push({ id:row.id, artist:row.artistName.slice(0,120), name:row.name.slice(0,180),rank:index+1,url:row.url })
  }
  const result = {region,publishedAt:iso(new Date(latest)),checkedAt:iso(now),source:appleChartFeed(region),tracks}
  if (!validAppleChart(result)) throw new Error('Invalid Apple Music archive chart')
  return result
}

export async function fetchAppleChart(region: ChartRegion, now: Date, fetcher: typeof fetch = fetch) {
  const acquire = () => fetcher(appleChartFeed(region),{redirect:'error',signal:AbortSignal.timeout(8000)})
  let response: Response
  try { response = await acquire() }
  catch { return parseAppleChart(await pulseJson(await acquire(),420_000),region,now) }
  if (response.status>=500) {
    await response.body?.cancel()
    response=await acquire()
  }
  return parseAppleChart(await pulseJson(response,420_000),region,now)
}

export function mergeCharts(previous: ChartSnapshot | null, incoming: readonly AppleChart[]) {
  const map = new Map(previous?.charts.map(row=>[row.region,row]) ?? [])
  for (const row of incoming) {
    const saved = map.get(row.region)
    if (!saved || row.publishedAt>saved.publishedAt || row.publishedAt===saved.publishedAt && row.checkedAt>saved.checkedAt) {
      map.set(row.region,row)
    }
  }
  const charts = [...map.values()].sort((left,right)=>left.region.localeCompare(right.region))
  return charts.length ? {schema:1,charts} as const : null
}
