import { wording } from '../../i18n/wording.js'
import { SeasonRack } from './SeasonFoil'
import { useState } from 'react'
import { asset, media, useFeed } from '../../data/DataSyncService'
import { useWav } from '../../app/wavState'
import { href } from '../../app/routes'
import { memberIndex, members } from '../../data/catalog'
import { kstDay } from '../../app/dates'
import type { MemberId } from '../../data/model'
import { recordCover, recordMap, records } from './collection'
import type { SceneData } from './scene'
import { update, useHaus } from './store'
import { ImagePrint } from './Gallery'
import { sound } from './foley'

type Open = (id: string) => void
type Visit = { open: Open; turn: (side: SceneData['face']) => void }
export const exhibitsIndex: Record<string, string> = {
  guide: '전시 안내',
  group: 'LOVE&POP',
  centerpiece: '스물네 빛',
  collection: '시즌 팩과 응원봉',
  display: '내 소장품',
  tours: '공연 연표',
  pulse: 'MV와 Base 기록',
  tickets: '추억 티켓',
}
const titleOf = (id: string) =>
  exhibitsIndex[id] ||
  (id.startsWith('album-')
    ? recordMap.get(id.slice(6))?.title
    : id.startsWith('face-')
      ? memberIndex.get(id.slice(5) as MemberId)?.ko
      : undefined)
