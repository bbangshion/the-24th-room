import { useEffect, useRef, useState, type RefObject, type CSSProperties } from 'react'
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
export function Controls() {
  const { stick: s } = useHaus()
  return (
    <>
      <div className="hsRow">
        <button aria-pressed={s.held} onClick={() => configure({ held: !s.held })}>
          {s.held ? '내려놓기' : '들고 흔들기'}
        </button>
        <button aria-pressed={s.concert} onClick={() => configure({ held: true, concert: !s.concert })}>
          콘서트 모드
        </button>
      </div>
      <label>
        <input
          type="checkbox"
          checked={s.autoColorEnabled}
          onChange={(e) => configure({ autoColorEnabled: e.target.checked })}
        />{' '}
        포토월 근처에서 대표 멤버 색상 사용
      </label>
      <div className="hsRow">
        {members.map((m) => (
          <button
            key={m.id}
            aria-pressed={m.id === s.colorMemberId}
            style={{ borderColor: m.color }}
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
      <i />
      <span>24</span>
    </div>
  )
}
