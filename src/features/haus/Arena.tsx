import {L,useLocal} from '../os/common'
import {tones176,tone176,type Tone176} from './arenaSeats'
import type {Sight} from './moments'
import {pairAt} from '../issues/angles'
import {Cameras} from '../issues/Cameras'
import { wording } from '../../i18n/wording.js'
import type { StartPoint, WalkStart } from './arenaWalk'
import { arrivalMs, arrivalPhase, walkLabels, gates, entrance } from './arenaPath'
import { SeatPlan } from './SeatPlan'
import { useEffect, useRef, useState } from 'react'
import {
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
import Moments from './Moments'
import { kstDay } from '../../app/dates'
import { type Moment, momentId, slips, findSpot, sight, clock } from './moments'
import { commit, update, useHaus } from './store'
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
import { useOpening } from './useOpening'
import './arena.css'
const twoDigits = (n: number) => String(n).padStart(2, '0')
const stamp = (n: number) => Math.floor(n / 60) + ':' + twoDigits(n % 60)
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9가-힣]/g, '')

type Props = {
  cancelRef: { current: null | (() => boolean) }
  moment?: Moment
  exit: () => void
  high: boolean
  flat: boolean
  debug: boolean
}
type Sheet = 'angles' | 'ticket' | 'stage' | 'seat' | 'options' | ''
export default function Arena({ cancelRef, moment, exit, high, flat, debug }: Props) {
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
  const [unique, skipCopies] = useState(false)
  const [checks, setChecks] = useState(false)
  const [ripple, reactToWave] = useState(false)
  const [phase, setPhase] = useState(0)
  const [trip, visit] = useState<WalkStart>()
  const [zone, setZone] = useState('')
  const [arrival, enter] = useState<number | null>(null)
  const arriving = arrival !== null
  const [large, setLarge] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [max, setMax] = useState(3)
  const [held, hold] = useState(last?.stick ?? true)
  const [clarity, selectClarity] = useState(last?.clarity ?? (high ? 'ultra' : 'auto'))
  const [sheet, open] = useState<Sheet>('ticket')
  const pan = useRef({ x: 0, y: 0 })
  const view = pan.current
  const play = useConcert(seat, !!sheet, () => ({ ...view, zoom, cinema: large }))
  const [receipt, report] = useState<{ text: string; undo?: () => void }>()
  useEffect(() => {
    if (!receipt) return
    const t = setTimeout(() => report(undefined), 4800)
    return () => clearTimeout(t)
  }, [receipt])
  function saveMoment() {
    const seconds = play.capture()
    if (!program || seconds == null || !Number.isFinite(seconds) || seconds < 0 || seconds >= 86400) {
      report({ text: '재생 시각을 확인한 뒤 다시 눌러 주세요' })
      return
    }
    const m: Moment = {
      video: id,
      list: program.id,
      seconds: Math.floor(seconds),
      title: clip(id).title,
      seat: seats[seat].name,
      date: kstDay(),
      when: Date.now(),
      sight: { ...pan.current, zoom, cinema: large },
    }
    const same = (x: Moment) => momentId(m) === momentId(x)
    const prev = slips(home).find(same)
    m.pinned = prev?.pinned
    const ok = commit((d) => ({ moments: [m, ...slips(d).filter((x) => !same(x))] }))
    if (!ok) {
      report({ text: '저장하지 못했어요 기기에 여유 공간이 있는지 확인해 주세요' })
      return
    }
    report({
      text: clock(m.seconds) + (prev ? ' 이 순간을 갱신했어요' : ' 내 방에 남겼어요'),
      undo: () => {
        const ok = commit((d) => ({
          moments: slips(d).flatMap((x) => (x === m ? (prev ? [prev] : []) : [x])),
        }))
        report(ok ? undefined : { text: '취소를 저장하지 못했어요' })
      },
    })
  }
  const { q, program, id, playing } = play
  const pair=q?pairAt(q.list,q.at):undefined
  const [cameraSecond,point]=useState(0)
  const [two, setTwo] = useState(flat || !('WebGL2RenderingContext' in window))
  const [personal, setPersonal] = useState<File | null>(null)
  const [inMotion, setMotion] = useState(false)
  const [silent, setSilent] = useState(false)
  const [notice, setNotice] = useState('')
  const own = useRef<HTMLVideoElement | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const media = !!q || !!personal
  const opening = useOpening(
    personal ? inMotion : playing,
    personal ? silent : play.muted,
    !!play.unavailable || play.blocked,
    two,
  )
  const intro = opening.opened !== null
  const selection = programs[index]
  const day = program?.day ?? selection.day
  const pos = home.concerts?.[selection.id]
  const resume = pos ? selection.ids.indexOf(pos.video) : -1
  const number = q ? twoDigits(q.at + 1) : ''
  const label = personal?.name || (id ? clip(id).title : '')
  const ahead = q ? forward(q) : null
  function launch(at = checks ? 0 : selection.opening, from = 0, restore = false) {
    if (restore && pos && resume >= 0) {
      replay({ ...pos, list: selection.id, title: clip(pos.video).title, date: '' })
      return
    }
    pan.current = { x: 0, y: 0 }
    stopAll()
    opening.begin(() => play.start(index, at, from, all, false, checks, unique), restore)
    open('')
    walk(false)

    search('')
  }
  function replay(m: Moment) {
    const ref = findSpot(m)
    if (!ref) {
      open('stage')
      setNotice('영상은 찾을 수 없지만 기록은 남겨뒀어요')
      return
    }
    stopAll()
    const v = sight(m.sight)
    pan.current = { x: v.x, y: v.y }
    setZoom(v.zoom)
    setLarge(v.cinema && !two)
    place(
      Math.max(
        0,
        seats.findIndex((s) => s.name === m.seat),
      ),
    )
    choose(ref.list)
    walk(false)
    recenter((n) => n + 1)
    search('')
    open('')
    play.start(ref.list, ref.at, m.seconds, all, true, checks, unique)
  }
  const jump = useRef(moment)
  useEffect(() => {
    if (jump.current) {
      replay(jump.current)
      jump.current = undefined
    }
  }, [])
  function stopAll() {
    visit(undefined)
    report(undefined)
    play.stop()
    own.current?.pause()
    setPersonal(null)
    setMotion(false)
    setSilent(false)
    setNotice('')
    setLarge(false)
    opening.cancel()
  }
  function local(file: File) {
    stopAll()
    pan.current = { x: 0, y: 0 }
    open('')
    walk(false)
    search('')
    opening.begin(() => setPersonal(file))
  }
  useEffect(() => {
    const container = play.frame.current
    if (!personal || !container) return
    const v = document.createElement('video')
    const src = URL.createObjectURL(personal)
    v.controls = true
    v.playsInline = true
    v.preload = 'auto'
    v.setAttribute('aria-label', '내 기기 영상')
    const events = new AbortController(),
      options = { signal: events.signal }
    v.addEventListener(
      'playing',
      () => {
        setMotion(true)
        setNotice('')
      },
      options,
    )
    v.addEventListener('pause', () => setMotion(false), options)
    v.addEventListener(
      'ended',
      () => {
        setMotion(false)
        setPersonal(null)
        setLarge(false)
        setNotice('')
      },
      options,
    )
    v.addEventListener(
      'error',
      () => setNotice('이 파일은 재생할 수 없어요 시청을 마친 뒤 다른 영상을 골라주세요'),
      options,
    )
    v.addEventListener('volumechange', () => setSilent(v.muted || !v.volume), options)
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) v.pause()
      },
      options,
    )
    own.current = v
    container.replaceChildren(v)
    v.src = src
    void v.play().catch(() => {
      if (events.signal.aborted || v.error) return
      setNotice('화면의 재생 버튼을 눌러 주세요')
    })
    return () => {
      events.abort()
      own.current = null
      v.pause()
      v.removeAttribute('src')
      v.load()
      v.remove()
      URL.revokeObjectURL(src)
    }
  }, [personal, play.frame])
  useEffect(() => {
    if (!sheet || !own.current) return
    const v = own.current
    const resume = !v.paused
    v.pause()
    return () => {
      if (resume && v === own.current && !document.hidden) void v.play().catch(() => {})
    }
  }, [sheet, personal])
  const soundSwitch = (
    <button aria-pressed={opening.sound} onClick={opening.toggle}>
      {opening.sound ? <Volume2 size={15} /> : <VolumeX size={15} />}관객 함성 {opening.sound ? 'ON' : 'OFF'}
    </button>
  )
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
            {programs[i].extended ? '세로 직캠 포함' : '기본'} {programs[i].ids.length}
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
      <div className="arChoiceLine">
        <label>
          <input type="checkbox" checked={checks} onChange={(e) => setChecks(e.target.checked)} />
          사운드체크 포함
        </label>
        <label>
          <input type="checkbox" checked={unique} onChange={(e) => skipCopies(e.target.checked)} />
          같은 영상 건너뛰기
        </label>
      </div>
      <button className="arFull arAccent" onClick={() => launch()}>
        <Play size={15} fill="currentColor" />
        {checks ? '사운드체크부터 재생' : '오프닝부터 재생'}
      </button>
      {pos && resume >= 0 && (
        <button className="arFull" onClick={() => launch(resume, pos.seconds, true)}>
          이어보기 {wording(clip(pos.video).title)}　{stamp(pos.seconds)}
        </button>
      )}
      {pos && resume < 0 && <p>저장한 영상이 목록에 없어요 다른 무대를 골라주세요</p>}
    </>
  )
  const [look,light]=useLocal<Tone176>('stageLook176','show')
  const tone=tone176(look)
  const [favorite,remember,failed]=useLocal<(Sight&{name:string;tone:Tone176;dim:boolean})|null>('sight176',null)
  const savedSeat=seats.findIndex(s=>s.name===favorite?.name)
  const [dim, lower] = useState(last?.dim ?? false)
  const [mood, setMood] = useState(0),
    [free, walk] = useState(false)
  const [wave, wake] = useState(0),
    [reset, recenter] = useState(0)
  const [stats, toggle] = useState(debug)

  const [ready, start] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const stick = members.find((m) => m.id === home.stick.colorMemberId)?.color || '#fff'
  const stage: StageOptions = {
    seat,
    arrival,
    trip,
    frozen: !!sheet,
    audio: opening.sound,
    ripple,
    pan: pan.current,
    day,
    tone,
    dim,
    clarity,
    zoom,
    held: held && !arriving && !trip,
    mood,
    free,
    media,
    opened: opening.opened,
    ignition: opening.ignition,
    local: !!personal,
    seconds: personal ? () => own.current?.currentTime || 0 : play.seconds,
    wave,
    reset,
    debug: stats,
    stick,
    focus: media && large,
    playing: personal ? inMotion : playing,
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
      if (active) {
        setTwo(true)
        visit(undefined)
      }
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
          (place) => {
            if (active) setZone(place)
          },
          opening.step,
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
    visit(undefined)
    pan.current = { x: 0, y: 0 }
    if (media) setLarge(false)
    place(i)
    setZoom(1)

    walk(false)
    recenter((n) => n + 1)
    open('')
  }
  function restoreSeat(){
    if(!favorite||savedSeat<0)return
    const v=sight(favorite)
    sit(savedSeat)
    setZoom(Math.min(max,v.zoom))
    pan.current={x:v.x,y:v.y}
    lower(favorite.dim===true)
    light(tone176(favorite.tone))
    setLarge(v.cinema&&media)
  }
  function finishWalk() {
    enter(null)
    opening.cancel()
  }
  function explore(from: StartPoint, resume?: WalkStart['resume']) {
    if (two || !ready) return
    if (arriving) finishWalk()
    opening.approach()
    setZone('')
    walk(false)
    setZoom(1)
    open('')
    visit({ from, resume })
  }
  function takeSeat() {
    if (zone !== 'B2 · 171번 옆') {
      sit(seat)
      return
    }
    sit(0)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setPhase(3)
    enter(performance.now() - 20480)
  }
  function walkIn() {
    sit(0)
    if (two || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setPhase(0)
    opening.approach()
    enter(performance.now())
  }
  useEffect(() => {
    if (arrival === null) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    if (two || reduced.matches) {
      finishWalk()
      return
    }
    const hidden = () => {
      if (document.hidden || reduced.matches) finishWalk()
    }
    document.addEventListener('visibilitychange', hidden)
    reduced.addEventListener('change', hidden)
    const delay = arrival + 4410 - performance.now()
    const sound = delay > 0 ? window.setTimeout(opening.throughDoor, delay) : undefined
    const progress = window.setInterval(
      () => setPhase(arrivalPhase((performance.now() - arrival) / 1000)),
      200,
    )
    const end = window.setTimeout(finishWalk, Math.max(0, arrival + arrivalMs - performance.now()))
    return () => {
      clearInterval(progress)
      clearTimeout(sound)
      clearTimeout(end)
      reduced.removeEventListener('change', hidden)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [arrival, two])
  const corridor = !media && !two && !matchMedia('(prefers-reduced-motion: reduce)').matches && (
    <button className="arFull arWalk" onClick={walkIn} disabled={!ready}>
      <span> B2 입장 통로</span>
      <small>{ready ? 'GATE 1　/　25초' : '3D 준비 중'}</small>
    </button>
  )
  function closeSheet() {
    if (q) choose(q.list)
    open('')
  }
  useEffect(() => {
    cancelRef.current = () => {
      if (arriving) finishWalk()
      else if (intro) opening.cancel()
      else if (sheet) closeSheet()
      else if (trip) sit(seat)
      else return false
      return true
    }
    return () => {
      cancelRef.current = null
    }
  })
  const seatName = free ? '자유 관람' : seats[seat].text
  const head =
    sheet === 'angles' ? '카메라 전환' : sheet === 'ticket'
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
        if (e.key === 'Escape' && arriving) {
          e.preventDefault()
          e.stopPropagation()
          finishWalk()
          return
        }
        if (e.key === 'Escape' && intro) {
          e.preventDefault()
          e.stopPropagation()
          opening.cancel()
          return
        }
        if (e.key === 'Escape' && trip && !sheet) {
          e.preventDefault()
          e.stopPropagation()
          sit(seat)
          return
        }
        if (e.key === 'Escape' && sheet) {
          e.preventDefault()
          e.stopPropagation()
          closeSheet()
        }
      }}
    >
      <div className="arTop" inert={!!sheet} aria-hidden={sheet ? true : undefined}>
        <button aria-label="공연장 나가기" onClick={exit}>
          HAUS
        </button>
        <strong>
          WAV <i>Arena</i>
        </strong>
        <button disabled={intro || arriving} onClick={() => open('options')}>
          <SlidersHorizontal size={16} /> 설정
        </button>
      </div>
      <div
        className={
          'arScene' + (media ? ' active' : '') + (large && media ? ' cinema' : '') + (two ? ' flat' : '')
        }
        data-tone={tone} data-seat={seat} data-zoom={zoom}
        ref={host}
        inert={!!sheet}
        aria-hidden={sheet ? true : undefined}
      >
        <div className="arPlayer" ref={play.frame} hidden={!media} />
        {two ? (
          <div className="arFlat">
            <span>tripleS　/　2026 WORLD TOUR</span>
            <i>ANDLESS</i>
            <span>SEOUL DAY {day}　/　2D 관람</span>
          </div>
        ) : (
          !ready && (
            <div className="arFlat" role="status">
              공연장 준비 중…
            </div>
          )
        )}
        {!two && !sheet && !intro && !arriving && !trip && (!media || !large) && (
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
        className={'arFoot' + (media ? ' streaming' : '')}
        inert={!!sheet}
        aria-hidden={sheet ? true : undefined}
      >
        {arriving ? (
          <div className="arNow arArrival">
            <div role="status">
              <small>GATE 1　 /　 DAY {day}</small>
              <b>{walkLabels[phase]}</b>
            </div>
            <div className="arPass">
              {phase === 1 && (
                <button
                  className="arAccent"
                  onClick={() => {
                    const p = entrance(Math.min(14.39, (performance.now() - arrival!) / 1000))
                    explore(1, { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch })
                  }}
                >
                  직접 걷기
                </button>
              )}
              <button aria-label="좌석으로 건너뛰기" onClick={finishWalk}>
                {phase === 1 ? '건너뛰기' : '좌석으로 건너뛰기'}
              </button>
            </div>
          </div>
        ) : trip ? (
          <div className="arWalkInfo">
            <div>
              <b role="status">{wording(zone) || '통로 진입 중'}</b>
              <small className="arTouch">왼쪽으로 이동하고 오른쪽으로 둘러보세요</small>
              <small className="arKeys">WASD 이동 Shift 빠르게 드래그 시선</small>
            </div>
            <div className="arBar">
              <button onClick={() => open('seat')}>위치 이동</button>
              <button onClick={() => explore(trip.from === 'floor' ? 'balcony' : 'floor')}>
                {trip.from === 'floor' ? '2층 통로' : '1층 플로어'}
              </button>
              <button onClick={takeSeat} className="arAccent">
                {zone === 'B2 · 171번 옆' ? '171번 앉기' : '내 자리로'}
              </button>
            </div>
          </div>
        ) : intro ? (
          <div className="arNow arOpening">
            <div role="status">
              <small>ANDLESS　/　SEOUL</small>
              <b>오프닝</b>
            </div>
            <button onClick={opening.cancel}>취소</button>
            <button onClick={opening.finish}>건너뛰기</button>
          </div>
        ) : (
          <>
            {notice && (
              <div className="arNotice" role="status">
                {notice}
              </div>
            )}
            {play.message && !play.unavailable && (
              <div role="status" className="arNotice">
                {play.message}
                {play.blocked && (
                  <button className="arRetry" onClick={play.toggle}>
                    재생하기
                  </button>
                )}
                <button aria-label="안내 닫기" onClick={play.dismiss}>
                  <X size={14} />
                </button>
              </div>
            )}
            {q && play.unavailable && (
              <div role="alert" className="arNotice">
                {play.unavailable}
                <button onClick={play.retry}>재시도</button>
                <button
                  onClick={() => {
                    browse('stage')
                    search(clip(id).title)
                  }}
                >
                  다른 앵글 찾기
                </button>
                {ahead && <button onClick={play.next}>다음 무대</button>}
                <a target="_blank" rel="noopener noreferrer" href={'https://www.youtube.com/watch?v=' + id}>
                  원본
                </a>
              </div>
            )}
            {q && (
              <div className="arSave" role="status">
                {pair&&!receipt&&<button disabled={!play.canCapture&&!play.unavailable} onClick={()=>{point(play.capture()??q.start);open('angles')}}>카메라 전환</button>}
                {receipt ? (
                  <>
                    {receipt.text}
                    {receipt.undo && <button onClick={receipt.undo}>취소</button>}
                  </>
                ) : (
                  <button disabled={!play.canCapture} onClick={saveMoment}>
                    <Ticket size={16} />이 순간 남기기
                  </button>
                )}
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
                      ' ' +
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
                <button aria-label="이전 영상" onClick={play.prev} disabled={!(q.origin??q).at}>
                  <SkipBack size={18} />
                </button>
                <button
                  aria-label={playing ? '일시정지' : '재생'}
                  disabled={!play.ready}
                  onClick={play.toggle}
                >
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
                {free ? '자유 관람' : wording(seats[seat].name)}
              </button>
              {media ? (
                <>
                  {!two && (
                    <button onClick={() => setLarge(!large)}>
                      <Monitor size={16} />
                      {large ? '좌석 시야' : '대형 화면'}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (q) choose(q.list)
                      stopAll()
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
                      if (free) sit(seat)
                      else explore(1)
                    }}
                  >
                    <Move3D size={16} />
                    {free ? '내 자리로' : '공연장 걷기'}
                  </button>
                </>
              )}
            </div>
          </>
        )}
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
            {sheet==='angles'&&pair?<Cameras pair={pair} id={id} seconds={cameraSecond} home={closeSheet} swap={(n,at,t)=>{play.switchCamera(n,at,t);choose(n);open('')}}/>:sheet === 'ticket' ? (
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
                {corridor}
                {!two && (
                  <button className="arFull arWalk" disabled={!ready} onClick={() => explore(1)}>
                    <span>공연장 걷기</span>
                    <small>게이트 계단 플로어</small>
                  </button>
                )}
                <div className="arBar">
                  <button onClick={() => open('seat')}>좌석도 보기</button>
                  <button onClick={closeSheet}>이 자리에서 관람</button>
                </div>
                {scope}
                <div className="arRow">
                  <span className="arChoice">
                    {all ? (unique ? '같은 ID 한 번씩' : '원본 순서로 연속 재생') : '선택한 목록만 재생'}
                  </span>
                  {cycle}
                </div>
                <div className="arRow">
                  <span className="arChoice">{two ? '2D 관람' : '오프닝 효과 2.8초'}</span>
                  {soundSwitch}
                </div>
                {options}
                <div className="arBar">
                  <button onClick={() => open('stage')}>
                    <ListMusic size={16} />
                    무대 선택
                  </button>
                </div>
                <Moments watch={replay} />
                <small className="arCredit">THE IDOL × Nikon 영상은 YouTube 광고가 나올 수 있어요</small>
              </>
            ) : sheet === 'stage' ? (
              <>
                {notice && <p role="status">{notice}</p>}
                {scope}
                <div className="arRow">
                  <a href={listUrl(index)} target="_blank" rel="noopener noreferrer">
                    THE IDOL × Nikon
                  </a>
                  {cycle}
                </div>
                <p>
                  {all
                    ? '고른 목록부터 네 목록을 차례로 돌아요 중복을 빼도 다른 각도에서 담은 무대는 남겨둬요'
                    : '한 목록을 순서대로 틀어요 보고 싶은 곡을 고르면 그 무대부터 시작해요'}
                </p>
                {all && (
                  <div className="arFlow">
                    {programs
                      .map((_, n) => programs[(index + n) % programs.length])
                      .map((v) => (
                        <span key={v.id}>
                          D{v.day} {v.ids.length}
                        </span>
                      ))}
                  </div>
                )}
                {options}
                <div className="arBar">
                  {soundSwitch}
                  <button onClick={() => input.current?.click()}>내 기기 영상</button>
                </div>
                <input
                  type="file"
                  ref={input}
                  hidden
                  accept="video/*"
                  aria-label="내 기기 영상 선택"
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0]
                    if (file) local(file)
                    e.currentTarget.value = ''
                  }}
                />
                <small className="arCredit">
                  YouTube는 중앙 영상과 곡별 조명으로, 기기 영상은 세 화면과 영상 색 조명으로 보여요 파일은
                  전송하지 않아요
                </small>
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
                          <b>{wording(info.title)}</b>
                          <small>
                            {info.member ? info.member + ' 세로 직캠 ' : ''}
                            {info.unit}
                            {i === selection.opening ? '　/　오프닝' : ''}
                            {pairAt(index,i)?'　2 CAM':''}
                          </small>
                        </span>
                        <Play size={14} fill={q?.list === index && id === v ? 'currentColor' : 'none'} />
                      </button>
                    )
                  })}
                </div>
                <p className="arEmpty">찾는 무대가 없다면 검색어나 회차를 바꿔보세요</p>
                <p>
                  원본 재생목록을 기준으로 정리했어요 일부 영상은 공개 설정에 따라 YouTube에서만 볼 수
                  있어요
                </p>
              </>
            ) : sheet === 'seat' ? (
              <>
                {!two&&<section className="sight176">
                  <h3 className="arOptionTitle">{L('좌석 시야','Seat view','座席の視界')}　·　{wording(seats[seat].name)}</h3>
                  <div className="arBar">
                    {[.8,1,1.35].map((v,i)=><button key={v} aria-pressed={!free&&zoom===v} disabled={!ready||v>max} onClick={()=>{sit(seat);setZoom(v)}}>
                      {[L('전체 무대','Wide','ステージ全体'),L('정면','Center','正面'),L('가까이','Close','近く')][i]}　{v}×
                    </button>)}
                  </div>
                  <div className="arBar">
                    <button disabled={free||!!trip||!ready} onClick={()=>remember({...sight({...pan.current,zoom,cinema:large}),name:seats[seat].name,tone,dim})}>{L('이 시야 저장','Save view','視界を保存')}</button>
                    {favorite&&savedSeat>=0&&<button disabled={!ready} onClick={restoreSeat}>{L('불러오기','Restore','呼び出す')} · {wording(seats[savedSeat].name)}　{sight(favorite).zoom}×</button>}
                  </div>
                  <p role="status">{failed?L('이 기기에 저장할 수 없어요','Storage unavailable','端末に保存できません'):L('좌석에서 바라본 방향과 배율, 조명을 이 기기에 한 자리만 저장해요','One seat, angle, zoom and lighting preset on this device','この端末に座席と向き、倍率、照明を1つ保存できます')}</p>
                </section>}
                {!media && !two && (
                  <div className="arWalkList">
                    <strong>걷기 시작 위치</strong>
                    <div>
                      {gates.map(({ id }) => (
                        <button
                          key={id}
                          disabled={!ready}
                          onClick={() => explore(id)}
                          aria-label={'게이트 ' + id}
                        >
                          G{id}
                        </button>
                      ))}
                    </div>
                    <div>
                      <button onClick={() => explore('balcony')} disabled={!ready}>
                        유리 난간길
                      </button>
                      <button onClick={() => explore('b2')} disabled={!ready}>
                        B2 계단
                      </button>
                      <button onClick={() => explore('floor')} disabled={!ready}>
                        1층 플로어
                      </button>
                    </div>
                    <div>
                      <button onClick={() => explore('thrust')} disabled={!ready}>
                        객석 전경
                      </button>
                      <button onClick={() => explore('gallery')} disabled={!ready}>
                        중층 조정석
                      </button>
                      <button onClick={() => explore('centre')} disabled={!ready}>
                        중앙 계단
                      </button>
                    </div>
                    <p>
                      G1 G8 앞 계단으로 내려가면 중층 조정석이에요 B2 계단을 끝까지 오르면 171번에 앉을 수
                      있어요
                    </p>
                  </div>
                )}
                <SeatPlan active={free || trip ? -1 : seat} sit={sit} />
                <small>
                  회색 구역과 G1~G8은 장충체육관 도면을 참고했어요 다섯 관람 위치와 입장 경로는 사진을
                  바탕으로 구성한 가상 시야예요
                </small>
                {corridor}
                {seats.map((s, i) => (
                  <button
                    className="arFull"
                    key={s.name}
                    aria-pressed={!free && !trip && seat === i}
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
                      visit(undefined)
                      walk(true)

                      setLarge(false)
                      closeSheet()
                    }}
                  >
                    자유 관람 드래그로 무대 둘러보기
                  </button>
                )}
                <p>
                  자유 관람은 좌우로 돌고 위아래로 높이를 맞춰요 PC에서는 화면을 선택한 뒤 방향키와 WASD를
                  사용하세요 VIP와 1층은 가상 위치예요
                </p>
                <a
                  href="https://www.sisul.or.kr/open_content/jangchung/guidance/seat.jsp"
                  target="_blank"
                  rel="noreferrer"
                >
                  서울시설공단 장충체육관 좌석 도면
                </a>
              </>
            ) : (
              <>
                <div className="arBar">{soundSwitch}</div>
                {!two && (
                  <button className="arFull" aria-pressed={ripple} onClick={() => reactToWave(!ripple)}>
                    객석 파도 응원 가상 연출 {ripple ? 'ON' : 'OFF'}
                  </button>
                )}
                {!two && ripple && (
                  <p>응원봉을 흔들면 앞줄부터 빛이 번져요 모션 감소를 켜면 움직임이 멈춰요</p>
                )}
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
                    <h3 className="arOptionTitle">{L('무대 조명','Stage lights','ステージ照明')}</h3>
                    <div className="arBar lights176">
                      {tones176.map((t,i)=><button key={t} onClick={()=>light(t)} aria-pressed={tone===t}>
                        <i aria-hidden style={{background:['#768fde','#ffab63','#b090ff','#91b5df'][i]}}/>
                        {[L('공연 연출','Show','公演'),L('노을빛','Amber','夕焼け'),L('보랏빛','Violet','紫'),L('고요하게','Calm','穏やか')][i]}
                      </button>)}
                    </div>
                    <p>{L('고요하게를 선택하면 가상 조명 번쩍임과 객석 움직임이 줄어들어요  원본 영상은 그대로 재생돼요','Calm reduces simulated flashes and crowd movement  The original video is unchanged','穏やかで仮想照明の点滅と客席の動きを抑えます  動画はそのまま再生します')}</p>
                    <h3 className="arOptionTitle">공연장 화질</h3>
                    <div className="arBar">
                      {(['ultra', 'auto', 'eco'] as const).map((x, i) => (
                        <button key={x} aria-pressed={clarity === x} onClick={() => selectClarity(x)}>
                          {['최고', '자동', '저부하'][i]}
                        </button>
                      ))}
                    </div>
                    <p>
                      최고 화질에서는 배터리가 더 빨리 닳아요 영상 화질은 YouTube 설정에서 바꿀 수 있어요
                    </p>
                    {(!media || !large) && (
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
                          관객석이나 천장에서 두 손가락을 벌려 확대해요 재생 중에는 영상 전체가 보이는
                          범위에서 움직여요
                        </p>
                      </>
                    )}
                  </>
                )}
                {q && (
                  <button className="arFull" onClick={() => browse('ticket')}>
                    <Ticket size={16} /> 내 티켓에서 회차 바꾸기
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
                <p>응원봉을 눌러 흔들어 보세요 기기에서 모션 감소를 켜면 자동으로 흔들리지 않아요</p>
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
