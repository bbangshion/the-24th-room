import {special191,units191} from '../../src/features/archive/tokyo191.ts'
// Keep the home feed small. A stable sort preserves manual choices on ties.
export function highlights186(archive, videos, day, asOf) {
  const now = Date.parse(asOf)
  const official = videos.items.filter(v=>v.official && !v.unavailable && v.date && v.date<=day &&
    !(Number.isFinite(now) && Date.parse(v.published)>now))
    .sort((a,b)=>b.date.localeCompare(a.date) || (b.published||'').localeCompare(a.published||'')).slice(0,20)
  // Reuse real catalogue IDs so the preview, credits and saved albums all refer to one photo.
  const seen=new Set()
  const photos=archive.photos.filter(p=>p.image && !p.unavailable && p.date && p.date<=day &&
      (!p.reference || p.origin==='official-blog'))
    .sort((a,b)=>b.date.localeCompare(a.date)).filter(p=>{
      const key = p.origin==='official-blog' ? p.source : p.image
      if(seen.has(key)) return false
      seen.add(key)
      return true
    }).slice(0,12)
  return {photos,videos:official}
}

// Rebuild the small offline shelf from the same verified snapshot, without accumulating old releases.
export function offline186(previous, latest) {
  const existing=new Set(previous.events.map(e=>e.id))
  // The calendar chunk supplies all Tokyo sessions even on a cold offline visit.
  const day=latest.asOf
  const rows=latest.events.filter(e=>e.source!==special191&&e.source!==units191||['cancelled','postponed'].includes(e.status))
  const keep=new Set([...latest.events.filter(e=>existing.has(e.id) && (e.featured || e.id.endsWith('-reveal') || e.countdown)),
    ...rows.filter(e=>e.date<day).slice(0,9),...rows.filter(e=>e.date>=day).reverse().slice(0,10),
    ...latest.events.filter(e=>e.countdown)].map(e=>e.id))
  return {...previous, asOf:day, syncedAt:latest.syncedAt,coverage:latest.coverage,totals:latest.totals,
    events:latest.events.filter(e=>keep.has(e.id)), videos:latest.videos.slice(0,4),
    photos:latest.photos.slice(0,3)}
}
