import {
  chunkPath, liveLimit, liveRoot, month, observationKey, storageBase, validCatalogue, validHome, validManifest, validMirrorChunk, validObservations,
} from '../../data/archiveLive'
import type { CatalogueSnapshot, ChunkRef, HomeSnapshot, LiveManifest, MirrorChunk, Observations } from '../../data/archiveLive'
import { pagesLiveFile, validCharts, validPagesReading } from '../../data/archivePulse'
import type { ChartSnapshot, ObjektActivity } from '../../data/archivePulse'

export type LiveQuery = { readonly kind:'home'|'objekt' } | { readonly kind:'mirrors'; readonly months:readonly string[] }
interface LiveSource {
  readonly observations: Observations|null
  readonly observationError: boolean
  readonly activity?: ObjektActivity | null
  readonly offline?: boolean
  readonly pulseBase?: string
  readonly appleCharts?: ChartSnapshot
}
export type LiveData =
  | ({ readonly kind:'home'; readonly data:HomeSnapshot } & LiveSource)
  | ({ readonly kind:'objekt'; readonly data:CatalogueSnapshot } & LiveSource)
  | { readonly kind:'mirrors'; readonly mediaBase:LiveManifest['mediaBase']; readonly partitions:readonly MirrorChunk[] }

async function bytes(url: URL, limit: number, signal: AbortSignal, cache: RequestCache) {
  const response = await fetch(url,{cache,signal,redirect:'error',credentials:'omit'})
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new Error('Archive request did not complete')
  }
  const reader = response.body.getReader()
  const blocks: Uint8Array<ArrayBuffer>[] = []
  let length = 0
  try {
    for (;;) {
      const block = await reader.read()
      if (block.done) break
      length += block.value.byteLength
      if (length > limit) throw new Error('Archive response exceeds limit')
      blocks.push(block.value)
    }
  } finally {
    await reader.cancel().catch(()=>{})
    reader.releaseLock()
  }
  const body = new Uint8Array(length)
  let offset = 0
  for (const block of blocks) { body.set(block,offset); offset += block.length }
  return body
}

const parse = (value: Uint8Array): unknown => JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(value))

async function readChunk(base: URL, ref: ChunkRef, signal: AbortSignal) {
  const body = await bytes(new URL(chunkPath(ref),base),ref.bytes,signal,'default')
  if (body.length !== ref.bytes) throw new Error('Incomplete archive chunk')
  const digest = await crypto.subtle.digest('SHA-256',body)
  const hex = Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
  if (hex !== ref.sha256) throw new Error('Archive chunk hash mismatch')
  return parse(body)
}

async function networkSnapshot(base: URL, query: LiveQuery, signal: AbortSignal): Promise<LiveData> {
  const manifest = parse(await bytes(new URL(liveRoot+'current.json',base),96_000,signal,'no-cache'))
  if (!validManifest(manifest)) throw new Error('Invalid archive manifest')
  if (query.kind === 'mirrors') {
    const periods = [...new Set(query.months.filter(month))].slice(0,3)
    const partitions = await Promise.all(periods.flatMap(period => {
      const ref = manifest.mirrorMonths[period]
      return ref ? [readChunk(base,ref,signal).then(value=>{
        if (!validMirrorChunk(value) || value.month!==period) throw new Error('Invalid reel manifest')
        return value
      })] : []
    }))
    return {kind:'mirrors',mediaBase:manifest.mediaBase,partitions}
  }
  const controller = new AbortController()
  const stop = () => controller.abort()
  if (signal.aborted) stop()
  else signal.addEventListener('abort',stop,{once:true})
  const timer = setTimeout(stop,3500)
  try {
    const remote = manifest.mediaBase && !storageBase(manifest.mediaBase)
    const url = manifest.pagesLive ? new URL(liveRoot + pagesLiveFile, base)
      : remote ? new URL(observationKey, manifest.mediaBase + '/') : null
    const [data, reading, appleCharts] = await Promise.all([
      readChunk(base,manifest[query.kind],signal),
      url ? bytes(url,liveLimit,controller.signal,'no-cache').then(parse).catch(()=>null) : null,
      query.kind==='home' && manifest.appleCharts ? readChunk(base,manifest.appleCharts,controller.signal)
        .then(value=>validCharts(value)?value:undefined).catch(()=>undefined) : Promise.resolve(undefined),
    ])
    const local = manifest.pagesLive && validPagesReading(reading) ? reading : null
    const observations = local?.observations ?? (!manifest.pagesLive && validObservations(reading) ? reading : null)
    const source = {observations, observationError:Boolean(url && !observations), activity:local?.activity,
      appleCharts, pulseBase:manifest.pulseBase}
    if (query.kind==='home' && validHome(data)) return {kind:'home',data,...source}
    if (query.kind==='objekt' && validCatalogue(data)) return {kind:'objekt',data,...source}
    throw new Error('Invalid archive data')
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort',stop)
    stop()
  }
}

export async function readLiveArchive(base: URL, query: LiveQuery, signal: AbortSignal): Promise<LiveData> {
  if (query.kind==='mirrors' || typeof caches==='undefined') return networkSnapshot(base,query,signal)
  const cacheKey=new URL(liveRoot+'verified-'+query.kind,base)
  const name='24th-archive-os-1:'+base.pathname
  try {
    const snapshot=await networkSnapshot(base,query,signal)
    if (snapshot.kind!=='mirrors') {
      try {
        const cache=await caches.open(name)
        await cache.put(cacheKey,Response.json(snapshot.data))
      } catch { /* The verified response stays available for this session. */ }
    }
    return snapshot
  } catch (error) {
    if (signal.aborted) throw error
    try {
      const entry=await (await caches.open(name)).match(cacheKey)
      const data:unknown=await entry?.json()
      const fallback={observations:null,observationError:true,offline:true} as const
      if (query.kind==='home'&&validHome(data)) return {kind:'home',data,...fallback}
      if (query.kind==='objekt'&&validCatalogue(data)) return {kind:'objekt',data,...fallback}
    } catch { /* The caller keeps its last displayed data. */ }
    throw error
  }
}
