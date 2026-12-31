import type { PulseShow } from './archivePulse.ts'
import { videoId, boundedText } from './archiveLive.ts'

export type BroadcastItem = {
  id?: string | { videoId?: string }
  contentDetails?: { videoId?: string }
  snippet?: { channelId: string; title: string; liveBroadcastContent?: string }
  status?: { privacyStatus: string }
  statistics?: { viewCount?: string }
  liveStreamingDetails?: {
    actualStartTime?: string
    scheduledStartTime?: string
    actualEndTime?: string
    concurrentViewers?: string
  }
}
export const viewInteger = (s?: string) => (s && /^\d+$/.test(s) && Number.isSafeInteger(+s) ? Number(s) : undefined)
export function broadcast(row: BroadcastItem, now: number): PulseShow | undefined {
  const { id, snippet: sn, liveStreamingDetails: d } = row
  if (!d || !sn || !videoId(id) || !boundedText(sn.title, 180)) return
  const viewers = viewInteger(d.concurrentViewers)
  const state = d.actualEndTime
    ? 'ended'
    : sn.liveBroadcastContent === 'live' && d.actualStartTime
      ? 'live'
      : sn.liveBroadcastContent === 'upcoming' && d.scheduledStartTime
        ? 'upcoming'
        : null
  if (!state) return
  const time = Date.parse(
    (state === 'ended' ? d.actualEndTime : state === 'upcoming' ? d.scheduledStartTime : d.actualStartTime)!,
  )
  if (
    !Number.isFinite(time) ||
    (state === 'ended' && (now - time > 6 * 3600000 || time > now + 60000)) ||
    (state === 'live' && time > now + 60000) ||
    (state === 'upcoming' && time < now - 3 * 3600000)
  )
    return
  return { id, title: sn.title, time, state, ...(state === 'live' && viewers !== undefined ? { viewers } : {}) }
}
