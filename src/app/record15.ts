export type Action = 'watch' | 'unwatch' | 'save' | 'unsave' | 'favorite' | 'unfavorite' | 'dwell'
export type ActionLog = {
  event_id: string
  occurred_at: string
  action: Action
  duration_ms: number
  post?: string
  member?: string
}
let database: Promise<IDBDatabase> | undefined
function open() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('wav.15.history', 1)
    req.onupgradeneeded = () =>
      req.result.createObjectStore('log', { keyPath: 'event_id' }).createIndex('at', 'occurred_at')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}
export async function records() {
  const db = await open()
  return new Promise<ActionLog[]>((ok, no) => {
    const r = db.transaction('log').objectStore('log').index('at').getAll()
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  })
}
export async function record(action: Action, id: string, duration_ms = 0) {
  try {
    const event: ActionLog = {
      action,
      duration_ms,
      occurred_at: new Date().toISOString(),
      event_id: crypto.randomUUID(),
      ...(action.endsWith('favorite') ? { member: id } : { post: id }),
    }
    const db = await open()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('log', 'readwrite')
      tx.objectStore('log').put(event)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    window.dispatchEvent(new CustomEvent('wav:activity', { detail: event }))
  } catch {
    window.dispatchEvent(new Event('wav:logerror'))
  }
}
export async function clearLog() {
  const db = await open()
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('log', 'readwrite')
    tx.objectStore('log').clear()
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}
