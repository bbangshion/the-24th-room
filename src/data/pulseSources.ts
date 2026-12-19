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
  if (!rows.length || rows.length>12 || !rows.every(videoId)) throw new Error('Invalid official MV ID list')
  return rows
}

// Lead tracks can point to practices, teasers or visual clips. Use verified full-length uploads.
export const featuredMusicVideos=[
  {id:'eznv4iznl_w',title:'Aura · Dream Drip'},
  {id:'uqJ6GDJSyfY',title:'tripleS · Andless'},
  {id:'6q8UMVXhXsE',title:'tripleS · Baby Flower'},
] as const

export function releaseVideoIds(core: unknown) {
  if (!object(core) || !Array.isArray(core.releases)) throw new Error('Official release index is invalid')
  return featuredMusicVideos.map(row=>row.id)
}

export function isOfficialMusicVideo(title:string) {
  return /\bofficial\s+(?:m\/?v|music\s+video)\b/i.test(title)
    && !/\b(?:teaser|shorts?|practice|reaction|behind|making|trailer|challenge|performance|preview|clip)\b|비하인드|티저|안무/i.test(title)
}

export async function fetchOfficialViews(
  ids: readonly string[], key: string, now: Date, fetcher: typeof fetch = fetch, partial=false,
): Promise<Measurement<readonly VideoStat[]>> {
  if (!key || !ids.length || ids.length>12 || !ids.every(videoId)) throw new Error('Official MV source not configured')
  const url = new URL('https://www.googleapis.com/youtube/v3/videos')
  url.searchParams.set('part','snippet,status,statistics')
  url.searchParams.set('id',ids.join(','))
  url.searchParams.set('key',key)
  url.searchParams.set('fields','items(id,snippet(title,channelId),status(privacyStatus),statistics(viewCount))')
  const payload = await pulseJson(await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(12_000)}),96_000)
  if (!object(payload) || !Array.isArray(payload.items) || (partial ? payload.items.length > ids.length : payload.items.length !== ids.length)) {
    throw new Error('Incomplete YouTube response')
  }
  const rows = new Map<string,VideoStat>()
  for (const row of payload.items) {
    if (!object(row) || !videoId(row.id) || !ids.includes(row.id) || rows.has(row.id)
      || !object(row.snippet) || row.snippet.channelId !== officialChannel || !object(row.status)
      || row.status.privacyStatus !== 'public' || !boundedText(row.snippet.title,180)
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
    if (!saved || row.publishedAt>saved.publishedAt || row.publishedAt===saved.publishedAt
      && (JSON.stringify(row.tracks)!==JSON.stringify(saved.tracks) || Date.parse(row.checkedAt)-Date.parse(saved.checkedAt)>=6*3_600_000)) {
      map.set(row.region,row)
    }
  }
  const charts = [...map.values()].sort((left,right)=>left.region.localeCompare(right.region))
  return charts.length ? {schema:1,charts} as const : null
}
