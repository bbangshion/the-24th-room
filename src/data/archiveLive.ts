import type { Count, HttpsUrl, IsoDay, IsoInstant, MemberId, Observed } from '../types/archive-os'

export const liveRoot = 'data/archive-os/'
export const observationKey = 'archive-os/observations.json'
export const liveLimit = 240_000
export const additionKinds = ['photo','objekt','video','instagram','gravity','activity'] as const
export type AdditionKind = typeof additionKinds[number]

export interface ChunkRef {
  readonly sha256: string
  readonly bytes: number
}

export interface LiveManifest {
  readonly schema: 1
  readonly home: ChunkRef
  readonly objekt: ChunkRef
  readonly mirrorMonths: Readonly<Record<string, ChunkRef>>
  readonly mediaBase: HttpsUrl | null
  readonly pulseBase?: HttpsUrl
  readonly pagesLive?: true
  readonly appleCharts?: ChunkRef
}

export interface TodayAdditions {
  readonly day: IsoDay
  readonly total: Count
  readonly byKind: Readonly<Record<AdditionKind, Count>>
}

export interface HomeSnapshot {
  readonly schema: 1
  readonly additions: TodayAdditions | null
}

export interface CatalogueSnapshot {
  readonly schema: 1
  readonly observedOn: IsoDay
  readonly total: Count
  readonly seasons: readonly { readonly name: string; readonly editions: Count }[]
  readonly recent: readonly { readonly id: string; readonly title: string; readonly day: IsoDay }[]
  readonly memberEditions?: readonly {
    readonly id: MemberId
    readonly seasons: readonly { readonly name: string; readonly editions: Count }[]
  }[]
}

export interface MirroredMedia {
  readonly postId: string
  readonly slot: number
  readonly role: 'photo' | 'poster' | 'video'
  readonly key: string
  readonly mime: 'image/jpeg' | 'image/png' | 'image/webp' | 'video/mp4'
  readonly until: IsoInstant
}

export interface MirrorChunk {
  readonly schema: 1
  readonly month: string
  readonly assets: readonly MirroredMedia[]
}

export interface Measurement<T> {
  readonly at: IsoInstant
  readonly until: IsoInstant
  readonly value: T
}

export interface VideoStat {
  /** A retained reading keeps its original time when another video advances. */
  readonly at?: IsoInstant
  readonly id: string
  readonly title: string
  readonly views: Count
}

export interface MusicPoint {
  readonly title: string
  readonly publisher: string
  readonly source: HttpsUrl
  readonly unit: 'rank' | 'streams'
  readonly value: Count
  readonly at: IsoInstant
}

export interface LedgerSummary {
  readonly source: HttpsUrl
  readonly from: IsoInstant
  readonly to: IsoInstant
  readonly minted: Count
  readonly trades: Count
  readonly tradedUnits: Count
  readonly latestMints: readonly { readonly id: string; readonly title: string; readonly at: IsoInstant; readonly units: Count }[]
  readonly popular: readonly { readonly id: string; readonly title: string; readonly units: Count }[]
  readonly rarity: readonly { readonly id: string; readonly title: string; readonly season: string; readonly supply: Count }[]
}

export interface Observations {
  readonly schema: 1
  readonly videos: Measurement<readonly VideoStat[]> | null
  readonly music: Measurement<readonly MusicPoint[]> | null
  readonly ledger: Measurement<LedgerSummary> | null
}

export const emptyObservations: Observations = { schema: 1, videos: null, music: null, ledger: null }
export const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
export const count = (value: unknown): value is Count => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
export const digest = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value)
export const recordId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9_:-]{1,144}$/.test(value)
export const videoId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(value)
export const postId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9_-]{5,28}$/.test(value)
export const month = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
export const boundedText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length <= max && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/u.test(value)

export function instant(value: unknown): value is IsoInstant {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return false
  const time = Date.parse(value)
  return Number.isFinite(time) && new Date(time).toISOString() === value
}

export function day(value: unknown): value is IsoDay {
  return typeof value === 'string' && value.length === 10 && instant(value + 'T00:00:00.000Z')
}

export function publicHttps(value: unknown): value is HttpsUrl {
  if (typeof value !== 'string' || value.length > 2000) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && !url.hash
      && ![...url.searchParams.keys()].some(key => /^(?:access_token|api[-_]?key|authorization|token|secret)$/i.test(key))
  } catch { return false }
}

