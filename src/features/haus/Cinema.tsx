import { L } from '../os/common'
import { wording } from '../../i18n/wording.js'
import {Saved18} from './AnnexPanel'
import type {Tune} from './Room'
import { useMemo, useState, useEffect, useRef, type MutableRefObject } from 'react'
import {
  Bookmark,
  Check,
  Maximize2,
  Minimize2,
  Play,
  Search,
  X,
  LampDesk,
  Clapperboard,
  SkipForward,
} from 'lucide-react'
import { asset, useFeed } from '../../data/DataSyncService'
import { useBadgeFeed } from '../../data/CompetitionFeeds'
import { members, watchAt } from '../../data/catalog'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import {
  cinemaLibrary,
  clockLabel,
  keys,
  programs,
  readLog,
  shelves,
  writeLog,
  type Film,
  type FilmLog,
  type Shelf,
} from './cinemaLibrary'
import { Projection } from './Projection'
import { userId } from './store'
import './cinema.css'

export type Admission = { video?: string; member?: string; series?: string }
type Category = Shelf | 'members' | 'saved'
type Queue = { items: Film[]; position: number }
const line = (f: Film) =>
  f.series === 'badge' ? wording(f.label) + '　EP. ' + String(f.episode).padStart(2, '0') : wording(f.label)
