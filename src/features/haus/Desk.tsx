import { useState } from 'react'
import { navigation } from '../../app/navigation'
import { href, type Section } from '../../app/routes'
import { t } from '../../i18n/locale'

// Only URL descriptors belong here. Importing page implementations would defeat lazy loading.
const destinations: Partial<Record<Section, Record<string, string>>> = {
  home: { blog: '공식 블로그', os: 'WAV OS' },
  archive: {
    search: '통합 검색',
    photos: '사진과 영상',
    era: '활동기 다시 보기',
    dimensions: '디멘션',
    gravity: 'Gravity',
    schedule: '캘린더',
    discography: '디스코그래피',
    sources: '자료 출처',
  },
  objekt: {
    catalog: 'Objekt 도감',
    owned: '내 소장',
    binder: '바인더',
    wish: '위시리스트',
    worldcup: 'Objekt 월드컵',
    live: '발행 민팅',
  },
  media: {
    tv: 'WAV TV',
    official: '공식 콘텐츠',
    personal: '멤버 전용',
    project: '유닛 프로젝트',
    fanmade: '팬메이드',
    signal: 'SIGNAL',
    stage: '음악방송 무대',
    fancam: '직캠',
    'other-stage': '그 외 무대',
    latest: '공식 최신 피드',
    instagram: '공식 인스타그램',
    vault: 'WAV+',
    'badge-war': 'BADGE WAR',
    saved: '보관함',
    watched: '시청 완료',
  },
  lab: {
    daily: '오늘의 챌린지',
    quiz: 'WAV 퀴즈',
    cosmos: 'COSMOS NETWORK',
    heatmap: '교차 통계',
    chemistry: '케미스트리',
    dimension: '가상 디멘션',
  },
  my: { atelier: '포토카드 스튜디오', share: '내 전시와 컬렉션 공유', trade: 'Objekt 교환표' },
}
const os = {
  pulse: '뮤비 랭킹과 추이',
  chain: '온체인 관측',
  channel: '멤버 채널',
  daily: 'WAV 투표 게시판',
  find: 'AI 큐레이터',
  time: '타임머신',
  concerts: '공연 기록',
  scenes: '장면과 자막',
  lens: '이미지 역검색',
  gallery: '3D 전시관',
  build: '나의 전시 만들기',
  ar: 'AR Objekt 뷰어',
  passport: 'WAV 패스포트',
  trade: 'Objekt 교환 매칭',
  account: '계정 동기화',
}
export function Desk() {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const groups = navigation.map(({ id, label, korean }) => ({
    label,
    links: [
      { url: href(id), name: id === 'lab' ? '데이터룸' : id === 'my' ? 'MY WAV' : id === 'home' ? '홈' : korean },
      ...Object.entries(destinations[id] ?? {}).map(([part, name]) => ({ url: href(id, part), name })),
    ],
  }))
  groups.push({
    label: 'WAV OS',
    links: Object.entries(os).map(([tool, name]) => ({ url: href('home', 'os', undefined, tool), name })),
  })
  const filtered = groups
    .map((group) => ({
      ...group,
      links: group.links.filter((l) => (group.label + ' ' + l.name + ' ' + l.url).toLowerCase().includes(q)),
    }))
    .filter((g) => g.links.length)
  return (
    <>
      <input
        type="search"
        aria-label="화면 검색"
        placeholder="화면 검색"
        value={query}
        onChange={(ev) => setQuery(ev.target.value)}
      />
      {filtered.map((g) => (
        <section key={g.label}>
          <h2>{g.label}</h2>
          <div className="hsRow">
            {g.links.map(({ url, name }) => (
              <a key={url} href={url}>
                {t(name)}
              </a>
            ))}
          </div>
        </section>
      ))}
      {!filtered.length && <p>이 이름으로는 찾지 못했어요</p>}
    </>
  )
}
