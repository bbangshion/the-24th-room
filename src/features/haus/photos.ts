import { useEffect, useState } from 'react'
import { media } from '../../data/DataSyncService'
import type { Frame } from './store'
function file(id: string, put?: Blob, remove = false) {
  return new Promise<Blob | undefined>((ok, no) => {
    const req = indexedDB.open('wav15.haus.photos', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('private')
    req.onerror = () => no(req.error)
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction('private', put || remove ? 'readwrite' : 'readonly'),
        s = tx.objectStore('private')
      const r = remove ? s.delete(id) : put ? s.put(put, id) : s.get(id)
      tx.oncomplete = () => {
        db.close()
        ok(put || remove ? undefined : (r.result as Blob))
      }
      tx.onabort = () => {
        db.close()
        no(tx.error)
      }
    }
  })
}
export const removeUpload = (id: string) => file(id, undefined, true)
export async function saveUpload(upload: File) {
  if (!/^image\/(jpeg|png|webp|avif)$/.test(upload.type) || upload.size > 20 * 1024 * 1024) throw Error()
  const image = await createImageBitmap(upload)
  const f = Math.min(1, 1024 / Math.max(image.width, image.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(image.width * f))
  c.height = Math.max(1, Math.round(image.height * f))
  c.getContext('2d')!.drawImage(image, 0, 0, c.width, c.height)
  image.close()
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), 'image/webp', 0.88))
  const id = 'private:' + crypto.randomUUID()
  await file(id, blob)
  return id
}
export function usePictures(slots: Frame[]) {
  const [urls, set] = useState<Record<string, string>>({})
  const ids = slots
    .map((s) => s.imageUrl)
    .filter((id) => id.startsWith('private:'))
    .join(',')
  useEffect(() => {
    let active = true
    const result: Record<string, string> = {}
    Promise.all(
      ids
        .split(',')
        .filter(Boolean)
        .map(async (id) => {
          const b = await file(id).catch(() => undefined)
          if (b && active) result[id] = URL.createObjectURL(b)
        }),
    ).then(() => {
      if (active) set(result)
    })
    return () => {
      active = false
      Object.values(result).forEach(URL.revokeObjectURL)
    }
  }, [ids])
  return slots.map((s) => urls[s.imageUrl] || media(s.imageUrl) || '')
}
