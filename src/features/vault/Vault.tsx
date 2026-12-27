import { useMemo, useEffect, useRef } from 'react'
import { Feed } from './Feed'
import { base, link, useGroup } from './library'
import { useActivity } from './activity'
import { Stage, Radio } from './Cinema'
import { Chemi, Chapters, Calendar, Journey } from './Explore'
import { Complete, Replay, Health } from './Personal'
import './vault.css'
const tabs = [
  ['feed', '인스타그램'],
  ['style', '스타일'],
  ['stage', '무대·직캠'],
  ['chemi', '케미 연대기'],
  ['chapters', '장면 찾기'],
  ['journey', '멤버의 여정'],
  ['radio', 'tripleS Radio'],
  ['calendar', '일정'],
  ['complete', 'Objekt 도감'],
  ['replay', 'WAV Replay'],
  ['health', '기록 점검'],
] as const
export default function Vault({ query }: { query: URLSearchParams }) {
  const [tab, label] = tabs.find((t) => t[0] === query.get('tab')) || tabs[0]
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = nav.current,
      active = el?.querySelector<HTMLElement>('a[aria-current]')
    if (el && active && el.scrollWidth > el.clientWidth) {
      el.scrollLeft +=
        active.getBoundingClientRect().left -
        el.getBoundingClientRect().left -
        (el.clientWidth - active.clientWidth) / 2
    }
  }, [tab])
  const a = useActivity()
  const check = tab === 'health' && !base
  const withPhotos = check || tab === 'style' || tab === 'chemi'
  const withIg =
    withPhotos ||
    tab === 'feed' ||
    tab === 'radio' ||
    tab === 'journey' ||
    tab === 'stage' ||
    tab === 'chapters'
  const withVideos = withIg && tab !== 'feed'
  const ig = useGroup('ig', withIg),
    video = useGroup('video', withVideos),
    photo = useGroup('photo', withPhotos)
  const events = useGroup('events', tab === 'calendar' || tab === 'journey'),
    cards = useGroup('cards', tab === 'complete')
  const cues = useGroup('cues', tab === 'chapters'),
    health = useGroup('health', tab === 'health' && !!base)
  const groups = [ig, video, photo, events, cards, cues, health]
  const posts = useMemo(
    () =>
      [
        ...((withIg && ig.value) || []),
        ...((withVideos && video.value) || []),
        ...((withPhotos && photo.value) || []),
      ].sort((x, y) => (y.day || '').localeCompare(x.day || '')),
    [ig.value, video.value, photo.value, withIg, withVideos, withPhotos],
  )
  return (
    <section className="v15" aria-label="WAV+">
      <nav ref={nav} className="vNav" aria-label="WAV+ 탐색">
        {tabs.map(([key, name]) => (
          <a key={key} href={link(key)} aria-current={tab === key ? 'page' : undefined}>
            {name}
          </a>
        ))}
      </nav>
      <div className="vHead">
        <h2>{label}</h2>
        <small>{base ? '아카이브 DB' : '배포본 기록'}</small>
      </div>
      {a.error && (
        <p role="alert">
          이 기기에서 활동 기록을 저장할 수 없어요. 저장 공간과 브라우저 설정을 확인해 주세요.
        </p>
      )}
      <div key={tab}>
        {groups.some((g) => g.error) ? (
          <p role="alert">
            자료를 가져오지 못했어요.{' '}
            <button onClick={() => groups.filter((g) => g.error).forEach((g) => g.reload())}>
              다시 시도
            </button>
          </p>
        ) : groups.some((g) => g.pending) ? (
          <p role="status">
            <progress aria-label="자료 불러오는 중" />
            기록을 펼치고 있어요.
          </p>
        ) : tab === 'replay' ? (
          <Replay a={a} />
        ) : tab === 'style' || tab === 'feed' ? (
          <Feed a={a} posts={posts} style={tab === 'style'} />
        ) : tab === 'radio' ? (
          <Radio posts={posts} a={a} />
        ) : tab === 'stage' ? (
          <Stage posts={posts} a={a} />
        ) : tab === 'chemi' ? (
          <Chemi posts={posts} a={a} />
        ) : tab === 'journey' ? (
          <Journey posts={posts} events={events.value || []} a={a} />
        ) : tab === 'calendar' ? (
          <Calendar events={events.value || []} />
        ) : tab === 'chapters' ? (
          <Chapters posts={posts} cues={cues.value || []} a={a} />
        ) : tab === 'complete' ? (
          <Complete cards={cards.value || []} a={a} />
        ) : (
          <Health
            report={health.value}
            posts={posts}
            reload={() => [ig, video, photo, health].forEach((g) => g.reload())}
          />
        )}
      </div>
    </section>
  )
}
