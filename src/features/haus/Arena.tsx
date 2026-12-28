import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Armchair,
  SlidersHorizontal,
  RotateCcw,
  X,
  Ticket,
  Move3D,
  Plus,
  Minus,
} from 'lucide-react'
import { seats, moods, showDate, type StageOptions } from './arenaSeats'
import { update, useHaus } from './store'
import { members } from '../../data/catalog'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize,
  Volume2,
  VolumeX,
  ListMusic,
  Monitor,
  Check,
} from 'lucide-react'
import { useConcert, programs, clip, listUrl, forward } from './useConcert'
import './arena.css'
const twoDigits = (n: number) => String(n).padStart(2, '0')
const stamp = (n: number) => Math.floor(n / 60) + ':' + twoDigits(n % 60)
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9가-힣]/g, '')

type Props = { exit: () => void; high: boolean; flat: boolean; debug: boolean }
type Sheet = 'ticket' | 'stage' | 'seat' | 'options' | ''
export default function Arena({ exit, high, flat, debug }: Props) {
  const home = useHaus(),
    last = home.arena
  const [seat, place] = useState(
    Math.max(
      0,
      seats.findIndex((v) => v.name === last?.seat),
    ),
  )
  const [index, choose] = useState(() => {
    const previous = programs.findIndex((v) => v.id === last?.program)
    return previous >= 0 ? previous : last?.day === 1 ? 0 : 1
  })
  const [query, search] = useState(''),
    [all, chain] = useState(false)
  const [large, setLarge] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [max, setMax] = useState(3)
  const [held, hold] = useState(last?.stick ?? true)
  const [clarity, selectClarity] = useState(last?.clarity ?? (high ? 'ultra' : 'auto'))
  const [sheet, open] = useState<Sheet>('ticket')
  const play = useConcert(seat, !!sheet)
  const { q, program, id, playing } = play
  const selection = programs[index]
  const day = program?.day ?? selection.day
  const pos = home.concerts?.[selection.id]
  const resume = pos ? selection.ids.indexOf(pos.video) : -1
  const number = q ? twoDigits(q.at + 1) : ''
  const label = id ? clip(id).title : ''
  const ahead = q ? forward(q) : null
  function launch(at = selection.opening, from = 0, restore = false) {
    if (restore && pos)
      place(
        Math.max(
          0,
          seats.findIndex((v) => v.name === pos.seat),
        ),
      )
    play.start(index, at, from, all)
    open('')
    walk(false)

    search('')
  }
  function browse(key: Sheet) {
    if (q) choose(q.list)
    search('')
    open(key)
  }
  const scope = (
    <>
      <div className="arBar">
        {[1, 2].map((d) => (
          <button
            key={d}
            aria-pressed={selection.day === d}
            onClick={() => {
              choose((selection.extended ? 2 : 0) + d - 1)
              search('')
            }}
          >
            Day {d}　10.{9 + d}
          </button>
        ))}
      </div>
      <div className="arBar">
        {[selection.day - 1, selection.day + 1].map((i) => (
          <button
            key={i}
            aria-pressed={index === i}
            onClick={() => {
              choose(i)
              search('')
            }}
          >
            {programs[i].extended ? '세로 직캠 포함' : '기본'} · {programs[i].ids.length}
          </button>
        ))}
      </div>
    </>
  )
  const cycle = (
    <button aria-pressed={all} onClick={() => chain(!all)}>
      {all && <Check size={14} />}4개 목록 연속
    </button>
  )
  const options = (
    <>
      <button className="arFull arAccent" onClick={() => launch()}>
        <Play size={15} fill="currentColor" />
        오프닝부터 재생
      </button>
      {pos && resume >= 0 && (
        <button className="arFull" onClick={() => launch(resume, pos.seconds, true)}>
          이어보기 · {clip(pos.video).title}　{stamp(pos.seconds)}
        </button>
      )}
      {pos && resume < 0 && <p>저장된 영상이 목록에 없어요. 다른 무대를 선택해 주세요.</p>}
    </>
  )
  const [dim, lower] = useState(last?.dim ?? false)
  const [mood, setMood] = useState(0),
    [free, walk] = useState(false)
  const [wave, wake] = useState(0),
    [reset, recenter] = useState(0)
  const [stats, toggle] = useState(debug)
  const [two, setTwo] = useState(flat || !('WebGL2RenderingContext' in window))
  const [ready, start] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const stick = members.find((m) => m.id === home.stick.colorMemberId)?.color || '#fff'
  const stage: StageOptions = {
    seat,
    day,
    dim,
    clarity,
    zoom,
    held,
    mood,
    free,
    media: !!q,
    wave,
    reset,
    debug: stats,
    stick,
    focus: !!q && large,
    playing,
    label,
    number,
  }
  const opts = useRef(stage)
  opts.current = stage
  useEffect(() => {
    if (two || !host.current) return
    const el = host.current
    let active = true,
      close: (() => void) | undefined
    const fail = () => {
      if (active) setTwo(true)
    }
    void import('./arenaView')
      .then((m) => {
        if (!active) return
        close = m.mountArena(
          el,
          opts,
          fail,
          (z, maximum) => {
            if (!active) return
            setMax(maximum)
            setZoom(z)
          },
          () => {
            if (active) wake((n) => n + 1)
          },
        )
        start(true)
      })
      .catch(fail)
    return () => {
      active = false
      close?.()
    }
  }, [two])
  const savedId = (program ?? selection).id
  useEffect(() => {
    update(() => ({ arena: { day, seat: seats[seat].name, dim, program: savedId, stick: held, clarity } }))
  }, [seat, day, dim, savedId, held, clarity])
  useEffect(() => {
    if (q && !sheet) choose(q.list)
  }, [q, sheet])
  function sit(i: number) {
    if (q) setLarge(false)
    place(i)
    setZoom(1)

    walk(false)
    recenter((n) => n + 1)
    open('')
  }
  function closeSheet() {
    if (q) choose(q.list)
    open('')
  }
  const seatName = free ? '자유 관람' : seats[seat].text
  const head =
    sheet === 'ticket'
      ? '모바일 티켓'
      : sheet === 'seat'
        ? '좌석과 시야'
        : sheet === 'stage'
          ? '무대 선택'
          : '응원과 화면'
  const pane = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!sheet) return
    const d = pane.current!
    d.scrollTop = 0
    d.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
  }, [sheet])
  return (
    <section
      className="ar"
      aria-label="WAV ARENA"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && sheet) {
          e.preventDefault()
          e.stopPropagation()
          closeSheet()
        }
      }}
    >
      <div className="arTop" inert={!!sheet} aria-hidden={sheet ? true : undefined}>
        <button aria-label="공연장 나가기" onClick={exit}>
          <ArrowLeft size={18} /> HAUS
        </button>
        <strong>
          WAV <i>Arena</i>
        </strong>
        <button onClick={() => open('options')}>
          <SlidersHorizontal size={16} /> 설정
        </button>
      </div>
      <div
        className={'arScene' + (q ? ' active' : '') + (large && q ? ' cinema' : '') + (two ? ' flat' : '')}
        ref={host}
        inert={!!sheet}
        aria-hidden={sheet ? true : undefined}
      >
        <div className="arPlayer" ref={play.frame} hidden={!q} />
        {two ? (
          <div className="arFlat">
            <span>tripleS　/　2026 WORLD TOUR</span>
            <i>ANDLESS</i>
            <span>SEOUL · DAY {day}　/　2D 관람</span>
          </div>
        ) : (
          !ready && (
            <div className="arFlat" role="status">
              공연장 준비 중…
            </div>
          )
        )}
        {!two && !sheet && (!q || !large) && (
          <div className="arCorner">
            <div className="arLens" role="group" aria-label="시야 확대">
              <button
                aria-label="시야 축소"
                disabled={zoom <= 0.8}
                onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.15).toFixed(2)))}
              >
                <Minus size={16} />
              </button>
              <button aria-label="기본 시야" onClick={() => sit(seat)}>
                <RotateCcw size={13} />
                {Number(zoom.toFixed(2))}×
              </button>
              <button
                aria-label="시야 확대"
                disabled={zoom >= max}
                onClick={() => setZoom((z) => Math.min(max, +(z + 0.15).toFixed(2)))}
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              className="arCheer"
              onClick={() => {
                hold(true)
                wake((n) => n + 1)
              }}
            >
              {held ? '흔들기' : '응원봉 들기'}
            </button>
          </div>
        )}
      </div>
      <div
        className={'arFoot' + (q ? ' streaming' : '')}
        inert={!!sheet}
        aria-hidden={sheet ? true : undefined}
      >
        {play.message && !play.unavailable && (
          <div role="status" className="arNotice">
            {play.message}
            <button aria-label="안내 닫기" onClick={play.dismiss}>
              <X size={14} />
            </button>
          </div>
        )}
        {q && play.unavailable && (
          <div role="alert" className="arNotice">
            {play.unavailable}
            <button onClick={play.retry}>재시도</button>
            <a target="_blank" rel="noopener noreferrer" href={'https://www.youtube.com/watch?v=' + id}>
              원본 ↗
            </a>
          </div>
        )}
        <div className="arNow">
          <div>
            <small>
              {q && program
                ? 'DAY ' +
                  day +
                  '　/　' +
                  number +
                  ' — ' +
                  program.ids.length +
                  '　·　' +
                  (clip(id).member || clip(id).unit)
                : 'SEOUL　/　DAY ' + day}
            </small>
            <b title={label}>{label || 'ANDLESS'}</b>
          </div>
          <button className="arAccent" onClick={() => browse('stage')}>
            <ListMusic size={16} /> 무대 선택
          </button>
        </div>
        {q && (
          <div className="arTransport">
            <button aria-label="이전 영상" onClick={play.prev} disabled={!q.at}>
              <SkipBack size={18} />
            </button>
            <button aria-label={playing ? '일시정지' : '재생'} disabled={!play.ready} onClick={play.toggle}>
              {playing ? <Pause size={19} /> : <Play size={19} />}
            </button>
            <button aria-label="다음 영상" onClick={play.next} disabled={!ahead}>
              <SkipForward size={18} />
            </button>
            <button
              aria-label={play.muted ? '소리 켜기' : '음소거'}
              onClick={() => play.sound(play.muted)}
              disabled={!play.ready}
            >
              {play.muted ? (
                <>
                  <VolumeX size={16} />
                  소리 켜기
                </>
              ) : (
                <Volume2 size={16} />
              )}
            </button>
            <input
              aria-label="공연 음량"
              type="range"
              min="0"
              max="100"
              value={play.muted ? 0 : play.volume}
              onChange={(e) => play.adjust(+e.target.value)}
              disabled={!play.ready}
            />
            <button aria-label="영상 전체화면" onClick={() => void play.full()}>
              <Maximize size={17} />
            </button>
          </div>
        )}
        <div className="arBar">
          <button onClick={() => open('seat')}>
            <Armchair size={16} />
            {free ? '자유 관람' : seats[seat].name}
          </button>
          {q ? (
            <>
              {!two && (
                <button onClick={() => setLarge(!large)}>
                  <Monitor size={16} />
                  {large ? '좌석 시야' : '대형 화면'}
                </button>
              )}
              <button
                onClick={() => {
                  choose(q.list)
                  play.stop()
                  setLarge(false)
                }}
              >
                <X size={16} />
                시청 종료
              </button>
            </>
          ) : (
            <>
              <button onClick={() => browse('ticket')}>
                <Ticket size={16} />내 티켓
              </button>
              <button
                disabled={two}
                onClick={() => {
                  walk(!free)
                }}
              >
                <Move3D size={16} />
                둘러보기
              </button>
            </>
          )}
        </div>
      </div>
      {sheet && (
        <div
          className="arShade"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeSheet()
          }}
        >
          <div role="dialog" aria-modal="true" aria-label={head} className="arPane" ref={pane}>
            <div className="arHead">
              <b>{head}</b>
              <button aria-label="패널 닫기" onClick={closeSheet}>
                <X size={20} />
              </button>
            </div>
            {sheet === 'ticket' ? (
              <>
                <div className="arTicket">
                  <div>
                    <span>tripleS　/　WORLD TOUR</span>
                    <b>DAY {selection.day}</b>
                  </div>
                  <i>ANDLESS</i>
                  <div>
                    서울 장충체육관 <b>{showDate(selection.day)}　18:00</b>
                  </div>
                  <div>
                    <strong>{seatName}</strong>
                    <small>FAN MADE</small>
                  </div>
                </div>
                {scope}
                <div className="arRow">
                  <span className="arChoice">{all ? '목록별 중복 영상 포함' : '선택한 목록만 재생'}</span>
                  {cycle}
                </div>
                {options}
                <div className="arBar">
                  <button onClick={() => open('stage')}>
                    <ListMusic size={16} />
                    무대 선택
                  </button>
                  <button onClick={closeSheet}>이 자리에서 관람</button>
                </div>
                <small className="arCredit">THE IDOL × Nikon　/　YouTube · 광고가 나올 수 있어요.</small>
              </>
            ) : sheet === 'stage' ? (
              <>
                {scope}
                <div className="arRow">
                  <a href={listUrl(index)} target="_blank" rel="noopener noreferrer">
                    THE IDOL × Nikon ↗
                  </a>
                  {cycle}
                </div>
                <p>
                  {all
                    ? '선택한 목록부터 네 목록을 한 바퀴 재생해요. 각 목록의 오프닝부터 시작하고 겹치는 영상도 다시 나와요.'
                    : '이 목록만 순서대로 재생해요. 사운드체크는 아래에서 따로 고를 수 있어요.'}
                </p>
                {all && (
                  <div className="arFlow">
                    {programs
                      .map((_, n) => programs[(index + n) % programs.length])
                      .map((v) => (
                        <span key={v.id}>
                          D{v.day} · {v.ids.length}
                        </span>
                      ))}
                  </div>
                )}
                {options}
                <label className="arFind">
                  <input
                    value={query}
                    onChange={(e) => search(e.target.value)}
                    type="search"
                    placeholder="곡명, 멤버, 유닛으로 찾기"
                    aria-label="무대 검색"
                  />
                </label>
                <div className="arSet">
                  {selection.ids.map((v, i) => {
                    const info = clip(v),
                      text = [
                        info.title,
                        info.unit,
                        info.member,
                        i === selection.opening ? '오프닝' : '',
                      ].join(' ')
                    if (!norm(text).includes(norm(query))) return null
                    return (
                      <button
                        key={v}
                        onClick={() => launch(i)}
                        aria-current={q?.list === index && id === v ? 'true' : undefined}
                      >
                        <span>{twoDigits(i + 1)}</span>
                        <span>
                          <b>{info.title}</b>
                          <small>
                            {info.member ? info.member + ' · 세로 직캠 · ' : ''}
                            {info.unit}
                            {i === selection.opening ? '　/　오프닝' : ''}
                          </small>
                        </span>
                        <Play size={14} fill={q?.list === index && id === v ? 'currentColor' : 'none'} />
                      </button>
                    )
                  })}
                </div>
                <p className="arEmpty">해당 무대가 없어요. 다른 검색어나 회차를 골라 주세요.</p>
                <p>
                  원본 재생목록을 기준으로 정리했어요. 일부 영상은 공개 설정에 따라 YouTube에서만 볼 수
                  있어요.
                </p>
              </>
            ) : sheet === 'seat' ? (
              <>
                <p>좌석 도면을 참고해 만든 가상 시야예요. 실제 171번의 높이와 각도는 다를 수 있어요.</p>
                {seats.map((s, i) => (
                  <button
                    className="arFull"
                    key={s.name}
                    aria-pressed={!free && seat === i}
                    onClick={() => sit(i)}
                  >
                    {s.text}
                  </button>
                ))}
                {!two && (
                  <button
                    className="arFull"
                    aria-pressed={free}
                    onClick={() => {
                      walk(true)

                      setLarge(false)
                      closeSheet()
                    }}
                  >
                    자유 관람 · 드래그로 무대 둘러보기
                  </button>
                )}
                <p>
                  자유 관람은 좌우로 돌고 위아래로 높이를 맞춰요. PC에서는 화면을 선택한 뒤 방향키와 WASD를
                  사용하세요. VIP와 1층은 가상 위치예요.
                </p>
                <a
                  href="https://www.sisul.or.kr/open_content/jangchung/guidance/seat.jsp"
                  target="_blank"
                  rel="noreferrer"
                >
                  서울시설공단 장충체육관 좌석 도면 ↗
                </a>
              </>
            ) : (
              <>
                <div className="arBar">
                  {moods.map((m, i) => (
                    <button key={m} aria-pressed={mood === i} onClick={() => setMood(i)}>
                      {m}
                    </button>
                  ))}
                </div>
                <div className="arBar">
                  <button aria-pressed={dim} onClick={() => lower(!dim)}>
                    앞줄 낮추기
                  </button>
                  <button aria-pressed={held} onClick={() => hold(!held)}>
                    {held ? '응원봉 내려놓기' : '응원봉 들기'}
                  </button>
                  <button aria-pressed={stats} onClick={() => toggle(!stats)}>
                    성능 표시
                  </button>
                </div>
                {!two && (
                  <>
                    <h3 className="arOptionTitle">공연장 화질</h3>
                    <div className="arBar">
                      {(['ultra', 'auto', 'eco'] as const).map((x, i) => (
                        <button key={x} aria-pressed={clarity === x} onClick={() => selectClarity(x)}>
                          {['최고', '자동', '저부하'][i]}
                        </button>
                      ))}
                    </div>
                    <p>
                      최고 화질은 배터리를 더 사용해요. 영상 화질은 YouTube 플레이어의 설정에서 조절해 주세요.
                    </p>
                    {(!q || !large) && (
                      <>
                        <label className="arScale">
                          좌석 확대　{Number(zoom.toFixed(2))}×
                          <input
                            type="range"
                            aria-label="좌석 확대"
                            min=".8"
                            max={max}
                            step=".01"
                            value={zoom}
                            onChange={(e) => setZoom(+e.target.value)}
                          />
                        </label>
                        <p>
                          관객석이나 천장에서 두 손가락을 벌려 확대해요. 재생 중에는 영상 전체가 보이는
                          범위에서 움직여요.
                        </p>
                      </>
                    )}
                  </>
                )}
                {q && (
                  <button className="arFull" onClick={() => browse('ticket')}>
                    <Ticket size={16} /> 내 티켓 · 회차 바꾸기
                  </button>
                )}
                <button
                  className="arFull"
                  onClick={() => {
                    start(false)
                    setTwo(!two)
                    closeSheet()
                  }}
                >
                  {two ? '3D로 다시 열기' : '2D로 전환'}
                </button>
                <p>응원봉을 탭해 흔들 수 있어요. 기기의 모션 감소 설정을 사용하면 자동 움직임이 멈춰요.</p>
                <button className="arFull arAccent" onClick={closeSheet}>
                  적용하고 돌아가기
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
