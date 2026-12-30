import type { Design, RoomSave } from './furnishing'
import type { GuestbookEntry, SignalClaim } from './Social'
import type { DeliveryReward, ObjektUnboxing } from './rewards'
import { useSyncExternalStore } from 'react'
import type { MemberId } from '../../data/model'
export type HausRoom = {
  userId: string
  themeId: string
  exhibitSlotIds: string[]
  featuredObjektId: string
  unlockedFurnitureIds: string[]
  updatedAt: string
  season?: string
}
export type Frame = {
  memberId: MemberId
  imageUrl: string
  frameStyle: '포스터' | '폴라로이드' | '인생네컷'
  position: { x: number; y: number }
  isPublic: boolean
}
export type PhotoWall = { userId: string; favoriteMemberIds: MemberId[]; slots: Frame[] }
export type MemoryTicket = { userId: string; title: string; date: string; place: string; imageUrl?: string }
export type WatchHistory = {
  userId: string
  videoId: string
  channelId: number
  lastPositionSec: number
  watchedSec: number
  updatedAt: string
}
export type LightstickState = {
  userId: string
  skinId: string
  colorMemberId: MemberId
  unlockedSkinIds: string[]
  autoColorEnabled: boolean
  held: boolean
  concert: boolean
  seasonSkins?: string[]
  limitedColors?: string[]
  badgeCharms?: string[]
}
import type { Moment, Spot } from './moments'
export type HomeData = {
  museumVisits?: Record<string, string>
  museumPrints?: MemberId[]
  decor?: Design
  presets?: RoomSave[]
  magnets?: MemberId[]
  moments?: Moment[]
  arena?: {
    seat: string
    day: number
    dim: boolean
    program?: string
    stick?: boolean
    clarity?: 'ultra' | 'auto' | 'eco'
  }
  concerts?: Record<string, Spot>
  bookmarks?: string[]
  display?: { card: string; x: number; y: number; scale: number }
  claims: SignalClaim[]
  notes: GuestbookEntry[]
  deliveries: DeliveryReward[]
  unboxed: ObjektUnboxing[]
  stick: LightstickState
  history: Record<string, WatchHistory>
  playlist: string[]
  channel: number

  room: HausRoom
  wall: PhotoWall
  slogan?: MemberId
  stand?: number
  signed?: Pick<Frame, 'memberId' | 'imageUrl'>[]
  tickets: MemoryTicket[]
  visited: string
  error?: boolean
}
export const userId = 'device'
export const homeKey = 'wav15.haus.v1.' + userId
const key=homeKey
const init: HomeData = {
  claims: [],
  notes: [],
  deliveries: [],
  unboxed: [],
  stick: {
    userId,
    skinId: 'Oak',
    colorMemberId: 'S01',
    unlockedSkinIds: ['Oak'],
    autoColorEnabled: true,
    held: false,
    concert: false,
  },
  room: {
    userId,
    themeId: 'oak',
    exhibitSlotIds: Array(6).fill(''),
    featuredObjektId: '',
    unlockedFurnitureIds: ['basic'],
    updatedAt: '',
  },
  wall: { userId, favoriteMemberIds: [], slots: [] },
  tickets: [],
  visited: '',
  history: {},
  playlist: [],
  channel: 0,
}
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      data?.room?.userId === userId &&
      Array.isArray(data.wall?.slots) &&
      Array.isArray(data.room.exhibitSlotIds)
    )
      return { ...init, ...data } as HomeData
  } catch {
    /* storage may be unavailable */
  }
  return init
}
let current = read()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((f) => f())
function storage(e: StorageEvent) {
  if (e.key === key) {
    current = read()
    notify()
  }
}
function subscribe(f: () => void) {
  if (!listeners.size) window.addEventListener('storage', storage)
  listeners.add(f)
  return () => {
    listeners.delete(f)
    if (!listeners.size) window.removeEventListener('storage', storage)
  }
}
export const loadHome=()=>current
export const resetHome=()=>{current=read();notify()}
export const useHaus = () => useSyncExternalStore(subscribe, () => current)
export function update(fn: (d: HomeData) => Partial<HomeData>) {
  commit(fn, false)
}
// User-created keepsakes must not appear saved if the write is denied.
export function commit(fn: (d: HomeData) => Partial<HomeData>, strict = true) {
  const before = current
  const patch = fn(current)
  current = { ...current, ...patch, error: false }
  if (patch.room || patch.wall) current.room = { ...current.room, updatedAt: new Date().toISOString() }
  try {
    localStorage.setItem(key, JSON.stringify(current))
  } catch {
    if (strict) current = before
    else current.error = true
    notify()
    return false
  }
  notify()
  return true
}
export function hang(id: string, n: number) {
  update((d) => {
    const ids = [d.room.featuredObjektId, ...d.room.exhibitSlotIds].map((x) => (id && x === id ? '' : x))
    ids[n] = id
    return { room: { ...d.room, featuredObjektId: ids[0], exhibitSlotIds: ids.slice(1) } }
  })
}
