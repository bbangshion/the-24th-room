import { useEffect, useRef, useState } from 'react'
import { asset } from '../../data/DataSyncService'
import { v8Request } from '../../data/v8Api'
import { L, num } from '../os/common'
import { kstTimestamp } from '../../app/dates'
import { referenceData, type Reference } from './referenceData'
import { editionKey } from '../../data/objektMinute'
const memory = new Map<string, Reference>()
export default function CardReference({ card }: { card: string }) {
  const id = editionKey(card)
  const [info, show] = useState<Reference | undefined>(() => memory.get(id))
  const [loading, start] = useState(false)
  const [error, fail] = useState(false)
  const active = useRef<AbortController | null>(null)
  useEffect(
    () => () => {
      active.current?.abort()
      active.current = null
    },
    [],
  )
  async function read() {
    if (active.current || !/^[a-z0-9-]{3,115}$/.test(id)) return
    const ctl = new AbortController()
    active.current = ctl
    const timeout = window.setTimeout(() => ctl.abort(), 21000)
    start(true)
    fail(false)
    try {
      for (let i = 0; i < 5; i++) {
        if (i)
          await new Promise<void>((resolve) => {
            const h = window.setTimeout(resolve, [0, 1300, 2100, 3200, 3900][i])
            ctl.signal.addEventListener(
              'abort',
              () => {
                clearTimeout(h)
                resolve()
              },
              { once: true },
            )
          })
        if (ctl.signal.aborted || active.current !== ctl) throw Error()
        const query = '?view=market&edition=' + (i ? 'get154-' : 'ref154-') + id + '&check=' + Date.now()
        const v = referenceData(await v8Request(asset('./'), query, ctl.signal), id)
        if (!v || ctl.signal.aborted || active.current !== ctl) throw Error()
        if (v.body && v.checked && v.checked >= (memory.get(id)?.checked || 0)) {
          if (memory.size >= 48) memory.delete(memory.keys().next().value!)
          memory.set(id, v)
        }
        show(v.body ? v : { ...memory.get(id), ...v })
        if (v.state !== 'waiting') return
      }
      throw Error()
    } catch {
      if (active.current === ctl) fail(true)
    } finally {
      clearTimeout(timeout)
      if (active.current === ctl) {
        active.current = null
        start(false)
      }
    }
  }
  const b = info?.body
  const link = b?.slug ? 'https://apollo.cafe/events/' + b.slug : 'https://apollo.cafe/'
  return (
    <section className="d154 d154Ref" data-testid="reference154">
      <span className="eyebrow">APOLLO / OBJEKT</span>
      <div className="d154Line">
        <h3>{L('발행과 배포', 'Copies and release', '発行と配布')}</h3>
        <button disabled={loading} onClick={read}>
          {loading
            ? L('확인 중', 'Checking', '確認中')
            : info?.body
              ? L('다시 확인', 'Refresh', '更新')
              : L('Apollo 조회', 'Check Apollo', 'Apolloで確認')}
        </button>
      </div>
      {!b && !error && info?.state !== 'later' && (
        <p>
          {L(
            '등록 수량과 전송 가능한 수량, 배포 행사를 확인해요',
            'Check copy counts and the release event',
            '登録数、転送できる枚数、配布イベントを確認できます',
          )}
        </p>
      )}
      {info?.form && (
        <p>
          {info.form === 'online'
            ? L('온라인', 'Online', 'オンライン')
            : L('오프라인', 'Offline', 'オフライン')}
          {info.audio ? '　' + L('음성 포함', 'With audio', '音声あり') : ''}
        </p>
      )}
      {b && info?.checked && (
        <>
          <div className="d154Numbers">
            <div>
              <span>{L('등록 수량', 'Total copies', '登録数')}</span>
              <strong>{num(b.total)}</strong>
            </div>
            <div>
              <span>{L('전송 가능', 'Transferable', '転送可')}</span>
              <strong>{num(b.transferable)}</strong>
            </div>
          </div>
          {b.total > 0 && (
            <>
              <progress
                aria-label={L('전송 가능 비율', 'Transferable share', '転送可の割合')}
                max={b.total}
                value={b.transferable}
              />
              <div className="d154Line">
                <span>{L('전송 가능 비율', 'Transferable share', '転送可の割合')}</span>
                <b>{((100 * b.transferable) / b.total).toFixed(2)}%</b>
              </div>
            </>
          )}
          {b.event && (
            <p>
              <b>{b.event}</b>
              {b.era && (
                <>
                  <br />
                  {b.era}
                </>
              )}
            </p>
          )}
          <div className="d154Line">
            <a target="_blank" rel="noopener noreferrer" href={link}>
              {b.slug ? L('Apollo 행사 정보', 'Apollo event', 'Apolloのイベント') : 'Apollo'}
            </a>
            {b.post && (
              <a target="_blank" rel="noopener noreferrer" href={b.post}>
                {L('공식 공지', 'Official post', '公式告知')}
              </a>
            )}
          </div>
          <small>
            {L('Apollo 확인', 'Apollo checked', 'Apollo確認')}　
            {kstTimestamp(new Date(info.checked).toISOString())}
            <br />
            {L(
              '최대 6시간 동안 확인한 값을 다시 써요　Base 집계와 기준 시각이 달라요',
              'Cached for up to six hours independently of Base',
              '最大6時間保存　Baseとは集計時刻が異なります',
            )}
          </small>
        </>
      )}
      {(error || info?.state === 'later') && (
        <p role="status">
          {L(
            '새 수량을 확인하지 못했어요　잠시 후 다시 시도해 주세요',
            'No new figures available yet  Try again later',
            '最新情報を取得できませんでした　時間をおいてもう一度お試しください',
          )}
        </p>
      )}
    </section>
  )
}
