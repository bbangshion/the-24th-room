import {validDay} from '../../app/dates'
import type {Photo} from '../../data/model'

export const creatorKey = 'wav.creator.221.plan'
export const capacity = 20
export type Plan = {edit:string[]; used:Map<string,string>}
const validId = (id:unknown):id is string => typeof id==='string' && /^[a-zA-Z0-9:_-]{1,220}$/.test(id)

export function readPlan():Plan {
  const data = JSON.parse(localStorage.getItem(creatorKey) ?? '{"edit":[],"used":[]}')
  if (!Array.isArray(data?.edit) || !Array.isArray(data.used)) throw new Error('Unknown creator plan')
  const edit = [...new Set<string>(data.edit.filter(validId))].slice(0,capacity)
  const used = new Map<string,string>()
  for (const pair of data.used) {
    if (Array.isArray(pair) && validId(pair[0]) && validDay(pair[1])) used.set(pair[0],pair[1])
  }
  return {edit,used}
}

// A post can have several distinct photos. Group known aliases and exact file matches, never post URLs.
export function photoIndex(photos:Photo[]) {
  const byId = new Map<string,Photo>()
  const files = new Map<string,string>()
  const aliases = new Map<string,string>()
  function key(id:string) {
    while (aliases.has(id)) id = aliases.get(id)!
    return id
  }
  for (const p of photos) {
    if (!validId(p.id) || p.unavailable || !p.image) continue
    const id = key(p.id)
    if (validId(p.sameAs) && id !== key(p.sameAs)) aliases.set(id,key(p.sameAs))
    for (const path of [p.image,p.original,p.albumOriginal]) {
      if (!path) continue
      const owner = files.get(path)
      if (!owner) files.set(path,p.id)
      else if (key(owner)!==key(p.id)) aliases.set(key(p.id),key(owner))
    }
  }
  for (const p of photos) {
    if (!validId(p.id) || p.unavailable || !p.image) continue
    const id = key(p.id)
    // Prefer a publication record over its mirrored file in the wiki
    if (!byId.has(id) || p.sameAs===id) byId.set(id,p)
  }
  const rows = [...byId].sort(([,a],[,b]) => (b.date || '').localeCompare(a.date || ''))
  return {key,byId,rows}
}
