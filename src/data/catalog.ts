import coreFile from './core.json'
import type { Core, EventKind, MemberId, VideoKind } from './model'

export const core = coreFile as Core
export const { members, dimensions, releases } = core
export const memberIndex = new Map(members.map(member => [member.id, member]))
export const dimensionIndex = new Map(dimensions.map(dimension => [dimension.id, dimension]))
export const memberOptions = members.map(member => [member.id, `${member.id} ${member.ko}`] as const)
export const dimensionOptions = [...dimensions].reverse().map(dimension => [dimension.id, dimension.title] as const)
export const studioMembers = members.filter(member => member.feature)
export const columns = dimensions.filter(dimension => ['moon', 'sun', 'neptune', 'zenith'].includes(dimension.id))
export const namesOf = (ids: MemberId[]) => ids.length === 24 ? 'tripleS 24인' : ids.map(id => memberIndex.get(id)?.ko || id).join(' ')
export const thumbOf = (id: string, quality: 'mqdefault' | 'hqdefault' | 'maxresdefault' = 'mqdefault') => `https://i.ytimg.com/vi/${id}/${quality}.jpg`
export const watchAt = (id: string) => `https://www.youtube.com/watch?v=${id}`
export const eventLabels: Record<EventKind, string> = {
  release: '발매', tour: '공연', broadcast: '방송', award: '시상식', event: '행사', milestone: '기록', objekt: 'Objekt', photo: '사진', birthday: '생일', notice: '공지',
}
export const videoLabels: Record<VideoKind, string> = {
  signal: 'SIGNAL', stage: '무대', fancam: '직캠', official: '공식 콘텐츠', fan: '팬 콘텐츠',
}
