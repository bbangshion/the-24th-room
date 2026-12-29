import { useSyncExternalStore, useEffect, useState } from 'react'
import { members } from '../../data/catalog'
import { useToday } from '../../app/dates'
import { useFeed } from '../../data/DataSyncService'
export type HausEntryState = {
  userId: string
  pendingDeliveryCount: number
  signalHuntProgress: number
  currentTvChannelId: number
  rotationMemberId: string
  again?: string
  lastVisitedAt: string
  day: string
}
const key = 'wav15.haus.entry'
function read() {
  try {
    return localStorage.getItem(key) || '{}'
  } catch {
    return '{}'
  }
}
function subscribe(fn: () => void) {
  window.addEventListener('haus-update', fn)
  window.addEventListener('storage', fn)
  return () => {
    window.removeEventListener('haus-update', fn)
    window.removeEventListener('storage', fn)
  }
}
export function publish(state: HausEntryState) {
  try {
    const text = JSON.stringify(state)
    if (text !== read()) {
      localStorage.setItem(key, text)
      window.dispatchEvent(new Event('haus-update'))
    }
  } catch {
    /* device storage disabled */
  }
}
export function useEntry() {
  const today = useToday(),
    raw = useSyncExternalStore(subscribe, read)
  const events = useFeed('latest').value.events.filter(
    (x) => x.date === today && x.status !== 'cancelled' && x.status !== 'postponed',
  )
  const [time, set] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 60000)
    return () => clearInterval(t)
  }, [])
  const hour = new Date(time + 32400000).getUTCHours()
  const birthday = members.find((m) => m.birth.slice(-5) === today.slice(-5))
  const rotation =
    birthday ??
    members.find((m) => events.some((e) => e.members.includes(m.id))) ??
    members[Math.floor(Date.parse(today) / 86400000) % members.length]
  let e: Partial<HausEntryState> = {}
  try {
    e = JSON.parse(raw) ?? {}
  } catch {
    /* reset invalid summary */
  }
  const deliveries = Number(e.pendingDeliveryCount ?? 1) || 0,
    progress = e.day === today ? Number(e.signalHuntProgress) || 0 : 0
  return {
    again: typeof e.again === 'string' ? e.again : '',
    today,
    events,
    birthday,
    rotation,
    day: hour >= 6 && hour < 19,
    deliveries,
    progress,
    channel: Number(e.currentTvChannelId) || 0,
    dot: deliveries > 0 || progress < 3 || events.length > 0 || !!birthday,
  }
}
