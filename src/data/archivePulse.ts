import { videoId, boundedText, count, emptyObservations, instant, object, publicHttps, recordId, validObservations } from './archiveLive.ts'
import type { Measurement, VideoStat, Observations } from './archiveLive'
import type { HttpsUrl, IsoInstant, MemberId } from '../types/archive-os'

export const pulsePath = '/archive-pulse/v1'
export const pulseLimit = 96_000
export const chartRegions = ['kr','jp','us'] as const
export const activityPeriods = ['24h','7d','30d'] as const
export const activityMetrics = ['minted','sent','spun'] as const
export type ChartRegion = typeof chartRegions[number]
export type ActivityPeriod = typeof activityPeriods[number]
export type ActivityMetric = typeof activityMetrics[number]

export interface ChartTrack {
  readonly id: string
  readonly name: string
  readonly artist: string
  readonly rank: number
  readonly url: HttpsUrl
}

export interface AppleChart {
  readonly region: ChartRegion
  readonly publishedAt: IsoInstant
  readonly checkedAt: IsoInstant
  readonly source: HttpsUrl
  readonly tracks: readonly ChartTrack[]
}

export interface ChartSnapshot {
  readonly schema: 1
  readonly charts: readonly AppleChart[]
}

export type ActivityCounts = Readonly<Record<ActivityMetric, number | null>>

export interface ActivityWindow {
  readonly period: ActivityPeriod
  readonly totals: ActivityCounts
  readonly previous: ActivityCounts | null
  readonly buckets: readonly ActivityCounts[]
  readonly members: readonly { readonly id: MemberId; readonly counts: ActivityCounts }[]
  readonly seasons: readonly { readonly name: string; readonly counts: ActivityCounts }[]
}

export interface ObjektActivity {
  readonly schema: 1
  readonly source: HttpsUrl
  readonly chain: string
  readonly through: IsoInstant
  readonly windows: readonly ActivityWindow[]
  readonly recent: readonly {
    readonly id: string
    readonly at: IsoInstant
    readonly metric: ActivityMetric
    readonly units: number
    readonly editionId: string
    readonly label: string
  }[]
}

export type PulseShow = {
  id: string
  title: string
  state: 'live' | 'upcoming' | 'ended'
  time: number
  viewers?: number
}
export interface MinuteVideos extends Measurement<readonly VideoStat[]> {
  readonly onAir?: { at:number; shows:PulseShow[] }
  readonly trail?: { id:string; points:[number,number][] }[]
}
export function validPulseShow(x:unknown): x is PulseShow {
  return object(x) && videoId(x.id) && boundedText(x.title,180) && count(x.time) && x.time<4102444800000 &&
    (x.state==='live'||x.state==='upcoming'||x.state==='ended') &&
    (x.viewers===undefined || count(x.viewers) && x.state==='live')
}
export function validMinuteVideos(x:unknown):x is MinuteVideos {
  if(!object(x)||!validObservations({...emptyObservations,videos:x})||!instant(x.at))return false
  const end=Date.parse(x.at)
  if(x.onAir!==undefined&&(!object(x.onAir)||!count(x.onAir.at)||x.onAir.at>end||
     !unique(x.onAir.shows,12,validPulseShow,s=>s.id)))return false
  if(x.trail===undefined)return true
  const last=new Map((x.value as VideoStat[]).map(row=>[row.id,row.at?Date.parse(row.at):end]))
  return unique(x.trail,50,(series):series is {id:string;points:[number,number][]}=>{
    if(!object(series)||!videoId(series.id)||!last.has(series.id)||!Array.isArray(series.points)||series.points.length>15)return false
    let prev=end-70*60000
    for(const point of series.points){
      if(!Array.isArray(point)||point.length!==2||!count(point[0])||!count(point[1])||
         point[0]<=prev||point[0]>=last.get(series.id)!)return false
      prev=point[0]
    }
    return true
  },series=>series.id)
}

export interface PulseSnapshot {
  readonly schema: 1
  readonly videos: MinuteVideos | null
  readonly charts: ChartSnapshot | null
  readonly objekt: ObjektActivity | null
}

const bucketCount = { '24h':24, '7d':7, '30d':30 } as const
export const stepMs = (period: ActivityPeriod) => (period === '24h' ? 1 : 24) * 3_600_000
export const periodMs = (period: ActivityPeriod) => bucketCount[period] * stepMs(period)
export const appleChartFeed = (region: ChartRegion) =>
  'https://rss.marketingtools.apple.com/api/v2/' + region + '/music/most-played/100/songs.json'
export const memberId = (value: unknown): value is MemberId => typeof value === 'string' && /^S(?:0[1-9]|1\d|2[0-4])$/.test(value)

function host(value: unknown, expected: string): value is HttpsUrl {
  return publicHttps(value) && new URL(value).hostname === expected
}

