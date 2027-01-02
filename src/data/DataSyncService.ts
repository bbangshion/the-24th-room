import { useEffect, useSyncExternalStore } from 'react'
import raw from './fallback.json'
import { fromFeed, mediaPath, publicUrl } from './feedValidation'
import type { Dataset, Datasets } from './model'

const fallback = raw as unknown as Datasets
const base = new URL(import.meta.env.BASE_URL, document.baseURI)
const resources = ['archive','videos','latest'] as const
const refreshAfter = 5 * 60_000
export function asset(path: string) { return new URL(path, base).href }
export function media(path?: string | null) {
  return mediaPath(path) ? publicUrl(path) ? path : asset(path) : undefined
}

type Snapshot<K extends Dataset> = { value: Datasets[K]; status: 'fallback' | 'live' | 'retained'; receivedAt?:number }
function initial<K extends Dataset>(key: K): Snapshot<K> { return { value: fallback[key], status: 'fallback' } }
async function download<K extends Dataset>(key: K): Promise<Datasets[K]> {
  const url = asset(`data/${key}.json`)
  if (key !== 'latest' && 'Worker' in window) {
    try {
      return await new Promise<Datasets[K]>((resolve, reject) => {
        const worker = new Worker(new URL('./feed.worker.ts', import.meta.url), { type: 'module' })
        const end = () => { clearTimeout(timer); worker.terminate() }
        const timer = window.setTimeout(() => { end(); reject(new Error('Data request expired')) }, 9000)
        worker.onmessage = (event: MessageEvent<{ value?: Datasets[K] }>) => {
          end()
          if (event.data.value) resolve(event.data.value)
          else reject(new Error('Feed is unavailable'))
        }
        worker.onerror = () => { end(); reject(new Error('Worker is unavailable')) }
        worker.postMessage({key, url})
      })
    } catch { /* Older WebViews can still read the last published dataset. */ }
  }
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 9000)
  try {
    const result = await fetch(url, { signal: controller.signal, cache: 'no-cache' })
    if (!result.ok) throw new Error('Feed is unavailable')
    return fromFeed(key, await result.json())
  } finally { clearTimeout(timer) }
}

function source<K extends Dataset>(key: K) {
  let current = initial(key)
  let lastAttempt = 0
  let pending: Promise<void> | undefined
  const listeners = new Set<() => void>()
  return {
    get: () => current,
    active: () => listeners.size>0,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } },
    refresh(force = false) {
      if (pending || (!force && Date.now() - lastAttempt < refreshAfter)) return pending
      lastAttempt = Date.now()
      pending = download(key).then(value => { current = { value, status: 'live', receivedAt:Date.now() } }).catch(() => {
        current = { value: current.value, receivedAt:current.receivedAt, status: current.status === 'live' || current.status === 'retained' ? 'retained' : 'fallback' }
      }).finally(() => {
        pending = undefined
        listeners.forEach(listener => listener())
      })
      return pending
    },
  }
}

export const DataSyncService = { archive: source('archive'), videos: source('videos'), latest: source('latest') }
export function useFeed<K extends Dataset>(key: K): Snapshot<K> {
  const item = DataSyncService[key] as { get: () => Snapshot<K>; active: () => boolean; subscribe: (cb: () => void) => () => void; refresh: (force?: boolean) => void }
  const snapshot = useSyncExternalStore(item.subscribe, item.get)
  useEffect(() => { item.refresh() }, [item])
  return snapshot
}
export function refreshOnFocus() {
  const update = () => {
    if (document.visibilityState !== 'visible') return
    for (const key of resources) if (DataSyncService[key].active()) DataSyncService[key].refresh()
  }
  window.addEventListener('online', () => {
    if (!document.hidden) for (const key of resources) if (DataSyncService[key].active()) DataSyncService[key].refresh(true)
  })
  let timer=0
  function resume() {
    window.clearInterval(timer)
    if (document.hidden) return
    update()
    timer=window.setInterval(update,refreshAfter)
  }
  document.addEventListener('visibilitychange', resume)
  resume()
}
