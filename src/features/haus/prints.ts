import { useMemo } from 'react'
import { asset, media, useFeed } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import { kstDay, validDay } from '../../app/dates'
import { selectedPrint } from './collection'
import type { Photo, MemberId } from '../../data/model'

// Only single-member, dated images with verifiable attribution may replace a curated print.
function datedPrint(p: Photo, id: MemberId, today: string) {
  if (
    p.members.length !== 1 ||
    p.members[0] !== id ||
    !p.date ||
    !validDay(p.date) ||
    p.date > today ||
    p.unavailable ||
    !media(p.image) ||
    !p.credit ||
    !p.source
  )
    return false
  try {
    const url = new URL(p.source)
    return (
      url.protocol === 'https:' &&
      (/^(www\.)?(triples-official\.jp|triplescosmos\.com|sonymusic\.co\.jp|mod-haus\.com)$/.test(
        url.hostname,
      ) ||
        (/^(www\.)?(instagram\.com|x\.com|twitter\.com)$/.test(url.hostname) &&
          url.pathname.startsWith('/triplescosmos/')))
    )
  } catch {
    return false
  }
}
export function usePrints() {
  const latest = useFeed('latest').value
  const today = kstDay()
  return useMemo(
    () =>
      Object.fromEntries(
        members.map((m) => {
          const win = selectedPrint(m.id)
          const profile = latest.officialPortraits[m.id]
          const candidates = profile ? [profile, ...latest.photos] : latest.photos
          const fresh = candidates
            .filter((p) => datedPrint(p, m.id, today) && p.date! > win.date)
            .sort((a, b) => b.date!.localeCompare(a.date!))[0]
          const base = {
            label: '이번 전시',
            src: asset(win.image),
            high: win.original,
            credit: win.credit + ' · ' + win.date,
            source: win.source,
          }
          return [
            m.id,
            fresh
              ? {
                  ...base,
                  src: media(fresh.image)!,
                  high: media(fresh.high) || media(fresh.original),
                  credit: fresh.credit + ' · ' + fresh.date,
                  source: fresh.source,
                }
              : base,
          ]
        }),
      ),
    [latest, today],
  )
}
