import { members } from '../../data/catalog'
import { update, userId, type HomeData } from './store'
export type DeliveryReward = {
  userId: string
  rewardType: 'badge' | 'furniture' | 'skin' | 'pack'
  rewardId: string
  status: 'pending' | 'opened'
  createdAt: string
  openedAt?: string
  selection?: { objektId: string; rarity: string }
}
export type ObjektUnboxing = {
  userId: string
  packId: string
  objektId: string
  rarity: string
  openedAt: string
  season?: string
  isRandomReward: boolean
}
export const odds =
  '팬메이드 가상 카드 · 실제 Objekt 지급 없음 · Dawn 75% / Glow 18.75% / Nova 6.25% · 등급 내 멤버별 1/24'
export function delivery(rewardType: DeliveryReward['rewardType'], rewardId: string): DeliveryReward {
  const record: DeliveryReward = {
    userId,
    rewardId,
    rewardType,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }
  if (rewardType === 'pack') {
    const draw = crypto.getRandomValues(new Uint8Array(2))
    while (draw[1] >= 240) crypto.getRandomValues(draw.subarray(1))
    const rarity = draw[0] < 192 ? 'Dawn' : draw[0] < 240 ? 'Glow' : 'Nova'
    record.selection = { rarity, objektId: 'haus-' + members[draw[1] % 24].id + '-' + rarity }
  }
  return record
}
export function enqueue(d: HomeData, items: DeliveryReward[]) {
  const ids = new Set(d.deliveries.map((x) => x.rewardId))
  return [...d.deliveries, ...items.filter((x) => !ids.has(x.rewardId) && ids.add(x.rewardId))]
}
export function finish(id: string, frame = false, season?: string) {
  update((d) => {
    const item = d.deliveries.find((x) => x.rewardId === id)
    if (!item || item.status !== 'pending') return {}
    const at = new Date().toISOString(),
      next: Partial<HomeData> = {
        deliveries: d.deliveries.map((x) => (x === item ? { ...x, status: 'opened', openedAt: at } : x)),
      }
    if (item.rewardType === 'pack' && item.selection) {
      next.unboxed = [
        { userId, packId: id, openedAt: at, season, isRandomReward: true, ...item.selection },
        ...d.unboxed,
      ]
      if (frame) next.room = { ...d.room, featuredObjektId: item.selection.objektId }
    }
    if (item.rewardType === 'skin')
      next.stick = { ...d.stick, unlockedSkinIds: [...new Set([...d.stick.unlockedSkinIds, 'Aurora'])] }
    if (item.rewardType === 'furniture')
      next.room = { ...d.room, unlockedFurnitureIds: [...new Set([...d.room.unlockedFurnitureIds, id])] }
    if (item.rewardType === 'badge')
      next.stick = { ...d.stick, badgeCharms: [...(d.stick.badgeCharms ?? []), id] }
    return next
  })
}
