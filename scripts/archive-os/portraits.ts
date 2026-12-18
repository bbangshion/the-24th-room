import { readFile } from 'node:fs/promises'
import type { MemberId, Photo } from '../../src/data/model.ts'

const base = new URL('../../content/member-photos/', import.meta.url)
const sources = new Set(['triples.fandom.com','www.flickr.com','x.com'])
const assets = new Set(['static.wikia.nocookie.net','live.staticflickr.com','res.cloudinary.com'])
const collections = new Set(['fan','concept','editorial','behind','stage','polaroid','x-post','twitter','instagram','sns','official','archive'])
const member = (s: unknown):s is MemberId => typeof s === 'string' && /^S(0[1-9]|1\d|2[0-4])$/.test(s)
function check(condition:unknown, text:string):asserts condition {
  if(!condition)throw new Error('Member portraits · '+text)
}
const roster = (v:unknown):v is MemberId[] => Array.isArray(v) && v.length > 0 && v.every(member) && v.length === new Set(v).size
function trusted(path:unknown, allowed:Set<string>):path is string {
  if (typeof path !== 'string' || path.length > 1200) return false
  try {
    const u = new URL(path)
    return u.protocol==='https:' && !u.port && !u.username && !u.password && allowed.has(u.hostname)
  } catch { return false }
}
function validPhoto(record:unknown):record is Photo {
  if(!record || typeof record !== 'object') return false
  const p = record as Partial<Photo>
  return p.kind === 'photo' && p.reference === true && !!p.origin &&
    ['wiki-portraits','flickr','jiyeon-archive'].includes(p.origin) &&
    typeof p.id === 'string' && /^portrait-[a-f0-9]{24}$/.test(p.id) &&
    typeof p.title === 'string' && p.title.trim().length>0 && p.title.length<=200 &&
    typeof p.credit === 'string' && !!p.credit && roster(p.members) &&
    collections.has(p.collection ?? '') && trusted(p.source,sources) &&
    trusted(p.original,assets) && trusted(p.image,assets) &&
    (!p.gallery || trusted(p.gallery,new Set(['triples.fandom.com','jiyeonarchive.com']))) &&
    (p.era===undefined || typeof p.era==='string') &&
    (p.year===undefined || /^20\d{2}$/.test(p.year)) &&
    (p.date===undefined || (/^20\d{2}-\d\d-\d\d$/.test(p.date) &&
      Number.isFinite(Date.parse(p.date)) && new Date(p.date).toISOString().startsWith(p.date)))
}
export function decodePhotos(sets:unknown[], links:unknown) {
  check(sets.length===6 && !!links && typeof links==='object' && !Array.isArray(links),'incomplete source list')
  const photos:Photo[]=[]
  const ids=new Set<string>(), media=new Set<string>()
  for (const rows of sets) {
    check(Array.isArray(rows) && rows.length>0,'missing or empty source')
    for (const r of rows) {
      check(validPhoto(r) && r.original, 'invalid photo')
      check(!ids.has(r.id) && !media.has(r.original),'repeated image')
      ids.add(r.id)
      media.add(r.original)
      photos.push(r)
    }
  }
  const appearances=new Map<string,MemberId[]>()
  for(const [id,members] of Object.entries(links)){
    check(/^photo-[a-f0-9]{22}$/.test(id) && roster(members),'invalid appearance')
    appearances.set(id,members)
  }
  return {photos,appearances}
}
async function read(name:string):Promise<unknown>{
  return JSON.parse(await readFile(new URL(name+'.json',base),'utf8'))
}
export async function portraitsForSync(previous:Photo[]) {
  try {
    const inputs=await Promise.all(Array.from({length:6},(_,i)=>read('set-'+i)))
    const extra=await read('additional')
    check(Array.isArray(extra)&&extra.length>0&&Array.isArray(inputs[5]),'additional source unavailable')
    inputs[5]=[...inputs[5],...extra]
    const result=decodePhotos(inputs,await read('appearances'))
    const idSet=new Set(result.photos.map(p=>p.id))
    check(result.photos.length>=8000 && result.appearances.size>0,'unexpected snapshot size')
    check(previous.every(p=>!p.collection || idSet.has(p.id)), 'partial backfill')
    return result
  } catch(error) {
    const photos=previous.filter(p=>p.collection)
    if(photos.length<8000 || !photos.every(validPhoto))throw error
    console.warn('Retaining the last validated member photo snapshot.')
    return {photos,appearances:new Map<string,MemberId[]>()}
  }
}
export function mergeAppearances(items:Photo[],links:Map<string,MemberId[]>) {
  return items.map(p=>{
    const more=links.get(p.id)
    return more ? {...p,members:[...new Set([...p.members,...more])].sort()} : p
  })
}
