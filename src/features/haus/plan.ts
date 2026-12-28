import { suites, type MemberTheme } from './MemberSuite'
import { members } from '../../data/catalog'
export const spaces = { lobby: '로비', lounge: '거실', mine: '내 방', hall: '복도' }
export type Room = keyof typeof spaces
export type Spot = { id: string; title: string; x: number; z: number }
export function plan(room: Room, theme?: MemberTheme): Spot[] {
  const spot = (id: string, title: string, x: number, z: number) => ({ id, title, x, z })
  if (theme)
    return [
      ...theme.exhibitSlotIds.map((id, i) =>
        spot(
          id,
          ({ portrait: '프로필', reading: '플레이리스트', schedule: '멤버 일정' } as Record<string, string>)[id] ||
            id,
          (i - 1) * 2.25,
          -3.5,
        ),
      ),
      spot('hall', '복도로 돌아가기', 4.5, 0),
    ]
  if (room === 'hall')
    return members.map((m, i) =>
      spot(
        m.id,
        m.id + ' ' + m.ko + (suites.has(m.id) ? ' · 입장' : ' · 준비 중'),
        ((i % 12) - 5.5) * 1.55,
        i < 12 ? -3.9 : 3.9,
      ),
    )
  if (room === 'lobby')
    return [
      spot('lounge', '거실로', -2.7, -3.6),
      spot('news', '오늘의 공지', 0, -3.6),
      spot('mine', '내 방으로', 2.7, -3.6),
      spot('hall', '복도로', 4.9, 0),
    ]
  if (room === 'lounge') return [spot('tv', 'TV 보기', 0, -3.6), spot('stick', '응원봉', 3, -3.6)]
  return [
    spot('delivery', '택배', 0, -1.3),
    spot('wall', '포토월', -2.5, -3.6),
    spot('frames', 'Objekt 액자', 1.6, -3.6),
    spot('badges', '배지', 4.7, -2),
    spot('albums', '앨범', 4.7, 0.1),
    spot('tickets', '티켓', 4.7, 2.3),
    spot('desk', '컴퓨터', -4.7, 0),
    spot('drawer', '비밀 서랍', -4.7, 1.7),
    spot('rotation', '기념 액자', -0.35, -3.6),
    spot('calendar', '달력', -4.7, -2.55),
    spot('stick', '응원봉', 3.7, -3.5),
  ]
}
