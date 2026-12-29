import { wording } from '../../i18n/wording.js'
import { seats } from './arenaSeats'
import atlas from './andless.json'

export type Sight = { x: number; y: number; zoom: number; cinema: boolean }
export type Spot = { video: string; seconds: number; seat: string; when?: number; sight?: Sight }
type MomentState = { moments?: Moment[]; concerts?: Record<string, Spot>; arena?: { program?: string } }
export type Moment = Spot & { list: string; title: string; date: string; pinned?: boolean }
export const clock = (n: number) =>
  [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, '0')).join(':')
export const validSpot = (p: Spot) =>
  p &&
  typeof p.video === 'string' &&
  Number.isSafeInteger(p.seconds) &&
  p.seconds >= 0 &&
  p.seconds < 86400 &&
  seats.some((s) => s.name === p.seat)
export const momentId = (m: Moment) => [m.list, m.video, m.seconds, m.seat].join('/')
export function sight(p?: Sight): Sight {
  const limit = (n: number | undefined, min: number, max: number, normal = 0) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : normal
  return {
    x: limit(p?.x, -1.7, 1.7),
    y: limit(p?.y, -0.64, 0.71),
    zoom: limit(p?.zoom, 0.8, 3, 1),
    cinema: p?.cinema === true,
  }
}
export function slips(d: MomentState) {
  return (Array.isArray(d.moments) ? d.moments : []).filter(
    (m) =>
      validSpot(m) && typeof m.list === 'string' && typeof m.title === 'string' && typeof m.date === 'string',
  )
}
// No list offsets in storage. Reordering a set must not change a saved song.
export function findSpot(m: Moment) {
  const list = atlas.lists.findIndex((p) => p.id === m.list)
  const at = atlas.lists[list]?.ids.indexOf(m.video) ?? -1
  return at >= 0 && Object.hasOwn(atlas.videos, m.video) ? { list, at, day: atlas.lists[list].day } : null
}
export function suggest(d: MomentState) {
  const pinned = slips(d).find((m) => m.pinned)
  const latest = Object.entries(d.concerts ?? {})
    .filter(([, p]) => validSpot(p))
    .sort(
      ([a, x], [b, y]) =>
        (y.when || 0) - (x.when || 0) || Number(b === d.arena?.program) - Number(a === d.arena?.program),
    )[0]
  const m =
    pinned ||
    (latest && {
      ...latest[1],
      list: latest[0],
      title: atlas.videos[latest[1].video as keyof typeof atlas.videos]?.title || '저장한 무대',
      date: '',
    })
  if (!m) return
  return {
    m,
    label:
      (pinned ? '남긴 순간 보기' : '이어보기') + ' ' + wording(m.seat) + ' ' + clock(m.seconds) + '  ' + wording(m.title),
  }
}
