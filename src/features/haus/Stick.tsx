import { useId, useEffect, useRef, useState, type RefObject, type CSSProperties } from 'react'
import { members } from '../../data/catalog'
import { asset, useFeed } from '../../data/DataSyncService'
import { update, useHaus, type LightstickState } from './store'
import './stick.css'

type Cue = { bpm: number; offset: number; chant: [number, number][] }
const cues: Record<string, Cue> = {} // Only verified cues belong here. Otherwise use channel lighting.
export type SyncEvent = { at: number; duration: number; hex: string }
export function configure(change: Partial<LightstickState>) {
  update((d) => ({ stick: { ...d.stick, ...change } }))
}
// Separate paint servers for the handheld lens and the display on the remote.
function Lens() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const paint = (name: string) => 'url(#' + id + name + ')'
  return (
    <svg aria-hidden viewBox="0 0 136 284" className="hsLens">
      <defs>
        <linearGradient id={id + 'body'}>
          {['#0b0a0b', '#242426', '#494748', '#282729', '#141316', '#111114', '#252528', '#080809'].map(
            (c, i) => (
              <stop key={i} offset={[0, 0.07, 0.18, 0.31, 0.42, 0.75, 0.94, 1][i]} stopColor={c} />
            ),
          )}
        </linearGradient>
        <linearGradient id={id + 'ring'}>
          {['#625f5c', '#faf8ef', '#989998', '#e9e9e6', '#706f70', '#fffefa', '#565453'].map((c, i) => (
            <stop key={i} offset={i / 6} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={id + 'crystal'} x2="1" y2=".65">
          <stop stopColor="#fff" />
          <stop offset=".26" stopColor="currentColor" />
          <stop offset=".51" stopColor="#fff" stopOpacity=".92" />
          <stop offset=".77" stopColor="currentColor" />
          <stop offset="1" stopColor="#f6f4ef" />
        </linearGradient>
      </defs>
      <path
        d="M45 103 Q68 106 91 103 L83 276 Q83 281 68 281 T53 276Z"
        fill={paint('body')}
        stroke="#9b9a94"
        strokeWidth=".65"
      />
      <path d="M53 266q15 3 30 0v4q-15 3-30 0Z" fill={paint('ring')} opacity=".57" />
      <path d="M50 108l7 151" stroke="#ebe9e9" strokeWidth=".55" opacity=".32" />
      <path d="M68 111l3 5-3 6-3-6z" fill="currentColor" />
      <circle cx="68" cy="136" r="6" fill="#0c0b0c" stroke="#454345" />
      <circle cx="68" cy="136" r="4.5" fill={paint('ring')} />
      <path d="M64 154l4-3 4 3-4 3zM64 158l4 3 4-3" fill="none" stroke="#cdcdcc" />
      <g className="hsPrism" strokeLinejoin="bevel" strokeLinecap="round">
        <path fill="currentColor" fillOpacity=".26" d="M4 51 49 6l19 19L87 6l45 45-45 48H49Z" />
        {[-1, 1].map((dir) => (
          <g key={dir} transform={'translate(' + (68 + dir * 15) + ' 52)'}>
            <path
              d="M0 -44 44 0 0 44 -44 0Z"
              fill="currentColor"
              fillOpacity=".17"
              stroke="#777a7a"
              strokeWidth="10"
            />
            <path d="M0 -44 44 0 0 44 -44 0Z" stroke={paint('crystal')} strokeWidth="8" fill="none" />
            <path d="M-1 -47 -47 0 -2 46 M2 -40 40 0 0 40" stroke="#fff" strokeWidth="1.2" fill="none" />
            <path d="M-34 0 0 -34 34 0 0 34Z" stroke="#fff" strokeOpacity=".76" fill="none" />
          </g>
        ))}
        <path
          d="M50 87 85 52 69 36 51 54 69 72 85 56"
          fill="none"
          stroke={paint('crystal')}
          strokeWidth="7"
        />
        <path d="M54 79 48 73 M49 6 87 44 M74 26 49 51" stroke="#fff" strokeWidth="1.6" fill="none" />
      </g>
      <path d="M47 93h42v9H47zM44 101h48v6H44z" fill={paint('ring')} />
      <path d="M44 106h48" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}
export function Controls() {
  const { stick: s } = useHaus()
  const current = members.find((m) => m.id === s.colorMemberId) ?? members[0]
  return (
    <>
      <div className="hsStickCase" data-skin={s.skinId} style={{ '--light': current.color } as CSSProperties}>
        <Lens />
        <div>
          <small>tripleS　 /　 HAUS STICK</small>
          <h2>
            {current.id}　{current.ko}
          </h2>
          <div className="hsRow">
            <button aria-pressed={s.held} onClick={() => configure({ held: !s.held })}>
              {s.held ? '내려놓기' : '들고 흔들기'}
            </button>
            <button aria-pressed={s.concert} onClick={() => configure({ held: true, concert: !s.concert })}>
              콘서트 모드
            </button>
          </div>
        </div>
      </div>
      <label>
        <input
          type="checkbox"
          checked={s.autoColorEnabled}
          onChange={(e) => configure({ autoColorEnabled: e.target.checked })}
        />{' '}
        포토월 근처에서 대표 멤버 색상 사용
      </label>
      <div className="hsSwatches">
        {members.map((m) => (
          <button
            key={m.id}
            aria-pressed={m.id === s.colorMemberId}
            aria-label={m.id}
            title={m.ko}
            onClick={() => configure({ colorMemberId: m.id, held: true })}
          >
            <i style={{ background: m.color, width: 10, height: 10, borderRadius: '50%' }} />
            {m.id}
          </button>
        ))}
      </div>
      <div className="hsRow">
        {s.unlockedSkinIds.map((id) => (
          <button key={id} aria-pressed={s.skinId === id} onClick={() => configure({ skinId: id })}>
            {id}
          </button>
        ))}
      </div>
      <small>
        HAUS STICK · 팬메이드　/　박자 정보가 없으면 채널 패턴을 사용해요. 시각이 정해진 발매 이벤트는 서버
        시각에 맞춰 점등합니다.
      </small>
    </>
  )
}
export function Stick({
  playback,
  ch,
  member,
  onTv,
}: {
  playback: RefObject<{ playing: boolean; time: number; id: string }>
  ch: number
  member?: string
  onTv: boolean
}) {
  const { stick } = useHaus(),
    ref = useRef<HTMLDivElement>(null)
  const feed = useFeed('latest').value
  const [drift, set] = useState<number | null>(null)
  const color = members.find((m) => m.id === (member || stick.colorMemberId))?.color || '#fff0bb'
  useEffect(() => {
    if (!stick.held) return
    const ctrl = new AbortController()
    const start = Date.now()
    fetch(asset('index.html'), { method: 'HEAD', cache: 'no-store', signal: ctrl.signal })
      .then((r) => {
        const server = Date.parse(r.headers.get('date') || '')
        if (r.ok && Number.isFinite(server) && !ctrl.signal.aborted) set(server - (Date.now() + start) / 2)
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [stick.held])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const events: SyncEvent[] = feed.events
      .filter((x) => x.type === 'release' && x.status !== 'cancelled' && x.status !== 'postponed' && x.time)
      .map((x) => ({ at: Date.parse(x.date + 'T' + x.time + '+09:00'), duration: 15000, hex: '#ffd986' }))
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let previousLight = '',
      previousShine = ''
    function glow() {
      if (document.hidden) return
      const { time, id, playing } = playback.current,
        c = cues[id]
      const now = Date.now() + (drift ?? 0)
      const event = drift === null ? undefined : events.find((x) => x.at <= now && now < x.at + x.duration)
      const beat = c ? 60 / c.bpm : [1.8, 0.82, 1.1, 0.95, 1.4][ch]
      const phase = c ? time - c.offset : now / 1000
      const chant = playing && c?.chant.some(([a, b]) => a <= time && time < b)
      const power =
        event || chant ? 1.75 : playing && !reduce ? 1 + 0.3 * Math.sin((phase * 2 * Math.PI) / beat) : 1
      const light = event?.hex ?? (chant ? '#ffffff' : color)
      const shine = power.toFixed(2)
      if (previousShine !== shine) el!.style.setProperty('--shine', (previousShine = shine))
      if (previousLight !== light) el!.style.setProperty('--light', (previousLight = light))
    }
    glow()
    const timer = window.setInterval(glow, reduce || !onTv ? 1000 : 90)
    return () => clearInterval(timer)
  }, [stick.held, feed, playback, ch, color, onTv, drift])
  if (!stick.held) return null
  return (
    <div
      aria-hidden
      className={'hsWand' + (onTv ? ' isTV' : '')}
      data-skin={stick.skinId}
      ref={ref}
      style={{ '--light': color } as CSSProperties}
    >
      <Lens />
    </div>
  )
}
