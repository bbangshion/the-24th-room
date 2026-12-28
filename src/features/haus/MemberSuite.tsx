import { members } from '../../data/catalog'
import { media, useFeed } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import type { Tune } from './Room'
export type MemberTheme = {
  memberId: MemberId
  name: string
  color: string
  prop: string
  playlist: string[]
  schedule: string[]
  exhibitSlotIds: string[]
}
// A theme entry is the only flag required to open another door.
const enabled: Partial<Record<MemberId, string>> = { S01: '첫 페이지 · 작은 서가' }
export const suites = new Map<string, MemberTheme>(
  members.flatMap((m) => {
    const prop = enabled[m.id]
    if (!prop) return []
    return [
      [
        m.id,
        {
          memberId: m.id,
          name: m.ko,
          prop,
          color: m.color,
          playlist: [m.revealVideo.split('v=').pop()!.split('&')[0]],
          schedule: [m.birth.slice(-5) + ' 생일', m.reveal + ' 공개'],
          exhibitSlotIds: ['portrait', 'reading', 'schedule'],
        },
      ],
    ]
  }),
)
export function Suite({ theme: t, panel, play }: { theme: MemberTheme; panel: string; play: (v: Tune) => void }) {
  const m = members.find((x) => x.id === t.memberId)!
  const events = useFeed('latest').value.events.filter((e) => e.members.includes(m.id) && e.status !== 'cancelled')
  const films = useFeed('videos')
    .value.items.filter((v) => v.members.includes(m.id) && v.kind === 'fancam' && !v.unavailable)
    .slice(0, 8)
  return (
    <>
      <h2 style={{ borderLeft: '6px solid ' + t.color, paddingLeft: 9 }}>
        {t.memberId} · {t.name}
      </h2>
      {panel === 'portrait' ? (
        <div className="hsPortrait">
          <img alt={t.name} src={media(m.portrait.image)} />
          <p>{m.portrait.credit}</p>
          <a href={'#/members/' + m.id}>멤버 아카이브</a>
        </div>
      ) : panel === 'schedule' ? (
        <>
          {t.schedule.map((x) => (
            <p key={x}>{x}</p>
          ))}
          {events.slice(0, 10).map((x) => (
            <p key={x.id}>
              {x.date} · {x.title}
            </p>
          ))}
        </>
      ) : (
        <>
          <p>{t.prop}</p>
          <div className="hsRow">
            {t.playlist
              .filter((x) => /^[\w-]{11}$/.test(x))
              .map((x) => (
                <button key={x} onClick={() => play({ ch: 3, video: x })}>
                  공개 영상
                </button>
              ))}
            <button onClick={() => play({ ch: 2, member: m.id })}>직캠 채널</button>
            {films.map((x) => (
              <button key={x.id} onClick={() => play({ ch: 2, member: m.id, video: x.id })}>
                {x.title}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  )
}
