import type { Dataset, Datasets } from './model'

type Unknown = Record<string, unknown>
export function object(value: unknown): value is Unknown {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}
export const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0
export function publicUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.startsWith('https://')) return false
  try { const parsed = new URL(value); return !parsed.username && !parsed.password && !parsed.port } catch { return false }
}
export const mediaPath = (value: unknown): value is string => typeof value === 'string' &&
  ((/^(?:media|portraits)\/[\w./-]+\.(?:png|webp|avif|jpe?g)$/i.test(value) && !value.includes('..')) || publicUrl(value))
const validDay = (value: unknown) => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
const roster = (ids: unknown) => Array.isArray(ids) && ids.length<=24 && new Set(ids).size===ids.length &&
  ids.every(id=>typeof id==='string'&&/^S(?:0[1-9]|1\d|2[0-4])$/.test(id))
const record = (value: unknown): value is Unknown => object(value) && text(value.id) && text(value.title) &&
  (value.date === undefined || value.date === null || validDay(value.date)) && roster(value.members)
const onlyFields = (value: Unknown, fields: string[], check: (value: unknown) => boolean) => fields.every(field => value[field] === undefined || value[field] === null || check(value[field]))
const image = (row: unknown) => record(row) && publicUrl(row.source) && onlyFields(row, ['image', 'high', 'original', 'back'], mediaPath)
const photo = (row: unknown) => image(row) && (row as Unknown).kind === 'photo' && onlyFields(row as Unknown, ['gallery','evidence','publishedSource','albumOriginal'],publicUrl) && onlyFields(row as Unknown, ['collection','credit','year','era'],text)
const objekt = (row: unknown) => image(row) && (row as Unknown).kind === 'objekt' && ['season', 'klass', 'serial'].every(field => text((row as Unknown)[field]))
const broadcast = (row:Unknown) => {
  const b=row.broadcast
  return b===undefined || (object(b) && (b.edition===undefined || b.edition==='full'||b.edition==='encore') && text(b.show) && b.show.length<=72 && text(b.song) && b.song.length<=120 &&
    validDay(row.date) && new Date(String(row.date)).toISOString().slice(0,10)===row.date &&
    (b.cut==='stage'?row.kind==='stage':row.kind==='fancam' && (b.cut==='group' ||
      b.cut==='focus' && Array.isArray(row.members) && row.members.length===1)))
}
const video = (row: unknown) => record(row) && /^[a-zA-Z\d_-]{11}$/.test(String(row.id)) &&
  ['signal','stage','fancam','official','fan'].includes(String(row.kind)) && typeof row.official === 'boolean' &&
  (row.signalGuide===undefined||object(row.signalGuide)&&row.official===true&&row.channel==='tripleS official'&&
   ['SIGNAL','WEEKLY','SSSIGNAL'].includes(String(row.signalGuide.series))&&Number.isInteger(row.signalGuide.no)&&Number(row.signalGuide.no)>0&&Number(row.signalGuide.no)<10000)&&
  (row.programmeBatch===undefined||row.programmeBatch==='19.4'&&row.official===true)&&
  (row.focusBatch===undefined||row.focusBatch==='19.3'&&row.fanFocus===true) &&
  (row.fanFocus===undefined||row.fanFocus===true&&row.kind==='fancam'&&!row.broadcast&&!row.official&&text(row.channel)&&Array.isArray(row.members)&&row.members.length===1) &&
  (row.alternateIds===undefined||row.fanFocus===true&&Array.isArray(row.alternateIds)&&
    row.alternateIds.every(id=>typeof id==='string'&&/^[a-zA-Z\d_-]{11}$/.test(id)&&id!==row.id)&&
    new Set(row.alternateIds).size===row.alternateIds.length) &&
  (row.dateBasis===undefined||row.dateBasis==='title'||row.dateBasis==='published') &&
  onlyFields(row,['evidence'],publicUrl) && broadcast(row) && (row.tagged===undefined||roster(row.tagged)) &&
  (row.credit220===undefined||typeof row.credit220==='string'&&['broadcast','unit','episode','title','source'].includes(row.credit220)) &&
  (row.memberBasis===undefined||['title','episode','explorer','official','description'].includes(String(row.memberBasis))&&typeof row.memberBasis==='string') &&
  (row.descriptionState===undefined||typeof row.descriptionState==='string'&&['none','roster','review'].includes(row.descriptionState)) &&
  (row.memberBasis!=='description'||row.evidence==='https://www.youtube.com/watch?v='+row.id&&Array.isArray(row.members)&&row.members.length>0) &&
  (row.memberBasis!=='episode'||typeof row.evidence==='string'&&/^https:\/\/triples\.fandom\.com\/wiki\/(?:SS)?SIGNAL_(?:WEEKLY_)?\d{1,4}$/.test(row.evidence))
