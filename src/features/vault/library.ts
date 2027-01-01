import { useEffect, useState } from 'react'
import { DataSyncService as feeds, asset } from '../../data/DataSyncService'
import {
  parseInstagram,
  parseInstagramHistory,
  parseInstagramMonth,
  availableInstagramAsset,
  type InstagramPost,
} from '../../data/instagramSchema.mjs'
import { programs } from '../archive/programCalendar'
import { outfit } from '../command/scenes'
import { members } from '../../data/catalog'
import type { Activity, MemberId } from '../../data/model'
export type Facets = { hair?: string[]; outfit?: string[]; era?: string[] }
export type Part = {
  kind: 'IMAGE' | 'VIDEO' | 'EMBED'
  seq: number
  preview?: string
  url?: string
  tags: Facets
  backed?: boolean
}
export type Post = {
  id: string
  key: string
  platform: 'photo' | 'youtube' | 'instagram' | 'owned'
  day?: string
  title: string
  kind: string
  source: string
  members: MemberId[]
  mentions?: MemberId[]
  official: boolean
  assets: Part[]
  expected: number | null
  stage?: string
  program?: string
  song?: string
  angle?: string
  fps?: number
  offset_ms?: number
}
export type Card = {
  id: string
  title: string
  season: string
  serial: string
  members: MemberId[]
  image?: string
}
export type Entry = Omit<Activity, 'type'> & { type: string }
export type Cue = { post: string; ms: number; text: string; lang: string }
export type Audit = {
  counts: {
    platform: string
    posts: number
    items: number
    backed: number
    incomplete: number
    undated: number
    untagged: number
  }[]
  sources: { platform: string; pages: number; scanned: number; done: boolean; updated_at: string }[]
  jobs: { task: string; state: string; n: number }[]
  issues: { code: string; n: number }[]
}
type Store = {
  photo: Post[]
  video: Post[]
  ig: Post[]
  events: Entry[]
  cards: Card[]
  cues: Cue[]
  health: Audit
}
type Group = keyof Store
export const base =
  import.meta.env.VITE_ARCHIVE_API === 'same-origin'
    ? location.origin
    : String(import.meta.env.VITE_ARCHIVE_API || '').replace(/\/+$/, '')
