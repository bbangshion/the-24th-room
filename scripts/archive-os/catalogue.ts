import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { additionKinds, boundedText, day, liveLimit, month, object, recordId, toCount, validCatalogue, validHome, validManifest } from '../../src/data/archiveLive.ts'
import type { AdditionKind, CatalogueSnapshot, ChunkRef, HomeSnapshot, LiveManifest } from '../../src/data/archiveLive.ts'
import type { IsoDay } from '../../src/types/archive-os.ts'
import { memberId } from '../../src/data/archivePulse.ts'
import type { MemberId } from '../../src/types/archive-os.ts'
import { parseInstagram, parseInstagramHistory, parseInstagramMonth } from '../../src/data/instagramSchema.mjs'
import { atomic, optionalJson, readJson, serialize, sha256 } from './io.ts'

export const dataDirectory = 'public/data/archive-os'
export const manifestFile = dataDirectory + '/current.json'
export const journalFile = 'content/archive-os-additions.json'

export function kstDay(now: Date): IsoDay {
  const value = new Date(+now + 9 * 3600_000).toISOString().slice(0, 10)
  if (!day(value)) throw new Error('Invalid collection date')
  return value
}

function rows(dataset: unknown, key: string) {
  if (!object(dataset) || dataset.schema !== 1 || !Array.isArray(dataset[key]) || !dataset[key].length
    || dataset[key].length > 60_000) throw new Error('Invalid archive population')
  const list: Record<string,unknown>[] = []
  const ids = new Set<string>()
  for (const row of dataset[key]) {
    if (!object(row) || !recordId(row.id) || ids.has(row.id)) throw new Error('Invalid or duplicate archive ID')
    ids.add(row.id)
    list.push(row)
  }
  return list
}

export async function instagramRecords() {
  const folder = 'public/data/instagram-history'
  const [indexValue,recentValue] = await Promise.all([readJson(folder + '/index.json'),readJson('public/data/instagram.json')])
  const index = parseInstagramHistory(indexValue)
  const recent = parseInstagram(recentValue)
  if (!index || !recent) throw new Error('Instagram catalogue is invalid')
  const byId = new Map(recent.items.map(post => [post.id,post]))
  for (const {month: period,count} of index.months) {
    const history = parseInstagramMonth(await readJson(join(folder, period + '.json')))
    if (!history || history.items.length !== count || history.month !== period) throw new Error('Invalid Instagram month')
    for (const post of history.items) if (!byId.has(post.id)) byId.set(post.id,post)
  }
  return byId
}

export async function catalogueInputs() {
  const [archive,videos,gravity,latest,instagram] = await Promise.all([
    readJson('public/data/archive.json'),readJson('public/data/videos.json'),readJson('public/data/gravity.json'),
    readJson('public/data/latest.json'),instagramRecords(),
  ])
  const objekts = rows(archive, 'objekts')
  const archiveRows = {photo:rows(archive,'photos'),objekt:objekts,video:rows(videos,'items'),
    gravity:rows(gravity,'items'),activity:rows(latest,'events'),instagram:[...instagram.values()]}
  const ids = Object.fromEntries(additionKinds.map(kind => [kind, archiveRows[kind].map(entry => entry.id)]))
  return {ids,objekts,instagram}
}

export function calculateCatalogue(records: readonly Record<string,unknown>[], stamp: IsoDay): CatalogueSnapshot {
  const seasons = new Map<string,number>()
  const memberSeasons = new Map<MemberId,Map<string,number>>()
  const dated: CatalogueSnapshot['recent'][number][] = []
  for (const record of records) {
    if (!recordId(record.id) || !boundedText(record.season,80) || !boundedText(record.title,180)) {
      throw new Error('Incomplete Objekt edition')
    }
    seasons.set(record.season,(seasons.get(record.season) ?? 0) + 1)
    for (const id of new Set(Array.isArray(record.members)?record.members.filter(memberId):[])) {
      const member = memberSeasons.get(id)??new Map<string,number>()
      member.set(record.season,(member.get(record.season)??0)+1)
      memberSeasons.set(id,member)
    }
    if (day(record.date) && record.date <= stamp) dated.push({id:record.id,title:record.title,day:record.date})
  }
  dated.sort((a,b) => b.day.localeCompare(a.day) || a.id.localeCompare(b.id))
  const snapshot: CatalogueSnapshot = {schema:1,observedOn:stamp,total:toCount(records.length),recent:dated.slice(0,12),
    memberEditions:[...memberSeasons].sort(([left],[right])=>left.localeCompare(right)).map(([id,rows])=>({id,
      seasons:[...rows].sort(([left],[right])=>left.localeCompare(right)).map(([name,editions])=>({name,editions:toCount(editions)}))})),
    seasons:[...seasons].map(([name,editions]) => ({name,editions:toCount(editions)}))
      .sort((a,b) => b.editions-a.editions || a.name.localeCompare(b.name))}
  if (!validCatalogue(snapshot)) throw new Error('Invalid Objekt snapshot')
  return snapshot
}

