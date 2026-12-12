import { readFile } from 'node:fs/promises'
import {
  boundedText, count, digest, instant, liveLimit, mediaMime, mirrorKey, object, postId, publicHttps, validMirror, validMirrorChunk, storageBase,
} from '../../src/data/archiveLive.ts'
import type { ChunkRef, LiveManifest, MirrorChunk, MirroredMedia } from '../../src/data/archiveLive.ts'
import type { HttpsUrl, IsoInstant } from '../../src/types/archive-os.ts'
import { availableInstagramAsset, instagramAsset } from '../../src/data/instagramSchema.mjs'
import type { InstagramPost } from '../../src/data/instagramSchema.mjs'
import { dataDirectory, publishChunk } from './catalogue.ts'
import { atomic, optionalJson, readBytes, readJson, serialize, sha256 } from './io.ts'
import type { R2Client } from './r2.ts'

interface Grant {
  readonly postId: string
  readonly slot: number
  readonly role: MirroredMedia['role']
  readonly sha256: string
  readonly bytes: number
  readonly mime: MirroredMedia['mime']
  readonly reference: string
  readonly validUntil: IsoInstant
  readonly source?: HttpsUrl
}

const perRunBytes = 128 * 1024 * 1024
const perObjectBytes = 64 * 1024 * 1024
export const mirrorCursorFile = 'content/archive-os-mirror-cursor.json'
const identity = (row: Pick<MirroredMedia,'postId'|'slot'|'role'>) => [row.postId,row.slot,row.role].join(':')

export function parseGrants(input: unknown): Grant[] {
  if (!object(input) || input.schema !== 1 || !Array.isArray(input.grants) || input.grants.length > 12_000) {
    throw new Error('Invalid Instagram rights manifest')
  }
  let size = 0
  const out = new Map<string,Grant>()
  for (const row of input.grants) {
    if (!object(row) || !postId(row.postId) || !count(row.slot) || row.slot>19 || !digest(row.sha256)
      || !count(row.bytes) || !row.bytes || row.bytes>perObjectBytes || !mediaMime(row.mime)
      || !instant(row.validUntil) || !boundedText(row.reference,120) || !['owned','licensed'].includes(String(row.rights))
      || (row.source !== undefined && !publicHttps(row.source))) throw new Error('Invalid Instagram license grant')
    const role = row.role
    if (role !== 'photo' && role !== 'poster' && role !== 'video') throw new Error('Invalid Instagram media role')
    if (row.mime === 'video/mp4' ? role !== 'video' || (row.soundtrack !== 'cleared' && row.soundtrack !== 'silent') : role === 'video') {
      throw new Error('Unverified video or soundtrack rights')
    }
    const grant: Grant = {postId:row.postId,slot:row.slot,role,sha256:row.sha256,bytes:row.bytes,
      mime:row.mime,reference:row.reference,validUntil:row.validUntil,source:row.source}
    const key = identity(grant)
    size += grant.bytes
    if (out.has(key) || size > 6_000_000_000) throw new Error('Duplicate or oversized Instagram rights catalogue')
    out.set(key,grant)
  }
  return [...out.values()]
}

function matchesFormat(bytes: Buffer, mime: MirroredMedia['mime']) {
  if (mime === 'video/mp4') return bytes.length >= 12 && bytes.toString('ascii',4,8) === 'ftyp'
  if (mime === 'image/webp') return bytes.length >= 12 && bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP'
  if (mime === 'image/png') return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
  return bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
}

function assetUrl(grant: Grant, post: InstagramPost, allowed: ReadonlySet<string>, now: number) {
  const entry = post.assets[grant.slot]
  if (grant.source) {
    const hostname = new URL(grant.source).hostname
    return allowed.has(hostname) || instagramAsset(grant.source) ? grant.source : undefined
  }
  if (!entry || grant.role === 'photo' && entry.kind !== 'image' || grant.role === 'video' && entry.kind !== 'video') return
  const candidate = grant.role === 'poster' ? entry.preview : entry.original
  return candidate && instagramAsset(candidate) ? availableInstagramAsset(candidate,now) : undefined
}

export async function priorMirrors(manifest: LiveManifest | null) {
  const map = new Map<string,MirroredMedia>()
  for (const [period,ref] of Object.entries(manifest?.mirrorMonths ?? {})) {
    const body = await readFile(dataDirectory+'/chunks/'+ref.sha256+'.json')
    if (body.length !== ref.bytes || body.length > liveLimit || sha256(body) !== ref.sha256) throw new Error('Invalid mirror chunk checksum')
    const parsed: unknown = JSON.parse(body.toString('utf8'))
    if (!validMirrorChunk(parsed) || parsed.month !== period) throw new Error('Invalid mirror chunk')
    for (const row of parsed.assets) {
      if (map.has(identity(row))) throw new Error('Duplicate mirrored media')
      map.set(identity(row),row)
    }
  }
  return map
}

