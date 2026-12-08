import {
  boundedText, count, emptyObservations, instant, iso, liveLimit, object, observationKey,
  publicHttps, toCount, validMusic, validObservations, videoId,
} from '../../src/data/archiveLive.ts'
import type { LedgerSummary, Measurement, MusicPoint, Observations, VideoStat } from '../../src/data/archiveLive.ts'
import { fetchJson, readJson, serialize } from './io.ts'
import type { R2Client } from './r2.ts'

const hour = 3600_000
const officialChannel = 'UCJnL-TBcsYrF2SLs7tmiC8Q'

function measurement<T>(value: T, at: Date, hours: number): Measurement<T> {
  return {value,at:iso(at),until:iso(new Date(+at + hours*hour))}
}

async function selectedVideos(input: string | undefined) {
  if (input) {
    const ids = [...new Set(input.split(',').map(id => id.trim()))]
    if (!ids.length || ids.length > 12 || !ids.every(videoId)) throw new Error('Invalid official video selection')
    return ids
  }
  const core = await readJson('src/data/core.json')
  if (!object(core) || !Array.isArray(core.releases)) throw new Error('Official release index is invalid')
  const ids = new Set<string>()
  for (const release of core.releases) {
    if (!object(release) || !Array.isArray(release.tracks)) continue
    for (const track of release.tracks) if (object(track) && track.lead === true && videoId(track.video)) ids.add(track.video)
    if (ids.size >= 3) break
  }
  return [...ids].slice(0,3)
}

async function youtube(env: NodeJS.ProcessEnv, now: Date, fetcher: typeof fetch) {
  const ids = await selectedVideos(env.ARCHIVE_YOUTUBE_VIDEO_IDS)
  if (!ids.length) throw new Error('No indexed title tracks')
  const url = new URL('https://www.googleapis.com/youtube/v3/videos')
  url.searchParams.set('part','snippet,status,statistics')
  url.searchParams.set('id',ids.join(','))
  url.searchParams.set('key',env.ARCHIVE_YOUTUBE_API_KEY!)
  url.searchParams.set('fields','items(id,snippet(title,channelId),status(privacyStatus),statistics(viewCount))')
  const raw = await fetchJson(url,undefined,fetcher)
  if (!object(raw) || !Array.isArray(raw.items) || raw.items.length !== ids.length) throw new Error('Incomplete YouTube response')
  const rows = new Map<string,VideoStat>()
  for (const row of raw.items) {
    if (!object(row) || !videoId(row.id) || !ids.includes(row.id) || rows.has(row.id)
      || !object(row.snippet) || row.snippet.channelId !== officialChannel || !object(row.status)
      || row.status.privacyStatus !== 'public' || !boundedText(row.snippet.title,180)
      || !object(row.statistics) || typeof row.statistics.viewCount !== 'string'
      || !/^\d{1,16}$/.test(row.statistics.viewCount)) throw new Error('Unverified video statistics')
    rows.set(row.id,{id:row.id,title:row.snippet.title,views:toCount(Number(row.statistics.viewCount))})
  }
  return measurement(ids.map(id => rows.get(id)!),now,72)
}

function sourceUrl(value: string) {
  if (!publicHttps(value)) throw new Error('Invalid data-provider URL')
  return new URL(value)
}

async function music(env: NodeJS.ProcessEnv, now: Date, fetcher: typeof fetch) {
  const raw = await fetchJson(sourceUrl(env.ARCHIVE_MUSIC_URL!),env.ARCHIVE_MUSIC_TOKEN,fetcher)
  if (!object(raw) || raw.schema !== 1 || !Array.isArray(raw.items) || !raw.items.length || raw.items.length > 12) {
    throw new Error('Incomplete music observations')
  }
  const rows: MusicPoint[] = []
  for (const row of raw.items) {
    if (!validMusic(row) || Date.parse(row.at) > +now+60_000 || +now-Date.parse(row.at) > 48*hour) {
      throw new Error('Invalid music observation')
    }
    rows.push({title:row.title,publisher:row.publisher,source:row.source,unit:row.unit,value:row.value,at:row.at})
  }
  return measurement(rows,now,12)
}

interface Edition { readonly title: string; readonly season: string }

