import { useState } from 'react'
import { kstTimestamp } from '../../app/dates'
import { L, num } from '../os/common'
import { HOUR, type Counts, type Edition } from './rolling'
import '../objekt/depth.css'
const stamp = (ms: number) => kstTimestamp(new Date(ms).toISOString())
const signed = (n: number) => (n > 0 ? '+' : '') + num(n)
export function sliceCounts(d: Edition, h: number, offset = 0) {
  if (d.through - d.since < (offset + h) * HOUR) return
  return d.bins.slice(-(offset + h), offset ? -offset : undefined).reduce(
    (a, b) => ({
      minted: a.minted + b.minted,
      spun: a.spun + b.spun,
      sent: a.sent + b.sent,
    }),
    { minted: 0, spun: 0, sent: 0 },
  )
}
export default function EditionBook({
  data: d,
  stale,
  refresh,
  busy,
}: {
  data: Edition
  stale: boolean
  refresh: () => void
  busy: boolean
}) {
  const [windowH, set] = useState(24)
  const book = d.book
  const choices = [1, 24, 168, 0]
  const labels = ['1H', '24H', '7D', L('누적', 'Total', '累積')]
  const h = windowH === 0 && !book ? 24 : windowH
  const value = h ? sliceCounts(d, h) : book
  const prev = h ? sliceCounts(d, h, h) : undefined
  const edge = h ? d.through : (book?.through ?? d.through)
  const delta = Math.max(0, Math.floor((Date.now() - edge) / 60000))
  const types: Record<keyof Counts, string> = {
    minted: L('민팅', 'Minted', '発行'),
    spun: L('스핀 투입', 'Spin', 'スピン'),
    sent: L('전송', 'Sent', '転送'),
  }
  const net = (x: Counts) => x.minted - x.spun
  return (
    <div className="d154 d154Flow" data-testid="edition154">
      <span className="eyebrow">BASE / EDITION</span>
      <div className="d154Line">
        <h3>{L('이 카드의 흐름', 'Edition activity', 'カードの動き')}</h3>
        <button disabled={busy} onClick={refresh}>
          {busy ? L('확인 중', 'Checking', '確認中') : L('다시 확인', 'Refresh', '更新')}
        </button>
      </div>
      <div className="d154Tabs">
        {choices.map((n, i) => (
          <button key={n} disabled={!n && !book} aria-pressed={h === n} onClick={() => set(n)}>
            {labels[i]}
          </button>
        ))}
      </div>
      {(stale || delta >= 3) && (
        <p role="status">
          {L('마지막 확정 후', 'Since confirmation', '最終確定から')} {delta}
          {L('분', ' min', '分')}　{stamp(edge)}
        </p>
      )}
      {value ? (
        <>
          <div className="d154Numbers">
            {(['minted', 'spun', 'sent', 'net'] as const).map((k) => {
              const n = k === 'net' ? net(value) : value[k]
              return (
                <div key={k}>
                  <span>{k === 'net' ? L('순증', 'Net', '純増') : types[k]}</span>
                  <strong>{k === 'net' ? signed(n) : num(n)}</strong>
                  {prev && <small>{signed(n - (k === 'net' ? net(prev) : prev[k]))}</small>}
                </div>
              )
            })}
          </div>
          {prev && (
            <p>
              {L(
                '아래 숫자는 직전 같은 길이의 구간과 비교한 차이예요',
                'Lower figures compare the preceding interval',
                '下段は直前の同じ期間との差です',
              )}
            </p>
          )}
        </>
      ) : (
        <p>{L('기간 전체를 확인한 뒤 표시해요', 'Waiting for a full interval', '全期間の確認待ち')}</p>
      )}
      {book && h === 0 && (
        <>
          <p>
            {stamp(book.since)}
            <br />
            {stamp(book.through)} {L('까지', 'end', 'まで')}
          </p>
          <p>
            {L(
              '관측 기간의 누적값이에요　총발행량이나 현재 유통량은 알 수 없어요',
              'Observed totals only  Lifetime supply is unknown',
              '観測期間の集計です　総発行数は不明です',
            )}
          </p>
          {book.first !== null && book.last !== null && (
            <p>
              {L('첫 활동', 'First', '最初')}　{stamp(book.first)}
              <br />
              {L('최근 활동', 'Last', '直近')}　{stamp(book.last)}
            </p>
          )}
        </>
      )}
      {book && (
        <details>
          <summary>
            {L('Base 거래 원문', 'Base transaction records', 'Base取引履歴')}　{book.proof.length}
          </summary>
          <p>
            {L(
              '최근 7일간 확인한 로그 중 최대 8건이에요　전송 기록만으로 매매 여부는 알 수 없어요',
              'Up to eight matched logs in seven days  Transfers do not establish sales',
              '直近7日間の確認済みログから最大8件　売買の判定はできません',
            )}
          </p>
          {book.proof.map((p) => (
            <a
              key={p.ms + '-' + p.index}
              target="_blank"
              rel="noopener noreferrer"
              className="d154Proof"
              href={'https://basescan.org/tx/' + p.tx}
            >
              <strong>{types[p.metric]}</strong>　Token #{p.token}
              <br />
              {stamp(p.ms)}　{p.tx.slice(0, 9)}…{p.tx.slice(-5)}
            </a>
          ))}
        </details>
      )}
    </div>
  )
}
