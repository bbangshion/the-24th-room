import { useMemo, useRef, useState, type TouchEvent } from 'react'
import { memberIndex, members } from '../../data/catalog'
import { memberName } from '../../i18n/records'
import { useFeed } from '../../data/DataSyncService'
import type { MemberId, Objekt } from '../../data/model'
import { quantity, useWav } from '../../app/wavState'
import { LazyImage } from '../../components/ui'
import { HolographicObjektCard } from '../hologram/HolographicObjektCard'
import { ObjektModal } from '../objekt/ObjektCards'
import { L } from '../os/common'
import { Links } from './Cover'
import { afterFlip, pad, pocketsPerPage, seriesFor, seriesStartPage } from './model'
import './issues.css'
type Mode = 'all' | 'owned' | 'missing' | 'series'
type Pocket = { item?: Objekt; id?: MemberId }
export default function Collection({ query }: { query: URLSearchParams }) {
  const feed = useFeed('archive'),
    items = feed.value.objekts
  const [filter, change] = useState(() => ({
    season: '',
    member: memberIndex.has(query.get('member') as MemberId) ? query.get('member')! : '',
    edition: query.get('edition') || '',
    mode: (query.has('edition') ? 'series' : 'all') as Mode,
  }))
  const wav = useWav()
  // Follow the arriving catalogue only until the reader chooses a page.
  const [page, go] = useState<number | null>(null),
    [open, show] = useState<Objekt>(),
    [back, reverse] = useState(false)
  const start = useRef<[number, number] | undefined>(undefined)
  const set = (diff: Partial<typeof filter>) => {
    go(null)
    change({ ...filter, ...diff })
  }
  const seasons = useMemo(() => Array.from(new Set(items.map((c) => c.season))), [items])
  const source = items.find((c) => c.id === filter.edition)
  const season = filter.season || source?.season || seasons[0]
  const selected = useMemo(
    () =>
      items.filter(
        (c) => c.season === season && (!filter.member || c.members.includes(filter.member as MemberId)),
      ),
    [items, season, filter.member],
  )
  const owned = selected.filter((c) => wav.owned[c.id])
  const sets = useMemo(
    () =>
      Array.from(
        new Map(
          selected.filter((c) => c.members.length === 1).map((c) => [c.serial + '/' + c.klass, c]),
        ).values(),
      ),
    [selected],
  )
  const seed = (source?.season === season && source.members.length === 1 ? source : undefined) || sets[0]
  const mode = filter.mode
  const rows = useMemo<Pocket[]>(() => {
    if (mode === 'series') {
      if (!seed) return []
      const slots = seriesFor(items, seed)
      return members.map((m) => ({ id: m.id, item: slots.get(m.id) }))
    }
    return selected
      .filter((c) => mode === 'all' || !!wav.owned[c.id] === (mode === 'owned'))
      .map((item) => ({ item }))
  }, [seed, selected, wav.owned, mode, items])
  const preferred = filter.member
    ? (filter.member as MemberId)
    : source && source.id === query.get('edition') && source.members.length === 1
      ? source.members[0]
      : undefined
  const landing = mode === 'series' ? seriesStartPage(rows, preferred) : 0
  const max = Math.max(1, Math.ceil(rows.length / pocketsPerPage)),
    at = Math.min(page ?? landing, max - 1)
  const visible = rows.slice(at * pocketsPerPage, (at + 1) * pocketsPerPage)
  const flip = (dir: number) => {
    reverse(dir < 0)
    go(afterFlip(at, max, dir))
  }
  const end = (event: TouchEvent) => {
    const t = event.changedTouches[0],
      initial = start.current
    start.current = undefined
    if (t && initial && Math.abs(t.clientX - initial[0]) > 60 && Math.abs(t.clientY - initial[1]) < 40)
      flip(t.clientX < initial[0] ? 1 : -1)
  }
  const options = [
    ['all', L('전체', 'All', 'すべて')],
    ['owned', L('소장', 'Owned', '所持')],
    ['missing', L('미소장', 'Missing', '未所持')],
    ['series', L('24인 배열', '24 members', '24人一覧')],
  ] as const
  return (
    <div className="wrap wePage">
      <Links />
      <div className="weHead">
        <span>PRIVATE COLLECTION</span>
        <a href="#/objekt/binder">{L('바인더 편집', 'Edit binder', 'バインダー編集')}</a>
      </div>
      <div className="weCollection">
        <header>
          <h1>{L('소장 앨범', 'The Collection', '所蔵アルバム')}</h1>
          <p className="weMuted">
            {L(
              '같은 카드가 여러 장이어도 한 종류로 세요',
              'Distinct editions only',
              '同じカードは1種類として集計',
            )}
          </p>
          <div className="weRow">
            <select
              aria-label={L('시즌', 'Season', 'シーズン')}
              value={season || ''}
              onChange={(e) => set({ season: e.target.value, edition: '' })}
            >
              {seasons.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label={L('멤버', 'Member', 'メンバー')}
              value={filter.member}
              onChange={(e) => set({ member: e.target.value, edition: '' })}
            >
              <option value="">{L('멤버 전체', 'All members', '全員')}</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}　{memberName(m)}
                </option>
              ))}
            </select>
          </div>
          <div className="weHead">
            <span>{season}</span>
            <span>
              {owned.length} / {selected.length}
            </span>
          </div>
          <progress
            max={selected.length || 1}
            value={owned.length}
            aria-label={L('시즌 수집률', 'Season progress', 'シーズンの進捗')}
          />
          <div className="weRow">
            {options.map(([id, text]) => (
              <button key={id} aria-pressed={id === mode} onClick={() => set({ mode: id })}>
                {text}
              </button>
            ))}
          </div>
          {mode === 'series' && seed && (
            <>
              <select
                value={seed.serial + '/' + seed.klass}
                aria-label={L('시리즈', 'Series', 'シリーズ')}
                onChange={(e) =>
                  set({ edition: sets.find((c) => c.serial + '/' + c.klass === e.target.value)?.id || '' })
                }
              >
                {sets.map((c) => (
                  <option key={c.id} value={c.serial + '/' + c.klass}>
                    {c.serial}　{c.klass}
                  </option>
                ))}
              </select>
              <p className="weMuted">
                {L('이 시리즈 소장', 'In this series', 'シリーズの所蔵')}　
                {rows.filter((r) => r.item && wav.owned[r.item.id]).length} /{' '}
                {rows.filter((r) => r.item).length}
              </p>
            </>
          )}
          <div className="weMiniLinks">
            <a href="#/home/haus/mine?panel=frames">{L('내 방에 진열', 'Display in HAUS', '部屋に飾る')}</a>
            <a href="#/objekt/catalog">{L('도감', 'Catalogue', '図鑑')}</a>
          </div>
          {feed.status === 'fallback' && (
            <p role="status" className="weMuted">
              {L('일부 카드만 표시 중', 'Partial catalogue', '一部のみ表示')}
            </p>
          )}
        </header>
        <div>
          {rows.length ? (
            <>
              <div
                className="weLeaf"
                data-testid="we-album"
                onTouchStart={(e) => {
                  const t = e.touches[0]
                  start.current = e.touches.length === 1 ? [t.clientX, t.clientY] : undefined
                }}
                onTouchEnd={end}
                onTouchCancel={() => {
                  start.current = undefined
                }}
              >
                <div
                  className={'wePockets' + (back ? ' reverse' : '')}
                  key={[at, mode, season, seed?.id, filter.member].join(':')}
                >
                  {visible.map(({ item: c, id }) => {
                    if (!c)
                      return (
                        <span className="weBlank" key={id}>
                          {id}
                          <small>{L('미등록', 'No record', '未登録')}</small>
                        </span>
                      )
                    const count = quantity(wav, c.id)
                    return (
                      <button
                        type="button"
                        className="wePocket"
                        data-objekt={c.id}
                        data-member={id}
                        key={c.id}
                        onClick={() => show(c)}
                        aria-label={c.title}
                      >
                        <HolographicObjektCard klass={c.klass}>
                          <LazyImage
                            as="span"
                            alt={c.title}
                            label={c.serial}
                            src={c.image}
                            backup={c.original}
                            aspect="11 / 17"
                          />
                        </HolographicObjektCard>
                        <span>
                          {c.members.length === 1 ? c.members[0] : 'SSS'}　{c.serial}
                        </span>
                        <small>
                          {count ? '× ' + count : wav.wish[c.id] ? 'WISH' : L('미소장', 'Missing', '未所持')}
                        </small>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="wePager">
                <button disabled={!at} onClick={() => flip(-1)}>
                  {L('이전', 'Previous', '前へ')}
                </button>
                <select
                  value={at}
                  aria-label={L('앨범 페이지', 'Album page', 'ページ')}
                  onChange={(e) => flip(Number(e.target.value) - at)}
                >
                  {Array.from({ length: max }, (_, i) => (
                    <option key={i} value={i}>
                      {pad(i + 1)} / {pad(max)}
                    </option>
                  ))}
                </select>
                <button disabled={at >= max - 1} onClick={() => flip(1)}>
                  {L('다음', 'Next', '次へ')}
                </button>
              </div>
              {mode === 'series' && at !== landing && !visible.some((slot) => slot.item) && (
                <div className="weRow">
                  <button type="button" onClick={() => flip(landing - at)}>
                    {L(
                      `카드가 있는 ${landing + 1}쪽으로`,
                      `Show cards on page ${landing + 1}`,
                      `カードのある${landing + 1}ページへ`,
                    )}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="weEmpty">
              {mode === 'owned'
                ? L(
                    '카드를 열어 소장에 추가해 보세요',
                    'Mark a card as owned to add it here',
                    '所持登録するとここに表示されます',
                  )
                : L('이 조건에 맞는 카드가 없어요', 'No matching cards', '対象のカードはありません')}
            </p>
          )}
        </div>
      </div>
      {open && <ObjektModal item={open} onClose={() => show(undefined)} />}
    </div>
  )
}