export function mediaBase(value: unknown): value is HttpsUrl {
  return publicHttps(value) && new URL(value).origin === value && new URL(value).hostname.includes('.')
}

export function supabaseOrigin(value: unknown): value is HttpsUrl {
  return mediaBase(value) && /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(value)
}

export function storageBase(value: unknown): value is HttpsUrl {
  if (!publicHttps(value)) return false
  const url = new URL(value)
  return supabaseOrigin(url.origin)
    && /^\/storage\/v1\/object\/public\/[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(url.pathname)
    && url.origin + url.pathname === value
}

export const mirrorExtension = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
} as const

export const mediaMime = (value: unknown): value is MirroredMedia['mime'] =>
  typeof value === 'string' && Object.hasOwn(mirrorExtension, value)

export const mirrorKey = (sha: string, mime: MirroredMedia['mime']) => 'archive-os/media/' + sha + '.' + mirrorExtension[mime]

function chunk(value: unknown): value is ChunkRef {
  return object(value) && digest(value.sha256) && count(value.bytes) && value.bytes > 0 && value.bytes <= liveLimit
}

export function validManifest(value: unknown): value is LiveManifest {
  return object(value) && value.schema === 1 && chunk(value.home) && chunk(value.objekt)
    && (value.mediaBase === null || mediaBase(value.mediaBase) || storageBase(value.mediaBase))
    && (value.pagesLive === undefined || value.pagesLive === true)
    && (value.pulseBase === undefined || mediaBase(value.pulseBase))
    && (value.appleCharts === undefined || chunk(value.appleCharts))
    && object(value.mirrorMonths) && Object.keys(value.mirrorMonths).length <= 360
    && Object.entries(value.mirrorMonths).every(([key, val]) => month(key) && chunk(val))
    && (value.mediaBase !== null || Object.keys(value.mirrorMonths).length === 0)
}

function uniqueList<T>(value: unknown, limit: number, check: (item: unknown) => item is T, key: (item: T) => unknown): value is readonly T[] {
  if (!Array.isArray(value) || value.length > limit) return false
  const seen = new Set<unknown>()
  for (const item of value) {
    if (!check(item) || seen.has(key(item))) return false
    seen.add(key(item))
  }
  return true
}

export function validHome(value: unknown): value is HomeSnapshot {
  if (!object(value) || value.schema !== 1) return false
  const additions = value.additions
  if (additions === null) return true
  if (!object(additions) || !day(additions.day) || !count(additions.total) || !object(additions.byKind)) return false
  const counts = additionKinds.map(kind => (additions.byKind as Record<string,unknown>)[kind])
  return counts.every(count) && counts.reduce((total, n) => total + n, 0) === additions.total
}

export function validCatalogue(value: unknown): value is CatalogueSnapshot {
  if (!object(value) || value.schema !== 1 || !day(value.observedOn) || !count(value.total) || !value.total) return false
  return uniqueList(value.seasons, 120, (item): item is CatalogueSnapshot['seasons'][number] =>
    object(item) && boundedText(item.name, 80) && count(item.editions) && item.editions > 0, item => item.name)
    && value.seasons.reduce((total, row) => total + row.editions, 0) === value.total
    && uniqueList(value.recent, 12, (item): item is CatalogueSnapshot['recent'][number] =>
      object(item) && recordId(item.id) && boundedText(item.title, 180) && day(item.day), item => item.id)
    && (value.memberEditions===undefined || uniqueList(value.memberEditions,24,(row): row is NonNullable<CatalogueSnapshot['memberEditions']>[number] =>
      object(row) && typeof row.id==='string' && /^S(?:0[1-9]|1\d|2[0-4])$/.test(row.id)
      && uniqueList(row.seasons,120,(season): season is CatalogueSnapshot['seasons'][number] =>
        object(season) && boundedText(season.name,80) && count(season.editions) && season.editions>0,season=>season.name),row=>row.id))
}

