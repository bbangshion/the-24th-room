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
type ByteImage={bytes:ArrayBuffer;type:string}
type Stored=Omit<Diary,'photos'>&{photos:(ByteImage|Blob)[]}
export async function transact(mode: 'read' | 'write' | 'delete', entry?: Diary): Promise<Diary[]> {
  try{return await transaction(mode,entry)}
  catch(err){
    if(mode!=='write'||!entry?.photos.length||!(err instanceof DOMException)||!['UnknownError','DataCloneError','NotSupportedError'].includes(err.name))throw err
    const photos=await Promise.all(entry.photos.map(async p=>({type:p.type,bytes:await p.arrayBuffer()})))
    return transaction(mode,{...entry,photos})
  }
}
function transaction(mode:'read'|'write'|'delete',entry?:Stored): Promise<Diary[]> {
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
            records = (all.result as Stored[]).map(row=>({...row,photos:row.photos.map(p=>p instanceof Blob?p:new Blob([p.bytes],{type:p.type}))}))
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
        tx.onabort = () => {
          db.close()
          reject(tx.error??Error('storage'))
        }
      } catch (e) {
        db.close()
        reject(e)
      }
    }
  })
}
