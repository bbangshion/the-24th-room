import {Linked185,useStock185} from '../objekt/linked185'
import { wording } from '../../i18n/wording.js'
import { useState, useRef, useMemo, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, RotateCw, Ticket } from 'lucide-react'
import { members, memberIndex } from '../../data/catalog'
import { media, useFeed } from '../../data/DataSyncService'
import { useWav } from '../../app/wavState'
import type { MemberId } from '../../data/model'
import { artist, recordCover, records, selectedPrint, printUrl } from './collection'
import { Controls } from './Stick'
import { SignedPair } from './SignedPair'
import { fanMember } from './Parcel'
import { seats } from './arenaSeats'
import { slips, findSpot, suggest, momentId, clock, type Moment } from './moments'
import { sleeves, admission, programs } from './goodsIndex'
import { useHaus, commit, hang } from './store'
import { sound } from './foley'
import type { Tune } from './Room'
import { L } from '../os/common'
import './goods.css'

type Open = (key: string, m?: Moment) => void
type Play = (v: Tune) => void
const options = ['앨범', '바인더', '폴라', '응원봉', '슬로건', '티켓']
const order = [...records].reverse()
const num = (n: number) => String(n).padStart(2, '0')

function Album({ open, play }: { open: Open; play: Play }) {
  const [id, select] = useState(order.find((r) => r.id === 'assemble24')?.id ?? order[0].id)
  const [angle, turn] = useState(-12),
    [spread, unfold] = useState(false)
  const drag = useRef<{ key: number; start: number; yaw: number } | undefined>(undefined)
  const record = order.find((r) => r.id === id) ?? order[0]
  const title = record.title
  const toggle = () => {
    turn(-12)
    unfold(!spread)
    sound('rustle')
  }
  return (
    <>
      <select
        aria-label="꺼낼 음반"
        value={id}
        onChange={(e) => {
          select(e.target.value)
          turn(-12)
          unfold(false)
          sound('rustle')
        }}
      >
        {order.map((r) => (
          <option key={r.id} value={r.id}>
            {wording(r.title)} {artist(r)}
          </option>
        ))}
      </select>
      <div
        key={id}
        className="hgAlbum"
        data-open={spread}
        aria-label="음반 케이스"
        onPointerDown={(e) => {
          if (spread || drag.current || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { key: e.pointerId, start: e.clientX, yaw: angle }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (d?.key === e.pointerId) turn(d.yaw + (e.clientX - d.start) * 1.35)
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.key === e.pointerId) drag.current = undefined
        }}
      >
        <div
          className="hgCase"
          style={{ transform: 'rotateX(8deg) rotateY(' + (spread ? -6 : angle) + 'deg)' }}
        >
          <div className="hgReverse">
            <small>{artist(record)}</small>
            <strong>{title}</strong>
            <span>
              {record.date}　/　{num(record.tracks.length)} TRACKS
            </span>
            <i />
          </div>
          <div className="hgSpine">{title}</div>
          <div className="hgEdge" />
          <div className="hgDisc">
            <span>{title}</span>
          </div>
          <div className="hgJacket">
            <img src={recordCover(id)} draggable={false} alt={title + ' 표지'} />
            <div className="hgNotes">
              <small>tripleS</small>
              <b>{title}</b>
              <span>
                {artist(record)}
                <br />
                {record.date}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="hgCaption">
        <b>{title}</b>
        <small>
          {artist(record)} {record.date}
        </small>
      </div>
      <div className="hgActions">
        {!spread && (
          <button onClick={() => turn(angle + 180)}>
            <RotateCw size={16} />
            뒤집기
          </button>
        )}
        <button className="hot" onClick={toggle}>
          {spread ? '앨범 닫기' : '앨범 펼치기'}
        </button>
        <button onClick={() => open('album-' + id)}>발매 정보</button>
      </div>
      <p className="hgHelp">
        {spread
          ? L('수록곡을 고르고 노래를 듣거나 TV에서 영상을 볼 수 있어요','Choose a track to listen or watch a video on TV','収録曲を選んで聴くか、テレビで映像を見られます')
          : '표지를 옆으로 밀면 안쪽에 수록곡이 보여요'}
      </p>
      {spread && (
        <ol className="hgTracks">
          {record.tracks.map((t, i) => (
            <li key={i}>
              <small>{num(i + 1)}</small>
              <span>{wording(t.title)}</span>
              <div className="dual18">
              <button onClick={()=>open('listen18/'+record.id+'/'+i)} aria-label={t.title+' '+L('노래만 듣기','Audio only','曲を聴く')}>{L('노래만 듣기','Audio only','曲を聴く')}</button>
              {t.video && (
                <button aria-label={t.title + ' TV 보기'} onClick={() => play({ ch: 1, video: t.video })}>
                  {L('영상 보기','Watch video','映像を見る')}
                </button>
              )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

function Binder() {
  const d = useHaus(),
    wav = useStock185(true)
  const { objekts } = useFeed('archive').value
  const [page, setPage] = useState(0),
    [chosen, pick] = useState(-1),
    [reverse, flip] = useState(false)
  const [failed, mark] = useState<Set<string>>(() => new Set())
  const [filter, change] = useState('')
  const [msg, say] = useState('')
  const start = useRef<{ key: number; x: number; y: number } | undefined>(undefined)
  const ignore = useRef(false)
  const index = useMemo(() => new Map(objekts.map((o) => [o.id, o])), [objekts])
  const collected = useMemo(() => sleeves(d.unboxed, wav.owned), [d.unboxed, wav.owned])
  const sample = collected.length === 0
  const prints = useMemo(() => new Map(members.map((m) => [selectedPrint(m.id).id, m])), [])
  const ids = useMemo(() => {
    const list = sample ? [...prints.keys()] : collected
    return !filter
      ? list
      : list.filter(
          (id) =>
            index.get(id)?.members.some((m) => m === filter) ||
            fanMember(id)?.id === filter ||
            prints.get(id)?.id === filter,
        )
  }, [sample, collected, prints, filter, index])
  const total = Math.max(1, Math.ceil(ids.length / 4)),
    current = Math.min(page, total - 1)
  function go(p: number) {
    if (p < 0 || p >= total) return
    setPage(p)
    pick(-1)
    flip(false)
    say('')
    sound('rustle')
  }
  function card(n: number, big = false) {
    const id = ids[n],
      o = index.get(id),
      fan = fanMember(id),
      m = fan ?? prints.get(id)
    const title = fan
      ? fan.ko + ' ' + id.split('-')[2]
      : (o?.title ?? (m ? selectedPrint(m.id).credit : id))
    const back = media(o?.back),
      face = m ? printUrl(m.id) : media(o?.image)
    const src =
      big && reverse
        ? back
        : big
          ? [media(o?.high), media(o?.original), face, media(o?.image)].find((u) => u && !failed.has(u))
          : face
    return (
      <button
        key={id + n}
        aria-label={big ? '카드 뒤집기' : title + ' 크게 보기'}
        className="hgCard"
        data-reverse={big && reverse}
        onClick={(e) => {
          if (e.detail && ignore.current) {
            ignore.current = false
            return
          }
          if (big) flip(!reverse)
          else {
            pick(n)
            flip(false)
            say('')
          }
          sound('rustle')
        }}
      >
        <span
          key={big && reverse ? 'back' : 'front'}
          style={{ '--color': o?.colour || m?.color || '#cab593' } as CSSProperties}
        >
          {src && !failed.has(src) ? (
            <img
              src={src}
              loading="lazy"
              referrerPolicy="no-referrer"
              draggable={false}
              alt={big && reverse ? '뒷면' : title}
              onError={() => mark((v) => new Set(v).add(src))}
            />
          ) : (
            <>
              <small>{big && reverse ? '정보 면' : '이미지 미제공'}</small>
              <strong>{title}</strong>
              <small>{fan ? 'HAUS 가상 카드' : (o?.klass ?? 'Objekt')}</small>
            </>
          )}
        </span>
      </button>
    )
  }
  const focused = chosen >= 0 && ids[chosen]
  const obj = focused ? index.get(focused) : undefined
  if (focused)
    return (
      <div className="hgFocus">
        <button
          onClick={() => {
            pick(-1)
            say('')
          }}
        >
          <ChevronLeft size={16} />
          목록으로
        </button>
        {card(chosen, true)}
        <div className="hgCaption">
          <b>{obj?.title ?? (fanMember(focused)?.ko || prints.get(focused)?.ko || focused)}</b>
          <small>
            {sample ? '도감 미리보기' : fanMember(focused) ? 'HAUS 가상 카드' : '내 컬렉션'} 
            {reverse ? (obj?.back && !failed.has(obj.back) ? '뒷면' : '정보 면') : '앞면'}
          </small>
        </div>
        <div className="hgActions">
          <button onClick={() => flip(!reverse)}>{reverse ? '앞면 보기' : '뒤집기'}</button>
          {!sample && (
            <button
              onClick={() => {
                hang(focused, 0)
                say('대표 액자에 걸었어요')
              }}
            >
              대표 액자에 걸기
            </button>
          )}
        </div>
        <p role="status" className="hgHelp">
          {d.error ? '저장 공간을 확인하세요' : msg}
        </p>
      </div>
    )
  return (
    <>
      <div className="hgActions">
        <strong>
          {sample ? '도감 미리보기' : '내 컬렉션'} {ids.length}
        </strong>
        <select
          aria-label="멤버 필터"
          value={filter}
          onChange={(e) => {
            change(e.target.value)
            go(0)
          }}
        >
          <option value="">전체 멤버</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.ko}
            </option>
          ))}
        </select>
      </div>
      {!!ids.length && (
        <div
          className="hgPages"
          onPointerDown={(e) => {
            ignore.current = false
            start.current = { key: e.pointerId, x: e.clientX, y: e.clientY }
          }}
          onPointerCancel={() => {
            start.current = undefined
          }}
          onPointerUp={(e) => {
            const p = start.current
            start.current = undefined
            if (!p || e.pointerId !== p.key) return
            const dx = e.clientX - p.x
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(e.clientY - p.y)) {
              ignore.current = true
              go(current + (dx < 0 ? 1 : -1))
            }
          }}
        >
          <div key={current}>
            {Array.from({ length: 4 }, (_, i) => {
              const n = current * 4 + i
              return ids[n] ? card(n) : <div className="hgEmpty" key={n} />
            })}
          </div>
        </div>
      )}
      <div className="hgActions">
        <button aria-label="이전 장" disabled={!current} onClick={() => go(current - 1)}>
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite">
          {num(current + 1)}　/　{num(total)}
        </span>
        <button aria-label="다음 장" disabled={current >= total - 1} onClick={() => go(current + 1)}>
          <ChevronRight size={20} />
        </button>
      </div>
      <Linked185 union/>
      <p className="hgHelp">
        {!ids.length
          ? '이 멤버의 카드가 없어요'
          : sample
            ? '첫 카드를 모으기 전까지는 멤버별 도감 사진을 보여드려요'
            : '소장한 Objekt와 HAUS에서 개봉한 카드예요'}{' '}
        카드를 누르면 크게 볼 수 있어요
      </p>
    </>
  )
}

function Slogan() {
  const { slogan } = useHaus(),
    { favorites } = useWav()
  const [who, choose] = useState(slogan ?? favorites[0] ?? members[0].id),
    [wide, reveal] = useState(!!slogan),
    [msg, note] = useState('')
  const m = memberIndex.get(who) ?? members[0]
  function put(id?: MemberId) {
    const ok = commit(() => ({ slogan: id }))
    note(
      ok ? (id ? m.ko + ' 슬로건을 전시대 위에 걸었어요' : '슬로건을 내렸어요') : '저장 공간을 확인하세요',
    )
    if (ok) sound('frame')
  }
  return (
    <>
      <select
        aria-label="슬로건 멤버"
        value={m.id}
        onChange={(e) => {
          choose(e.target.value as MemberId)
          note('')
        }}
      >
        {members.map((m) => (
          <option value={m.id} key={m.id}>
            {m.id} {m.ko}
          </option>
        ))}
      </select>
      <div className="hgFabric" data-wide={wide} style={{ '--color': m.color } as CSSProperties}>
        <div>
          <span>{m.id}</span>
          <strong>{m.ko}</strong>
          <span>언제나 네 곁에</span>
        </div>
      </div>
      <div className="hgActions">
        <button
          onClick={() => {
            reveal(!wide)
            sound('rustle')
          }}
        >
          {wide ? '접기' : '펼치기'}
        </button>
        {wide && (
          <button className="hot" disabled={slogan === m.id} onClick={() => put(m.id)}>
            벽에 걸기
          </button>
        )}
        {slogan && <button onClick={() => put()}>벽에서 내리기</button>}
      </div>
      <p role="status" className="hgHelp">
        {msg ||
          (slogan
            ? memberIndex.get(slogan)?.ko + ' 슬로건 전시 중'
            : '슬로건을 펼쳐 전시대 위에 걸어 보세요')}
      </p>
    </>
  )
}
function TicketDesk({ open }: { open: Open }) {
  const d = useHaus(),
    latest = suggest(d)
  const [show, select] = useState(() =>
    Math.max(
      0,
      programs.findIndex((l) => l.id === (d.arena?.program ?? programs[1].id)),
    ),
  )
  const [seat, move] = useState(() =>
    Math.max(
      0,
      seats.findIndex((s) => s.name === d.arena?.seat),
    ),
  )
  const m = admission(show, seat)
  return (
    <>
      <div className="hgTicket">
        <small>tripleS　/　WORLD TOUR</small>
        <strong>ANDLESS</strong>
        <b>
          SEOUL DAY {programs[show].day}
          {programs[show].extended ? '　/　확장판' : ''}
        </b>
        <div>
          <span>
            장충체육관
            <br />
            {seats[seat].text}
          </span>
          <i />
        </div>
      </div>
      <div className="hgActions">
        <select aria-label="공연 선택" value={show} onChange={(e) => select(+e.target.value)}>
          {programs.map((l, i) => (
            <option value={i} key={i}>
              DAY {l.day} {l.extended ? '확장' : '기본'} {l.ids.length}편
            </option>
          ))}
        </select>
        <select aria-label="좌석 선택" value={seat} onChange={(e) => move(+e.target.value)}>
          {seats.map((s, i) => (
            <option key={i} value={i}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="hgActions">
        <button className="hot" onClick={() => open('arena', m)}>
          <Ticket size={18} />이 좌석에서 오프닝 보기
        </button>
      </div>
      <p className="hgHelp">HAUS 가상 입장권으로 좌석마다 다른 시야를 볼 수 있어요</p>
      {latest && findSpot(latest.m) && (
        <button onClick={() => open('arena', latest.m)}>{latest.label}</button>
      )}
      {slips(d)
        .filter((s) => findSpot(s) && (!latest || momentId(s) !== momentId(latest.m)))
        .map((s, i) => (
          <button key={i} onClick={() => open('arena', s)}>
            {wording(s.seat)} {clock(s.seconds)}　{wording(s.title)}
          </button>
        ))}
      <div className="hgActions">
        <button onClick={() => open('tickets')}>전체 티켓 벽</button>
      </div>
    </>
  )
}
export default function Goods({
  open,
  play,
  tab,
  choose,
}: {
  open: Open
  play: Play
  tab: number
  choose: (n: number) => void
}) {
  const { stick } = useHaus()
  return (
    <div className="hg">
      <div className="hgTabs">
        {options.map((label, i) => (
          <button key={label} aria-pressed={tab === i} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <Album open={open} play={play} />
      ) : tab === 1 ? (
        <Binder />
      ) : tab === 2 ? (
        <SignedPair play={play} />
      ) : tab === 3 ? (
        <div className="hgLight" data-lit={stick.held}>
          <Controls />
        </div>
      ) : tab === 4 ? (
        <Slogan />
      ) : (
        <TicketDesk open={open} />
      )}
    </div>
  )
}