export function summarizeLedger(input: unknown, editions: ReadonlyMap<string,Edition>, now: Date): LedgerSummary {
  if (!object(input) || input.schema !== 1 || input.coverage !== 'complete' || !publicHttps(input.source)
    || !instant(input.from) || !instant(input.to) || input.from >= input.to
    || Date.parse(input.to) > +now + 60_000 || +now-Date.parse(input.to) > 6*hour
    || Date.parse(input.to)-Date.parse(input.from) < 23*hour || Date.parse(input.to)-Date.parse(input.from) > 25*hour
    || !Array.isArray(input.events) || input.events.length > 15_000) throw new Error('Incomplete ledger window')

  let mintUnits = 0
  let trades = 0
  let tradedUnits = 0
  const keys = new Set<string>()
  const mints = new Map<string,LedgerSummary['latestMints'][number]>()
  const popular = new Map<string,number>()
  for (const row of input.events) {
    if (!object(row) || typeof row.objektId !== 'string' || !editions.has(row.objektId)
      || typeof row.chainId !== 'string' || !/^eip155:[1-9]\d{0,12}$/.test(row.chainId)
      || typeof row.contract !== 'string' || !/^0x[a-f0-9]{40}$/i.test(row.contract)
      || typeof row.transactionHash !== 'string' || !/^0x[a-f0-9]{64}$/i.test(row.transactionHash)
      || !count(row.logIndex) || !count(row.batchIndex) || !count(row.quantity) || row.quantity === 0
      || row.finality !== 'finalized' || !instant(row.occurredAt) || row.occurredAt < input.from || row.occurredAt >= input.to
      || (row.type !== 'mint' && (row.type !== 'settlement' || !boundedText(row.venue,120)
        || !['sale','swap'].some(kind => kind === row.settlementType)))) throw new Error('Invalid ledger event')
    const key = [row.chainId,row.transactionHash.toLowerCase(),row.logIndex,row.batchIndex].join(':')
    if (keys.has(key)) throw new Error('Duplicate ledger event')
    keys.add(key)
    if (row.type === 'mint') {
      mintUnits += row.quantity
      const groupId = row.objektId + ':' + row.occurredAt
      const known = mints.get(groupId)
      mints.set(groupId,{id:row.objektId,title:editions.get(row.objektId)!.title,
        at:row.occurredAt,units:toCount(row.quantity+(known?.units ?? 0))})
    } else {
      trades++
      tradedUnits += row.quantity
      popular.set(row.objektId,(popular.get(row.objektId) ?? 0) + row.quantity)
    }
  }
  if (input.supply !== undefined && (!Array.isArray(input.supply) || input.supply.length > 30_000)) {
    throw new Error('Invalid edition supply')
  }
  const supply = new Map<string,LedgerSummary['rarity'][number]>()
  for (const row of Array.isArray(input.supply) ? input.supply : []) {
    if (!object(row) || typeof row.objektId !== 'string' || !editions.has(row.objektId)
      || supply.has(row.objektId) || row.coverage !== 'complete' || !count(row.minted) || !count(row.burned)
      || row.burned > row.minted) throw new Error('Unverified edition supply')
    supply.set(row.objektId,{id:row.objektId,...editions.get(row.objektId)!,supply:toCount(row.minted-row.burned)})
  }
  return {source:input.source,from:input.from,to:input.to,minted:toCount(mintUnits),
    trades:toCount(trades),tradedUnits:toCount(tradedUnits),
    latestMints:[...mints.values()].sort((a,b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id)).slice(0,12),
    popular:[...popular].sort(([a,n],[b,m]) => m-n || a.localeCompare(b)).slice(0,5)
      .map(([id,units]) => ({id,title:editions.get(id)!.title,units:toCount(units)})),
    rarity:[...supply.values()].filter(row => row.supply > 0).sort((a,b) => a.supply-b.supply || a.id.localeCompare(b.id)).slice(0,12)}
}

export async function publishObservations(
  r2: R2Client, env: NodeJS.ProcessEnv, editions: ReadonlyMap<string,Edition>, now: Date, fetcher: typeof fetch = fetch,
) {
  async function collect<T>(enabled: boolean, label: string, invoke: () => Promise<Measurement<T>>) {
    if (!enabled) return null
    try { return await invoke() }
    catch { console.warn('::warning title=Archive OS observations::' + label + ' retained'); return undefined }
  }
  const [videos,musicValues,ledger] = await Promise.all([
    collect(Boolean(env.ARCHIVE_YOUTUBE_API_KEY),'YouTube',() => youtube(env,now,fetcher)),
    collect(Boolean(env.ARCHIVE_MUSIC_URL),'Music',() => music(env,now,fetcher)),
    collect(Boolean(env.ARCHIVE_LEDGER_URL),'Objekt ledger',async () =>
      measurement(summarizeLedger(await fetchJson(sourceUrl(env.ARCHIVE_LEDGER_URL!),env.ARCHIVE_LEDGER_TOKEN,fetcher,4_000_000),editions,now),now,12)),
  ])
  function retained<T>(previous: Measurement<T> | null, next: Measurement<T> | null | undefined) {
    if (next === null) return null
    const live = previous && Date.parse(previous.until) > +now ? previous : null
    return next && (!live || next.at >= live.at) ? next : live
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const last = await r2.json(observationKey,liveLimit)
    if (last && !validObservations(last.value)) throw new Error('R2 observation snapshot is invalid')
    const previous = last ? last.value as Observations : emptyObservations
    const next: Observations = {schema:1,videos:retained(previous.videos,videos),
      music:retained(previous.music,musicValues),ledger:retained(previous.ledger,ledger)}
    if (!validObservations(next)) throw new Error('Observation snapshot is invalid')
    if (serialize(next) === serialize(previous)) return
    const written = await r2.put(observationKey,Buffer.from(serialize(next)),'application/json',
      'public, max-age=60, must-revalidate',last?.etag ?? null)
    if (written) return
  }
  throw new Error('Concurrent observation publishing')
}