const format = (date: string) => date.replaceAll('-', '.')
const labels = { ...shelves, members: '멤버별', saved: '보관함' }
export default function Cinema({
  exit,
  admission,
  cancelRef,play,
}: {
  play:(t:Tune)=>void
  exit: () => void
  admission: Admission
  cancelRef: MutableRefObject<null | (() => boolean)>
}) {
  const videos = useFeed('videos')
  const badges = useBadgeFeed()
  const all = useMemo(
    () => cinemaLibrary(videos.value.items, badges.value?.seasons ?? []),
    [videos.value, badges.value],
  )
  const [log, setLog] = useState(() => readLog(userId))
  const memory = useRef(log)
  const [storable, persistent] = useState(true)
  const [category, choose] = useState<Category>(() =>
    admission.series==='saved'?'saved':members.some((m) => m.id === admission.member)
      ? 'members'
      : (keys.find((k) => k === admission.series) ?? 'badge'),
  )
  const [who, member] = useState(admission.member ?? 'S01')
  const [season, setSeason] = useState('')
  const [query, search] = useState('')
  const [recent, descending] = useState(category !== 'badge' && category !== 'debut')
  const [limit, more] = useState(24)
  const [queue, setQueue] = useState<Queue>()
  const [focus, expand] = useState(false)
  const [automatic, continuous] = useState(true)
  const [lamps, switchLight] = useState<boolean>()
  const [near, front] = useState(false)
  const [unmatched, notice] = useState(false)
  const [invalid, hide] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const noticeArea = useRef<HTMLDivElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = chips.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!node || !chips.current) return
    const box = chips.current.getBoundingClientRect()
    const item = node.getBoundingClientRect()
    if (item.left < box.left || item.right > box.right) chips.current.scrollLeft += item.left - box.left - 16
  }, [category, focus])
  const tried = useRef(false)
  const queueRef = useRef(queue)
  queueRef.current = queue
  const filter = category === 'badge' ? season : who
  const results = useMemo(
    () => programs(all, category, filter, query, recent, log.saved),
    [all, category, filter, query, recent, log.saved],
  )
  const playing = queue?.items[queue.position]
  const next = queue?.items[queue.position + 1]
  const resume = all.find((f) => f.id === log.recent && log.resume[f.id])
  const preview = playing ?? results[0]
  const lit = lamps ?? !playing
  function store(value: FilmLog, paint = true) {
    memory.current = value
    if (paint) setLog(value)
    if (!writeLog(userId, value)) persistent(false)
  }
  function record(id: string, at: number) {
    const current = memory.current,
      history = { ...current.resume }
    delete history[id]
    if (at) history[id] = at
    store(
      {
        ...current,
        resume: Object.fromEntries(Object.entries(history).slice(-120)),
        recent: !at && current.recent === id ? '' : current.recent,
      },
      false,
    )
  }
  function save(f: Film) {
    const old = memory.current
    store({
      ...old,
      saved: old.saved.includes(f.id)
        ? old.saved.filter((id) => id !== f.id)
        : [f.id, ...old.saved].slice(0, 250),
    })
  }
  function start(items: Film[], position: number) {
    const f = items[position]
    if (!f) return
    notice(false)
    setQueue({ items, position })
    store({ ...memory.current, recent: f.id })
  }
  function advance() {
    const current = queueRef.current
    if (current?.items[current.position + 1]) start(current.items, current.position + 1)
  }
  function stop() {
    setQueue(undefined)
    expand(false)
    switchLight(undefined)
    // Flush the last seconds written when the iframe unmounts.
    setLog(memory.current)
  }
  useEffect(() => {
    if (!playing) setLog(memory.current)
  }, [playing])
  function switchTo(key: Category) {
    choose(key)
    setSeason('')
    search('')
    descending(key !== 'badge' && key !== 'debut')
    notice(false)
    hide(false)
  }
  function returnTo(f: Film) {
    switchTo(f.series)
    const arr = programs(all, f.series, '', '', false, [])
    descending(false)
    start(
      arr,
      arr.findIndex((v) => v.id === f.id),
    )
  }
  useEffect(() => {
    if (!admission.video || tried.current) return
    const known = all.find((f) => f.id === admission.video)
    if (known) {
      tried.current = true
      returnTo(known)
    } else if (badges.value && videos.status !== 'fallback') notice(true)
  }, [admission.video, all, videos.status, badges.value])
  useEffect(() => {
    more(24)
    if (list.current) list.current.scrollTop = 0
  }, [category, filter, recent, query])
  useEffect(() => {
    cancelRef.current = () => {
      if (focus) {
        expand(false)
        return true
      }
      if (playing) {
        stop()
        return true
      }
      return false
    }
    return () => {
      cancelRef.current = null
    }
  }, [focus, playing, cancelRef])
  const shown = results.slice(0, limit)
  const pending = category === 'badge' && !badges.value && badges.status !== 'unavailable'
  return (
    <section
      className="hc"
      data-focus={focus}
      data-playing={!!playing}
      data-lit={lit}
      data-near={near}
      aria-label="HAUS 시네마"
    >
      <div className="hcHead">
        <button onClick={exit} autoFocus>
          HAUS로
        </button>
        <h2>
          <span>THE 24TH</span> <i>Cinema</i>
        </h2>
        <button aria-label={lit ? '조명 끄기' : '조명 켜기'} onClick={() => switchLight(!lit)}>
          <LampDesk size={17} />
          {lit ? '소등' : '점등'}
        </button>
      </div>
      <div className="hcTheatre">
        <div className="hcView">
          {!playing && preview && <span className="hcWelcome">
            {L('작품을 고른 뒤 스크린을 눌러 주세요','Select a title and tap the screen','作品を選んでスクリーンをタップ')}
          </span>}
          <div className="hcScreen">
            <img
              src={asset('media/haus/salon78.webp')}
              className="hcInterior"
              alt="월넛 흡음벽과 가죽 좌석을 갖춘 HAUS 전용 상영관"
              draggable={false}
            />
            {playing ? (
              <Projection
                key={playing.id}
                noticeArea={noticeArea}
                film={playing}
                start={memory.current.resume[playing.id] ?? 0}
                record={(t) => record(playing.id, t)}
                end={() => {
                  if (automatic && next) advance()
                  else stop()
                }}
              />
            ) : (
              <button
                className="hcCurtain"
                disabled={!preview}
                aria-label={preview ? '상영 시작 ' + wording(preview.title) : '상영 준비 중'}
                onClick={() => start(results, 0)}
              >
                {preview && <VideoThumbnail key={preview.id} id={preview.id} large label="THE 24TH" />}
                <span>PRIVATE SCREENING</span>
                <strong>{preview ? shelves[preview.series] : 'HAUS Cinema'}</strong>
                {preview && (
                  <b>
                    <Play size={11} fill="currentColor" />{' '}
                    {line(preview) === shelves[preview.series] ? '상영 시작' : line(preview)}
                  </b>
                )}
              </button>
            )}
          </div>
        </div>
        <div className="hcNow">
          <div className="hcAlerts" ref={noticeArea} />
          <div className="hcCaption">
            <div>
              <small>
                {playing ? 'NOW PLAYING' : 'PREVIEW'}　{preview && format(preview.date)}
              </small>
              <h3>{preview ? wording(preview.title) : '오늘 볼 작품을 골라주세요'}</h3>
            </div>
            {preview && (
              <button
                className="hcSave"
                aria-label={log.saved.includes(preview.id) ? '보관 취소' : '보관함에 담기'}
                aria-pressed={log.saved.includes(preview.id)}
                onClick={() => save(preview)}
              >
                {log.saved.includes(preview.id) ? <Check size={18} /> : <Bookmark size={18} />}
              </button>
            )}
          </div>
          <div className="hcControls">
            {playing ? (
              <button onClick={stop}>
                <X size={15} />
                종료
              </button>
            ) : (
              <button className="hcStart" disabled={!preview} onClick={() => start(results, 0)}>
                <Play size={12} fill="currentColor" />
                상영
              </button>
            )}
            <button aria-pressed={near} onClick={() => front(!near)}>
              {near ? '뒷좌석' : '앞좌석'}
            </button>
            <button aria-pressed={automatic} onClick={() => continuous((v) => !v)}>
              연속 {automatic ? 'ON' : 'OFF'}
            </button>
            {playing && (
              <button aria-label="다음 편" onClick={advance} disabled={!next}>
                <SkipForward size={16} />
              </button>
            )}
            <button aria-label={focus ? '목록 보기' : '상영관 확대'} onClick={() => expand(!focus)}>
              {focus ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          </div>
          {playing && (
            <div className="hcSource">
              <span>
                {playing.source}　{queue!.position + 1} / {queue!.items.length}
              </span>
              <a target="_blank" rel="noreferrer" href={watchAt(playing.id)}>
                YouTube에서 보기
              </a>
            </div>
          )}
        </div>
      </div>
      <aside className="hcProgramme" hidden={focus} aria-label="시네마 상영표">
        <div className="hcBar">
          <h3>
            <Clapperboard size={17} /> 상영표
          </h3>
          {resume && !playing && (
            <button className="hcResume" title={wording(resume.title)} onClick={() => returnTo(resume)}>
              {shelves[resume.series]}　{clockLabel(log.resume[resume.id])} 이어보기
            </button>
          )}
        </div>
        <div ref={chips} className="hcChips" role="group" aria-label="프로그램">
          {([...keys, 'members', 'saved'] as Category[]).map((key) => (
            <button key={key} aria-pressed={category === key} onClick={() => switchTo(key)}>
              {labels[key]}
            </button>
          ))}
        </div>
        <div className="hcTools">
          {category === 'badge' && (
            <select aria-label="배지전쟁 시즌" value={season} onChange={(e) => setSeason(e.target.value)}>
              <option value="">시즌 전체</option>
              {badges.value?.seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.number ? '시즌 ' + s.number : wording(s.title)}
                </option>
              ))}
            </select>
          )}
          {category === 'members' && (
            <select aria-label="멤버 선택" value={who} onChange={(e) => member(e.target.value)}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} {m.ko}
                </option>
              ))}
            </select>
          )}
          <label>
            <Search size={15} />
            <input
              aria-label="상영표 검색"
              type="search"
              placeholder="제목, 멤버, 날짜"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {category !== 'saved' && (
            <button onClick={() => descending(!recent)}>{recent ? '최신순' : '처음부터'}</button>
          )}
        </div>
        <div ref={list} className="hcFilms" tabIndex={0}>
          {category==='saved'&&!query&&<details className="cinema18" open={admission.series==='saved'||!log.saved.length}>
           <summary>HAUS TV　/　{L('저장한 영상과 장면','Saved videos and scenes','保存した動画とシーン')}</summary>
           <Saved18 play={play}/>
          </details>}
          {!storable && <p role="status">이 브라우저에서는 나가면 시청 기록이 사라져요</p>}
          {unmatched && (
            <p>
              이 영상은 현재 상영표에 없어요{' '}
              {admission.video && /^[\w-]{11}$/.test(admission.video) && (
                <a href={watchAt(admission.video)} target="_blank" rel="noreferrer">
                  원본 열기
                </a>
              )}
            </p>
          )}
          {category === 'members' && !invalid && (
            <p className="hcNote">
              출연 정보와 함께한 시즌을 보고 골랐어요
              <button aria-label="설명 접기" onClick={() => hide(true)}>
                <X size={13} />
              </button>
            </p>
          )}
          <div className="hcCount">
            <b>{labels[category]}</b> {pending ? '불러오는 중' : results.length.toLocaleString('ko') + '편'}
          </div>
          {shown.map((f, i) => (
            <button
              key={f.id}
              className="hcFilm"
              aria-current={playing?.id === f.id ? 'true' : undefined}
              onClick={() => start(results, i)}
            >
              <VideoThumbnail id={f.id} label="HAUS" />
              <span>
                <small>
                  {line(f)}　{f.clip ? 'SHORT' : format(f.date)}
                </small>
                <strong>{wording(f.title)}</strong>
                {log.resume[f.id] > 0 && <em>{clockLabel(log.resume[f.id])} 이어보기</em>}
              </span>
              <Play size={15} fill={playing?.id === f.id ? 'currentColor' : 'none'} />
            </button>
          ))}
          {!pending && !shown.length && (
            <p>
              {category === 'saved' && !query
                ? '상영 화면에서 북마크를 누르면 여기에 모여요'
                : category === 'badge' && !badges.value
                  ? '상영표를 불러올 수 없어요'
                  : '조건을 바꿔 다른 작품을 찾아보세요'}
              {category === 'badge' && !badges.value && (
                <button onClick={() => badges.retry()}>다시 불러오기</button>
              )}
            </p>
          )}
          {limit < results.length && (
            <button className="hcMore" onClick={() => more((n) => n + 24)}>
              24편 더 보기
            </button>
          )}
        </div>
      </aside>
    </section>
  )
}
