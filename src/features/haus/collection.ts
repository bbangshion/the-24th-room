import { albumArtwork } from '../../data/albumArtwork'
import {wording} from '../../i18n/wording.js'
import { members, releases, dimensionIndex } from '../../data/catalog'
import type { MemberId, Release } from '../../data/model'
import { asset } from '../../data/DataSyncService'
import selection from './winter.json'
import jackets from './jackets.json'

// The shared catalogue is read-only. Prefer a future synced record over the December addendum.
const lit: Release = {
  id: 'lit-pop',
  title: 'Lit Pop',
  artist: 'tripleS',
  dimension: 'assemble26',
  date: '2026-12-25',
  kind: 'single',
  members: members.map((m) => m.id),
  source: 'https://www.melon.com/album/detail.htm?albumId=15954392',
  tracks: [{ title: 'Lit Pop', lead: true, video: 'MltgzCQ00CI', credits: [], members: [] }],
}
const catalog: Release[] = releases.map((r) =>
  r.id === 'dream-drip'
    ? {
        ...r,
        tracks: r.tracks.map((t) =>
          t.title === 'Dream Drip' ? { ...t, video: t.video || '0ASslmlYXBc' } : t,
        ),
      }
    : r,
)
if (
  !catalog.some(
    (r) => r.id === lit.id || (r.date === lit.date && r.tracks.some((t) => t.title === lit.title)),
  )
)
  catalog.push(lit)
export const records = catalog
  .filter((r) => !r.upcoming && r.date >= '2022-10-28' && r.tracks.length)
  .sort((a, b) => a.date.localeCompare(b.date))
export const recordMap = new Map(records.map((r) => [r.id, r]))
export const recordCover = (id: string) =>
  asset(['lit-pop', 'dream-drip'].includes(id) ? 'media/haus/' + id + '.webp' : albumArtwork(id))
export const highJacket = (id: string) => (jackets as Record<string, string>)[id]
export function artist(r: Release) {
  const unit = r.dimension && dimensionIndex.get(r.dimension)
  return wording(unit && r.artist === 'tripleS' && !r.dimension?.startsWith('assemble') ? unit.title : r.artist)
}
export const selectedPrint = (id: MemberId) => {
  const c = selection[id as keyof typeof selection]
  if (!c) throw Error('Unknown member')
  return { ...c, image: 'media/haus/' + c.id + '.webp' }
}
export const printUrl = (id: MemberId) => asset(selectedPrint(id).image)
export const memberAlbums = (id: MemberId) =>
  records.filter(
    (r) =>
      r.members.includes(id) ||
      r.tracks.some((t) => t.members.includes(id) || t.credits?.some((c) => c.member === id)),
  )
export const trackUnit = (r: Release, title: string) =>
  r.id === 'beyond-beauty'
    ? ['neptune', 'moon', 'sun', 'zenith'].find((id) => dimensionIndex.get(id)?.highlight === title)
    : undefined