const event = (row: unknown) => record(row) && publicUrl(row.source) && validDay(row.date) &&
  ['release','tour','broadcast','award','event','milestone','objekt','photo','birthday','notice'].includes(String(row.type)) &&
  ['confirmed','announced','cancelled','postponed'].includes(String(row.status)) &&
  (row.endTime===undefined||typeof row.time==='string'&&typeof row.endTime==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(row.endTime)&&row.endTime>row.time) &&
  [row.camVideo,row.stageVideo].every(id=>id===undefined||typeof id==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(id)) &&
  (row.chemistryEvidence===undefined || (row.status==='confirmed' && row.type==='milestone' && Array.isArray(row.members) &&
    (row.chemistryEvidence==='first-meeting' && row.members.length===2 || row.chemistryEvidence==='house-entry' && row.members.length>=2)))
const gravity = (row: unknown) => object(row) && text(row.id) && text(row.title) && text(row.topic) && text(row.result) &&
  ['grand','event'].includes(String(row.type)) && /^\d{4}(?:-\d\d)?$/.test(String(row.date)) && publicUrl(row.source) && Array.isArray(row.candidates) && row.candidates.every(text)
const list = (value: unknown, check: (value: unknown) => boolean) => {
  if (!Array.isArray(value) || !value.every(check)) return false
  return new Set(value.map(row => row.id)).size === value.length
}
const optionalSync = (value: unknown) => value === undefined || typeof value === 'string' &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value) && Number.isFinite(Date.parse(value))
const count = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0
const coverage = (value: unknown) => value === undefined || object(value) && value.schema===1 && Array.isArray(value.members) &&
  value.members.length===24 && value.members.every(row=>object(row) && /^S(?:0[1-9]|1\d|2[0-4])$/.test(String(row.id)) &&
    typeof row.profile==='boolean' && count(row.photos) && count(row.videos) && count(row.dimensions)) &&
  Array.isArray(value.issues)
const totals = (value: unknown) => object(value) && ['photos','objekts','videos','signal'].every(key => Number.isSafeInteger(value[key]) && Number(value[key]) >= 0)
const validators: Record<Dataset, (value: Unknown) => boolean> = {
  archive: value => list(value.photos, photo) && list(value.objekts, objekt) && !!((value.photos as []).length || (value.objekts as []).length),
  videos: value => list(value.items, video) && !!(value.items as []).length,
  latest: value => optionalSync(value.syncedAt) && coverage(value.coverage) && validDay(value.asOf) && validDay(value.editorialDate) && list(value.events, event) && list(value.gravity, gravity) &&
    list(value.photos, photo) && list(value.videos, video) && object(value.officialPortraits) && Object.values(value.officialPortraits).every(photo) &&
    totals(value.totals) && Array.isArray(value.sources) && value.sources.every(row => object(row) && text(row.label) && ['ok','retained'].includes(String(row.status))),
}
export function fromFeed<K extends Dataset>(key: K, value: unknown): Datasets[K] {
  if (!object(value) || value.schema !== 1 || !validators[key](value)) throw new Error(`Invalid ${key} snapshot`)
  return value as unknown as Datasets[K]
}
