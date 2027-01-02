import { StepLabel205 } from '../StepLabel205'
import {useMeter} from '../issues/meter18'
import { wording } from '../../i18n/wording.js'
import { tvFrame } from './tvFrame'
import {
  Power,
  PanelTopClose,
  ListVideo,
  Volume2,
  VolumeX,
  Maximize,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Plus,
  Check,
  ZoomIn,
  ZoomOut,
  Radio,
  X,
  WandSparkles,
} from 'lucide-react'
import { sound } from './foley'
import { Controls } from './Stick'
import { useState, useMemo, useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { useFeed } from '../../data/DataSyncService'
import { watchAt, thumbOf } from '../../data/catalog'
import {tone} from '../issues/Swatch'
import { records as releases, recordCover } from './collection'
import { youtube } from '../vault/Player'
import { update, userId, useHaus } from './store'
import { useWav } from '../../app/wavState'
import type { Tune } from './Room'
import { useEntry } from './entryState'
import './tv.css'
import {MVCompanion} from '../media/MVCompanion'
import { archiveMVIds } from '../../data/pulseSources'
export const channels = ['편성표', '공식 뮤비', '직캠', '시네마', '내 플레이리스트']
export const ambient = ['#c3a576', '#c19070', '#92a598', '#cfaa77', '#aca081']
type Player = {
  playVideo(): void
  pauseVideo(): void
  mute(): void
  unMute(): void
  setVolume(n: number): void
  getCurrentTime(): number
  getPlayerState(): number
  destroy(): void
}
const valid = (id?: string) => !!id && /^[\w-]{11}$/.test(id)
export function TV({
  cinema,
  mode,
  view,
  tune,
  setTune,
  leave,
  signal,
  notifyPower,
  onSpill,
}: {
  cinema: () => void
  mode: 'loading' | '2d' | '3d'
  view: (open: boolean, zoom: boolean) => void
  tune: Tune
  setTune: (v: Tune) => void
  leave: () => void
  notifyPower: (on: boolean) => void
  onSpill?:(value:string)=>void
  signal: (playing: boolean, time: number, id: string) => void
}) {
  const { ch, member, video } = tune,
    { playlist, history } = useHaus(),
    wav = useWav(),
    entry = useEntry()
  const videos = useFeed('videos').value.items
  const [power, powerOn] = useState(true),
    [guide, guideOn] = useState(ch === 0),
    [playing, playingNow] = useState(false)
  const [muted, mute] = useState(true),
    [volume, vol] = useState(60),
    [error, err] = useState(''),
    [filter, search] = useState('')
  const [remote, setRemote] = useState(true),
    [zoom, setZoom] = useState(false),
    [stick, setStick] = useState(false)
  const [limit, setLimit] = useState(40)
  const room = useRef<HTMLDivElement>(null),
    tray = useRef<HTMLDivElement>(null),
    dock = useRef<HTMLButtonElement>(null)
  const onView = useRef(view)
  onView.current = view
  useLayoutEffect(() => {
    const el = room.current!
    function layout() {
      const w = el.clientWidth,
        h = el.clientHeight
      if (!w || !h) return
      const f = tvFrame(w, h, remote, zoom)
      for (const [key, n] of Object.entries({
        tx: f.x - f.width / 2,
        ty: f.y - f.height / 2,
        tw: f.width,
        th: f.height,
        rx: f.dx,
        ry: f.dy,
        rw: f.rw,
        rh: f.rh,
      }))
        el.style.setProperty('--' + key, n + 'px')
      el.dataset.side = String(f.side)
    }
    layout()
    onView.current(remote, zoom)
    const ro = new ResizeObserver(layout)
    ro.observe(el)
    return () => ro.disconnect()
  }, [remote, zoom])
  useEffect(() => {
    setLimit(40)
  }, [filter, ch])
  useLayoutEffect(() => {
    const node = tray.current
    if (!node || !remote) return
    const bottom = node.querySelector<HTMLElement>('.htBottom')
    node.scrollTop = stick || (guide && ch !== 0) ? Math.max(0, (bottom?.offsetTop ?? 0) - 6) : 0
  }, [guide, stick, remote, ch])
  function fold() {
    setRemote(false)
    requestAnimationFrame(() => dock.current?.focus({ preventScroll: true }))
  }
  function expand() {
    setRemote(true)
    requestAnimationFrame(() => tray.current?.focus({ preventScroll: true }))
  }
  useEffect(() => notifyPower(power), [notifyPower, power])
  const player = useRef<Player | null>(null),
    frame = useRef<HTMLIFrameElement>(null),
    screen = useRef<HTMLDivElement>(null)
  const buffer = useRef(signal)
  buffer.current = signal
  const list = useMemo(() => {
    const all = videos.filter((v) => valid(v.id) && !v.unavailable)
    const selected = all.filter((v) =>
      ch === 1
        ? v.official && archiveMVIds.includes(v.id)
        : ch === 2
          ? v.kind === 'fancam' &&
            (!member || v.members.some((x) => x === member) || v.tagged?.some((x) => x === member))
          : ch === 3
            ? v.kind === 'stage' // Existing links from the stage exhibition only.
            : ch === 4 && (playlist.includes(v.id) || !!wav.saved[v.id]),
    )
    const map = new Map(selected.map((v) => [v.id, { id: v.id, title: v.title }]))
    if (ch === 1) {
      const removed = new Set(videos.filter((v) => v.unavailable || !v.official || v.catalogGenre !== 'mv').map((v) => v.id))
      for (const r of [...releases].reverse())
        for (const t of r.tracks)
          if (t.video && valid(t.video) && archiveMVIds.includes(t.video) && !map.has(t.video) && !removed.has(t.video))
            map.set(t.video, { id: t.video, title: r.artist + ' ' + t.title })
    }
    if (ch === 4) for (const id of playlist) if (valid(id) && !map.has(id)) map.set(id, { id, title: id })
    if (ch && video && valid(video) && !map.has(video)) {
      const item =
        all.find((x) => x.id === video) ?? releases.flatMap((a) => a.tracks).find((t) => t.video === video)
      map.set(video, { id: video, title: item?.title ?? video })
    }
    return [...map.values()]
  }, [ch, member, video, videos, playlist, wav.saved])
  const current = list.find((x) => x.id === video) ?? list[0],
    id = power && current ? current.id : ''
  const [jacket,setJacket]=useState({video:'',color:''})
  useEffect(()=>{
    if(!id)return
    const release=releases.find(r=>r.tracks.some(t=>t.video===id))
    if(!release)return
    const img=new Image()
    img.onload=()=>setJacket({video:id,color:tone(img)||''})
    img.src=recordCover(release.id)
    return ()=>{img.onload=null}
  },[id])
  useMeter('video',playing&&!!id)
  const spill=!power?'#100f10':!playing?'#493731':(jacket.video===id&&jacket.color)||ambient[ch]
  useEffect(()=>{onSpill?.(spill)},[onSpill,spill])
  const start = useMemo(() => Math.floor(history[id]?.lastPositionSec || 0), [id])
  useEffect(() => {
    sound('channel')
    err('')
    playingNow(false)
    if (!id || !frame.current) return
    let done = false,
      api: Player | undefined,
      ready = false,
      last = start,
      watched = history[id]?.watchedSec ?? 0,
      changed = false,
      timeout = 0
    let savedAt = performance.now()
    function flush() {
      if (!changed) return
      changed = false
      savedAt = performance.now()
      update((d) => ({
        history: {
          ...d.history,
          [id]: {
            userId,
            videoId: id,
            channelId: ch,
            lastPositionSec: last,
            watchedSec: watched,
            updatedAt: new Date().toISOString(),
          },
        },
      }))
    }
    function sample() {
      if (!ready || !api || done) return
      const t = api.getCurrentTime(),
        on = api.getPlayerState() === 1
      if (!Number.isFinite(t)) return
      const handset = api as Player & { isMuted?(): boolean; getVolume?(): number }
      const volumeNow = handset.getVolume?.(),
        silent = handset.isMuted?.()
      if (typeof silent === 'boolean') mute(silent)
      if (typeof volumeNow === 'number' && Number.isFinite(volumeNow)) vol(Math.round(volumeNow))
      const delta = t - last
      if (delta > 0 && delta < 2 && on && !document.hidden) watched += delta
      if (t !== last) {
        last = t
        changed = true
        clearTimeout(timeout)
        if (performance.now() - savedAt > 6000) flush()
        else
          timeout = window.setTimeout(() => {
            timeout = 0
            flush()
          }, 950)
      }
      buffer.current(on, t, id)
    }
    const timer = window.setInterval(sample, 500)
    function report() {
      if (!done) err('플레이어에 연결할 수 없어요 YouTube에서 열어보세요')
    }
    void youtube()
      .then((Y) => {
        if (done || !frame.current) return
        api = new Y.Player(frame.current, {
          events: {
            onReady: () => {
              if (done || !api) return
              ready = true
              player.current = api
              if (muted) api.mute()
              else api.unMute()
              api.setVolume(volume)
              api.playVideo()
            },
            onStateChange: (ev) => {
              if (done) return
              playingNow(ev.data === 1)
              sample()
              if (ev.data !== 1) flush()
            },
            onError: report,
          },
        }) as Player
      })
      .catch(report)
    const save = () => {
      sample()
      flush()
    }
    window.addEventListener('pagehide', save)
    return () => {
      save()
      done = true
      clearInterval(timer)
      clearTimeout(timeout)
      window.removeEventListener('pagehide', save)
      player.current = null
      api?.destroy()
      buffer.current(false, 0, '')
    }
  }, [id, ch])
  function change(n: number) {
    if ((n + 5) % 5 === 3) return cinema()
    setStick(false)
    powerOn(true)
    guideOn(n === 0)
    search('')
    setTune({ ch: (n + 5) % 5 })
  }
  const results = useMemo(
    () =>
      guide && ch ? list.filter((x) => x.title.toLowerCase().includes(filter.trim().toLowerCase())) : [],
    [list, filter, guide, ch],
  )
  function step(dir: number) {
    if (!current || list.length < 2) return
    const next = (list.findIndex((item) => item.id === current.id) + dir + list.length) % list.length
    setTune({ ch, member, video: list[next].id })
  }
  function togglePlay() {
    if (playing) player.current?.pauseVideo()
    else player.current?.playVideo()
  }
  function toggleSound() {
    if (muted || !volume) {
      if (!volume) {
        vol(40)
        player.current?.setVolume(40)
      }
      player.current?.unMute()
      player.current?.playVideo()
      mute(false)
    } else {
      player.current?.mute()
      mute(true)
    }
  }
  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (screen.current?.requestFullscreen)
      void screen.current.requestFullscreen().catch(() => err('영상 안의 전체화면을 이용하세요'))
    else err('영상 안의 전체화면을 이용하세요')
  }
  const style = { '--glow': spill } as CSSProperties
  return (
    <div ref={room} className="hsTV" data-render={mode} data-open={remote} style={style}>
      <div
        className="hsDisplay"
        data-power={power}
        data-playing={playing}
        ref={screen}
        key={ch + '-' + id}
        style={{ '--glow': spill } as CSSProperties}
      >
        {id ? (
          <iframe
            ref={frame}
            title={wording(current.title)}
            src={
              'https://www.youtube-nocookie.com/embed/' +
              id +
              '?enablejsapi=1&playsinline=1&autoplay=1&mute=1&start=' +
              start +
              '&origin=' +
              encodeURIComponent(location.origin)
            }
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <div className="htStandby">
            <b>{!power ? 'TV OFF' : ch ? '이 채널에 연결된 영상이 없어요' : 'Haus TV'}</b>
            <p>
              {!power
                ? '전원을 켜세요'
                : ch === 4
                  ? '다른 채널에서 목록에 추가해 보세요'
                  : ch === 2
                    ? '다른 멤버를 선택하거나 CH.02를 다시 눌러보세요'
                    : entry.events[0]?.title || 'THE 24TH   /   ON AIR'}
            </p>
          </div>
        )}
      </div>
      {remote ? (
        <div className="hsRemote" ref={tray} role="group" aria-label="TV 리모컨" tabIndex={-1}>
          <div className="htCrown">
            <button
              className="htPower"
              aria-label={power ? '전원 끄기' : '전원 켜기'}
              onClick={() => powerOn(!power)}
            >
              <Power />
            </button>
            <span>
              HAUS <i>TV</i>
            </span>
            <button aria-label="리모컨 접기" onClick={fold}>
              <PanelTopClose />
            </button>
          </div>
          <div className="htReadout">
            <b>{power ? <>{'CH.0' + ch + ' ' + (ch === 3 ? '무대 자료' : channels[ch]) + (member ? ' ' + member : '')}</> : 'TV OFF'}</b>
            <span>{power && id ? (muted ? 'MUTE' : 'VOL ' + volume) : '24'}</span>
            <p title={wording(current?.title)}>
              {!power
                ? '전원 버튼으로 다시 켜세요'
                : id
                  ? wording(current.title) + (start > 0 ? ' ' + start + '초부터' : '')
                  : ch
                    ? '연결된 영상이 없어요'
                    : '보고 싶은 채널을 골라주세요'}
            </p>
          </div>
          {error && (
            <small className="htError" role="status">
              {error}{' '}
              {id && (
                <a href={watchAt(id)} target="_blank" rel="noreferrer">
                  YouTube
                </a>
              )}
            </small>
          )}
          <div className="htKeys">
            <button aria-label="이전 채널" onClick={() => change((ch + 4) % 5)}>
              <StepLabel205 action="prev"/>
            </button>
            {channels.map((name, i) => (
              <button key={i} title={name} aria-pressed={power && ch === i} onClick={() => change(i)}>
                0{i}
              </button>
            ))}
            <button aria-label="다음 채널" onClick={() => change((ch + 1) % 5)}>
              <StepLabel205 action="next"/>
            </button>
          </div>
          {power && id && (
            <>
              <div className="htPlayback">
                <button aria-label="이전 영상" disabled={list.length < 2} onClick={() => step(-1)}>
                  <SkipBack />
                </button>
                <button className="htPlay" aria-label={playing ? '일시정지' : '재생'} onClick={togglePlay}>
                  {playing ? <Pause /> : <Play />}
                </button>
                <button aria-label="다음 영상" disabled={list.length < 2} onClick={() => step(1)}>
                  <SkipForward />
                </button>
                <button
                  aria-label={playlist.includes(id) ? '목록에서 빼기' : '+ 목록'}
                  onClick={() =>
                    update((d) => ({
                      playlist: d.playlist.includes(id)
                        ? d.playlist.filter((x) => x !== id)
                        : [id, ...d.playlist],
                    }))
                  }
                >
                  {playlist.includes(id) ? <Check /> : <Plus />}
                </button>
                <button aria-label="전체화면" onClick={fullscreen}>
                  <Maximize />
                </button>
              </div>
              <div className="htSound">
                <button aria-label={muted || !volume ? '소리 켜기' : '음소거'} onClick={toggleSound}>
                  {muted || !volume ? <VolumeX /> : <Volume2 />}
                </button>
                <input
                  type="range"
                  aria-label="볼륨"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(ev) => {
                    const n = +ev.target.value
                    vol(n)
                    player.current?.setVolume(n)
                    if (n === 0) player.current?.mute()
                    else player.current?.unMute()
                    mute(n === 0)
                  }}
                />
                <button onClick={() => setZoom(!zoom)} aria-label={zoom ? '소파 시점' : '가까이 보기'}>
                  {zoom ? <ZoomOut /> : <ZoomIn />}
                </button>
              </div>
            </>
          )}
          <div className="htBottom">
            <button
              aria-pressed={guide}
              onClick={() => {
                guideOn(!guide)
                setStick(false)
              }}
            >
              <ListVideo />
              편성표
            </button>
            <button
              aria-pressed={stick}
              onClick={() => {
                setStick(!stick)
                guideOn(false)
              }}
            >
              <WandSparkles />
              응원봉
            </button>
            <button onClick={leave}>
              <X />
              TV 종료
            </button>
          </div>
          {id && !guide && !stick && <MVCompanion id={id} player={frame} compact/>}
          {guide && (
            <div className="htGuide">
              {ch === 0 ? (
                channels.slice(1).map((name, n) => (
                  <button className="htStation" key={name} onClick={() => change(n + 1)}>
                    <span>0{n + 1}</span> {name}
                  </button>
                ))
              ) : (
                <>
                  <input
                    type="search"
                    aria-label="영상 검색"
                    placeholder="영상 검색"
                    value={filter}
                    onChange={(ev) => search(ev.target.value)}
                  />
                  {!results.length && <small>조건에 맞는 영상이 없어요</small>}
                  {results.slice(0, limit).map((x) => (
                    <button
                      key={x.id}
                      className="hsProgram"
                      aria-pressed={id === x.id}
                      onClick={() => {
                        setTune({ ch, video: x.id, member })
                        guideOn(false)
                        powerOn(true)
                        fold()
                      }}
                    >
                      <img alt="" src={thumbOf(x.id)} loading="lazy" />
                      <span>{wording(x.title)}</span>
                    </button>
                  ))}
                  {results.length > limit && <button onClick={() => setLimit((n) => n + 40)}>더 보기</button>}
                </>
              )}
            </div>
          )}
          {stick && (
            <div className="htGuide">
              <Controls />
            </div>
          )}
          {power && !!id && (
            <a className="htExternal" target="_blank" rel="noreferrer" href={watchAt(id)}>
              YouTube에서 열기
            </a>
          )}
        </div>
      ) : (
        <div className="htDock">
          <button ref={dock} onClick={expand}>
            <Radio />
            리모컨
          </button>
          <button onClick={() => setZoom(!zoom)}>
            {zoom ? <ZoomOut /> : <ZoomIn />}
            {zoom ? '소파 시점' : '가까이'}
          </button>
          <button onClick={leave}>
            <X />
            TV 종료
          </button>
        </div>
      )}
    </div>
  )
}
