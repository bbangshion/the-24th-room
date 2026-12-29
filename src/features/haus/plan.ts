import { suites, type MemberTheme } from './MemberSuite'
import { members } from '../../data/catalog'

export const spaces = { lobby: '로비', lounge: '거실', mine: '내 방', hall: '복도', gallery: '전시실' }
export type Room = keyof typeof spaces
export type Spot = { id: string; title: string; x: number; z: number }
export type Layout = {
  width: number
  depth: number
  eye: [number, number, number, number]
}
// All distances are metres. The last two eye components are yaw and pitch in radians.
export const sizes: Record<Room | 'suite', Layout> = {
  lobby: { width: 4.4, depth: 5.3, eye: [0, 2.2, 0, -0.154] },
  lounge: { width: 5.5, depth: 5.15, eye: [0.82, 2.24, 0.172, -0.173] },
  mine: { width: 4.12, depth: 4.32, eye: [0.14, 1.858, 0.076, -0.166] },
  hall: { width: 2.24, depth: 18.8, eye: [0.2, 8.85, 0.1, -0.11] },
  gallery: { width: 6.4, depth: 7.6, eye: [0, 2.23, 0, -0.138] },
  suite: { width: 3.96, depth: 4.42, eye: [0, 1.89, 0, -0.162] },
}
export function plan(room: Room, theme?: MemberTheme): Spot[] {
  const spot = (id: string, title: string, x: number, z: number) => ({ id, title, x, z })
  if (theme)
    return [
      spot('portrait', '프로필', 0, -2.1),
      spot('reading', '플레이리스트', -0.46, -1.84),
      spot('works', '참여 음반', 1.37, -2.08),
      spot('schedule', '멤버 일정', 1.91, -0.65),
      spot('hall', '복도로 돌아가기', 1.92, 0.86),
    ]
  if (room === 'gallery')
    return [
      spot('centerpiece', '스물네 빛', 0, -0.68),
      spot('group', 'LOVE&POP 단체 사진', 0, -3.61),
      spot('albums', '음반 목록', -3.05, 0.52),
      spot('portraits', '24명 보기', 3.05, 0.52),
      spot('collection', '시즌 팩과 응원봉', -2.34, -3.32),
      spot('display', '내 소장품', 2.34, -3.32),
      spot('pulse', 'MV와 Base 기록', 3.02, -2.05),
      spot('creator', '휴대폰', -2.94, -1.98),
      spot('seoul', '서울 창가', -3.09, -2.17),
      spot('tours', '공연 연표', 1.88, 3.62),
      spot('capture', '포토존', -1.92, 3.56),
      spot('lobby', '로비로', 0, 3.62),
    ]
  if (room === 'hall')
    return members.map((m, i) =>
      spot(
        m.id,
        m.id + ' ' + m.ko + (suites.has(m.id) ? ' · 입장' : ' · 준비 중'),
        i < 12 ? -1.05 : 1.05,
        7.68 - (i % 12) * 1.4,
      ),
    )
  if (room === 'lobby')
    return [
      spot('lounge', '거실로', -1.15, -2.54),
      spot('news', '오늘의 공지', 0, -2.34),
      spot('mine', '내 방으로', 1.17, -2.54),
      spot('hall', '복도로', 2.1, 0.38),
      spot('gallery', '전시실로', 0, 2.54),
    ]
  if (room === 'lounge')
    return [
      spot('tv', 'TV 보기', 0, -2.33),
      spot('stick', '응원봉', 1.22, -2.22),
      spot('lobby', '로비로', -1.68, 2.46),
    ]
  return [
    spot('delivery', '택배', -0.52, -1.06),
    spot('wall', '포토월', -0.94, -2.07),
    spot('signed', '사인 폴라', 0.414, -1.81),
    spot('frames', 'Objekt 액자', 0.91, -2.05),
    spot('badges', '배지', 1.91, -1.14),
    spot('albums', '앨범', 1.9, 0.07),
    spot('tickets', '티켓', 1.99, 1.24),
    spot('desk', '컴퓨터', -1.67, -0.1),
    spot('drawer', '비밀 서랍', -1.8, 0.91),
    spot('rotation', '기념 액자', 0.16, -2.07),
    spot('calendar', '달력', -1.98, -1.35),
    spot('stick', '응원봉', 1.45, -1.9),
    spot('lobby', '로비로', 1.42, 2.05),
  ]
}
