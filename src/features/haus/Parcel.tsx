import { useState, useRef, useEffect, type PointerEvent, type CSSProperties } from 'react'
import { useFeed, media } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import { useWav } from '../../app/wavState'
import { finish, odds } from './rewards'
import { hang, update, useHaus, userId } from './store'
import './pack.css'

export function fanMember(id: string) {
  return members.find((m) => id.startsWith('haus-' + m.id + '-'))
}
const labels = { pack: '가상 카드 팩', badge: '탐험 배지', skin: 'Aurora 스킨', furniture: '오크 가구' }
export function Parcel({ drawer = false }: { drawer?: boolean }) {
  const d = useHaus(),
    wav = useWav(),
    { objekts } = useFeed('archive').value
  const [id, pick] = useState(''),
    [step, stepTo] = useState(0),
    [amount, drag] = useState(0),
    [saving, fly] = useState(false)
  const audio = useRef<AudioContext | null>(null),
    timer = useRef(0),
    start = useRef({ x: 0, y: 0, at: 0, step: -1 }),
    last = useRef(0)
  const reward = d.deliveries.find((x) => x.rewardId === id && x.status === 'pending'),
    owned = wav.owned[id] ? objekts.find((x) => x.id === id) : undefined
  const member = fanMember(reward?.selection?.objektId || '')
  const rarity = reward?.selection?.rarity ?? owned?.klass ?? ''
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      void audio.current?.close()
    },
    [],
  )
  function noise(strong = false) {
    try {
      const ctx = audio.current ?? (audio.current = new AudioContext())
      void ctx.resume()
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * (strong ? 0.28 : 0.1)), ctx.sampleRate)
      const a = buffer.getChannelData(0)
      for (let i = 0; i < a.length; i++)
        a[i] =
          (Math.random() * 2 - 1) * (1 - i / a.length) * (0.06 + (strong ? 0.11 : 0)) * Math.abs(Math.sin(i / 432))
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.connect(ctx.destination)
      src.start()
    } catch {
      /* Audio is optional */
    }
  }
  function advance() {
    if (step === 1) {
      noise(true)
      try {
        navigator.vibrate?.([16, 22, 26])
      } catch {
        /* optional */
      }
    }
    drag(0)
    stepTo((n) => n + 1)
  }
  function move(ev: PointerEvent<HTMLButtonElement>) {
    const el = ev.currentTarget,
      rect = el.getBoundingClientRect(),
      s = start.current
    if (step >= 4) {
      el.style.setProperty('--hx', (100 * (ev.clientX - rect.left)) / rect.width + '%')
      el.style.setProperty('--hy', (100 * (ev.clientY - rect.top)) / rect.height + '%')
      return
    }
    if (!el.hasPointerCapture(ev.pointerId) || step === 3) return
    if (step === 0) {
      if (performance.now() - last.current > 145) {
        last.current = performance.now()
        noise()
        el.style.setProperty('--shake', (ev.clientX % 12) - 6 + 'deg')
      }
      return
    }
    const ratio =
      step === 1 ? Math.abs(ev.clientX - s.x) / (rect.width * 0.68) : (s.y - ev.clientY) / (rect.height * 0.52)
    const next = Math.max(0, Math.min(1, ratio))
    drag(next)
    if (next >= 1) {
      el.releasePointerCapture(ev.pointerId)
      advance()
    }
  }
  function store(frame: boolean) {
    if (saving) return
    fly(true)
    timer.current = window.setTimeout(
      () => {
        if (reward) finish(id, frame)
        else if (owned) {
          update((s) =>
            s.unboxed.some((u) => u.packId === 'owned:' + id)
              ? {}
              : {
                  unboxed: [
                    {
                      userId,
                      packId: 'owned:' + id,
                      objektId: id,
                      rarity,
                      openedAt: new Date().toISOString(),
                      isRandomReward: false,
                    },
                    ...s.unboxed,
                  ],
                },
          )
          if (frame) hang(id, 0)
        }
        pick('')
        fly(false)
        stepTo(0)
      },
      reduced ? 0 : 620,
    )
  }
  if (drawer)
    return (
      <>
        <h2>HAUS 바인더 · {d.unboxed.length}</h2>
        {d.unboxed.map((x) => (
          <div className="hsRow" key={x.packId}>
            <small>
              {x.openedAt.slice(0, 10)}　{x.isRandomReward ? '가상 카드' : '소장 연출'}　{x.objektId}
            </small>
            <button onClick={() => hang(x.objektId, 0)}>대표 액자에 걸기</button>
          </div>
        ))}
        {d.deliveries
          .filter((x) => x.status === 'opened' && x.rewardType !== 'pack')
          .map((x) => (
            <p key={x.rewardId}>
              {labels[x.rewardType]} · {x.createdAt.slice(0, 10)}
            </p>
          ))}
        {!d.unboxed.length && <p>개봉한 카드가 없어요.</p>}
      </>
    )
  if (!reward && !owned)
    return (
      <>
        <h2>도착한 택배</h2>
        <small>{odds}</small>
        <div className="hsRow">
          {d.deliveries
            .filter((x) => x.status === 'pending')
            .map((x) => (
              <button
                className="hot"
                key={x.rewardId}
                onClick={() => {
                  pick(x.rewardId)
                  stepTo(0)
                  noise()
                }}
              >
                ▣ {x.rewardId.startsWith('practice-') ? '연습 · ' : ''}
                {labels[x.rewardType]} 열기
              </button>
            ))}
        </div>
        {!d.deliveries.some((x) => x.status === 'pending') && <p>모든 택배를 열었어요. 비밀 서랍을 확인하세요.</p>}
        <h2>내 소장 Objekt · 다시 연출</h2>
        <small>추가 지급이나 소장 수량 변경이 없어요.</small>
        <div className="hsRow">
          {objekts
            .filter((x) => wav.owned[x.id])
            .slice(0, 80)
            .map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  pick(x.id)
                  stepTo(0)
                }}
              >
                {x.title}
              </button>
            ))}
        </div>
      </>
    )
  if (reward && reward.rewardType !== 'pack')
    return (
      <div className="hsBox">
        <h2>{labels[reward.rewardType]}</h2>
        <button
          onClick={() => {
            finish(id)
            pick('')
          }}
        >
          받아서 보관하기
        </button>
      </div>
    )
  return (
    <div
      className="hsReveal"
      data-rare={['Nova', 'Premier', 'Special', 'Double'].includes(rarity) && step >= 3}
      data-saving={saving}
    >
      <small>{owned ? '내 소장 카드 · 연출 전용' : odds}</small>
      <h2>
        {
          [
            '팩을 흔들어 보세요',
            '절취선을 옆으로 뜯기',
            '카드를 위로 끌어올리기',
            rarity + ' · 탭해서 뒤집기',
            '획득 · ' + new Date().toLocaleDateString('ko-KR'),
          ][step]
        }
      </h2>
      <button
        className="hsPack"
        data-step={step}
        style={{ '--pull': amount, '--tint': member?.color || '#ad8ae8' } as CSSProperties}
        onPointerDown={(ev) => {
          ev.currentTarget.setPointerCapture(ev.pointerId)
          start.current = { x: ev.clientX, y: ev.clientY, at: performance.now(), step }
          if (!step) noise()
        }}
        onPointerMove={move}
        onPointerCancel={() => drag(0)}
        onClick={() => {
          if (step === 3 && start.current.step === 3 && amount === 0 && performance.now() - start.current.at < 380)
            advance()
        }}
      >
        {step <= 1 ? (
          <>
            <span>
              HAUS
              <br />
              EDITION
            </span>
            <i />
          </>
        ) : (
          <span className="hsFace">
            {step < 4 ? (
              <>
                {step === 3 ? rarity : '24'}
                <br />✧
              </>
            ) : (
              <>
                <img alt={owned?.title || member?.ko} src={media(owned?.image ?? member?.portrait.image)} />
                <b>
                  {owned?.serial || member?.ko} · {rarity}
                </b>
              </>
            )}
          </span>
        )}
      </button>
      {step === 2 && (
        <div
          className="hsWrap"
          style={{
            height:
              'min(' + (42 - 41 * amount) + 'vw,' + (27 - 26 * amount) + 'dvh,' + (242 - 240 * amount) + 'px)',
            overflow: 'hidden',
            padding: 0,
          }}
        >
          24　 /　 HAUS
        </div>
      )}
      <div className="hsRow">
        {step < 4 ? (
          <button className="hot" onClick={advance}>
            {['절취선 열기', '버튼으로 뜯기', '버튼으로 꺼내기', '뒤집기'][step]}
          </button>
        ) : (
          <>
            <button disabled={saving} onClick={() => store(false)}>
              바인더에 보관
            </button>
            <button disabled={saving} onClick={() => store(true)}>
              대표 액자에 걸기
            </button>
          </>
        )}
        {step < 3 && <button onClick={() => stepTo(3)}>연출 건너뛰기</button>}
      </div>
    </div>
  )
}
