// Stable public keys for deep links, scene transitions and the visitor's passport.
export const wings = [
  {
    id: 'origin',
    name: '시작의 방',
    line: '첫 공개일을 따라 S01부터 S24까지 만나요.',
    tone: '#344538',
    cover: 'media/era/assemble24.webp',
    link: 'portraits',
    action: '24명 만나기',
  },
  {
    id: 'dimension',
    name: '유닛의 조합',
    line: '같은 멤버가 다른 조합에서 만든 음반을 찾아보세요.',
    tone: '#633733',
    cover: 'media/era/beyond-beauty.webp',
    link: 'albums',
    action: '유닛 음반 보기',
  },
  {
    id: 'discography',
    name: '음반 보관실',
    line: '첫 장부터 가장 최근 음반까지, 커버와 수록곡을 펼쳐 봐요.',
    tone: '#31444b',
    cover: 'media/albums/access.webp',
    link: 'albums',
    action: '음반 목록',
  },
  {
    id: 'objekt',
    name: '한 장의 소장품',
    line: '실버 팩에서 꺼낸 작은 사진을 크게 들여다보세요.',
    tone: '#523b41',
    cover: 'media/haus/binary01.webp',
    link: 'collection',
    action: '팩과 응원봉',
  },
  {
    id: 'gravity',
    name: 'WAV의 선택',
    line: '투표함 너머에는 팬들이 직접 고른 기록이 있어요.',
    tone: '#414331',
    cover: 'media/albums/assemble25.webp',
    link: 'pulse',
    action: '데이터 보기',
  },
  {
    id: 'signal',
    name: '매일의 필름',
    line: '무대 밖에서 이어진 하루하루를 다시 만나요.',
    tone: '#3e4943',
    cover: 'media/hero-1024.webp',
    link: 'tv',
    action: '시네마 상영표',
  },
  {
    id: 'stage',
    name: '무대 뒤편',
    line: '작은 무대 모형에서 장충의 객석까지 이어져요.',
    tone: '#283449',
    cover: 'media/albums/performante.webp',
    link: 'arena',
    action: 'WAV Arena 입장',
  },
  {
    id: 'world-tour',
    name: '공연의 여정',
    line: '공연 포스터와 티켓에 남은 도시들을 따라가요.',
    tone: '#583d30',
    cover: 'media/albums/andless.webp',
    link: 'tours',
    action: '공연 연표',
  },
  {
    id: 'achievement',
    name: '발자취',
    line: '첫 음반과 완전체, 함께 쌓아 온 기록을 읽어요.',
    tone: '#42382a',
    cover: 'media/albums/assemble.webp',
    link: 'pulse',
    action: 'MV와 Base 기록',
  },
  {
    id: 'wav',
    name: '나의 전시대',
    line: '내가 아끼는 장면으로 마지막 전시를 완성해요.',
    tone: '#364637',
    cover: 'media/haus/mark.webp',
    link: 'display',
    action: '내 소장품',
  },
] as const
export type Wing = (typeof wings)[number]
export function wingOf(id?: string | null) {
  return wings.find((w) => w.id === id)
}
export const noOf = (w: Wing) => String(wings.indexOf(w) + 1).padStart(2, '0')
export const signOf = (w: Wing) => w.id.replace('-', ' ').toUpperCase()
export function beside(w: Wing, dir: 1 | -1) {
  return wings[(wings.indexOf(w) + dir + wings.length) % wings.length]
}
export function wingSpots(w: Wing) {
  return [
    { id: 'notes', title: w.name, x: 0, z: -0.73 },
    { id: 'museum', title: '전시관 지도', x: 0, z: -3.57 },
    { id: 'wing-' + beside(w, -1).id, title: '이전 관', x: -1.95, z: 3.68 },
    { id: 'wing-' + beside(w, 1).id, title: '다음 관', x: 1.95, z: 3.68 },
    { id: 'gallery', title: '본관', x: 0, z: 3.68 },
  ]
}
