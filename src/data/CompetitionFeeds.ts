import { useEffect, useSyncExternalStore } from 'react'
import { asset } from './DataSyncService'
import { isMemberId } from './competitions'
import type { BadgeIndex, GravityIndex } from './competitions'
import { publicUrl } from './feedValidation'

function createFeed<T>(name: string, valid: (data: unknown) => data is T, seed: () => Promise<T>) {
  let snapshot: { value?: T; status: 'loading' | 'live' | 'retained' | 'fallback' | 'unavailable' } = { status:'loading' }
  let pending: Promise<void> | undefined
  let attempted = 0
  const refreshAfter = 5 * 60_000
  const listeners = new Set<() => void>()
  const refresh = (force = false) => {
    if (pending || (!force && Date.now() - attempted < refreshAfter)) return
    attempted = Date.now()
    pending = (async () => {
      const request = new AbortController()
      const timer = window.setTimeout(() => request.abort(), 8000)
      try {
        const response = await fetch(asset(`data/${name}.json`), { cache:'no-cache', signal:request.signal })
        if (!response.ok) throw new Error('Competition feed unavailable')
        const data: unknown = await response.json()
        if (!valid(data)) throw new Error('Invalid competition feed')
        snapshot = { value:data, status:'live' }
      } catch {
        if (snapshot.value && snapshot.status !== 'fallback') snapshot = { value:snapshot.value, status:'retained' }
        else if (!snapshot.value) {
          try { snapshot = { value:await seed(), status:'fallback' } }
          catch { snapshot = { status:'unavailable' } }
        }
      } finally {
        window.clearTimeout(timer)
        pending = undefined
        listeners.forEach(listener => listener())
      }
    })()
  }
  const retry = () => refresh(true)
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }
  const get = () => snapshot
  return function useCompetitionFeed(enabled = true) {
    const current = useSyncExternalStore(subscribe, get)
    useEffect(() => {
      if (!enabled) return
      refresh()
      const awake = () => { if (document.visibilityState === 'visible') refresh() }
      const online = () => refresh(true)
      const interval = window.setInterval(awake, refreshAfter)
      document.addEventListener('visibilitychange', awake)
      window.addEventListener('online', online)
      return () => {
        window.clearInterval(interval)
        document.removeEventListener('visibilitychange', awake)
        window.removeEventListener('online', online)
      }
    }, [enabled])
    return { ...current, retry }
  }
}

const record = (data: unknown): data is Record<string, unknown> => typeof data === 'object' && data !== null && !Array.isArray(data)
const records = (data: unknown): data is Record<string, unknown>[] => Array.isArray(data) && data.every(record)
const fields = (data: Record<string, unknown>, keys: string[]) => keys.every(key => typeof data[key] === 'string')
const members = (data: unknown) => Array.isArray(data) && data.every(id=>typeof id==='string' && isMemberId(id))
const amount = (data: unknown) => Number.isSafeInteger(data) && Number(data)>=0
const video = (data: unknown) => typeof data==='string' && /^[a-zA-Z0-9_-]{11}$/.test(data)
const kstDay = (data: unknown) => typeof data==='string' && /^\d{4}-\d\d-\d\d$/.test(data) && Number.isFinite(Date.parse(data))
function isGravityIndex(data: unknown): data is GravityIndex {
  return record(data) && data.schema === 1 && records(data.items) && data.items.length > 0 && data.items.every(item =>
    fields(item, ['id','title','start','category']) && publicUrl(item.source) && members(item.members) && amount(item.number) &&
    ['grand','event','special'].includes(String(item.category)) && (item.references === undefined ||
      Array.isArray(item.references) && item.references.every(publicUrl)) && records(item.polls) && item.polls.every(poll =>
      fields(poll,['id','title']) && publicUrl(poll.source) && (poll.totalComo===null || amount(poll.totalComo)) &&
      (poll.tallyBlock===undefined||(amount(poll.tallyBlock)&&amount(poll.tallyVotes)&&amount(poll.totalComo))) &&
      records(poll.choices) && poll.choices.every(choice=>fields(choice,['title']) && members(choice.members) &&
        (choice.como===null || amount(choice.como)))) &&
    records(item.targets) && item.targets.every(target=>fields(target,['type','id','label']) &&
      ['dimension','release','video','badge-war'].includes(String(target.type))))
}
function isBadgeIndex(data: unknown): data is BadgeIndex {
  return record(data) && data.schema === 1 && records(data.seasons) && data.seasons.length > 0 && data.seasons.every(item =>
    fields(item, ['id','title','theme']) && publicUrl(item.source) && members(item.members) && members(item.winners) &&
    records(item.players) && item.players.every(player=>typeof player.id==='string' && isMemberId(player.id) && amount(player.badges)) &&
    Array.isArray(item.rules) && item.rules.every(rule=>typeof rule==='string') &&
    records(item.episodes) && item.episodes.length > 0 && item.episodes.every(episode=>fields(episode,['title']) &&
      video(episode.id) && kstDay(episode.date) && amount(episode.number) &&
      (episode.rounds === undefined || records(episode.rounds) && episode.rounds.every(round =>
        fields(round,['label']) && records(round.changes) && round.changes.every(change=>
          typeof change.id==='string' && isMemberId(change.id) && Number.isSafeInteger(change.count)))) &&
      (episode.steps === undefined || records(episode.steps) && episode.steps.every(step=>
        fields(step,['label']) && records(step.groups) && step.groups.every(group=>fields(group,['label']) && members(group.members))))))
}
export const useGravityFeed = createFeed('gravity', isGravityIndex, async () => (await import('../../content/competitions/gravity.json')).default as unknown as GravityIndex)
export const useBadgeFeed = createFeed('badge-war', isBadgeIndex, async () => (await import('../../content/competitions/badge-war.json')).default as unknown as BadgeIndex)