function unique<T>(rows: unknown, max: number, test: (row: unknown) => row is T, key: (row: T) => string): rows is readonly T[] {
  if (!Array.isArray(rows) || rows.length > max) return false
  const keys = new Set<string>()
  for (const row of rows) {
    if (!test(row) || keys.has(key(row))) return false
    keys.add(key(row))
  }
  return true
}

function validTrack(row: unknown): row is ChartTrack {
  return object(row) && typeof row.id === 'string' && /^\d{1,24}$/.test(row.id)
    && count(row.rank) && row.rank > 0 && row.rank <= 100
    && boundedText(row.name,180) && boundedText(row.artist,120) && host(row.url,'music.apple.com')
}

export function validAppleChart(row: unknown): row is AppleChart {
  if (!object(row)) return false
  const region = chartRegions.find(region => region === row.region)
  return region !== undefined && row.source === appleChartFeed(region) && instant(row.publishedAt) && instant(row.checkedAt)
    && Date.parse(row.publishedAt) <= Date.parse(row.checkedAt) + 300_000
    && unique(row.tracks,100,validTrack,track => track.id)
    && row.tracks.every((track,index,tracks) => !index || tracks[index-1].rank < track.rank)
}

export function validCharts(value: unknown): value is ChartSnapshot {
  return object(value) && value.schema === 1 && unique(value.charts,3,validAppleChart,row => row.region) && value.charts.length > 0
}

function validCounts(value: unknown): value is ActivityCounts {
  return object(value) && activityMetrics.every(metric => value[metric] === null || count(value[metric]))
}

function validWindow(value: unknown): value is ActivityWindow {
  if (!object(value)) return false
  const period = activityPeriods.find(period => period === value.period)
  if (!period || !validCounts(value.totals) || value.previous !== null && !validCounts(value.previous)
    || !Array.isArray(value.buckets) || value.buckets.length !== bucketCount[period] || !value.buckets.every(validCounts)
    || !unique(value.members,24,(row): row is ActivityWindow['members'][number] =>
      object(row) && memberId(row.id) && validCounts(row.counts), row => row.id)
    || !unique(value.seasons,24,(row): row is ActivityWindow['seasons'][number] =>
      object(row) && typeof row.name === 'string' && /^[A-Za-z0-9]{1,24}$/.test(row.name)
      && validCounts(row.counts), row => row.name)) return false
  const { totals, buckets } = value
  return activityMetrics.some(metric => totals[metric] !== null) && activityMetrics.every(metric => {
    const total = totals[metric]
    return total === null ? buckets.every(bucket => bucket[metric] === null)
      : buckets.every(bucket => bucket[metric] !== null)
        && buckets.reduce((sum,bucket) => sum+(bucket[metric] ?? 0),0) === total
  })
}

export function validObjektActivity(value: unknown): value is ObjektActivity {
  if (!object(value) || value.schema !== 1 || !publicHttps(value.source) || !boundedText(value.chain,48) || !instant(value.through)
    || !unique(value.windows,3,validWindow,row=>row.period) || !value.windows.length) return false
  const through = value.through
  return unique(value.recent,12,(row): row is ObjektActivity['recent'][number] =>
    object(row) && recordId(row.id) && recordId(row.editionId) && boundedText(row.label,160)
    && instant(row.at) && row.at < through && activityMetrics.some(metric => metric === row.metric)
    && count(row.units) && row.units > 0,row=>row.id)
}

export function validPulse(value: unknown): value is PulseSnapshot {
  return object(value) && value.schema === 1 && (value.charts === null || validCharts(value.charts))
    && (value.objekt === null || validObjektActivity(value.objekt))
    && (value.videos===null || validMinuteVideos(value.videos))
}

export function liveMeasurement<T extends Measurement<unknown>>(entry: T | null | undefined, now: number) {
  return entry && Date.parse(entry.until)>now && Date.parse(entry.at)<=now+60_000 ? entry : null
}

export function usableCharts(snapshot: ChartSnapshot | null | undefined, now: number) {
  return snapshot?.charts.filter(chart => Date.parse(chart.publishedAt) <= now+300_000
    && Date.parse(chart.publishedAt) > now-7*86_400_000 && Date.parse(chart.checkedAt)<=now+300_000) ?? []
}

export interface PagesReading {
  readonly schema: 1
  readonly observations: Observations
  readonly activity: ObjektActivity | null
}

export const pagesLiveFile = 'pages-live.json'

export function validPagesReading(value: unknown): value is PagesReading {
  return object(value) && value.schema === 1 && validObservations(value.observations)
    && (value.activity === null || validObjektActivity(value.activity))
}

export function latestActivity(primary: ObjektActivity | null | undefined, backup: ObjektActivity | null | undefined, now: number) {
  const usable = (item: ObjektActivity | null | undefined): item is ObjektActivity => {
    if (!item) return false
    const end = Date.parse(item.through)
    return end > now - 24 * 3_600_000 && end <= now + 60_000
  }
  if (!usable(primary)) return usable(backup) ? backup : null
  if (!usable(backup) || backup.chain !== primary.chain) return primary
  return primary.through >= backup.through ? primary : backup
}
