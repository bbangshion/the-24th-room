import CardReference from './Reference154'
import { useMemo, useState } from 'react'
import { useFeed } from '../../data/DataSyncService'
import { useWav, quantity } from '../../app/wavState'
import { href } from '../../app/routes'
import { LazyImage } from '../../components/ui'
import { recordText, memberNames } from '../../i18n/records'
import { L } from '../os/common'
import type { Objekt } from '../../data/model'
import './depth.css'

const order = new Intl.Collator('en', { numeric: true })
export default function Family({
  item,
  initial,
  choose,
  readOnly,
}: {
  item: Objekt
  initial: Objekt
  choose: (x: Objekt) => void
  readOnly: boolean
}) {
  const { objekts } = useFeed('archive').value
  const wav = useWav()
  const [group, select] = useState(0),
    [missing, hide] = useState(false),
    [limit, more] = useState(6)
  const [copied, done] = useState('')
  const groups = useMemo(() => {
    const peers = objekts.filter((o) => o.season === item.season && o.klass === item.klass)
    const same = peers
      .filter((x) => x.serial === item.serial)
      .sort((a, b) => (a.members[0] || 'Z').localeCompare(b.members[0] || 'Z'))
    const series = peers
      .filter((x) => x.members.some((m) => item.members.includes(m)))
      .sort((a, b) => order.compare(a.serial, b.serial))
    const era = objekts
      .filter((x) => x.serial === item.serial && x.members.some((m) => item.members.includes(m)))
      .sort((a, b) => order.compare(a.season, b.season))
    return [same, series, era]
  }, [objekts, item])
  const rows = groups[group]
  const count = rows.filter((x) => wav.owned[x.id]).length
  const matches = rows.filter((x) => !missing || !wav.owned[x.id])
  const url = new URL(href('objekt', 'catalog', { edition: item.id }), location.href).href
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      done('ok')
    } catch {
      done('manual')
    }
  }
  function open(el: HTMLButtonElement, card: Objekt) {
    const root = el.closest('dialog')
    choose(card)
    requestAnimationFrame(() => {
      root?.scrollTo(0, 0)
      root?.querySelector('.modal-content')?.scrollTo(0, 0)
      root?.querySelector<HTMLButtonElement>('header button')?.focus({ preventScroll: true })
    })
  }
  const labels = [
    L('같은 번호', 'Same code', '同じ番号'),
    L('같은 멤버', 'Same member', '同じメンバー'),
    L('다른 시즌 비교', 'Seasons', 'シーズン別'),
  ]
  return (
    <>
      <CardReference key={item.id} card={item.id} />
      <section className="d154" data-testid="family154">
        <span className="eyebrow">COLLECTION INDEX</span>
        <h3>{L('함께 모으는 카드', 'Explore the set', 'シリーズを見る')}</h3>
        <div className="d154Tabs">
          {labels.map((k, i) => (
            <button
              key={k}
              disabled={!groups[i].length}
              aria-pressed={i === group}
              onClick={() => {
                select(i)
                more(6)
                hide(false)
              }}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="d154Line">
          <span>
            {group === 2
              ? item.serial
              : group === 1
                ? item.season + ' / ' + item.klass
                : item.season + ' / ' + item.serial}
          </span>
          <b>{readOnly ? rows.length : L('소장', 'Owned', '所持') + ' ' + count + ' / ' + rows.length}</b>
        </div>
        {!readOnly && (
          <>
            <progress aria-label={L('소장률', 'Collected', '収集率')} max={rows.length || 1} value={count} />
            <div className="d154Line">
              <span>
                {L('여분', 'Extras', '余り')}{' '}
                {rows.reduce((n, x) => n + Math.max(0, quantity(wav, x.id) - 1), 0)}　
                {L('위시', 'Wishes', '欲しい')} {rows.filter((x) => wav.wish[x.id]).length}
              </span>
              <button
                aria-pressed={missing}
                onClick={() => {
                  hide(!missing)
                  more(6)
                }}
              >
                {L('없는 카드만', 'Missing only', '未所持のみ')}
              </button>
            </div>
          </>
        )}
        <div className="d154Cards">
          {matches.slice(0, limit).map((card) => (
            <button
              key={card.id}
              aria-current={item.id === card.id}
              disabled={item.id === card.id}
              aria-label={recordText(card.title)}
              onClick={(e) => open(e.currentTarget, card)}
            >
              <LazyImage as="span" src={card.image} backup={card.original} alt="" label={card.serial} />
              <span>
                {group === 0
                  ? memberNames(card.members) || card.serial
                  : group === 1
                    ? card.serial
                    : card.season + ' ' + card.klass}
              </span>
              {!readOnly && wav.owned[card.id] ? (
                <b>×{quantity(wav, card.id)}</b>
              ) : !readOnly && wav.wish[card.id] ? (
                <b>♡</b>
              ) : null}
            </button>
          ))}
        </div>
        {!matches.length && <p>{L('이 묶음을 모두 모았어요', 'Set complete', 'コンプリート')}</p>}
        <div className="d154Line">
          {matches.length > limit && (
            <button onClick={() => more(limit + 12)}>
              {L('더 보기', 'More', 'もっと見る')} {matches.length - limit}
            </button>
          )}
          {initial.id !== item.id && (
            <button onClick={(e) => open(e.currentTarget, initial)}>
              {L('처음 본 카드', 'First card', '最初のカード')}
            </button>
          )}
          <button onClick={copy}>
            {copied === 'ok'
              ? L('복사했어요', 'Copied', 'コピーしました')
              : L('카드 링크 복사', 'Copy card link', 'リンクをコピー')}
          </button>
        </div>
        {copied === 'manual' && (
          <input
            readOnly
            aria-label={L('카드 링크', 'Link', 'リンク')}
            value={url}
            onFocus={(e) => e.target.select()}
          />
        )}
      </section>
    </>
  )
}
