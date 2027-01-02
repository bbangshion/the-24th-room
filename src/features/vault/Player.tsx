import { StepLabel205 } from '../StepLabel205'
import { wording } from '../../i18n/wording.js'
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import {
  Volume2,
  VolumeX,
  Repeat,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { Modal } from '../../components/ui'
import { memberIndex } from '../../data/catalog'
import { L } from '../os/common'
import { image, type Part, type Post } from './library'
import { useDwell, type Activity } from './activity'
export const timecode = (s: number) => new Date(Math.max(0, s || 0) * 1000).toISOString().slice(11, 19)
export const names = (p: Post) =>
  p.members.length === 24 ? 'tripleS 24' : p.members.map((m) => memberIndex.get(m)?.ko).join(' ')
export function Cover({ src, alt = '' }: { src?: string; alt?: string }) {
  const [bad, set] = useState('')
  return !src || bad === src ? (
    <span className="vMissing">24</span>
  ) : (
    <img
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      src={src}
      alt={alt}
      onError={() => set(src)}
    />
  )
}
const host = 'https://www.youtube-nocookie.com'
type YTPlayer = { getCurrentTime?: () => number; destroy: () => void }
type YTAPI = {
  Player: new (
    iframe: HTMLIFrameElement,
    props: {
      events: { onReady: () => void; onStateChange: (e: { data: number }) => void; onError: () => void }
    },
  ) => YTPlayer
}
let loader: Promise<YTAPI> | undefined
export function youtube() {
  const w = window as Window & { YT?: YTAPI; onYouTubeIframeAPIReady?: () => void }
  if (w.YT?.Player) return Promise.resolve(w.YT)
  if (loader) return loader
  const promise = new Promise<YTAPI>((ok, no) => {
    const old = w.onYouTubeIframeAPIReady
    let script = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]')
    function loaded() {
      if (!w.YT?.Player) return
      clearTimeout(timer)
      clearInterval(poll)
      ok(w.YT)
    }
    const poll = setInterval(loaded, 100)
    const timer = setTimeout(() => {
      clearInterval(poll)
      no(Error('YouTube iframe API timeout'))
    }, 15000)
    w.onYouTubeIframeAPIReady = () => {
      loaded()
      old?.()
    }
    if (!script) {
      script = document.createElement('script')
      script.async = true
      script.src = 'https://www.youtube.com/iframe_api'
      script.onerror = () => {
        clearInterval(poll)
        clearTimeout(timer)
        script?.remove()
        no(Error('YouTube blocked'))
      }
      document.head.appendChild(script)
    }
  })
  loader = promise.catch((e) => {
    loader = undefined
    throw e
  })
  return loader
}
export function Tube({
  post,
  at = 0,
  onEnd,
  clock,
}: {
  post: Post
  at?: number
  onEnd?: () => void
  clock?: RefObject<number>
}) {
  const container = useRef<HTMLDivElement>(null),
    callback = useRef(onEnd)
  callback.current = onEnd
  const [error, set] = useState('')
  useEffect(() => {
    if (!container.current) return
    const iframe = document.createElement('iframe')
    iframe.title = post.title || 'YouTube'
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
    iframe.allowFullscreen = true
    iframe.referrerPolicy = 'strict-origin-when-cross-origin'
    iframe.src =
      host +
      '/embed/' +
      encodeURIComponent(post.key) +
      '?enablejsapi=1&playsinline=1&autoplay=1&origin=' +
      encodeURIComponent(location.origin) +
      '&start=' +
      Math.max(0, Math.floor(at))
    container.current.replaceChildren(iframe)
    let live = true,
      armed = false,
      timer: number | undefined,
      player: YTPlayer | undefined
    function sample() {
      const t = player?.getCurrentTime?.()
      if (live && clock && typeof t === 'number' && Number.isFinite(t) && t >= 0) clock.current = t
    }
    void youtube()
      .then((yt) => {
        if (!live) return
        player = new yt.Player(iframe, {
          events: {
            onReady() {
              if (live && clock) timer = window.setInterval(sample, 200)
            },
            onStateChange(e) {
              if (!live) return
              sample()
              if (e.data === 1) armed = true
              if (e.data === 0 && armed) {
                armed = false
                callback.current?.()
              }
            },
            onError() {
              if (live) set('제공처에서 이 영상을 재생할 수 없어요 다른 영상을 골라 주세요')
            },
          },
        })
      })
      .catch(() => {
        if (live) set('플레이어 연결이 제한되어 자동 전환을 사용할 수 없어요')
      })
    return () => {
      live = false
      clearInterval(timer)
      player?.destroy()
      iframe.remove()
    }
  }, [post.key, post.title, at, clock])
  return (
    <>
      <div ref={container} />
      {error && <p role="status">{error}</p>}
    </>
  )
}
type PlayProps = {
  onFail?: () => void
  post: Post
  part: Part
  at?: number
  onEnd?: () => void
  audio?: boolean
  clock?: RefObject<number>
  el?: RefObject<HTMLVideoElement | null>
}
export function Movie({ post, part, at = 0, onEnd, audio, clock, el, onFail }: PlayProps) {
  const local = useRef<HTMLVideoElement>(null),
    video = el || local
  const [muted, mute] = useState(false),
    [repeat, loop] = useState(!onEnd),
    [total, duration] = useState(0),
    [now, seek] = useState(at)
  const [playing, setPlaying] = useState(false),
    [error, setError] = useState(false),
    [blocked, manual] = useState(false)
  useEffect(() => {
    const v = video.current
    if (!v) return
    let live = true
    const fail = () => {
      if (live) {
        setError(true)
        onFail?.()
      }
    }
    function ready() {
      if (!v || !live) return
      duration(Number.isFinite(v.duration) ? v.duration : 0)
      v.currentTime = Math.max(0, Math.min(at, v.duration || at))
      v.play().catch(() => {
        if (live) manual(true)
      })
    }
    v.addEventListener('loadedmetadata', ready)
    v.addEventListener('error', fail)
    v.src = part.url!
    return () => {
      live = false
      v.removeEventListener('loadedmetadata', ready)
      v.removeEventListener('error', fail)
      v.pause()
      v.removeAttribute('src')
      v.load()
    }
  }, [part.url, at, video])
  return (
    <div className="vMovie">
      <video
        ref={video}
        playsInline
        preload="metadata"
        muted={muted}
        loop={repeat}
        poster={image(part)}
        className={audio ? 'vSound' : ''}
        aria-label={wording(post.title)}
        onTimeUpdate={(e) => {
          seek(e.currentTarget.currentTime)
          if (clock) clock.current = e.currentTarget.currentTime
        }}
        onPlay={() => {
          setPlaying(true)
          manual(false)
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          if (!repeat) onEnd?.()
        }}
      />
      {audio && (
        <div className="vSoundArt">
          <Cover src={part.preview} />
          <strong>Audio</strong>
        </div>
      )}
      {error ? (
        <p role="alert">영상 파일을 열 수 없어요 다음 기록이나 원문을 확인해 주세요</p>
      ) : (
        <>
          <div className="vControls">
            <button
              aria-label={playing ? '일시 정지' : '재생'}
              onClick={() =>
                playing ? video.current?.pause() : video.current?.play().catch(() => manual(true))
              }
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button aria-label="음소거" aria-pressed={muted} onClick={() => mute(!muted)}>
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            <input
              aria-label="재생 위치"
              type="range"
              min="0"
              step=".01"
              max={total}
              value={Math.min(now, total)}
              onChange={(e) => {
                if (video.current) {
                  video.current.currentTime = +e.target.value
                  seek(+e.target.value)
                }
              }}
            />
            <small>
              {timecode(now)} / {timecode(total)}
            </small>
            <button aria-label="반복 재생" aria-pressed={repeat} onClick={() => loop(!repeat)}>
              <Repeat />
            </button>
          </div>
          {blocked && <p role="status">자동으로 시작하지 않으면 재생을 눌러주세요</p>}
        </>
      )}
    </div>
  )
}
export function Frame(props: PlayProps) {
  const { post, part } = props
  const [zoom, scale] = useState(1),
    [bad, failed] = useState(false)
  if (post.platform === 'youtube') return <Tube {...props} />
  if (part?.kind === 'VIDEO' && part.url && !bad)
    return (
      <Movie
        {...props}
        onFail={
          post.platform === 'instagram' && !props.audio && !props.onEnd ? () => failed(true) : undefined
        }
      />
    )
  if (part?.kind === 'IMAGE' && (part.url || part.preview) && !bad)
    return (
      <>
        <div className="vImage" data-zoom={zoom > 1}>
          <img
            alt={post.title || post.key}
            src={part.url || part.preview}
            referrerPolicy="no-referrer"
            style={{ width: zoom * 100 + '%', maxWidth: 'none' }}
            onDoubleClick={() => scale(zoom === 1 ? 2 : 1)}
            onError={(e) => {
              const im = e.currentTarget
              if (part.preview && im.getAttribute('src') !== part.preview) im.src = part.preview
              else failed(true)
            }}
          />
        </div>
        <div className="vControls">
          <button aria-label="축소" disabled={zoom === 1} onClick={() => scale(zoom - 0.5)}>
            <ZoomOut />
          </button>
          <button onClick={() => scale(1)}>{zoom * 100}%</button>
          <button aria-label="확대" disabled={zoom >= 4} onClick={() => scale(zoom + 0.5)}>
            <ZoomIn />
          </button>
        </div>
      </>
    )
  if (post.platform === 'instagram' && /^[\w-]{5,38}$/.test(post.key))
    return (
      <>
        <iframe
          title="Instagram"
          src={
            'https://www.instagram.com/' + (post.kind === 'video' ? 'reel' : 'p') + '/' + post.key + '/embed/'
          }
          allowFullScreen
        />
        <p>공개 게시물로 열고 있어요 제공처의 로그인 또는 임베드 제한이 있을 수 있어요</p>
      </>
    )
  return <p>이 항목에는 재생 가능한 파일이 없어요</p>
}
export function Marks({ p, a }: { p: Post; a: Activity }) {
  return (
    <div className="vRow">
      <button aria-pressed={!!a.watch[p.id]} onClick={() => a.toggle(p, 'watch')}>
        {a.watch[p.id]
          ? L('시청 완료', 'Watched', '視聴済み')
          : L('시청 체크', 'Mark watched', '視聴チェック')}
      </button>
      <button aria-pressed={!!a.save[p.id]} onClick={() => a.toggle(p, 'save')}>
        {a.save[p.id] ? L('보관됨', 'Saved', '保存済み') : L('보관', 'Save', '保存')}
      </button>
      {p.source?.startsWith('https://') && (
        <a target="_blank" rel="noreferrer" href={p.source}>
          {L('원문', 'Source', '原文')}
        </a>
      )}
    </div>
  )
}
export type Pick = { p: Post; index?: number; start?: number }
function usePrivateParts(p: Post): Part[] {
  const [backup, update] = useState<{ post: string; parts: Part[] }>()
  useEffect(() => {
    let active = true, revision = 0
    let stop: (() => void) | undefined
    update(undefined)
    if (p.platform !== 'instagram') return
    void import('../os/cloud').then(({service}) => {
      if (!service || !active) return
      const {data} = service.auth.onAuthStateChange((_event, session) => {
        const rev = ++revision
        update(undefined)
        if (!session) return
        window.setTimeout(async () => {
          if (!active || revision !== rev) return
          try {
            const result = await service.rpc('wav15_owner_media_v1', {post_key: p.id})
            if (!active || rev !== revision || result.error || !Array.isArray(result.data)) return
            const parts = [...p.assets]
            const valid = (s: unknown) => typeof s === 'string' &&
              /^https:\/\/(?:[a-z0-9]+\.storage\.supabase\.co\/storage\/v1\/s3\/wav-archive|s3\.us-west-004\.backblazeb2\.com\/the24tharchive-bbangshion)\/instagram\//.test(s)
            for (const row of result.data) {
              if (!Number.isInteger(row.seq) || row.seq < 0 || row.seq > 99 ||
                  !['IMAGE','VIDEO'].includes(row.kind) || !valid(row.src) || !valid(row.poster)) continue
              parts[row.seq] = { seq: row.seq, kind: row.kind, url: row.src, preview: row.poster,
                backed: true, tags: parts[row.seq]?.tags || {} }
            }
            if (parts.some(part => part?.backed)) update({post: p.id, parts: parts.filter(Boolean)})
          } catch { /* Keep the existing catalog available offline. */ }
        }, 0)
      })
      stop = () => data.subscription.unsubscribe()
    }).catch(() => {})
    return () => { active = false; stop?.() }
  }, [p.id, p.assets, p.platform])
  return backup?.post === p.id ? backup.parts : p.assets
}

