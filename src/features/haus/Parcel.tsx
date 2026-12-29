import { sound } from './foley'
import { useState, useRef, useEffect, type PointerEvent, type CSSProperties } from 'react'
import { useFeed, media, asset } from '../../data/DataSyncService'
import { members } from '../../data/catalog'
import { useWav } from '../../app/wavState'
import { finish, odds } from './rewards'
import { hang, update, useHaus, userId } from './store'
import { printUrl } from './collection'
import './pack.css'

// The user-supplied Binary01 foil is the reference. The other colourways are fan designs.
const editions: Record<string, [string, string, string]> = {
  Atom01: ['#b6e3c6', '#d8eebe', '#4a326b'],
  Binary01: ['#ddd6ce', '#12a1ee', '#ffe348'],
  Cream01: ['#f6e3c4', '#f3b0a0', '#f6e3c4'],
  Divine01: ['#cab7d9', '#dfc4ff', '#ffedb0'],
  Ever01: ['#acc9b5', '#84e7c4', '#fdf5da'],
  Atom02: ['#9facc9', '#a0ceef', '#e2f782'],
  Binary02: ['#889eac', '#faba6d', '#cef2f5'],
  Cream02: ['#e5bcbc', '#fff2dc', '#f9ac97'],
  Divine02: ['#bd8a87', '#f9cd94', '#f4d6b2'],
}
function Foil({ season, tab = false }: { season: string; tab?: boolean }) {
  const [tone, stamp, letter] = editions[season] ?? ['#ddd6ce', '#efe2ce', '#fdf1ae']
  const serial = season[0] + season.slice(-2)
  const native = season === 'Binary01'
  return (
    <span
      aria-hidden
      className={tab ? 'hsFoil hsTorn' : 'hsFoil'}
      data-season={season}
      data-source={native}
      data-series={season.slice(-2)}
      style={
        {
          '--foil': 'url("' + asset('media/haus/binary01.webp') + '")',
          '--wash': tone,
          '--stamp': stamp,
          '--letter': letter,
        } as CSSProperties
      }
    >
      {!native && (
        <>
          <i className="hsClean" />
          <i className="hsMetal" />
          <span className="hsDisc">
            {serial}
            <small>tripleS</small>
          </span>
          <b className="hsSticker">FIRST</b>
        </>
      )}
    </span>
  )
}
function SeasonSelect({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  return (
    <select value={value} aria-label="팩 시즌" onChange={(e) => onChange(e.target.value)}>
      {Object.keys(editions).map((k) => (
        <option key={k}>{k}</option>
      ))}
    </select>
  )
}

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
    [saving, fly] = useState(false),
    [preview, demo] = useState(false),
    [loaded, setLoaded] = useState(''),
    [season, edition] = useState('Binary01'),
    [subject, choose] = useState(wav.favorites[0] ?? members[0].id),
    [count, more] = useState(80)
  const timer = useRef(0),
    start = useRef({ x: 0, y: 0, at: 0, step: -1 }),
    last = useRef(0)
  const reward = d.deliveries.find((x) => x.rewardId === id && (saving || x.status === 'pending')),
    owned = wav.owned[id] ? objekts.find((x) => x.id === id) : undefined
  const member = preview
    ? members.find((m) => m.id === subject)
    : fanMember(reward?.selection?.objektId || '')
  const series = owned?.season || season
  const chosen = preview
    ? objekts.find(
        (o) => o.season === series && o.members.length === 1 && o.members[0] === subject && o.image,
      )
    : owned
  const cover = member ? printUrl(member.id) : media(owned?.image)
  const print = media(chosen?.original) || media(chosen?.high) || media(chosen?.image)
  const rarity = reward?.selection?.rarity ?? chosen?.klass ?? 'HAUS'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(
    () => () => {
      clearTimeout(timer.current)
    },
    [],
  )
  function noise(strong = false) {
    sound(strong ? 'tear' : 'rustle')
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
    if (step === 2) sound('rustle')
    if (step === 3) sound('switch')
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
      step === 1
        ? Math.abs(ev.clientX - s.x) / (rect.width * 0.68)
        : (s.y - ev.clientY) / (rect.height * 0.52)
    const next = Math.max(0, Math.min(1, ratio))
    drag(next)
    if (next >= 1) {
      el.releasePointerCapture(ev.pointerId)
      advance()
    }
  }
  function store(frame: boolean) {
    if (saving) return
    sound('frame')
    fly(true)
    // Commit before the optional flight animation. Closing the sheet may cancel the timer.
    if (reward) finish(id, frame, series)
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
                  season: series,
                  isRandomReward: false,
                },
                ...s.unboxed,
              ],
            },
      )
      if (frame) hang(id, 0)
    }
    timer.current = window.setTimeout(
      () => {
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
              {x.openedAt.slice(0, 10)}　{x.isRandomReward ? '가상 카드' : '소장 연출'}　{x.season || ''}　
              {x.objektId}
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
  if (!preview && !reward && !owned)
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
                  sound('box')
                }}
              >
                {x.rewardId.startsWith('practice-') ? '연습 · ' : ''}
                {labels[x.rewardType]} 열기
              </button>
            ))}
        </div>
        {!d.deliveries.some((x) => x.status === 'pending') && (
          <p>모든 택배를 열었어요. 비밀 서랍을 확인하세요.</p>
        )}
        <section className="hsSample">
          <button
            className="hsMini"
            aria-label="시즌 팩 미리 열기"
            onClick={() => {
              demo(true)
              stepTo(0)
              drag(0)
              sound('box')
            }}
          >
            <Foil season={series} />
          </button>
          <div>
            <h2>시즌 팩 체험</h2>
            <small>전시 연출 전용 · 지급과 저장 없음</small>
            <div className="hsRow">
              <SeasonSelect value={season} onChange={edition} />
              <select
                aria-label="체험 멤버"
                value={subject}
                onChange={(e) => choose(e.target.value as typeof subject)}
              >
                {members.map((m) => (
                  <option value={m.id} key={m.id}>
                    {m.id} {m.ko}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => {
                demo(true)
                stepTo(0)
                drag(0)
                sound('box')
              }}
            >
              {season} 팩 체험
            </button>
          </div>
        </section>
        <small>Binary01은 실물 사진을 사용했어요. 다른 시즌은 HAUS에서 재해석한 포장입니다.</small>
        <h2>내 소장 Objekt · 다시 연출</h2>
        <small>추가 지급이나 소장 수량 변경이 없어요.</small>
        <div className="hsRow">
          {objekts
            .filter((x) => wav.owned[x.id])
            .slice(0, count)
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
          {objekts.filter((x) => wav.owned[x.id]).length > count && (
            <button onClick={() => more(count + 80)}>소장 카드 더 보기</button>
          )}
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
      <small>
        {preview ? '시즌 팩 체험 · 실제 Objekt 지급 및 저장 없음' : owned ? '내 소장 카드 · 연출 전용' : odds}
      </small>
      <div className="hsEd">
        {!step && !owned ? <SeasonSelect value={series} onChange={edition} /> : series}　/　
        {series === 'Binary01' ? 'FIRST' : 'HAUS EDITION'}
      </div>
      <h2>
        {
          [
            '팩을 흔들어 보세요',
            '절취선을 옆으로 뜯기',
            '카드를 위로 끌어올리기',
            rarity + ' · 탭해서 뒤집기',
            preview
              ? '미리보기 · ' + member?.ko
              : owned
                ? '내 소장 카드'
                : '획득 · ' + new Date().toLocaleDateString('ko-KR'),
          ][step]
        }
      </h2>
      <button
        className="hsPack"
        aria-label={['팩 흔들기', '절취선', '카드 꺼내기', '카드 앞면 보기', '카드 빛 반사'][step]}
        data-step={step}
        style={{ '--pull': amount, '--tint': member?.color || '#cda574' } as CSSProperties}
        onPointerDown={(ev) => {
          ev.currentTarget.setPointerCapture(ev.pointerId)
          start.current = { x: ev.clientX, y: ev.clientY, at: performance.now(), step }
          if (!step) noise()
        }}
        onPointerMove={move}
        onPointerCancel={() => drag(0)}
        onClick={(ev) => {
          if (ev.detail === 0 && step < 4) {
            advance()
            return
          }
          if (
            step === 3 &&
            start.current.step === 3 &&
            amount === 0 &&
            performance.now() - start.current.at < 380
          )
            advance()
        }}
      >
        {step >= 2 && (
          <span className="hsFace">
            {step < 4 ? (
              <>
                <img className="hsCardSign" alt="" src={asset('media/haus/mark.webp')} />
                <b>
                  {series}　/　{rarity}
                </b>
              </>
            ) : (
              <>
                <img className="hsCardPrint" alt={owned?.title || member?.ko} src={cover} />
                {print && print !== cover && (
                  <img
                    className="hsCardPrint"
                    alt=""
                    src={print}
                    referrerPolicy="no-referrer"
                    style={{ opacity: loaded === print ? 1 : 0 }}
                    onLoad={() => setLoaded(print)}
                    onError={() => setLoaded('')}
                  />
                )}
              </>
            )}
          </span>
        )}
        {step <= 2 && <Foil season={series} />}
        {step === 1 && (
          <>
            <Foil season={series} tab />
            <span className="hsPerforation" />
          </>
        )}
      </button>
      {step === 4 && (
        <p className="hsSerial">
          {preview
            ? loaded && print === loaded
              ? chosen?.title
              : member?.ko + ' · 전시 사진'
            : owned?.title || member?.ko}
          　·　{preview && (!print || loaded !== print) ? '체험' : rarity}
        </p>
      )}
      <div className="hsRow">
        {step < 4 ? (
          <button className="hot" onClick={advance}>
            {['절취선 열기', '버튼으로 뜯기', '버튼으로 꺼내기', '뒤집기'][step]}
          </button>
        ) : preview ? (
          <button
            className="hot"
            onClick={() => {
              stepTo(0)
              drag(0)
            }}
          >
            다시 뜯기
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
        {preview && (
          <button
            onClick={() => {
              demo(false)
              drag(0)
              stepTo(0)
            }}
          >
            체험 종료
          </button>
        )}
      </div>
    </div>
  )
}
