import { Suite, suites, type MemberTheme } from './MemberSuite'
import { useHunt, Book, Hunt, Token } from './Social'
import { Capture, type Snapshot } from './Capture'
import { delivery, enqueue } from './rewards'
import { Parcel } from './Parcel'
import { Stick, Controls, configure } from './Stick'
import { TV, ambient } from './TV'
import { publish } from './entryState'
import { userId } from './store'
import { RoomPanel, type Tune } from './Room'
import { useExhibits } from './Exhibits'
import { useHaus, update } from './store'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import type { IntranetRoute } from '../../app/routes'
import { members } from '../../data/catalog'
import { useEntry } from './entryState'
import { plan, spaces, type Room } from './plan'
import './haus.css'
export default function Haus({ route, exit }: { route: IntranetRoute; exit: () => void }) {
  const e = useEntry(),
    q = route.query
  const [room, setRoom] = useState<Room>(
    route.detail && Object.hasOwn(spaces, route.detail) ? (route.detail as Room) : 'lobby',
  )
  const [panel, show] = useState(q.get('panel') || '')
  const home = useHaus()
  const snapshot = useRef<Snapshot>({})
  const hunt = useHunt(e.today)
  const [tune, setTune] = useState<Tune>({
    ch: Math.max(0, Math.min(4, Math.trunc(q.has('ch') ? Number(q.get('ch')) || 0 : home.channel))),
    video:
      q.get('video') ||
      (q.has('ch')
        ? undefined
        : Object.values(home.history)
            .filter((h) => h.channelId === home.channel)
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.videoId),
  })
  const playback = useRef({ playing: false, time: 0, id: '' })
  const effects = useRef({ tv: false, ambient: ambient[0], concert: false, held: false, stickColor: '#fff' })
  effects.current.concert = home.stick.concert && home.stick.held
  effects.current.held = home.stick.held
  effects.current.stickColor = members.find((m) => m.id === home.stick.colorMemberId)?.color ?? '#fff'
  effects.current.tv = panel === 'tv'
  effects.current.ambient = ambient[tune.ch]
  useEffect(() => {
    if (panel === 'tv' && home.channel !== tune.ch) update(() => ({ channel: tune.ch }))
  }, [panel, tune.ch, home.channel])
  useEffect(
    () =>
      publish({
        userId,
        pendingDeliveryCount: home.deliveries.filter((x) => x.status === 'pending').length,
        signalHuntProgress: hunt.progress,
        day: e.today,
        currentTvChannelId: home.channel,
        rotationMemberId: e.rotation.id,
        lastVisitedAt: home.visited,
      }),
    [home, e.today, e.rotation, hunt.progress],
  )
  function play(t: Tune) {
    setTune(t)
    go('lounge')
    show('tv')
  }
  const exhibits = useExhibits(members.find((x) => x.id === q.get('member')) ?? e.rotation, room === 'mine')
  const art = room === 'mine' ? JSON.stringify(exhibits) : ''
  useEffect(
    () =>
      update((d) => ({
        visited: new Date().toISOString(),
        deliveries: d.deliveries.length ? d.deliveries : enqueue(d, [delivery('pack', 'welcome-v1')]),
      })),
    [],
  )
  const [closeTo, near] = useState('')
  const [mode, status] = useState<'loading' | '2d' | '3d'>('loading')
  const [high, quality] = useState(() => innerWidth > 850)
  const [flat, setFlat] = useState(false)
  const ref = useRef<HTMLDialogElement>(null),
    host = useRef<HTMLDivElement>(null)
  const [theme, visit] = useState<MemberTheme>()
  const spots = plan(room, theme)
  function go(r: Room) {
    visit(undefined)
    setRoom(r)
    show('')
    near('')
  }
  function open(id: string) {
    if (room === 'hall' && suites.has(id)) {
      visit(suites.get(id))
      near('')
      show('')
      return
    }
    if (id.startsWith('photo-')) {
      play({ ch: 2, member: id.slice(6) })
      return
    }
    if (id === 'stick') configure({ held: true })
    if (Object.hasOwn(spaces, id)) go(id as Room)
    else show(id)
  }
  const opener = useRef(open)
  opener.current = open
  useLayoutEffect(() => {
    const d = ref.current!,
      old = document.body.style.overflow
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = old
    }
  }, [])
  useEffect(() => {
    let off: (() => void) | undefined,
      done = false
    if (flat) {
      status('2d')
      return
    }
    status('loading')
    const fail = () => {
      if (!done) status('2d')
    }
    if (!('WebGL2RenderingContext' in window)) {
      fail()
      return
    }
    void import('./scene')
      .then((m) => {
        if (done || !host.current) return
        off = m.mount(
          host.current,
          { room, theme, day: e.day, high, exhibits, snapshot: snapshot.current, effects: effects.current },
          near,
          (id) => opener.current(id),
          fail,
        )
        status('3d')
      })
      .catch(fail)
    return () => {
      done = true
      off?.()
    }
  }, [room, theme, high, e.day, flat, art])
  function back() {
    if (panel) show('')
    else exit()
  }
  const title =
    spots.find((s) => s.id === panel)?.title ||
    ({ capture: '포토존', book: '방명록', hunt: 'Signal Hunt' } as Record<string, string>)[panel] ||
    'HAUS'
  return (
    <dialog
      className="hs"
      data-concert={home.stick.held && home.stick.concert}
      ref={ref}
      aria-label="THE 24TH HAUS"
      onCancel={(ev) => {
        ev.preventDefault()
        back()
      }}
    >
      <header>
        <button onClick={exit}>← 돌아가기</button>
        <strong>
          THE 24TH <i>HAUS</i>
        </strong>
        <button onClick={() => show('options')}>{mode === '2d' ? '2D' : '3D'} 설정</button>
      </header>
      <nav aria-label="HAUS 공간">
        {Object.entries(spaces).map(([id, label]) => (
          <button key={id} aria-pressed={room === id} onClick={() => go(id as Room)}>
            {label}
          </button>
        ))}
      </nav>
      <div className="hsStage">
        <div className="hsCanvas" ref={host} />
        {!panel && mode !== 'loading' && <Token room={room} hunt={hunt} done={() => show('hunt')} />}
        <Stick
          ch={tune.ch}
          playback={playback}
          onTv={panel === 'tv'}
          member={home.stick.autoColorEnabled && closeTo === 'wall' ? home.wall.slots[0]?.memberId : undefined}
        />
        {panel === 'tv' && (
          <TV
            tune={tune}
            setTune={setTune}
            leave={back}
            signal={(playing, time, id) => {
              playback.current = { playing, time, id }
            }}
          />
        )}
        {mode === 'loading' && (
          <div className="hsFlat">
            공간 준비 중… <progress />
          </div>
        )}
        {mode === '2d' && (
          <div className="hsFlat">
            <em>24</em>
            <b>{theme ? theme.memberId + ' ' + theme.name + '의 방' : spaces[room]} · 2D 안내</b>
            <span>{flat ? '아래 소품을 선택하세요' : 'WebGL을 사용할 수 없어 2D로 열었어요.'}</span>
          </div>
        )}
        {room === 'lobby' && (
          <button className="hsSign" onClick={() => show('news')}>
            {mode === '3d' ? '오늘의 공지' : '상상을 전부 구현해버리기'}
            <br />
            <small>
              {e.birthday ? e.birthday.ko + ' 생일' : e.events[0]?.title || '오늘의 시그널'} · {e.progress}/3
            </small>
          </button>
        )}
        {closeTo && (
          <button className="hsPrompt" onClick={() => open(closeTo)}>
            {spots.find((s) => s.id === closeTo)?.title} ›
          </button>
        )}
      </div>
      <footer>
        {home.error && <small>저장 공간 부족 · 이 탭에서만 유지됩니다</small>}
        <small>
          {theme ? theme.memberId + ' ' + theme.name + '의 방' : spaces[room]}　 /　
          {mode === '2d' ? '소품 선택' : '탭 · WASD 이동　드래그로 둘러보기'}
        </small>
        <div className="hsRow">
          <button onClick={() => show('hunt')}>✧ {hunt.progress}/3</button>
          {room === 'lobby' && <button onClick={() => show('book')}>방명록</button>}
          {room === 'mine' && <button onClick={() => show('capture')}>포토존</button>}
          {spots.map((s) => (
            <button
              key={s.id}
              onClick={() => open(s.id)}
              style={{ borderColor: members.find((m) => m.id === s.id)?.color }}
            >
              {s.id === 'delivery' ? s.title + ' ' + e.deliveries : s.title}
            </button>
          ))}
        </div>
      </footer>
      {panel && panel !== 'tv' && (
        <div
          className="hsVeil"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) back()
          }}
        >
          <section key={panel} className="hsSheet">
            <header>
              <b>{panel === 'options' ? '화질 설정' : title}</b>
              <button autoFocus onClick={back}>
                닫기 ×
              </button>
            </header>
            {panel === 'hunt' ? (
              <Hunt hunt={hunt} go={go} />
            ) : panel === 'book' ? (
              <Book owner={q.get('owner')} />
            ) : panel === 'capture' ? (
              <Capture source={snapshot.current} />
            ) : panel === 'stick' ? (
              <Controls />
            ) : panel === 'options' ? (
              <div className="hsRow">
                <button
                  onClick={() => {
                    quality(false)
                    setFlat(false)
                  }}
                >
                  3D 절약
                </button>
                <button
                  onClick={() => {
                    quality(true)
                    setFlat(false)
                  }}
                >
                  3D 선명
                </button>
                <button onClick={() => setFlat(true)}>2D 안내</button>
              </div>
            ) : theme ? (
              <Suite theme={theme} panel={panel} play={play} />
            ) : panel === 'news' ? (
              <>
                <h2>{e.today} · 오늘의 소식</h2>
                {e.birthday && <p>{e.birthday.ko} 생일</p>}
                {e.events.map((x) => (
                  <p key={x.id}>{x.title}</p>
                ))}
                <button
                  onClick={() => {
                    go('mine')
                    show('rotation')
                  }}
                >
                  내 방 기념 액자
                </button>
              </>
            ) : panel === 'delivery' || panel === 'drawer' ? (
              <Parcel drawer={panel === 'drawer'} />
            ) : room === 'mine' && panel !== 'stick' ? (
              <RoomPanel panel={panel} q={q} play={play} />
            ) : (
              <p>{title.includes('준비 중') ? title : title + ' · 준비 중'}</p>
            )}
          </section>
        </div>
      )}
    </dialog>
  )
}
