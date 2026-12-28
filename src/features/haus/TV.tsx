import { sound } from './foley'
import { Controls } from './Stick'
import { useState, useMemo, useEffect, useRef, type CSSProperties } from 'react'
import { useFeed } from '../../data/DataSyncService'
import { watchAt, thumbOf } from '../../data/catalog'
import { records as releases } from './collection'
import { youtube } from '../vault/Player'
import { update, userId, useHaus } from './store'
import { useWav } from '../../app/wavState'
import type { Tune } from './Room'
import { useEntry } from './entryState'
import './tv.css'
export const channels = ['편성표', '공식 뮤비', '직캠', '무대 · SIGNAL', '내 플레이리스트']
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
  tune,
  setTune,
  leave,
  signal,
  notifyPower,
}: {
  tune: Tune
  setTune: (v: Tune) => void
  leave: () => void
  notifyPower: (on: boolean) => void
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
        ? v.official && /official (music video|m\/?v)|\bMV$|뮤직비디오$/i.test(v.title)
        : ch === 2
          ? v.kind === 'fancam' &&
            (!member || v.members.some((x) => x === member) || v.tagged?.some((x) => x === member))
          : ch === 3
            ? v.kind === 'stage' || v.kind === 'signal'
            : ch === 4 && (playlist.includes(v.id) || !!wav.saved[v.id]),
    )
    const map = new Map(selected.map((v) => [v.id, { id: v.id, title: v.title }]))
    if (ch === 1) {
      const removed = new Set(videos.filter((v) => v.unavailable).map((v) => v.id))
      for (const r of [...releases].reverse())
        for (const t of r.tracks)
          if (t.video && valid(t.video) && !map.has(t.video) && !removed.has(t.video))
            map.set(t.video, { id: t.video, title: r.artist + ' · ' + t.title })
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
  const start = useMemo(() => Math.floor(history[id]?.lastPositionSec || 0), [id])
  useEffect(() => {
    sound('channel')
    err('')
    playingNow(false)
    mute(true)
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
      if (!done) err('플레이어에 연결할 수 없어요. YouTube에서 열어보세요.')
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
              api.mute()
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
    powerOn(true)
    guideOn(n === 0)
    search('')
    setTune({ ch: (n + 5) % 5 })
  }
  const style = { '--glow': power ? ambient[ch] : '#100f10' } as CSSProperties
  return (
    <div className="hsTV" style={style}>
      <div
        className="hsDisplay"
        ref={screen}
        key={ch + '-' + id}
        style={{ '--glow': power ? ambient[ch] : '#100f10' } as CSSProperties}
      >
        {id ? (
          <iframe
            ref={frame}
            title={current.title}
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
          <div>
            <b>{!power ? 'TV OFF' : ch ? '이 채널에 연결된 영상이 없어요' : 'HAUS TV / 00'}</b>
            <p>
              {!power
                ? '전원을 켜세요'
                : ch === 4
                  ? '다른 채널에서 + 목록을 눌러보세요.'
                  : ch === 2
                    ? '다른 멤버를 선택하거나 CH.02를 다시 눌러보세요.'
                    : entry.events[0]?.title || '오늘의 시그널 ' + entry.progress + '/3'}
            </p>
          </div>
        )}
      </div>
      <div className="hsRemote">
        <details>
          <summary>HAUS STICK · 응원봉</summary>
          <Controls />
        </details>
        <div className="hsRow">
          <button onClick={() => powerOn(!power)}>{power ? '전원 끄기' : '전원 켜기'}</button>
          <b>
            CH.0{ch} {channels[ch]} {member}
          </b>
          <button onClick={leave}>TV 종료</button>
        </div>
        <div className="hsRow">
          <button aria-label="이전 채널" onClick={() => change((ch + 4) % 5)}>
            ‹
          </button>
          {channels.map((name, i) => (
            <button key={i} title={name} aria-pressed={ch === i} onClick={() => change(i)}>
              0{i}
            </button>
          ))}
          <button aria-label="다음 채널" onClick={() => change((ch + 1) % 5)}>
            ›
          </button>
        </div>
        {power && id && (
          <>
            <div className="hsRow">
              <button onClick={() => (playing ? player.current?.pauseVideo() : player.current?.playVideo())}>
                {playing ? '일시정지' : '재생'}
              </button>
              <button
                onClick={() => {
                  if (muted) {
                    player.current?.unMute()
                    player.current?.playVideo()
                  } else player.current?.mute()
                  mute(!muted)
                }}
              >
                {muted ? '소리 켜기' : '음소거'}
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
                  player.current?.unMute()
                  mute(false)
                }}
              />
              <button
                onClick={() => {
                  if (document.fullscreenElement) void document.exitFullscreen()
                  else if (screen.current?.requestFullscreen)
                    void screen.current
                      .requestFullscreen()
                      .catch(() => err('영상 안의 전체화면을 이용하세요.'))
                  else err('영상 안의 전체화면을 이용하세요.')
                }}
              >
                전체화면
              </button>
            </div>
            <p>
              {current.title} {start > 0 ? ' · ' + start + '초부터' : ''}
            </p>
            {error && <small role="status">{error}</small>}
          </>
        )}
        <div className="hsRow">
          <button aria-pressed={guide} onClick={() => guideOn(!guide)}>
            편성표
          </button>
          {id && (
            <>
              <button
                onClick={() =>
                  update((d) => ({
                    playlist: d.playlist.includes(id)
                      ? d.playlist.filter((x) => x !== id)
                      : [id, ...d.playlist],
                  }))
                }
              >
                {playlist.includes(id) ? '목록에서 빼기' : '+ 목록'}
              </button>
              <a target="_blank" rel="noreferrer" href={watchAt(id)}>
                YouTube ↗
              </a>
            </>
          )}
        </div>
        {guide && (
          <div>
            {ch === 0 ? (
              channels.slice(1).map((name, n) => (
                <button key={name} onClick={() => change(n + 1)}>
                  0{n + 1} {name}
                </button>
              ))
            ) : (
              <>
                <input
                  type="search"
                  value={filter}
                  placeholder="영상 검색"
                  onChange={(ev) => search(ev.target.value)}
                />
                {list
                  .filter((x) => x.title.toLowerCase().includes(filter.toLowerCase()))
                  .slice(0, 60)
                  .map((x) => (
                    <button
                      className="hsProgram"
                      key={x.id}
                      onClick={() => {
                        setTune({ ch, video: x.id, member })
                        guideOn(false)
                        powerOn(true)
                      }}
                    >
                      <img alt="" src={thumbOf(x.id)} loading="lazy" />
                      {x.title}
                    </button>
                  ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
