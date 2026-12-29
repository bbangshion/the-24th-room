import { featuredMusicVideos, isOfficialMusicVideo } from '../../data/pulseSources.ts'
import { boundedText, object, count, videoId, instant } from '../../data/archiveLive.ts'

export const minute = 60000,
  hour = 60 * minute
export type Entry = { id: string; title: string; at: string; views: number }
export type Show = {
  id: string
  title: string
  state: 'live' | 'upcoming' | 'ended'
  time: number
  viewers?: number
}
export type Series = { id: string; title: string; points: [number, number][] }
export type EditionRow = {
  key: string
  sent: number
  prior: number
  minted: number
  priorMints: number
  spun: number
}
export type Radar = { through: number; since: number; rows: EditionRow[] }
export type Bulletin = {
  schema: 1
  music?: { at: number; series: Series[]; shows: Show[]; searched: number }
  radar?: Radar
}
export const mvTitle = (id: string, title: string) =>
  isOfficialMusicVideo(title.normalize('NFC')) || featuredMusicVideos.some((x) => x.id === id)
const validTitle = (t: unknown) => boundedText(t, 180)
function validShow(x: unknown) {
  return (
    object(x) &&
    videoId(x.id) &&
    validTitle(x.title) &&
    count(x.time) &&
    x.time < 4102444800000 &&
    (x.state === 'live' || x.state === 'upcoming' || x.state === 'ended') &&
    (x.viewers === undefined || (count(x.viewers) && x.state === 'live'))
  )
}
export function validBulletin(x: unknown, now = Date.now()): x is Bulletin {
  if (!object(x) || x.schema !== 1 || (!x.music && !x.radar)) return false
  if (x.music !== undefined) {
    const v = x.music
    if (
      !object(v) ||
      !count(v.at) ||
      v.at > now + 60000 ||
      !count(v.searched) ||
      v.searched > v.at ||
      !Array.isArray(v.shows) ||
      v.shows.length > 20 ||
      !v.shows.every(validShow) ||
      !Array.isArray(v.series) ||
      v.series.length > 50
    )
      return false
    const ids = new Set()
    for (const a of v.series) {
      if (
        !object(a) ||
        !videoId(a.id) ||
        ids.has(a.id) ||
        !validTitle(a.title) ||
        !mvTitle(a.id, a.title) ||
        !Array.isArray(a.points) ||
        !a.points.length ||
        a.points.length > 180
      )
        return false
      ids.add(a.id)
      let prev = 0
      for (const pair of a.points) {
        if (
          !Array.isArray(pair) ||
          pair.length !== 2 ||
          !count(pair[0]) ||
          !count(pair[1]) ||
          pair[0] <= prev ||
          pair[0] > v.at ||
          v.at - pair[0] > 28 * hour
        )
          return false
        prev = pair[0]
      }
    }
  }
  if (x.radar !== undefined) {
    const v = x.radar
    if (
      !object(v) ||
      !count(v.through) ||
      v.through > now + 60000 ||
      v.through % minute ||
      !count(v.since) ||
      v.since >= v.through ||
      v.through - v.since > 168 * hour ||
      !Array.isArray(v.rows) ||
      v.rows.length > 24
    )
      return false
    const ids = new Set()
    for (const a of v.rows) {
      if (
        !object(a) ||
        typeof a.key !== 'string' ||
        !/^[a-z0-9-]{1,144}$/.test(a.key) ||
        ids.has(a.key) ||
        ![a.sent, a.prior, a.minted, a.priorMints, a.spun].every(count)
      )
        return false
      ids.add(a.key)
    }
  }
  return true
}
export function combine(rows: unknown[], now = Date.now()) {
  const map = new Map<string, Entry>()
  for (const r of rows) {
    if (!object(r) || !videoId(r.id) || !validTitle(r.title) || !count(r.views) || !instant(r.at)) continue
    const t = Date.parse(r.at)
    if (t <= now - 29 * 24 * hour || t > now + 60000 || !mvTitle(r.id, r.title)) continue
    map.set(r.id + r.at, { id: r.id, at: r.at, title: r.title, views: r.views })
  }
  return [...map.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(-16000)
}
type Point = { t: number; v: number }
function around(points: Point[], t: number, margin: number) {
  let delta = margin,
    result: Point | undefined
  for (const p of points) {
    const d = Math.abs(p.t - t)
    if (d <= delta) {
      result = p
      delta = d
    }
  }
  return result
}
export function pace(entries: Entry[], fastAt?: string) {
  const last = entries.at(-1)!
  const end = Date.parse(last.at)
  const points = entries
    .filter((x) => x.id === last.id)
    .map((x) => ({ t: Date.parse(x.at), v: x.views }))
    .filter((p) => p.t <= end)
  const goal = (Math.floor(last.views / 1000000) + 1) * 1000000
  const milestone = goal - 1000000
  const target = around(points, end - hour, 12 * minute)
  const earlier = points.filter((p) => end - p.t >= minute && end - p.t <= hour)
  const baseline = target ?? earlier[0]
  const span = baseline ? end - baseline.t : 0
  const reset = (a: number, b: number) =>
    points.some((p, i) => i > 0 && p.t > a && p.t <= b && p.v < points[i - 1].v)
  const rate = baseline && !reset(baseline.t, end) ? ((last.views - baseline.v) * hour) / span : null
  const y1 = around(points, end - 24 * hour, 12 * minute)
  const y0 = around(points, end - 25 * hour, 12 * minute)
  const prior = y1 && y0 && !reset(y0.t, y1.t) ? ((y1.v - y0.v) * hour) / (y1.t - y0.t) : null
  const comparison = target && rate !== null && prior !== null && prior > 0 ? (rate / prior - 1) * 100 : null
  // Compute the clock from actual readings only. A restatement or a flat recent window stops it.
  const recent = around(points, end - 10 * minute, 6 * minute)
  const flat = recent && recent.v === last.views
  const freshFor = fastAt === last.at ? 3 * minute : 18 * minute
  const canEstimate = rate !== null && rate > 0 && !flat && span >= minute
  const until = end + Math.min(span, freshFor)
  const eta =
    canEstimate && target && rate !== null ? end + Math.ceil(((goal - last.views) * hour) / rate) : null
  const achieved = milestone > 0 && points.some((p) => p.t >= end - 24 * hour && p.v < milestone)
  return {
    last,
    goal,
    rate,
    span,
    comparison,
    end,
    until,
    canEstimate,
    achieved,
    eta: eta && eta <= end + 30 * 24 * hour ? eta : null,
  }
}
export type Pace = ReturnType<typeof pace>
export function projection(x: Pace, now: number) {
  if (!x.canEstimate || !x.rate || now < x.end || now >= x.until) return null
  const diff = Math.floor(((now - x.end) / hour) * x.rate)
  // A milestone is never declared before a measured crossing.
  return Math.min(x.goal - 1, x.last.views + diff)
}
export function spikes(data: Radar) {
  if (data.through - data.since < 24 * hour) return []
  return data.rows
    .filter((r) => r.sent >= 3 && r.sent * 23 >= r.prior * 2)
    .sort(
      (a, b) =>
        b.sent * 23 - b.prior - (a.sent * 23 - a.prior) || b.sent - a.sent || a.key.localeCompare(b.key),
    )
    .slice(0, 5)
}
export function beginnings(data: Radar) {
  if (data.through - data.since < 168 * hour) return []
  return data.rows
    .filter((x) => x.minted > 0 && !x.priorMints)
    .sort((a, b) => b.minted - a.minted || a.key.localeCompare(b.key))
    .slice(0, 5)
}
