import { useVirtualizer } from '@tanstack/react-virtual'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { members } from '../../data/catalog'
import { L, portrait } from '../os/common'
import { Cover, Viewer, names, type Pick } from './Player'
import { image, type Post, type Facets } from './library'
import type { Activity } from './activity'
const korean: Record<string, string> = {
  pinkHair: '분홍 머리',
  blackHair: '흑발',
  redHair: '붉은 머리',
  blondHair: '금발',
  black: '검정',
  white: '흰색',
  red: '빨강',
  blue: '파랑',
  pink: '분홍',
  jacket: '재킷',
  cap: '모자',
  plaid: '체크',
  tie: '넥타이',
  striped: '줄무늬',
  denim: '데님',
  dress: '원피스',
  skirt: '치마',
  sport: '스포티',
}
export function Options({
  label,
  value,
  set,
  items,
}: {
  label: string
  value: string
  set: (s: string) => void
  items: string[]
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="">{L('전체', 'All', 'すべて')}</option>
        {items.map((k) => (
          <option key={k} value={k}>
            {korean[k] || k}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Member({ id, set }: { id: string; set: (s: string) => void }) {
  return (
    <label>
      {L('멤버', 'Member', 'メンバー')}
      <select value={id} onChange={(e) => set(e.target.value)}>
        <option value="">{L('전체', 'All', 'すべて')}</option>
        {members.map((m) => (
          <option value={m.id} key={m.id}>
            {m.id} {m.ko}
          </option>
        ))}
      </select>
    </label>
  )
}
export function List({ rows, a }: { rows: Pick[]; a: Activity }) {
  const scroller = useRef<HTMLDivElement>(null)
  const [cols, setCols] = useState(2),
    [pick, choose] = useState<{ idx: number; list: Pick[] }>()
  useEffect(() => {
    const e = scroller.current!
    const watch = new ResizeObserver(([entry]) =>
      setCols(Math.max(1, Math.min(5, Math.floor(entry.contentRect.width / 163)))),
    )
    watch.observe(e)
    return () => watch.disconnect()
  }, [])
  const v = useVirtualizer({
    count: Math.ceil(rows.length / cols),
    getScrollElement: () => scroller.current,
    estimateSize: () => 340,
    overscan: 2,
  })
  useEffect(() => {
    v.measure()
    if (scroller.current) scroller.current.scrollTop = 0
  }, [cols, rows.length, rows[0]?.p.id, rows.at(-1)?.p.id, v])
  return (
    <>
      <div className="vCount" role="status">
        {rows.length.toLocaleString()} {L('건', 'records', '件')}
      </div>
      <div className="vScroll" ref={scroller} tabIndex={0} aria-label="아카이브 목록" role="region">
        {rows.length ? (
          <div style={{ height: v.getTotalSize(), position: 'relative' }}>
            {v.getVirtualItems().map((r) => (
              <div
                className="vTiles"
                data-index={r.index}
                key={r.key}
                ref={v.measureElement}
                style={{
                  transform: 'translateY(' + r.start + 'px)',
                  gridTemplateColumns: 'repeat(' + cols + ', minmax(0,1fr))',
                }}
              >
                {rows.slice(r.index * cols, (r.index + 1) * cols).map(({ p, index = 0 }, j) => {
                  const faces = p.members.length ? p.members : p.mentions || []
                  const part = p.assets[index],
                    video = part?.kind === 'VIDEO' || p.platform === 'youtube' || p.kind === 'video'
                  return (
                    <button
                      className="vTile"
                      key={p.id + ':' + index}
                      onClick={() => choose({ idx: r.index * cols + j, list: rows })}
                    >
                      <span className="vThumb">
                        <Cover src={image(part)} />
                        <span>
                          {video ? L('영상','Video','動画')+' ' : ''}
                          {p.assets.length > 1
                            ? index + 1 + ' / ' + p.assets.length
                            : p.expected === null
                              ? '앨범'
                              : p.platform}
                        </span>
                      </span>
                      <small>
                        {p.day || '날짜 미확인'} {a.watch[p.id] ? ' ✓' : ''}
                      </small>
                      <b>{p.title || p.key}</b>
                      <span className="vCast">
                        {faces.slice(0, 3).map((m) => (
                          <img key={m} alt={m} src={portrait(m)} loading="lazy" />
                        ))}
                        {!p.members.length && faces.length
                          ? '공식 글 태그 ' + (faces.length > 3 ? '+' + (faces.length - 3) : '')
                          : p.members.length > 3
                            ? '+' + (p.members.length - 3)
                            : names(p) || '출연진 미확인'}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        ) : (
          <p>{L('조건에 맞는 기록이 없어요', 'No matching records', '該当する記録がありません')}</p>
        )}
      </div>
      {pick && <Viewer list={pick.list} pick={pick.idx} close={() => choose(undefined)} a={a} />}
    </>
  )
}
export function Feed({ posts, a, style = false }: { posts: Post[]; a: Activity; style?: boolean }) {
  const [q, query] = useState(''),
    [member, setMember] = useState(''),
    [type, kind] = useState(''),
    [saved, only] = useState(false)
  const [hair, h] = useState(''),
    [outfit, o] = useState(''),
    [era, e] = useState('')
  const term = useDeferredValue(q).trim().normalize('NFKC').toLowerCase()
  const facets = useMemo(() => {
    const keys = ['hair', 'outfit', 'era'] as const
    const values = { hair: new Set<string>(), outfit: new Set<string>(), era: new Set<string>() }
    if (style)
      for (const p of posts)
        for (const part of p.assets)
          for (const f of keys) for (const value of part.tags[f] || []) values[f].add(value)
    return keys.map((f) => Array.from(values[f]).sort())
  }, [posts, style])
  const rows = useMemo(() => {
    const out: Pick[] = []
    for (const p of posts) {
      if (
        (member && !p.members.some((x) => x === member) && !p.mentions?.some((x) => x === member)) ||
        (saved && !a.save[p.id])
      )
        continue
      if (
        (type === '릴스 영상' &&
          !p.assets.some((x) => x.kind === 'VIDEO' || x.kind === 'EMBED') &&
          p.kind !== 'video') ||
        (type === '캐러셀' && p.kind !== 'carousel' && p.assets.length < 2) ||
        (type === '사진' && !p.assets.some((x) => x.kind === 'IMAGE'))
      )
        continue
      if (
        term &&
        !(p.title + ' ' + p.day + ' ' + p.key + ' ' + names(p)).normalize('NFKC').toLowerCase().includes(term)
      )
        continue
      const index = style ? p.assets.findIndex((part) => matches(part.tags, hair, outfit, era)) : 0
      if (index >= 0) out.push({ p, index })
    }
    return out
  }, [term, member, saved, posts, type, a.save, hair, outfit, era, style])
  return (
    <>
      <div className="vFilters">
        <label>
          {L('검색', 'Search', '検索')}
          <input
            type="search"
            value={q}
            onChange={(x) => query(x.target.value)}
            placeholder="이름, 날짜, 제목"
          />
        </label>
        <Member id={member} set={setMember} />
        <Options label="형식" items={['사진', '릴스 영상', '캐러셀']} value={type} set={kind} />
        {style && (
          <>
            <Options label="머리색" value={hair} set={h} items={facets[0]} />
            <Options label="착장" value={outfit} set={o} items={facets[1]} />
            <Options label="활동기" value={era} set={e} items={facets[2]} />
          </>
        )}
        <button onClick={() => only(!saved)} aria-pressed={saved}>
          보관함
        </button>
        <button
          onClick={() => {
            query('')
            setMember('')
            kind('')
            h('')
            o('')
            e('')
            only(false)
          }}
        >
          초기화
        </button>
      </div>
      <p>
        {style
          ? '한 장이나 한 클립에 선택한 조건이 모두 있는 자료만 찾아요 단체 사진의 착장 태그는 사진 전체 기준이에요'
          : '원본 수가 확인되지 않은 앨범에는 확보된 자료만 표시해요 영상은 열었을 때 불러와요'}
      </p>
      <details>
        <summary>멤버 표시 기준</summary>
        <p>
          공식 글에서 같은 멤버의 한글 영문 해시태그가 함께 확인되면 검색에 반영해요 출연 확인과 구분하며
          케미 집계에는 넣지 않아요
        </p>
      </details>
      <List rows={rows} a={a} />
    </>
  )
}
function matches(t: Facets, h: string, o: string, e: string) {
  return (!h || t.hair?.includes(h)) && (!o || t.outfit?.includes(o)) && (!e || t.era?.includes(e))
}
