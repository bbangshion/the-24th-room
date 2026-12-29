import { useEffect, useState } from 'react'
import { useFeed } from '../../data/DataSyncService'
import type { Objekt } from '../../data/model'

type Shelf = { rows: Objekt[]; counts: Record<string, number> }
let cached: Shelf | undefined
// A small index of existing editions, one per valid member/season, while
// the complete archive downloads. This index must never imply ownership.
export function useSeasonIndex() {
  const {
    status,
    value: { objekts },
  } = useFeed('archive')
  const [index, set] = useState(cached)
  useEffect(() => {
    if (status !== 'fallback' || index) return
    let live = true
    import('./packIndex.json')
      .then(({ default: raw }) => {
        cached = raw as Shelf
        if (live) set(cached)
      })
      .catch(() => {
        /* Existing archive feed still works when the optional chunk is unavailable. */
      })
    return () => {
      live = false
    }
  }, [status, index])
  const snapshot = status === 'fallback' ? index : undefined
  return {
    objekts,
    rows: snapshot?.rows ?? objekts,
    counts: snapshot?.counts,
    ready: !!snapshot || status !== 'fallback',
  }
}