export async function mirrorInstagram(
  r2: R2Client, previous: LiveManifest | null, posts: ReadonlyMap<string,InstagramPost>,
  env: NodeJS.ProcessEnv, now: Date, fetcher: typeof fetch = fetch,
) {
  const grants = parseGrants(await readJson('content/instagram-media-rights.json')).sort((a,b)=>identity(a).localeCompare(identity(b)))
  const limited = storageBase(r2.publicBase)
  const bytesGranted = grants.reduce((total,item)=> Date.parse(item.validUntil)>+now ? total+item.bytes : total,0)
  const pauseUploads = limited && bytesGranted>850_000_000
  if (pauseUploads) console.warn('::warning title=Media::Active grants exceed 850 MB. New copies paused')
  if (limited && grants.some(g=>g.bytes>50_000_000)) console.warn('::warning title=Media::Files over 50 MB will be skipped')
  const cursor = await optionalJson(mirrorCursorFile)
  const offset = object(cursor) && cursor.origin===r2.publicBase && typeof cursor.after==='string'
    ? grants.findIndex(grant=>identity(grant)===cursor.after)+1 : 0
  const rotated = [...grants.slice(offset),...grants.slice(0,offset)]
  const old = previous?.mediaBase === r2.publicBase ? await priorMirrors(previous) : new Map<string,MirroredMedia>()
  const allowed = new Set((env.ARCHIVE_MEDIA_IMPORT_HOSTS || env.ARCHIVE_R2_IMPORT_HOSTS || '').split(',').map(host => host.trim().toLowerCase()).filter(Boolean))
  const results = new Map<string,MirroredMedia>()
  const revoked = new Set([...old.values()].map(row => row.key))
  let copied = 0
  let attemptedBytes = 0
  let attempts = 0
  let lastAttempted: string | null = null
  for (const grant of rotated) {
    if (Date.parse(grant.validUntil) <= +now) continue
    const id = identity(grant)
    const key = mirrorKey(grant.sha256,grant.mime)
    const existed = old.get(id)
    const post = posts.get(grant.postId)
    if (existed?.key === key) {
      if (post) results.set(id,{...existed,until:grant.validUntil})
      continue
    }
    if (!post || pauseUploads || (limited && grant.bytes>50_000_000) || attempts >= 16 || attemptedBytes + grant.bytes > perRunBytes) continue
    attempts++
    lastAttempted = id
    attemptedBytes += grant.bytes
    try {
      if (!await r2.has(key,grant.mime)) {
        const url = assetUrl(grant,post,allowed,+now)
        if (!url) continue
        const response = await fetcher(url,{signal:AbortSignal.timeout(20_000),redirect:'error'})
        const mime = response.headers.get('content-type')?.split(';')[0]?.trim()
        if (mime !== grant.mime) { await response.body?.cancel(); throw new Error('Unexpected media type') }
        const bytes = await readBytes(response,grant.bytes)
        if (bytes.length !== grant.bytes || sha256(bytes) !== grant.sha256 || !matchesFormat(bytes,grant.mime)) {
          throw new Error('Licensed media digest mismatch')
        }
        const cacheSeconds = Math.max(0,Math.min(300,Math.floor((Date.parse(grant.validUntil)-+now)/1000)))
        if (await r2.put(key,bytes,grant.mime,'public, max-age='+cacheSeconds+', must-revalidate',null)) copied++
      }
      if (!await r2.has(key,grant.mime)) throw new Error('R2 media was not readable')
      const row: MirroredMedia = {postId:grant.postId,slot:grant.slot,role:grant.role,mime:grant.mime,key,until:grant.validUntil}
      if (!validMirror(row)) throw new Error('Invalid public mirror')
      results.set(id,row)
    } catch { console.warn('::warning title=Instagram rights backfill::A licensed media file could not be verified') }
  }

  const partitions = new Map<string,MirroredMedia[]>()
  for (const row of results.values()) {
    const period = posts.get(row.postId)!.day.slice(0,7)
    const list = partitions.get(period) ?? []
    list.push(row)
    partitions.set(period,list)
    revoked.delete(row.key)
  }
  const mirrorMonths: Record<string,ChunkRef> = {}
  for (const [period,rows] of [...partitions].sort(([a],[b]) => a.localeCompare(b))) {
    const snapshot: MirrorChunk = {schema:1,month:period,assets:rows.sort((a,b) => identity(a).localeCompare(identity(b)))}
    if (!validMirrorChunk(snapshot)) throw new Error('Invalid mirror partition')
    mirrorMonths[period] = await publishChunk(snapshot)
  }
  if (lastAttempted) await atomic(mirrorCursorFile,serialize({origin:r2.publicBase,after:lastAttempted}))
  console.log('Instagram mirror · '+results.size+' licensed files · '+copied+' uploaded')
  return {mirrorMonths,revoked:[...revoked]}
}
