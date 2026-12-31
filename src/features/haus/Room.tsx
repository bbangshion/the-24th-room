import {saveMark,useMarks} from '../blog/frame187'
import {href} from '../../app/routes'
import {Linked185,useStock185} from '../objekt/linked185'
import {L} from '../os/common'
import { wording } from '../../i18n/wording.js'
import { SignedPair } from './SignedPair'
import { selectedPrint } from './collection'
import { Desk } from './Desk'
import { fanMember } from './Parcel'
import { useRef, useState } from 'react'
import { members, memberIndex, releases } from '../../data/catalog'
import { useWav, toggleFavorite } from '../../app/wavState'
import { media, useFeed } from '../../data/DataSyncService'
import type { MemberId } from '../../data/model'
import { useEntry } from './entryState'
import { hang, update, userId, useHaus, type Frame } from './store'
import { removeUpload, saveUpload, usePictures } from './photos'
import './room.css'
export type Tune = { ch: number; video?: string; member?: string }
type Play = (t: Tune) => void
export function PhotoWall({ play }: { play: Play }) {
  const { favorites } = useWav(),
    { wall } = useHaus(),
    { slots } = wall
  const [idx, select] = useState(0),
    [choice, choose] = useState<MemberId>(),
    [error, setError] = useState('')
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null)
  const active = slots[idx],
    member = choice ?? active?.memberId ?? favorites[0]
  const pics = usePictures(slots)
  const { photos } = useFeed('archive').value
  const profile = useFeed('latest').value.officialPortraits[member]
  const portrait = member ? selectedPrint(member) : undefined
  const sources = [
    portrait,
    profile,
    ...photos
      .filter((p) => p.members.length === 1 && p.members.includes(member) && !p.unavailable && p.image)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .slice(0, 12),
  ].filter((x) => x?.image)
  function save(list: Frame[]) {
    update((d) => ({ wall: { ...d.wall, slots: list, favoriteMemberIds: favorites } }))
  }
  function replace(imageUrl: string) {
    const n = Math.min(idx, slots.length),
      list = slots.slice(),
      old = list[n]
    list[n] = {
      memberId: member,
      imageUrl,
      position:
        old?.position ??
        [
          { x: 24, y: 48 },
          { x: 61, y: 27 },
          { x: 83, y: 48 },
          { x: 59, y: 75 },
        ][n],
      frameStyle: old?.frameStyle ?? (n ? '폴라로이드' : '포스터'),
      isPublic: false,
    }
    save(list)
    if (old?.imageUrl.startsWith('private:')) void removeUpload(old.imageUrl).catch(() => {})
    select(n)
    choose(undefined)
  }
  function patch(i: number, changes: Partial<Frame>) {
    save(slots.map((s, j) => (i === j ? { ...s, ...changes } : s)))
  }
  return (
    <>
      <details open={!favorites.length}>
        <summary>MY WAV 최애 선택 {favorites.length}명</summary>
        <div className="hsRow">
          {members.map((m) => (
            <button
              key={m.id}
              aria-pressed={favorites.includes(m.id)}
              onClick={() => {
                toggleFavorite(m.id)
                choose(undefined)
              }}
            >
              {m.ko}
            </button>
          ))}
        </div>
      </details>
      {!!favorites.length && (
        <>
          <div className="hsWall">
            {!slots.length && <span>내 방에 걸고 싶은 사진을 골라 보세요</span>}
            {slots.map((s, i) => (
              <button
                key={i}
                className="hsFrame"
                data-style={s.frameStyle}
                aria-label={s.memberId + ' 직캠 보기'}
                aria-pressed={i === idx}
                style={{ left: s.position.x + '%', top: s.position.y + '%' }}
                onPointerDown={(ev) => {
                  ev.currentTarget.setPointerCapture(ev.pointerId)
                  drag.current = {
                    x: ev.clientX,
                    y: ev.clientY,
                    left: s.position.x,
                    top: s.position.y,
                    moved: false,
                  }
                  select(i)
                  choose(undefined)
                }}
                onPointerMove={(ev) => {
                  const t = drag.current
                  if (!t || Math.hypot(ev.clientX - t.x, ev.clientY - t.y) < 6) return
                  t.moved = true
                  const el = ev.currentTarget,
                    rect = el.parentElement!.getBoundingClientRect()
                  const clamp = (n: number, d: number) => Math.max(d, Math.min(100 - d, n))
                  el.style.left =
                    clamp(
                      t.left + (100 * (ev.clientX - t.x)) / rect.width,
                      (50 * el.offsetWidth) / rect.width,
                    ) + '%'
                  el.style.top =
                    clamp(
                      t.top + (100 * (ev.clientY - t.y)) / rect.height,
                      (50 * el.offsetHeight) / rect.height,
                    ) + '%'
                }}
                onPointerUp={(ev) => {
                  if (drag.current?.moved)
                    patch(i, {
                      position: {
                        x: parseFloat(ev.currentTarget.style.left),
                        y: parseFloat(ev.currentTarget.style.top),
                      },
                    })
                }}
                onPointerCancel={() => {
                  drag.current = null
                }}
                onClick={(ev) => {
                  if (!ev.detail || !drag.current?.moved) play({ ch: 2, member: s.memberId })
                  drag.current = null
                }}
              >
                {Array.from({ length: s.frameStyle === '인생네컷' ? 4 : 1 }, (_, j) =>
                  pics[i] ? <img alt={s.memberId} key={j} src={pics[i]} draggable={false} /> : null,
                )}
              </button>
            ))}
          </div>
          <small>끌어서 옮기고 사진을 누르면 TV로 직캠을 봐요</small>
          <div className="hsRow">
            {slots.map((s, i) => (
              <button
                key={i}
                aria-pressed={i === idx}
                onClick={() => {
                  select(i)
                  choose(undefined)
                }}
              >
                {i ? '액자 ' + i : '대표'} {s.memberId}
              </button>
            ))}
            {slots.length < 4 && (
              <button
                onClick={() => {
                  select(slots.length)
                  choose(undefined)
                }}
              >
                + 새 액자
              </button>
            )}
          </div>
          {active && (
            <>
              <div className="hsRow">
                {(['포스터', '폴라로이드', '인생네컷'] as const).map((style) => (
                  <button
                    key={style}
                    aria-pressed={active.frameStyle === style}
                    onClick={() => patch(idx, { frameStyle: style })}
                  >
                    {style}
                  </button>
                ))}
                <button
                  onClick={() => {
                    save(slots.filter((_, i) => i !== idx))
                    if (active.imageUrl.startsWith('private:'))
                      void removeUpload(active.imageUrl).catch(() => {})
                    select(0)
                  }}
                >
                  내리기
                </button>
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={active.isPublic}
                  onChange={(e) => patch(idx, { isPublic: e.target.checked })}
                />{' '}
                공유용 캡처에 이 사진 포함
              </label>
            </>
          )}
          <h2>{active ? '사진 교체' : '사진 선택'}</h2>
          <div className="hsRow">
            {favorites.map((id) => (
              <button key={id} aria-pressed={member === id} onClick={() => choose(id)}>
                {memberIndex.get(id)?.ko}
              </button>
            ))}
          </div>
          <div className="hsStrip">
            {sources.map((p, i) => (
              <button key={i} onClick={() => replace((p && 'high' in p && p.high) || p!.image!)}>
                <img loading="lazy" alt={member + ' 사진 ' + (i + 1)} src={media(p?.image)} />
              </button>
            ))}
          </div>
          <label>
            20MB 이하의 내 사진은 이 기기에만 비공개로 저장해요
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                e.target.value = ''
                try {
                  replace(await saveUpload(file))
                  setError('')
                } catch {
                  setError('사진 형식 또는 기기 저장 공간을 확인해 주세요')
                }
              }}
            />
          </label>
          <p role="status">{error}</p>
        </>
      )}
    </>
  )
}
export function RoomPanel({ panel, q, play }: { panel: string; q: URLSearchParams; play: Play }) {
  const [blogFrame]=useMarks('frame')
  const [frameError,setFrameError]=useState<'photo'|'storage'>()
  const d = useHaus(),
    e = useEntry(),
    wav = useStock185(true)
  const { objekts } = useFeed('archive').value
  const [pick, setPick] = useState(q.get('objekt') || Object.keys(wav.owned)[0] || ''),
    [query, search] = useState('')

  const ids = [d.room.featuredObjektId, ...d.room.exhibitSlotIds]
  const m = members.find((x) => x.id === q.get('member')) ?? e.rotation
  const events = useFeed('latest').value.events
  const birthday = members
    .map((x) => {
      const suffix = x.birth.slice(-5)
      return { name: x.ko, date: +e.today.slice(0, 4) + (suffix < e.today.slice(-5) ? 1 : 0) + '-' + suffix }
    })
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  const comeback = [
    ...events.filter((x) => x.type === 'release' && x.status !== 'cancelled' && x.status !== 'postponed'),
    ...releases,
  ]
    .filter((x) => x.date >= e.today)
    .sort((a, b) => a.date.localeCompare(b.date))[0]
  const days = (s: string) => Math.round((Date.parse(s) - Date.parse(e.today)) / 86400000)
  if (panel === 'wall') return <PhotoWall play={play} />
  if (panel === 'signed') return <SignedPair play={play} />
  if (panel === 'frames')
    return (
      <>
        <Linked185 union/>
        <input
          aria-label="Objekt 검색"
          placeholder="카드명 또는 번호"
          value={query}
          onChange={(ev) => search(ev.target.value)}
        />
        <p>{objekts.find((x) => x.id === pick)?.title || '카드를 고른 뒤 걸어 둘 자리를 눌러 주세요'}</p>
        <div className="hsStrip">
          {objekts
            .filter((o) =>
              query
                ? (o.title + ' ' + o.id).toLowerCase().includes(query.toLowerCase())
                : wav.owned[o.id] || o.id === pick,
            )
            .slice(0, 36)
            .map((o) => (
              <button key={o.id} aria-pressed={pick === o.id} onClick={() => setPick(o.id)}>
                {o.serial} {o.members[0]}
              </button>
            ))}
          <a href="#/objekt/catalog">도감 열기</a>
        </div>
        <div className="frameNote183"><small>{L('없는 카드도 걸 수 있어요','Display any card in your room','持っていないカードも飾れます')}</small><a href="#/objekt/owned?wallet=1">{L('내 지갑 보기','My wallet','ウォレットを見る')}</a></div>
        <div className="hsFrames">
          {ids.map((id, i) => {
            const obj =
              objekts.find((x) => x.id === id) ??
              (fanMember(id)
                ? { title: id, image: selectedPrint(fanMember(id)!.id).image, klass: id.split('-')[2] }
                : undefined)
            return (
              <div key={i}>
                <button
                  disabled={!objekts.some((x) => x.id === pick)}
                  onClick={() => hang(pick, i)}
                  data-grade={obj?.klass}
                >
                  {i ? '액자 ' + i : '대표'}
                  {obj && (
                    <>
                      <img alt={wording(obj.title)} loading="lazy" src={media(obj.image)} />
                      {obj.klass}
                    </>
                  )}
                </button>
                {obj && <button onClick={() => hang('', i)}>내리기</button>}
              </div>
            )
          })}
        </div>
      </>
    )
  if(panel==='rotation'&&blogFrame)return <div className="hsPortrait hsBlog187">
    <img src={blogFrame.url} alt={blogFrame.title} referrerPolicy="no-referrer" onError={()=>setFrameError('photo')} onLoad={()=>setFrameError(undefined)}/>
    <p>{blogFrame.title} <b>#{blogFrame.at}</b></p>
    {frameError==='storage'&&<p role="status">{L('저장 공간을 확인해 주세요','Check device storage','空き容量をご確認ください')}</p>}
    {frameError==='photo'&&<p role="status">{L('사진을 불러오지 못했어요','Photo unavailable','写真を読み込めません')}</p>}
    <a href={href('home','blog',{frame:'1'},blogFrame.post)}>{L('블로그에서 보기','Open journal','ブログで見る')}</a>
    <button onClick={()=>{if(!saveMark('frame',blogFrame))setFrameError('storage')}}>{L('원래 액자로 돌리기','Restore original frame','元の額に戻す')}</button>
  </div>
  if (panel === 'rotation')
    return (
      <div className="hsPortrait">
        <img src={media(selectedPrint(m.id).image)} alt={m.ko} />
        <p>
          {q.get('date') || e.today} {m.id} {m.ko}
        </p>
        <button onClick={() => play({ ch: 2, member: m.id })}>직캠 보기</button>
      </div>
    )
  if (panel === 'tickets')
    return (
      <>
        <form
          className="hsRow"
          onSubmit={(ev) => {
            ev.preventDefault()
            const form = ev.currentTarget,
              v = new FormData(form)
            const title = String(v.get('title')).trim(),
              place = String(v.get('place')).trim(),
              date = String(v.get('date'))
            if (title && place && date) {
              update((s) => ({ tickets: [{ userId, title, date, place }, ...s.tickets] }))
              form.reset()
            }
          }}
        >
          <input name="title" maxLength={60} placeholder="공연 또는 행사" required />
          <input name="date" aria-label="날짜" type="date" defaultValue={e.today} required />
          <input name="place" placeholder="장소" maxLength={60} required />
          <button>티켓 추가</button>
        </form>
        {d.tickets.map((x, i) => (
          <p className="hsStub" key={i}>
            {wording(x.title)}　{x.date} {x.place}{' '}
            <button onClick={() => update((s) => ({ tickets: s.tickets.filter((_, n) => i !== n) }))}>
              삭제
            </button>
          </p>
        ))}
        {wav.tickets.map((x) => (
          <p key={x.id}>
            전시 입장권 {x.nickname} {x.date}
          </p>
        ))}
      </>
    )
  if (panel === 'badges')
    return (
      <>
        <h2>HAUS 배지 {d.stick.badgeCharms?.length || 0}개</h2>
        <p>{d.stick.badgeCharms?.[0] ? '대표 배지 ' + d.stick.badgeCharms[0] : '방을 둘러보며 모은 배지가 여기에 걸려요'}</p>
        <h2>전시 도장 {Object.keys(wav.stamps).length}개</h2>
        {Object.keys(wav.stamps).map((x, i) => (
          <p key={x}>
            {i ? '' : '대표 배지 '}
            {x}　{wav.stamps[x]}
          </p>
        ))}
        <a href="#/exhibition">전시관 가기</a>
      </>
    )
  if (panel === 'calendar')
    return (
      <>
        <h2>{e.today} KST</h2>
        {e.events.length ? e.events.map((x) => <p key={x.id}>{wording(x.title)}</p>) : '등록된 오늘 일정 없음'}
        <p>
          {birthday.name} 생일 D-{days(birthday.date)}
        </p>
        <p>{comeback ? comeback.title + ' 발매 D-' + days(comeback.date) : '예정된 컴백 정보 없음'}</p>
        <a href="#/archive/schedule">일정 전체 보기</a>
      </>
    )
  if (panel === 'desk') return <Desk />
  return <p>아직 보관한 한정 보상이 없어요</p>
}