export function Viewer({
  list,
  pick,
  close,
  a,
}: {
  list: Pick[]
  pick: number
  close: () => void
  a: Activity
}) {
  const [idx, choose] = useState(pick)
  const { p, index = 0, start } = list[idx],
    parts = usePrivateParts(p)
  const [i, set] = useState(index)
  const touch = useRef<[number, number] | null>(null)
  useEffect(() => { if (i >= parts.length) set(0) }, [i, parts.length])
  useDwell(p.id)
  function go(n: number) {
    if (list[n]) {
      choose(n)
      set(list[n].index || 0)
    }
  }
  function slide(n: number) {
    if (parts[n]) set(n)
  }
  return (
    <Modal label={(p.day || '') + '   ' + (names(p) || p.platform)} onClose={close} className="vDialog">
      <div
        className="v15"
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).closest('input,textarea')) return
          if (e.key === 'ArrowLeft') slide(i - 1)
          if (e.key === 'ArrowRight') slide(i + 1)
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            go(idx + (e.key === 'ArrowUp' ? -1 : 1))
          }
        }}
      >
        <div
          className="vFrame"
          onTouchStart={(e) => {
            touch.current =
              e.touches.length === 1 && !(e.target as HTMLElement).closest('input,button,[data-zoom=true]')
                ? [e.touches[0].clientX, e.touches[0].clientY]
                : null
          }}
          onTouchEnd={(e) => {
            const t = touch.current
            touch.current = null
            if (!t || !e.changedTouches.length) return
            const x = t[0] - e.changedTouches[0].clientX,
              y = t[1] - e.changedTouches[0].clientY
            if (Math.max(Math.abs(x), Math.abs(y)) < 55) return
            e.preventDefault()
            if (Math.abs(x) > Math.abs(y)) slide(i + Math.sign(x))
            else go(idx + Math.sign(y))
          }}
        >
          <Frame key={p.id + ':' + i + ':' + Boolean(parts[i]?.backed)} post={p} part={parts[i]} at={start} />
        </div>
        {parts.length > 1 && (
          <div className="vRow vDots">
            <button aria-label="이전 사진" disabled={!i} onClick={() => slide(i - 1)}>
              <StepLabel205 action="prev"/>
            </button>
            {parts.map((_, j) => (
              <button
                key={j}
                aria-label={String(j + 1) + '번'}
                aria-pressed={j === i}
                onClick={() => slide(j)}
              >
                {j + 1}
              </button>
            ))}
            <button aria-label="다음 사진" disabled={i === parts.length - 1} onClick={() => slide(i + 1)}>
              <StepLabel205 action="next"/>
            </button>
          </div>
        )}
        <div className="vRow">
          <button disabled={idx === 0} onClick={() => go(idx - 1)}>
            {L('이전 기록','Previous entry','前の記録')}
          </button>
          <span>
            {idx + 1} / {list.length}
          </span>
          <button disabled={idx === list.length - 1} onClick={() => go(idx + 1)}>
            {L('다음 기록','Next entry','次の記録')}
          </button>
        </div>
        <Marks p={p} a={a} />
        {!!p.mentions?.length && (
          <small>공식 글 태그 {p.mentions.map((x) => memberIndex.get(x)?.ko).join(' ')}</small>
        )}
        <p className="vCaption">{wording(p.title)}</p>
        {p.expected === null && <small>원문 전체 장수를 확인하지 못해 확보한 사진만 순서대로 보여드려요</small>}
      </div>
    </Modal>
  )
}
