import type { BadgeSeason } from '../../data/competitions'
import type { Video } from '../../data/model'
import { members } from '../../data/catalog'
export const shelves = {
  badge: '배지전쟁',
  signal: 'SIGNAL',
  hayeon: '마법소녀 정하연',
  chaeyeon: '13년 차 신인 김채연',
  naseojiyu: '나서지유',
  secret: 'Secret Base',
  backstage: '비하인드',
  debut: '첫 공개',
}
export type Shelf = keyof typeof shelves
export type Film = {
  id: string
  title: string
  date: string
  series: Shelf
  source: string
  members: string[]
  label: string
  season?: string
  clip?: boolean
  episode?: number
}
export const keys = Object.keys(shelves) as Shelf[]
export const validId = (s: string | undefined): s is string => !!s && /^[a-zA-Z0-9_-]{11}$/.test(s)
export const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim()
const unique = (items: string[]) => [...new Set(items)]
export function cinemaLibrary(videos: Video[], seasons: BadgeSeason[]) {
  const content: Film[] = []
  const taken = new Set(videos.filter((v) => v.unavailable).map((v) => v.id))
  function add(f: Film) {
    if (!validId(f.id) || taken.has(f.id)) return
    content.push(f)
    taken.add(f.id)
  }
  for (const s of seasons) {
    const label = s.number ? '시즌 ' + s.number : s.title
    for (const v of s.episodes) {
      add({
        id: v.id,
        title: clean(v.title),
        series: 'badge',
        source: '배지전쟁',
        date: v.date,
        season: s.id,
        label,
        episode: v.number,
        members: s.members,
      })
    }
  }
  for (const m of members) {
    const id = m.revealVideo.match(/(?:v=|youtu\.be\/|\/embed\/)([-\w]{11})/)?.[1]
    if (id)
      add({
        id,
        series: 'debut',
        title: m.ko + ' 첫 공개 영상',
        source: 'tripleS official',
        members: [m.id],
        date: m.reveal,
        label: m.id,
      })
  }
  for (const v of videos) {
    if (v.unavailable || v.kind === 'fan' || v.kind === 'stage' || v.kind === 'fancam') continue
    let series: Shelf | undefined
    if (v.kind === 'official' && (v.series === 'hayeon' || v.series === 'chaeyeon' || v.series === 'naseojiyu'))
      series = v.series
    else if (v.official) {
      if (v.kind === 'signal') series = 'signal'
      else if (v.catalogGenre === 'secretbase') series = 'secret'
      else if (v.catalogGenre === 'behind') series = 'backstage'
    }
    if (!series) continue
    const name = clean(v.title)
    const label = series === 'signal' ? v.signalKind || 'SIGNAL' : shelves[series]
    const title =
      series === 'signal'
        ? name.replace(/\s*\|\s*(?:tripleS 트리플에스\s*:\s*)?SIGNAL(?: LIVE| WEEKLY)?\s*\d{6}\s*$/i, '') ||
          name
        : name
    add({
      id: v.id,
      source: v.channel || label,
      series,
      label,
      title,
      date: v.date ?? '',
      members: unique([...v.members, ...(v.tagged ?? [])]),
      clip: v.shortForm === true || v.catalogGenre === 'shorts',
    })
  }
  return content
}
export function programs(
  all: Film[],
  section: Shelf | 'members' | 'saved',
  filter: string,
  q: string,
  latest: boolean,
  saved: string[],
) {
  const terms = clean(q).toLowerCase().split(' ').filter(Boolean)
  const chosen = all.filter((f) => {
    if (section === 'members') {
      if (!f.members.includes(filter)) return false
    } else if (section === 'saved') {
      if (!saved.includes(f.id)) return false
    } else if (f.series !== section || (section === 'badge' && filter && f.season !== filter)) return false
    if (!terms.length) return true
    const haystack = [
      f.title,
      f.label,
      shelves[f.series],
      f.date,
      f.source,
      ...f.members.flatMap((id) => [id, members.find((m) => m.id === id)?.ko ?? '']),
    ]
      .join(' ')
      .toLowerCase()
    return terms.every((t) => haystack.includes(t))
  })
  // Watch the four seasons in episode order without interleaving commentaries.
  if (section === 'badge' && !latest) return chosen
  if (section === 'saved') return chosen.sort((a, b) => saved.indexOf(a.id) - saved.indexOf(b.id))
  return chosen.sort(
    (a, b) =>
      Number(!!a.clip) - Number(!!b.clip) ||
      (latest ? -1 : 1) * (a.date.localeCompare(b.date) || (a.episode ?? 0) - (b.episode ?? 0)),
  )
}
const baseKey = '24th.haus.screening.1:'
export type FilmLog = { resume: Record<string, number>; saved: string[]; recent: string }
export function readLog(user: string): FilmLog {
  const empty: FilmLog = { resume: {}, saved: [], recent: '' }
  try {
    const v = JSON.parse(localStorage.getItem(baseKey + user) || 'null')
    if (!v || typeof v !== 'object') return empty
    const resume = Object.fromEntries(
      Object.entries(v.resume ?? {})
        .filter(([k, x]) => validId(k) && typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 86400)
        .slice(-120),
    ) as Record<string, number>
    return {
      saved: Array.isArray(v.saved)
        ? unique(v.saved.filter((k: unknown) => typeof k === 'string' && validId(k))).slice(0, 250)
        : [],
      recent: validId(v.recent) ? v.recent : '',
      resume,
    }
  } catch {
    return empty
  }
}
export function writeLog(user: string, value: FilmLog) {
  try {
    localStorage.setItem(baseKey + user, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export function clockLabel(t: number) {
  const seconds = Math.floor(t)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
