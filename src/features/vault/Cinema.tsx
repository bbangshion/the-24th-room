import { wording } from '../../i18n/wording.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { Frame, Marks, Cover, names } from './Player'
import { image, type Post } from './library'
import { useDwell, type Activity } from './activity'
import { Member } from './Feed'
import { read, write } from '../os/common'
const playable = (p: Post) => p.platform === 'youtube' || p.assets.some((a) => a.kind === 'VIDEO' && !!a.url)
const clip = (p: Post) => p.assets.find((a) => a.kind === 'VIDEO' && a.url) || p.assets[0]
export function Radio({ posts, a }: { posts: Post[]; a: Activity }) {
  const [member, set] = useState(''),
    [audio, sound] = useState(false),
    [running, play] = useState<Post[]>([]),
    [idx, select] = useState(0)
  const next = useMemo(() => {
    const weight = (p: Post) =>
      (a.watch[p.id] ? 0 : 2) + (p.members.some((m) => a.wav.favorites.includes(m)) ? 1 : 0)
    return posts
      .filter(
        (p) =>
          p.official &&
          playable(p) &&
          (!member || p.members.some((m) => m === member)) &&
          (!audio || (clip(p).backed && clip(p).kind === 'VIDEO')),
      )
      .sort((p, q) => weight(q) - weight(p) || (q.day || '').localeCompare(p.day || ''))
  }, [posts, a.watch, a.wav.favorites, member, audio])
  const list = running.length ? running : next,
    p = running[idx]
  useDwell(p?.id || '')
  function stop() {
    play([])
    select(0)
  }
  function jump(n: number) {
    if (!list[n]) return
    play(list)
    select(n)
  }
  function ended() {
    if (!a.watch[p.id]) a.toggle(p, 'watch')
    if (idx + 1 < list.length) jump(idx + 1)
    else stop()
  }
  return (
    <>
      <div className="vFilters">
        <Member
          id={member}
          set={(k) => {
            stop()
            set(k)
          }}
        />
        <button
          aria-pressed={audio}
          onClick={() => {
            stop()
            sound(!audio)
          }}
        >
          오디오 모드
        </button>
        {p ? (
          <button onClick={stop}>정지</button>
        ) : (
          <button disabled={!next.length} className="vPrimary" onClick={() => jump(0)}>
            라디오 시작
          </button>
        )}
      </div>
      <p>
        {audio
          ? '직접 보관하고 재생이 허용된 영상만 소리로 들어요'
          : '공식 영상 중에서 아직 안 본 편과 최애가 나온 편을 먼저 골랐어요 자동으로 시작하지 않으면 재생을 눌러주세요'}
      </p>
      <div className="vSplit">
        <section>
          {p ? (
            <>
              <div className="vFrame">
                <Frame key={p.id} post={p} part={clip(p)} audio={audio} onEnd={ended} />
              </div>
              <h3>{wording(p.title)}</h3>
              <Marks p={p} a={a} />
              <div className="vRow">
                <button disabled={!idx} onClick={() => jump(idx - 1)}>
                  이전
                </button>
                <span>
                  {idx + 1} / {list.length}
                </span>
                <button disabled={idx + 1 === list.length} onClick={() => jump(idx + 1)}>
                  다음
                </button>
              </div>
            </>
          ) : (
            <div className="vPoster">
              {next.length ? (
                <>
                  <Cover src={image(clip(next[0]))} />
                  <h3>{wording(next[0].title)}</h3>
                </>
              ) : (
                <p>이 조건으로 재생할 수 있는 영상이 없어요</p>
              )}
            </div>
          )}
        </section>
        <aside className="vQueue">
          <strong>재생 순서 {list.length.toLocaleString()}</strong>
          {list.slice(idx, idx + 12).map((q, i) => (
            <button key={q.id} aria-pressed={p?.id === q.id} onClick={() => jump(idx + i)}>
              <Cover src={image(clip(q))} />
              <span>
                {q.title || q.key}
                <small>{q.day}</small>
              </span>
            </button>
          ))}
        </aside>
      </div>
    </>
  )
}
// For two licensed master files only. Their offsets identify the same event on each timeline.
function SyncAngle({
  source,
  target,
  delta,
  fps,
}: {
  source: RefObject<HTMLVideoElement | null>
  target: Post
  delta: number
  fps: number
}) {
  const other = useRef<HTMLVideoElement>(null),
    [blocked, warn] = useState(false)
  useEffect(() => {
    const v = source.current,
      b = other.current
    if (!v || !b) return
    let frame = 0
    function sync(t: number) {
      if (b!.readyState < 1) return
      const dest = Math.max(0, Math.min(b!.duration, t + delta))
      const drift = dest - b!.currentTime
      if (Math.abs(drift) > 1 / fps && !b!.seeking) b!.currentTime = dest
      b!.playbackRate = v!.playbackRate
    }
    const reset = () => sync(v.currentTime)
    function step(_: number, info: VideoFrameCallbackMetadata) {
      sync(info.mediaTime)
      frame = v!.requestVideoFrameCallback(step)
    }
    function start() {
      reset()
      void b!.play().catch(() => warn(true))
    }
    function pause() {
      b!.pause()
      reset()
    }
    b.addEventListener('loadedmetadata', reset)
    v.addEventListener('play', start)
    v.addEventListener('pause', pause)
    v.addEventListener('seeked', reset)
    if (!v.paused) start()
    if (typeof v.requestVideoFrameCallback === 'function') frame = v.requestVideoFrameCallback(step)
    else v.addEventListener('timeupdate', reset)
    return () => {
      if (frame) v.cancelVideoFrameCallback(frame)
      b.removeEventListener('loadedmetadata', reset)
      b.pause()
      v.removeEventListener('play', start)
      v.removeEventListener('pause', pause)
      v.removeEventListener('seeked', reset)
      v.removeEventListener('timeupdate', reset)
    }
  }, [source, target, delta, fps])
  return (
    <div>
      <video
        ref={other}
        src={clip(target).url}
        playsInline
        muted
        preload="metadata"
        onError={() => warn(true)}
      />
      {blocked && <p>두 번째 화면을 재생할 수 없어요</p>}
    </div>
  )
}
export function Stage({ posts, a }: { posts: Post[]; a: Activity }) {
  const [q, search] = useState(''),
    [key, set] = useState(''),
    [id, change] = useState(''),
    [at, time] = useState(0)
  const [cal, setCal] = useState<Record<string, number>>(() => read('offset15', {})),
    [second, pair] = useState('')
  const clock = useRef(0),
    el = useRef<HTMLVideoElement>(null)
  const groups = useMemo(() => {
    const map = new Map<string, Post[]>()
    for (const p of posts)
      if (p.stage && playable(p)) {
        const arr = map.get(p.stage) || []
        arr.push(p)
        map.set(p.stage, arr)
      }
    const score = (p: Post) => (p.angle === 'stage' ? 0 : p.angle === 'group' ? 1 : 2)
    return Array.from(map.values())
      .map((l) => l.sort((p, r) => score(p) - score(r)))
      .sort((l, r) => (r[0].day || '').localeCompare(l[0].day || ''))
  }, [posts])
  const name = (p: Post) => [p.day, p.program, p.song].join(' ')
  const list = groups.filter((l) => name(l[0]).toLowerCase().includes(q.trim().toLowerCase()))
  const current = list.find((l) => l[0].stage === key) || list[0] || []
  const p = current.find((x) => x.id === id)
  useDwell(p?.id || '')
  const offset = (x: Post) => (cal[x.id] ?? x.offset_ms ?? 0) / 1000
  function reset() {
    change('')
    pair('')
    clock.current = 0
    time(0)
  }
  function switchTo(x: Post) {
    if (p === x) return
    const next = p ? Math.max(0, (el.current?.currentTime ?? clock.current) - offset(p) + offset(x)) : 0
    pair('')
    time(next)
    clock.current = next
    change(x.id)
  }
  const other = current.find((x) => x.id === second && clip(x).backed)
  const label = (x: Post) =>
    x.angle === 'stage' ? '본무대' : x.angle === 'group' ? '단체캠' : names(x) || x.title
  return (
    <>
      <div className="vFilters">
        <label>
          무대 검색
          <input
            type="search"
            value={q}
            placeholder="날짜, 방송, 곡명"
            onChange={(e) => {
              reset()
              search(e.target.value)
            }}
          />
        </label>
        <label>
          같은 무대 {list.length}개
          <select
            value={current[0]?.stage || ''}
            onChange={(e) => {
              reset()
              set(e.target.value)
            }}
          >
            {list.map((l) => (
              <option key={l[0].stage} value={l[0].stage}>
                {name(l[0])} ({l.length})
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>
        날짜, 방송, 곡, 무대 버전이 같은 영상만 연결해요 YouTube는 플레이어가 알려 준 시각에 맞춰 초 단위로
        전환해요
      </p>
      {current.length ? (
        <div className="vSplit">
          <section>
            {p ? (
              <>
                <div className="vFrame">
                  <Frame key={p.id} post={p} part={clip(p)} el={el} clock={clock} at={at} />
                </div>
                <Marks p={p} a={a} />
                <div className="vFilters">
                  <label>
                    시작점 보정 (ms)
                    <input
                      type="number"
                      step="10"
                      value={cal[p.id] ?? p.offset_ms ?? 0}
                      onChange={(e) => {
                        const next = { ...cal, [p.id]: Number(e.target.value) }
                        setCal(next)
                        write('offset15', next)
                      }}
                    />
                  </label>
                  {clip(p).backed && (
                    <label>
                      두 번째 시점
                      <select value={second} onChange={(e) => pair(e.target.value)}>
                        <option value="">끄기</option>
                        {current
                          .filter((x) => x !== p && clip(x).backed)
                          .map((x) => (
                            <option key={x.id} value={x.id}>
                              {label(x)}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                </div>
                {other && (
                  <>
                    <SyncAngle
                      source={el}
                      target={other}
                      delta={offset(other) - offset(p)}
                      fps={other.fps || 30}
                    />
                    <p>
                      원본 프레임 시각을 비교해 어긋남을 보정해요 정렬 기준이 다르면 시작점을 조절해 주세요
                    </p>
                  </>
                )}
              </>
            ) : (
              <button className="vPoster" onClick={() => switchTo(current[0])}>
                <Cover src={image(clip(current[0]))} />
                <h3>▶ {name(current[0])}</h3>
              </button>
            )}
          </section>
          <aside className="vQueue">
            <strong>시점 바꾸기 {current.length}</strong>
            {current.map((x) => (
              <button key={x.id} onClick={() => switchTo(x)} aria-pressed={p === x}>
                <Cover src={image(clip(x))} />
                <span>
                  {label(x)}
                  <small>{wording(x.title)}</small>
                </span>
              </button>
            ))}
          </aside>
        </div>
      ) : (
        <p>일치하는 무대가 없어요</p>
      )}
    </>
  )
}
