import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { asset } from '../../data/DataSyncService'
import { pulseJson } from '../../data/pulseSources'
import type { MinuteVideos } from '../../data/archivePulse'
import { combine, pace, validBulletin, minute, type Bulletin, type Entry } from './metrics'

const source = 'https://raw.githubusercontent.com/bbangshion/the-24th-room/wav15-live/snapshot.json'
const savedKey = 'wav.os.9.views'
let bulletin: Bulletin | undefined
let active: AbortController | undefined
let next = 0,
  timer = 0
const get = () => bulletin
const listeners = new Set<() => void>()
const quiet = () => {
  clearTimeout(timer)
  active?.abort()
  active = undefined
}
async function poll() {
  if (active || document.hidden || navigator.onLine === false || !listeners.size) return
  clearTimeout(timer)
  if (next > Date.now()) {
    timer = window.setTimeout(poll, next - Date.now())
    return
  }
  const task = (active = new AbortController())
  const stop = window.setTimeout(() => task.abort(), 8500)
  try {
    const r = await fetch(source + '?v=' + Math.floor(Date.now() / minute), {
      cache: 'no-cache',
      credentials: 'omit',
      signal: task.signal,
      redirect: 'error',
    })
    const v = await pulseJson(r, 196001)
    if (active !== task || !validBulletin(v)) return
    const music = (v.music?.at ?? 0) > (bulletin?.music?.at ?? 0) ? v.music : bulletin?.music
    const radar = (v.radar?.through ?? 0) > (bulletin?.radar?.through ?? 0) ? v.radar : bulletin?.radar
    if (music !== bulletin?.music || radar !== bulletin?.radar) {
      bulletin = { schema: 1, music, radar }
      listeners.forEach((f) => f())
    }
  } catch {
    /* Keep verified values with their original timestamps during outages. */
  } finally {
    clearTimeout(stop)
    if (active === task) {
      active = undefined
      next = Date.now() + minute
      timer = window.setTimeout(poll, minute)
    }
  }
}
function wake(e: Event) {
  if (document.hidden || e.type === 'pagehide' || e.type === 'offline') quiet()
  else {
    next = 0
    void poll()
  }
}
const events = ['pageshow', 'pagehide', 'offline', 'online']
function subscribe(fn: () => void) {
  listeners.add(fn)
  if (listeners.size === 1) {
    void poll()
    document.addEventListener('visibilitychange', wake)
    for (const event of events) window.addEventListener(event, wake)
  }
  return () => {
    listeners.delete(fn)
    if (!listeners.size) {
      quiet()
      document.removeEventListener('visibilitychange', wake)
      for (const event of events) window.removeEventListener(event, wake)
    }
  }
}
export const useBulletin = () => useSyncExternalStore(subscribe, get)
let memory: Entry[] = []
function saved() {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(savedKey) ?? '[]')
    return Array.isArray(x) ? x.slice(-600) : []
  } catch {
    return []
  }
}
type Reading = MinuteVideos | null | undefined
export function useMusic(fast: Reading, recorded: Reading) {
  const { music: archive } = useBulletin() ?? {}
  const live=fast?.onAir
  const music=useMemo(()=>live&&(!archive||live.at>=archive.at)
    ? { ...live, searched:live.at, series:archive?.series??[] } : archive, [archive,live])
  const [disk, setDisk] = useState<unknown[]>([])
  useEffect(() => {
    const c = new AbortController()
    fetch(asset('data/os/mv.json'), { signal: c.signal, credentials: 'omit', cache:'no-cache' })
      .then((r) => pulseJson(r, 3200000))
      .then((v) => {
        if (!c.signal.aborted && Array.isArray(v)) setDisk(v.slice(-16000))
      })
      .catch(() => {})
    return () => c.abort()
  }, [])
  const current = useMemo(() => {
    const samples = [recorded, fast].flatMap((s) => (s ? s.value.map((e) => ({ ...e, at: e.at ?? s.at })) : []))
    const readings =
      music?.series.flatMap((s) =>
        s.points.map(([at, views]) => ({ id: s.id, title: s.title, at: new Date(at).toISOString(), views })),
      ) ?? []
    const known=new Map(fast?.value.map(e=>[e.id,e.title]))
    const trail=fast?.trail?.flatMap(({id,points})=>points.map(([at,views])=>({
      id,title:known.get(id),at:new Date(at).toISOString(),views
    })))??[]
    return combine([...saved(), ...memory, ...readings, ...trail, ...samples])
  }, [fast, recorded, music])
  useEffect(() => {
    memory = current.slice(-600)
    if (memory.length)
      try {
        localStorage.setItem(savedKey, JSON.stringify(memory))
      } catch {}
  }, [current])
  const values = useMemo(() => {
    const history = combine([...disk, ...current])
    const groups = new Map<string, Entry[]>()
    for (const e of history) {
      let a = groups.get(e.id)
      if (!a) groups.set(e.id, (a = []))
      a.push(e)
    }
    const minuteIds=new Set(fast?.value.map(row=>row.id))
    const speeds = new Map([...groups].map(([id, list]) => [id, pace(list, fast?.at,minuteIds.has(id))]))
    const latest = [...speeds.values()].map((x) => x.last).sort((a, b) => b.views - a.views)
    return { history, latest, speeds, groups }
  }, [current, disk, fast])
  return { ...values, music }
}
// One visible-page second clock, only subscribed to by the live numbers, never by routes or charts.
let clock = Date.now(),
  handle = 0
const watches = new Set<() => void>()
const currentTime = () => clock
function pulse() {
  clearTimeout(handle)
  if (!watches.size || document.hidden) return
  clock = Date.now()
  watches.forEach((fn) => fn())
  handle = window.setTimeout(pulse, 1000 - (clock % 1000))
}
function watch(fn: () => void) {
  watches.add(fn)
  if (watches.size === 1) {
    document.addEventListener('visibilitychange', pulse)
    pulse()
  }
  return () => {
    watches.delete(fn)
    if (!watches.size) {
      clearTimeout(handle)
      document.removeEventListener('visibilitychange', pulse)
    }
  }
}
export const useSecond = () => useSyncExternalStore(watch, currentTime)
export function useMinute() {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const update = () => {
      if (!document.hidden) tick(Date.now())
    }
    const id = setInterval(update, 15000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return now
}