export function Bookmark({ id }: { id: string }) {
  const saved = useHaus().bookmarks?.includes(id) ?? false
  if (!titleOf(id)) return null
  return (
    <button
      className="heSave"
      aria-pressed={saved}
      onClick={() =>
        update((d) => {
          const prev = d.bookmarks || []
          return { bookmarks: prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id] }
        })
      }
    >
      {saved ? '즐겨찾기 해제' : '즐겨찾기에 추가'}
    </button>
  )
}
export function Pocket({ open }: { open: Open }) {
  const { bookmarks = [], tickets } = useHaus()
  return (
    <div className="hePocket">
      <h2>내 전시 즐겨찾기</h2>
      <div className="hsRow">
        {bookmarks.filter(titleOf).map((id) => (
          <button key={id} onClick={() => open(id)}>
            {titleOf(id)}
          </button>
        ))}
      </div>
      {!bookmarks.length && <p>꺼내 보고 싶은 사진이나 음반을 열고 즐겨찾기에 담아보세요</p>}
      <button onClick={() => open('tickets')}>내 공연 티켓 {tickets.length}</button>
    </div>
  )
}
function Directory({ open, turn }: Visit) {
  const list = [
    ['museum', '전시관 지도', 'media/era/assemble24.webp'],
    ['group', '24인 단체 사진', 'media/hero-640.webp'],
    ['centerpiece', '스물네 빛', 'media/haus/mark.webp'],
    ['albums', '음반 목록', 'media/albums/access.webp'],
    ['portraits', '24명 보기', 'media/haus/' + 'divine02-seoyeon-315z.webp'],
    ['collection', '팩과 응원봉', 'media/haus/binary01.webp'],
    ['display', '내 소장품', 'media/haus/cream02-sohyun-322a.webp'],
    ['tours', '공연 연표', ''],
    ['pulse', 'MV와 Base', ''],
    ['capture', '포토존', ''],
    ['tickets', '추억 티켓', ''],
    ['creator', '휴대폰', ''],
    ['seoul', '서울 창가', ''],
  ]
  return (
    <article>
      <div className="hpMeta">THE 24TH　/　GALLERY</div>
      <h2>전시실 둘러보기</h2>
      <div className="hsRow">
        <button onClick={() => turn('front')}>입구 시점</button>
        <button onClick={() => turn('tours')}>공연 포스터 쪽으로</button>
      </div>
      <div className="heDirectory">
        {list.map(([id, title, image], i) => (
          <button key={id} onClick={() => open(id)}>
            {image ? (
              <img src={asset(image)} alt="" loading="lazy" />
            ) : (
              <i>{String(i + 1).padStart(2, '0')}</i>
            )}
            <span>{title}</span>
          </button>
        ))}
      </div>
      <a href={href('home', 'os', undefined, 'passport')}>WAV 패스포트 열기</a>
    </article>
  )
}
function Display() {
  const { owned } = useWav(),
    { display } = useHaus()
  const feed = useFeed('archive')
  const cards = feed.value.objekts.filter((o) => owned[o.id] && o.image)
  const [query, search] = useState(''),
    [limit, more] = useState(24)
  const [draft, set] = useState(display || { card: '', x: 0, y: 0, scale: 1 })
  const selected = cards.find((o) => o.id === draft.card)
  const rows = cards.filter((o) =>
    (o.title + ' ' + o.id + ' ' + o.serial).toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <article>
      <div className="hpMeta">MY WAV　/　OBJEKT</div>
      <h2>내 소장 카드 한 장 걸기</h2>
      <p>정면 오른쪽 진열장에 이 기기로 모은 카드를 전시했어요</p>
      {selected && (
        <>
          <div className="heMount">
            <img
              src={media(selected.image)}
              alt={wording(selected.title)}
              style={{
                left: 50 + draft.x * 95 + '%',
                top: 50 - draft.y * 127 + '%',
                width: 24 * draft.scale + '%',
              }}
            />
          </div>
          {(['x', 'y', 'scale'] as const).map((key, i) => (
            <label className="heRange" key={key}>
              {['좌우', '높이', '크기'][i]}
              <input
                type="range"
                min={[-0.264, -0.091, 0.65][i]}
                max={[0.264, 0.091, 1.19][i]}
                step={0.001}
                value={draft[key]}
                onChange={(e) => set({ ...draft, [key]: e.currentTarget.valueAsNumber })}
              />
            </label>
          ))}
          <button
            className="hot"
            onClick={() => {
              update(() => ({ display: draft }))
              sound('frame')
            }}
          >
            진열장에 걸기
          </button>
          {display === draft && <p role="status">전시했어요</p>}
        </>
      )}
      {display && (
        <button
          onClick={() => {
            update(() => ({ display: undefined }))
            set({ ...draft, card: '' })
          }}
        >
          전시 내리기
        </button>
      )}
      <div className="hsRow">
        <a href="#/objekt/binder">내 바인더</a>
        <a href="#/objekt/catalog">도감 열기</a>
      </div>
      {!cards.length ? (
        <p>내 소장 카드 중 사진이 있는 카드만 여기에 전시해요</p>
      ) : (
        <>
          <input
            type="search"
            aria-label="내 카드 검색"
            placeholder="멤버 또는 카드 번호"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="hpTiles">
            {rows.slice(0, limit).map((o) => (
              <button
                key={o.id}
                aria-pressed={draft.card === o.id}
                onClick={() => set({ ...draft, card: o.id })}
              >
                <img loading="lazy" alt="" src={media(o.image)} />
                <span>{wording(o.title)}</span>
              </button>
            ))}
          </div>
          {rows.length > limit && <button onClick={() => more(limit + 24)}>더 보기</button>}
        </>
      )}
    </article>
  )
}
function Shows({ open }: { open: Open }) {
  const latest = useFeed('latest').value
  const [year, filter] = useState('')
  const shows = latest.events
    .filter((e) => e.type === 'tour' && e.source && !['cancelled', 'postponed'].includes(e.status))
    .sort((a, b) => b.date.localeCompare(a.date))
  const poster = latest.photos.find((p) => p.title.includes('공식 포스터') && p.source && media(p.image))
  return (
    <article>
      <div className="hpMeta">LIVE ARCHIVE　/　TOUR</div>
      <button className="hot" onClick={() => open('arena')}>
        ANDLESS 장충 공연장 입장
      </button>
      {poster && (
        <a className="hePoster" href={poster.source} target="_blank" rel="noreferrer">
          <img alt={wording(poster.title)} src={media(poster.image)} />
          {wording(poster.title)}
        </a>
      )}
      <h2>공연 기록과 예정 일정</h2>
      <div className="hsRow">
        {['', ...new Set(shows.map((e) => e.date.slice(0, 4)))].map((y) => (
          <button key={y} aria-pressed={year === y} onClick={() => filter(y)}>
            {y || '전체'}
          </button>
        ))}
      </div>
      {shows
        .filter((e) => e.date.startsWith(year))
        .map((e) => (
          <a className="heLine" key={e.id} href={href('home', 'os', { show: e.id }, 'concerts')}>
            <small>
              {e.date}
              {e.date > kstDay() ? ' 예정' : ''}
            </small>
            <span>{wording(e.title)}</span>
          </a>
        ))}
      {!shows.length && <p>연결된 공연 기록이 없어요</p>}
      <a href="#/home/os/concerts">WAV OS 공연 기록 열기</a>
    </article>
  )
}
export function ExhibitionGuide({ panel, open, turn }: Visit & { panel: string }) {
  const [zoom, enlarge] = useState(false)
  if (panel === 'guide') return <Directory open={open} turn={turn} />
  if (panel === 'display') return <Display />
  if (panel === 'tours') return <Shows open={open} />
  if (panel === 'collection')
    return (
      <article>
        <div className="hpMeta">WAV　/　EDITIONS</div>
        <h2>시즌별 Objekt 팩</h2>
        <SeasonRack open={open} />
        <div className="hsRow">
          <button className="hot" onClick={() => open('delivery')}>
            시즌 팩 체험
          </button>
          <button onClick={() => open('stick')}>응원봉 들기</button>
        </div>
        <div className="hpTiles">
          {[records[0], ...records.slice(-2)].filter(Boolean).map((r) => (
            <button key={r.id} onClick={() => open('album-' + r.id)}>
              <img alt="" src={recordCover(r.id)} />
              {wording(r.title)}
            </button>
          ))}
        </div>
      </article>
    )
  if (panel === 'centerpiece')
    return (
      <article>
        <div className="hpMeta">01　/　SCULPTURE</div>
        <h2>스물네 빛</h2>
        <p>
          세 줄의 황동 곡선이 한 발판에서 만나고, 멤버의 상징색 스물네 개가 그 둘레를 감싸요 색을 골라 그
          멤버의 방을 찾아가세요
        </p>
        <div className="heColors">
          {members.map((m) => (
            <button key={m.id} onClick={() => open('face-' + m.id)}>
              <i style={{ background: m.color }} />
              {m.id} {m.ko}
            </button>
          ))}
        </div>
      </article>
    )
  return (
    <article>
      <button
        className="hpZoom"
        onClick={() => enlarge(!zoom)}
        aria-label={zoom ? '단체 사진 줄이기' : '단체 사진 크게 보기'}
      >
        <ImagePrint
          zoom={zoom}
          src={asset('media/hero-1024.webp')}
          high={zoom ? asset('media/hero-1536.webp') : undefined}
          alt="tripleS LOVE&POP 단체 사진"
        />
      </button>
      <div className="hpMeta">tripleS　/　S01 — S24</div>
      <h2>LOVE&amp;POP</h2>
      <p>첫 화면에 걸어둔 스물네 명의 단체 사진이에요 오른쪽 멤버 벽에서는 한 명씩 만날 수 있어요</p>
      <div className="hsRow">
        <button onClick={() => open('portraits')}>24명 보기</button>
        <button onClick={() => open('albums')}>음반 목록</button>
        <a href="#/archive/photos">사진 아카이브</a>
      </div>
    </article>
  )
}