function ids(value: unknown): value is Record<AdditionKind,string[]> {
  return object(value) && additionKinds.every(kind => {
    const list = value[kind]
    return Array.isArray(list) && list.length <= 60_000 && list.every(recordId) && new Set(list).size === list.length
  })
}

export async function calculateHome(before: unknown, after: unknown, today: IsoDay) {
  if (!ids(after)) throw new Error('Invalid archive membership')
  const journal = await optionalJson(journalFile)
  const previous = object(journal) && journal.day === today && ids(journal.ids) ? journal.ids : null
  const baseline = ids(before) ? before : null
  if (!baseline && !previous) return { snapshot:{schema:1,additions:null} as const, state:null }
  const next = {} as Record<AdditionKind,string[]>
  const counts = {} as Record<AdditionKind,ReturnType<typeof toCount>>
  for (const kind of additionKinds) {
    const known = new Set(baseline?.[kind] ?? after[kind])
    const previousIds = previous?.[kind] ?? []
    const verified = new Set(after[kind])
    next[kind] = [...new Set([...previousIds,...after[kind].filter(id => !known.has(id))])]
      .filter(id => verified.has(id)).sort()
    counts[kind] = toCount(next[kind].length)
  }
  const snapshot: HomeSnapshot = {schema:1,additions:{day:today,byKind:counts,
    total:toCount(Object.values(counts).reduce((total,n) => total+n,0))}}
  if (!validHome(snapshot)) throw new Error('Invalid additions snapshot')
  return {snapshot,state:{day:today,ids:next}}
}

export async function publishChunk(value: unknown): Promise<ChunkRef> {
  const bytes = Buffer.from(serialize(value))
  if (!bytes.length || bytes.byteLength > liveLimit) throw new Error('Archive chunk exceeds limit')
  const sha = sha256(bytes)
  const path = dataDirectory + '/chunks/' + sha + '.json'
  const previous = await optionalJson(path)
  if (!previous || sha256(serialize(previous)) !== sha) await atomic(path,bytes)
  return {sha256:sha,bytes:bytes.byteLength}
}

export async function previousManifest() {
  const manifest = await optionalJson(manifestFile)
  if (manifest !== null && !validManifest(manifest)) throw new Error('Archive OS manifest is invalid')
  return manifest
}

export async function commitManifest(manifest: LiveManifest) {
  if (!validManifest(manifest)) throw new Error('Invalid Archive OS manifest')
  const previous = await previousManifest()
  if (previous && serialize(previous) === serialize(manifest)) return false
  await atomic(manifestFile,serialize(manifest))
  return true
}

export async function verifyPublicChunks() {
  const manifest = await previousManifest()
  if (!manifest) throw new Error('Archive OS manifest missing')
  const folder = dataDirectory + '/chunks'
  const { readFile } = await import('node:fs/promises')
  const { validMirrorChunk } = await import('../../src/data/archiveLive.ts')
  async function data(ref: ChunkRef) {
    const bytes = await readFile(folder + '/' + ref.sha256 + '.json')
    if (bytes.length !== ref.bytes || sha256(bytes) !== ref.sha256) throw new Error('Invalid published chunk digest')
    return JSON.parse(bytes.toString('utf8')) as unknown
  }
  if (!validHome(await data(manifest.home)) || !validCatalogue(await data(manifest.objekt))) {
    throw new Error('Invalid published Archive OS chunk')
  }
  for (const [period,ref] of Object.entries(manifest.mirrorMonths)) {
    const value = await data(ref)
    if (!month(period) || !validMirrorChunk(value) || value.month !== period) throw new Error('Invalid published mirror chunk')
  }
  console.log('Archive OS verified · ' + (await readdir(folder)).length + ' content-addressed files')
}
