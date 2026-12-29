import { useEffect, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { workerTask } from '../../app/workerTask'
import type { MarketQuery, Snapshot } from './rolling'

type Tick = { key: string; value?: Snapshot; error: boolean }
const recent = new Map<string, Snapshot>()
async function load(edition: string | undefined, signal: AbortSignal) {
  const base = asset('./')
  // Some in-app browsers cannot start a module worker. Keep the same validator
  // and the same read-only endpoint on the fallback path.
  if (typeof Worker !== 'undefined')
    try {
      const result = await workerTask<{ base: string; query: MarketQuery }, { value: Snapshot | null }>(
        new Worker(new URL('../live/archiveLive.worker.ts', import.meta.url), { type: 'module' }),
        { base, query: { kind: 'market', edition } },
        signal,
        9200,
      )
      return result.value
    } catch (e) {
      if (signal.aborted) throw e
    }
  const [{ marketSnapshot }, { v8Request }] = await Promise.all([
    import('./rolling'),
    import('../../data/v8Api'),
  ])
  const filter = edition ? '&edition=' + encodeURIComponent(edition) : ''
  return marketSnapshot(await v8Request(base, '?view=market' + filter, signal), edition)
}
export function useMarket(edition?: string) {
  const key = edition ?? ''
  const [state, set] = useState<Tick>(() => ({ key, value: recent.get(key), error: false }))
  const [revision, retry] = useState(0)
  const [busy, loading] = useState(false)
  useEffect(() => {
    let stopped = false,
      active: AbortController | undefined,
      timeout = 0,
      last = 0,
      failures = 0
    async function poll() {
      if (stopped || active || document.hidden || navigator.onLine === false) return
      const controller = (active = new AbortController())
      loading(true)
      const guard = window.setTimeout(() => controller.abort(), 12500)
      let interval = 15000
      try {
        const value = await load(edition, controller.signal)
        if (stopped || active !== controller) return
        const prior = recent.get(key)
        if (controller.signal.aborted || !value || (prior && value.through < prior.through))
          throw Error('Old reading')
        // Only compare two valid queues. A missing or rejected queue clears the
        // preview immediately, even if the confirmed minute has not advanced.
        if (
          prior?.type === 'overview' && value.type === 'overview' &&
          value.through === prior.through && prior.queue && value.queue &&
          Date.now() - prior.queue.asOf < 180000 &&
          (value.queue.asOf < prior.queue.asOf || value.queue.at < prior.queue.at)
        ) {
          value.queue = prior.queue
        }
        if (prior?.type==='edition' && value.type==='edition' && value.through===prior.through &&
           prior.book && value.book && value.book.through < prior.book.through)
          value.book=prior.book
        recent.delete(key)
        if (recent.size >= 16) recent.delete(recent.keys().next().value!)
        recent.set(key, value)
        set({ key, value, error: false })
        failures = 0
      } catch {
        if (!stopped && active === controller) {
          set({ key, value: recent.get(key), error: true })
          interval = ++failures > 1 ? 60000 : 30000
        }
      } finally {
        clearTimeout(guard)
        if (active === controller && !stopped) {
          active = undefined
          loading(false)
          last = Date.now()
          timeout = window.setTimeout(poll, interval)
        }
      }
    }
    const cancel = () => {
      active?.abort()
      active = undefined
      clearTimeout(timeout)
    }
    const wake = (ev: Event) => {
      if (ev.type === 'pagehide' || ev.type === 'offline' || document.hidden) {
        cancel()
        last = 0
        loading(false)
      } else if (!active && (ev.type !== 'focus' || Date.now() - last > 15000)) {
        clearTimeout(timeout)
        void poll()
      }
    }
    void poll()
    document.addEventListener('visibilitychange', wake)
    const events = ['pageshow', 'pagehide', 'offline', 'online', 'focus']
    for (const name of events) window.addEventListener(name, wake)
    return () => {
      stopped = true
      cancel()
      document.removeEventListener('visibilitychange', wake)
      for (const name of events) window.removeEventListener(name, wake)
    }
  }, [key, edition, revision])
  return {
    ...(state.key === key ? state : { key, error: false, value: undefined }),
    busy,
    revision,
    refresh: () => retry((n) => n + 1),
  }
}
