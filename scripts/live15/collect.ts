import { broadcast, viewInteger as integer, type BroadcastItem as Item } from '../../src/data/broadcast188.ts'
import { officialChannel, officialUpload, archiveMVIds } from '../../src/data/pulseSources.ts'
import { videoId, boundedText } from '../../src/data/archiveLive.ts'
import { hour, mvTitle } from '../../src/features/pulse15/metrics.ts'
import type { Bulletin, Series, Show } from '../../src/features/pulse15/metrics.ts'

type Music = NonNullable<Bulletin['music']>
export type Request = (method: string, params: Record<string, string>) => Promise<Item[]>
export async function collect(
  previous: Music | undefined,
  list: string[],
  request: Request,
  now = Date.now(),
): Promise<Music> {
  const candidates = new Set<string>(previous?.shows.filter((x) => x.state !== 'ended').map((x) => x.id))
  let searched = previous?.searched ?? 0,
    found = false
  // The uploads playlist is cheap. Periodic live and scheduled discovery covers items omitted there.
  try {
    const items = await request('playlistItems', {
      playlistId: 'UU' + officialChannel.slice(2),
      maxResults: '25',
      part: 'contentDetails',
      fields: 'items(contentDetails/videoId)',
    })
    for (const r of items) if (videoId(r.contentDetails?.videoId)) candidates.add(r.contentDetails.videoId)
    found = items.length > 0
  } catch {
    console.warn('Uploads feed unavailable')
  }
  if (now - searched >= 2 * hour) {
    searched = now
    for (const eventType of ['live', 'upcoming']) {
      try {
        const items = await request('search', {
          part: 'snippet',
          channelId: officialChannel,
          eventType,
          type: 'video',
          maxResults: '8',
          fields: 'items(id/videoId)',
        })
        for (const r of items)
          if (typeof r.id === 'object' && videoId(r.id?.videoId)) candidates.add(r.id.videoId)
        found = true
      } catch {
        console.warn('Broadcast search unavailable')
        break
      }
    }
  }
  const ids = [...new Set([...list.filter(id=>archiveMVIds.includes(id)), ...candidates, ...list.filter(videoId)])].slice(0, 100)
  const known = new Set(list)
  const series = new Map<string, Series>()
  for (const a of previous?.series ?? []) {
    const points = a.points.filter((p) => p[0] >= now - 27 * hour && p[0] < now).slice(-179)
    if (points.length) series.set(a.id, { ...a, points })
  }
  const shows: Show[] = []
  let read = 0
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50)
    const items = await request('videos', {
      id: batch.join(','),
      part: 'snippet,status,statistics,liveStreamingDetails',
      fields:
        'items(id,snippet(title,channelId,liveBroadcastContent),status(privacyStatus),statistics(viewCount),liveStreamingDetails(actualStartTime,scheduledStartTime,actualEndTime,concurrentViewers))',
    })
    for (const row of items) {
      const { id, snippet: sn } = row
      if (
        !videoId(id) ||
        !batch.includes(id) ||
        !sn || !officialUpload(id,sn.channelId) ||
        row.status?.privacyStatus !== 'public' ||
        !boundedText(sn.title, 180)
      )
        continue
      const event = broadcast(row, now)
      if (event) shows.push(event)
      if (
        sn.liveBroadcastContent === 'live' ||
        sn.liveBroadcastContent === 'upcoming' ||
        !mvTitle(id, sn.title)
      )
        continue
      const n = integer(row.statistics?.viewCount)
      if (n === undefined) continue
      const data = series.get(id)?.points ?? []
      if (!data.length || now - data.at(-1)![0] >= 4 * 60000) data.push([now, n])
      else data[data.length - 1] = [now, n]
      series.set(id, { id, title: sn.title, points: data })
      read++
    }
  }
  if (!read && !shows.length) throw Error('No verified uploads')
  if (!found && !shows.length) console.warn('No discovery feed, existing candidates checked only')
  const order = { live: 0, upcoming: 1, ended: 2 }
  return {
    at: now,
    searched,
    series: [...series.values()]
      .sort(
        (a, b) =>
          b.points.at(-1)![0] - a.points.at(-1)![0] || Number(known.has(b.id)) - Number(known.has(a.id)),
      )
      .slice(0, 32),
    shows: shows.sort((a, b) => order[a.state] - order[b.state] || a.time - b.time).slice(0, 12),
  }
}
