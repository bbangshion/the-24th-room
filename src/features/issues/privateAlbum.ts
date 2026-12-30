import type { Moment } from '../haus/moments'
export type Diary = {
  key: string
  updated: number
  title: string
  date: string
  seat: string
  day: number
  notes: string
  stages: Moment[]
  photos: Blob[]
  cards: string[]
}
export const blankDiary = (): Diary => ({
  key: '',
  updated: 0,
  title: '',
  date: '',
  seat: '',
  day: 0,
  notes: '',
  stages: [],
  photos: [],
  cards: [],
})
// Blobs, seat numbers and text never pass through the public archive or sync layer.
export function transact(mode: 'read' | 'write' | 'delete', entry?: Diary): Promise<Diary[]> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('the24th.privateConcerts', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('pages', { keyPath: 'key' })
    req.onerror = req.onblocked = () => reject(Error('storage'))
    req.onsuccess = () => {
      const db = req.result
      try {
        const tx = db.transaction('pages', mode === 'read' ? 'readonly' : 'readwrite'),
          store = tx.objectStore('pages')
        let records: Diary[] = []
        function scan() {
          const all = store.getAll()
          all.onsuccess = () => {
            records = all.result
          }
        }
        if (entry && mode !== 'read') {
          const prior = store.get(entry.key)
          prior.onsuccess = () => {
            if ((prior.result?.updated ?? 0) !== entry.updated) {
              tx.abort()
              return
            }
            if (mode === 'delete') store.delete(entry.key)
            else store.put({ ...entry, updated: Math.max(Date.now(), entry.updated + 1) })
            scan()
          }
        } else scan()
        tx.oncomplete = () => {
          db.close()
          resolve(records.sort((a, b) => b.date.localeCompare(a.date) || b.updated - a.updated))
        }
        tx.onerror = tx.onabort = () => {
          db.close()
          reject(Error('storage'))
        }
      } catch (e) {
        db.close()
        reject(e)
      }
    }
  })
}