export const link = (tab: string) => '#/media/vault?tab=' + tab
export const image = (a?: Part) => a?.preview || (a?.kind === 'IMAGE' ? a.url : undefined)
export function clean(url?: string | null) {
  if (!url) return
  if (url.startsWith('/v1/assets/')) return base + url
  if (url.startsWith('https://')) {
    try {
      return availableInstagramAsset(url)
    } catch {
      return
    }
  }
  if (/^(media|portraits|data)\//.test(url)) return asset(url)
}
async function json(url: string, signal: AbortSignal) {
  const r = await fetch(url, { signal, cache: 'no-cache' })
  if (!r.ok) throw Error(String(r.status))
  return r.json()
}
function mentioned(caption: string) {
  const ids = new Set(
    [...caption.toLowerCase().matchAll(/(?<![\p{L}\p{N}_])#([\p{L}\p{N}_]+)/gu)].map((m) => m[1]),
  )
  return members
    .filter(
      (m) =>
        ids.has(m.en.toLowerCase()) &&
        (ids.has(m.ko) || (m.ko.length === 3 && m.id !== 'S09' && m.id !== 'S11' && ids.has(m.ko.slice(1)))),
    )
    .map((m) => m.id)
}
async function ig(signal: AbortSignal): Promise<Post[]> {
  const path = asset('data/instagram-history/')
  const index = parseInstagramHistory(await json(path + 'index.json', signal))
  if (!index) throw Error('index')
  const byId = new Map<string, InstagramPost>()
  const merge = (p: InstagramPost) => {
    if ((byId.get(p.id)?.assets.length ?? -1) <= p.assets.length) byId.set(p.id, p)
  }
  const todo = [...index.months]
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (todo.length) {
        const month = todo.shift()!.month
        const data = parseInstagramMonth(await json(path + month + '.json', signal))
        if (!data) throw Error(month)
        data.items.forEach(merge)
      }
    }),
  )
  parseInstagram(await json(asset('data/instagram.json'), signal))?.items.forEach(merge)
  return Array.from(byId.values())
    .sort((a, b) => (b.timestamp || b.day).localeCompare(a.timestamp || a.day))
    .map((p) => ({
      id: 'instagram:' + p.id,
      key: p.id,
      source: p.permalink,
      day: p.day,
      kind: p.kind,
      platform: 'instagram',
      official: true,
      members: [],
      mentions: p.source === 'meta' ? mentioned(p.caption) : [],
      title: p.caption || p.label || '',
      expected: p.kind === 'carousel' ? null : 1,
      assets: p.assets.map((a, seq) => ({
        kind: a.kind === 'video' ? 'VIDEO' : 'IMAGE',
        seq,
        url: clean(a.original),
        preview: clean(a.preview),
        tags: {},
      })),
    }))
}
function tags(id: string, era?: string): Facets {
  const looks = outfit(id)
  return {
    hair: looks.filter((k) => k.endsWith('Hair')),
    outfit: looks.filter((k) => !k.endsWith('Hair')),
    era: era ? [era] : [],
  }
}
async function local(group: Group, signal: AbortSignal): Promise<Store[Group]> {
  if (group === 'ig') return ig(signal)
  if (group === 'health' || group === 'cues') return []
  if (group === 'events') {
    await feeds.latest.refresh()
    const events = feeds.latest.get().value.events
    const { base, fans, applications, live, air } = programs('ko', events)
    return [
      ...base,
      ...fans.map((x) => ({ ...x, type: 'fansign' })),
      ...applications.map((x) => ({ ...x, type: x.id.endsWith('1') ? 'deadline' : 'opening' })),
      ...live,
      ...air,
    ]
  }
  if (group === 'video') {
    await feeds.videos.refresh()
    if (feeds.videos.get().status === 'fallback') throw Error('videos')
    return feeds.videos.get().value.items.map((v): Post => {
      const b = v.broadcast
      return {
        id: 'youtube:' + v.id,
        key: v.id,
        day: v.date,
        platform: 'youtube',
        title: v.title,
        source: 'https://www.youtube.com/watch?v=' + v.id,
        members: v.members,
        official: v.official,
        kind: v.kind,
        expected: 1,
        stage: b ? [v.date, b.show, b.song, b.edition].join('|') : undefined,
        program: b?.show,
        song: b?.song,
        angle: b?.cut,
        assets: [
          {
            kind: 'EMBED',
            seq: 0,
            preview: 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg',
            tags: tags(v.id, v.era),
          },
        ],
      }
    })
  }
  await feeds.archive.refresh()
  if (feeds.archive.get().status === 'fallback') throw Error('archive')
  const { photos, objekts } = feeds.archive.get().value
  if (group === 'cards') return objekts
  return photos.map(
    (p): Post => ({
      id: 'photo:' + p.id,
      key: p.id,
      day: p.date,
      title: p.title,
      source: p.source,
      platform: 'photo',
      members: p.members,
      official: false,
      kind: p.kind,
      expected: 1,
      assets: [
        {
          kind: 'IMAGE',
          seq: 0,
          tags: tags(p.id, p.era),
          url: clean(p.original || p.high || p.image),
          preview: clean(p.image),
        },
      ],
    }),
  )
}
export function useGroup<G extends Group>(group: G, enabled: boolean) {
  const [value, set] = useState<Store[G]>(),
    [error, fail] = useState(false),
    [tryN, retry] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const c = new AbortController()
    async function run() {
      fail(false)
      const data = base ? await json(base + '/v1/catalog/' + group, c.signal) : await local(group, c.signal)
      if (base && ['photo', 'video', 'ig'].includes(group))
        for (const p of data as Post[])
          for (const a of p.assets) {
            a.url = clean(a.url)
            a.preview = clean(a.preview)
          }
      if (!c.signal.aborted) set(data)
    }
    run().catch(() => {
      if (!c.signal.aborted) fail(true)
    })
    return () => c.abort()
  }, [group, enabled, tryN])
  return {
    value,
    error: enabled && error,
    pending: enabled && !error && !value,
    reload: () => retry((i) => i + 1),
  }
}
