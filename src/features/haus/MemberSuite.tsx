import { wording } from '../../i18n/wording.js'
import { members, memberIndex, thumbOf } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { useToday } from '../../app/dates'
import type { Tune } from './Room'
import { AlbumTiles, PortraitPrint } from './Gallery'
import { memberAlbums, recordMap } from './collection'

// Interior design choices, not claims about a member's private space or possessions.
// Keep the original exhibition titles and colours, and a different physical object for every room.
const designs = [
  ['첫 빛을 모은 작은 서가', 'library', 'aesthetic', 'welcome-to-heaven'],
  ['무대의 잔상과 연습 바', 'barre', 'access', 'dna'],
  ['필름 편집실', 'projector', 'aria', 'see-you'],
  ['한 장씩 넘기는 종이 공방', 'paper', 'aesthetic', 'touch-plus'],
  ['잉크와 활자의 서재', 'typewriter', 'access', 'dreaming'],
  ['흑백 인화를 말리는 방', 'printline', 'mujuk', 'see-you'],
  ['꽃과 가사를 모은 노트', 'flowers', 'polaroid', 'assemble24'],
  ['바늘을 얹는 청음실', 'turntable', 'muhan', 'paindrop'],
  ['달빛이 비치는 창가', 'moon', 'muhan', 'dream-dress'],
  ['마이크 앞의 한 소절', 'mic', 'aria', 'dreaming'],
  ['리믹스 테이블', 'mixer', 'mujuk', 'password'],
  ['해가 진 뒤의 파란 필름', 'camera', 'assemble24', 'see-you'],
  ['별의 궤도를 그리는 방', 'orrery', 'muhan', 'aria'],
  ['한 소절씩 쌓는 작업실', 'keys', 'muhan', 'performante'],
  ['양쪽에 놓인 스피커', 'stereo', 'performante', 'dna'],
  ['바람에 움직이는 모빌', 'mobile', 'untitled', 'dna'],
  ['오후의 창을 그리는 화실', 'easel', 'nxt', 'dream-dress'],
  ['빛을 나누는 유리 진열대', 'prism', 'nxt', 'dream-drip'],
  ['새 잎이 난 온실', 'garden', 'nxt', 'see-you'],
  ['따뜻한 빛의 즉석 사진관', 'instant', 'polaroid', 'dream-drip'],
  ['분홍 필름과 사진첩', 'lightbox', 'polaroid', 'dna'],
  ['수평선과 여행 가방', 'travel', 'glow', 'dream-dress'],
  ['저녁빛을 담는 도자기', 'ceramic', 'glow', 'dream-drip'],
  ['마지막 번호를 새긴 오르골', 'musicbox', 'glow', 'dream-dress'],
] as const
export type MemberTheme = {
  memberId: MemberId
  name: string
  color: string
  prop: string
  title: string
  accent: string
  wall: string
  object: (typeof designs)[number][1]
  sleeves: string[]
  playlist: string[]
  schedule: string[]
  exhibitSlotIds: string[]
}
export const suites = new Map<string, MemberTheme>(
  members.map((m) => {
    const [prop, object, a, b] = designs[m.index - 1]
    const related = memberAlbums(m.id)
    const sleeves = [...new Set([a, b, ...related.map((r) => r.id).reverse()])]
      .filter((k) => recordMap.has(k) && related.some((r) => r.id === k))
      .slice(0, 3)
    return [
      m.id,
      {
        memberId: m.id,
        name: m.ko,
        color: m.color,
        prop,
        object,
        title: m.room.title,
        accent: m.room.accent,
        wall: m.room.colour ?? '#3a3023',
        sleeves,
        playlist: [m.revealVideo.split('v=').pop()!.split('&')[0]],
        schedule: [m.birth.slice(-5) + ' 생일', m.reveal + ' 공개'],
        exhibitSlotIds: ['portrait', 'reading', 'schedule', 'works'],
      },
    ]
  }),
)
export function Suite({
  theme: t,
  panel,
  play,
  open,
}: {
  theme: MemberTheme
  panel: string
  play: (v: Tune) => void
  open: (id: string) => void
}) {
  const m = memberIndex.get(t.memberId)!
  const today = useToday()
  const events = useFeed('latest')
    .value.events.filter(
      (e) =>
        e.members.includes(m.id) && e.status !== 'cancelled' && e.status !== 'postponed' && e.date >= today,
    )
    .sort((a, b) => a.date.localeCompare(b.date))
  if (panel === 'portrait') return <PortraitPrint m={m} open={open} inside />
  return (
    <article className="hpSuite">
      <div className="hpMeta">
        {m.id}　/　{m.ko}　/　{wording(t.title)}
      </div>
      <h2>{t.prop}</h2>
      {panel === 'schedule' ? (
        <>
          {t.schedule.map((x) => (
            <p key={x}>{x}</p>
          ))}
          <div className="hpRule hpMeta">다가오는 일정</div>
          {events.slice(0, 10).map((x) => (
            <p key={x.id}>
              {x.date} {wording(x.title)}
            </p>
          ))}
          {!events.length && <p>확정된 다음 일정이 아직 없어요</p>}
          <a href="#/archive/schedule">캘린더 열기</a>
        </>
      ) : (
        <>
          <p className="hpEssay">{m.room.essay[0]}</p>
          {panel === 'works' ? <AlbumTiles open={open} member={m.id} /> : <Films theme={t} play={play} />}
        </>
      )}
    </article>
  )
}
function Films({ theme: t, play }: { theme: MemberTheme; play: (v: Tune) => void }) {
  const films = useFeed('videos')
    .value.items.filter((v) => v.members.includes(t.memberId) && v.kind === 'fancam' && !v.unavailable)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 8)
  return (
    <>
      <div className="hsRow">
        {t.playlist
          .filter((x) => /^[\w-]{11}$/.test(x))
          .map((x) => (
            <button key={x} onClick={() => play({ ch: 3, video: x })}>
              첫 공개 영상
            </button>
          ))}
        <button className="hot" onClick={() => play({ ch: 2, member: t.memberId })}>
          직캠 채널
        </button>
      </div>
      <div className="hpFilms">
        {films.map((x) => (
          <button key={x.id} onClick={() => play({ ch: 2, member: t.memberId, video: x.id })}>
            <img
              loading="lazy"
              alt=""
              src={thumbOf(x.id)}
              onError={(e) => {
                e.currentTarget.style.visibility = 'hidden'
              }}
            />
            <span>
              {wording(x.title)}
              <small>{x.date}</small>
            </span>
          </button>
        ))}
      </div>
    </>
  )
}
