import { useEffect, useMemo, useState } from 'react'
import { toggleItem, useWav } from '../../app/wavState'
import { record, records, type ActionLog } from '../../app/record15'
import { kstDay } from '../../app/dates'
import { useRoll } from '../records/roll'
import { base, type Post } from './library'

export type Remote = {
  replay: { month: string; watches: number; bookmarks: number; favorites: number; dwell: number }[]
  marks: { post: string; mark: 'save' | 'watch'; day: string }[]
  favorites: string[]
  holdings: Record<string, number>
}
export const cloud = async (path: string, method = 'GET', body?: unknown, uid?: string) => {
  const { service } = await import('../os/cloud')
  const session = (await service?.auth.getSession())?.data.session
  if (!session || !base || (uid && uid !== session.user.id))
    throw Error('로그인과 서버 설정을 확인해 주세요.')
  const r = await fetch(base + '/v1/me' + path, {
    method,
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!r.ok) throw Error('계정 기록 요청 실패 · ' + r.status)
  return { uid: session.user.id, data: await r.json() }
}
export function useActivity() {
  const wav = useWav(),
    roll = useRoll()
  const [logs, set] = useState<ActionLog[]>([]),
    [remote, show] = useState<Remote>(),
    [error, warn] = useState(false)
  useEffect(() => {
    let ok = true
    const failed = () => warn(true)
    function refresh() {
      records()
        .then((a) => {
          if (ok) set(a)
        })
        .catch(failed)
    }
    function onChange(e: Event) {
      const a = (e as CustomEvent<ActionLog>).detail
      set((old) => (old.some((x) => x.event_id === a.event_id) ? old : [...old, a]))
    }
    refresh()
    window.addEventListener('wav:activity', onChange)
    window.addEventListener('wav:logerror', failed)
    let dispose = () => {}
    if (base)
      void import('../os/cloud').then(({ service }) => {
        if (!ok || !service) return
        const sub = service.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') show(undefined)
        })
        dispose = () => sub.data.subscription.unsubscribe()
      })
    return () => {
      ok = false
      dispose()
      window.removeEventListener('wav:activity', onChange)
      window.removeEventListener('wav:logerror', failed)
    }
  }, [])
  const state = useMemo(() => {
    const watch: Record<string, string> = {},
      save: Record<string, string> = {}
    for (const m of remote?.marks || []) (m.mark === 'watch' ? watch : save)[m.post] = m.day
    const changes = new Map<string, ActionLog>()
    for (const l of logs)
      if (l.post && l.action !== 'dwell') {
        const key = l.post + '/' + l.action.replace(/^un/, '')
        if ((changes.get(key)?.occurred_at || '') <= l.occurred_at) changes.set(key, l)
      }
    for (const v of changes.values()) {
      const map = v.action.endsWith('watch') ? watch : save
      if (v.action.startsWith('un')) delete map[v.post!]
      else map[v.post!] = kstDay(new Date(v.occurred_at))
    }
    for (const [key, date] of Object.entries(wav.watched)) watch['youtube:' + key] = date
    for (const [key, date] of Object.entries(wav.saved)) save['youtube:' + key] = date
    return { watch, save }
  }, [wav, logs, remote])
  function toggle(p: Post, kind: 'watch' | 'save') {
    if (
      p.platform === 'youtube' &&
      (wav[kind === 'watch' ? 'watched' : 'saved'][p.key] || !state[kind][p.id])
    )
      toggleItem(kind === 'watch' ? 'watched' : 'saved', p.key)
    else void record(state[kind][p.id] ? (kind === 'watch' ? 'unwatch' : 'unsave') : kind, p.id)
  }
  return { ...state, wav, logs, remote, show, toggle, error, photoCount: roll.ids.length }
}
export type Activity = ReturnType<typeof useActivity>
export function useDwell(id: string) {
  useEffect(() => {
    if (!id) return
    let since = document.hidden ? 0 : performance.now()
    function flush() {
      const ms = Math.min(60000, Math.max(0, Math.round(performance.now() - since)))
      if (since && ms >= 250) void record('dwell', id, ms)
      since = document.hidden ? 0 : performance.now()
    }
    const t = setInterval(flush, 15000)
    document.addEventListener('visibilitychange', flush)
    window.addEventListener('pagehide', flush)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', flush)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [id])
}