export function validMirror(value: unknown): value is MirroredMedia {
  if (!object(value) || !postId(value.postId) || !count(value.slot) || value.slot > 19 || !mediaMime(value.mime)
    || !instant(value.until) || typeof value.key !== 'string') return false
  const match = /^archive-os\/media\/([a-f0-9]{64})\.(?:jpg|png|webp|mp4)$/.exec(value.key)
  return Boolean(match && value.key === mirrorKey(match[1], value.mime)
    && (value.mime === 'video/mp4' ? value.role === 'video' : value.role === 'photo' || value.role === 'poster'))
}

export function validMirrorChunk(value: unknown): value is MirrorChunk {
  return object(value) && value.schema === 1 && month(value.month)
    && uniqueList(value.assets, 1200, validMirror, row => [row.postId, row.slot, row.role].join(':'))
}

export function validMusic(value: unknown): value is MusicPoint {
  return object(value) && boundedText(value.title, 180) && boundedText(value.publisher, 100)
    && publicHttps(value.source) && instant(value.at) && count(value.value)
    && (value.unit === 'rank' && value.value > 0 || value.unit === 'streams')
}

function validLedger(value: unknown): value is LedgerSummary {
  if (!object(value) || !publicHttps(value.source) || !instant(value.from) || !instant(value.to)
    || value.from >= value.to || !count(value.minted) || !count(value.trades) || !count(value.tradedUnits)) return false
  const { from, to } = value
  return uniqueList(value.latestMints, 12, (item): item is LedgerSummary['latestMints'][number] =>
    object(item) && recordId(item.id) && boundedText(item.title, 180) && count(item.units) && item.units > 0
    && instant(item.at) && item.at >= from && item.at < to, item => item.id + ':' + item.at)
    && uniqueList(value.popular, 5, (item): item is LedgerSummary['popular'][number] =>
      object(item) && recordId(item.id) && boundedText(item.title, 180) && count(item.units) && item.units > 0, item => item.id)
    && uniqueList(value.rarity, 12, (item): item is LedgerSummary['rarity'][number] =>
      object(item) && recordId(item.id) && boundedText(item.title, 180) && boundedText(item.season, 80)
        && count(item.supply), item => item.id)
}

export function validObservations(value: unknown): value is Observations {
  if (!object(value) || value.schema !== 1) return false
  function measurement<T>(entry: unknown, check: (row: unknown) => row is T) {
    return entry === null || object(entry) && instant(entry.at) && instant(entry.until) && entry.at < entry.until
      && Date.parse(entry.until) - Date.parse(entry.at) <= 72 * 3600_000 && check(entry.value)
  }
  const end = object(value.videos) && instant(value.videos.at) ? Date.parse(value.videos.at) : 0
  return measurement(value.videos, (rows): rows is readonly VideoStat[] => Array.isArray(rows) && rows.length > 0
    && uniqueList(rows, 50, (row): row is VideoStat => object(row) && videoId(row.id)
      && (row.at===undefined || instant(row.at) && Date.parse(row.at)<=end && Date.parse(row.at)>end-72*3600_000)
      && boundedText(row.title, 180) && count(row.views), row => row.id))
    && measurement(value.music, (rows): rows is readonly MusicPoint[] => Array.isArray(rows) && rows.length > 0
      && uniqueList(rows, 12, validMusic, row => [row.source, row.title, row.unit, row.at].join('|')))
    && measurement(value.ledger, validLedger)
}

export function iso(value: Date): IsoInstant {
  const stamp = value.toISOString()
  if (!instant(stamp)) throw new Error('Invalid snapshot time')
  return stamp
}

export function toCount(value: number): Count {
  if (!count(value)) throw new Error('Invalid count')
  return value
}

export function observe<T>(measurement: Measurement<T> | null, now: number): Observed<T> {
  if (!measurement) return {status:'unavailable',reason:'not-collected',checkedAt:null}
  const at = Date.parse(measurement.at)
  const freshUntil = iso(new Date(Math.min(Date.parse(measurement.until), at + 35 * 60_000)))
  if (Date.parse(measurement.until) <= now || at > now + 60_000) {
    return {status:'unavailable',reason:'expired',checkedAt:measurement.at}
  }
  return {status:'available',value:measurement.value,observedAt:measurement.at,freshUntil,
    serveUntil:measurement.until,coverage:'complete',refresh:{status:'current'}}
}

export function chunkPath(ref: ChunkRef) { return liveRoot + 'chunks/' + ref.sha256 + '.json' }
