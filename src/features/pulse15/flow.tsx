import {supabaseOrigin} from '../../data/archiveLive'
import {pulseJson} from '../../data/pulseSources'
import { useEffect, useState, type ComponentType } from 'react'
import { members } from '../../data/catalog'
import { kstTimestamp } from '../../app/dates'
import { href } from '../../app/routes'
import { nameFor } from '../../i18n/records'
import { getLocale } from '../../i18n/locale'
import type { Market, Edition } from '../market/rolling'
import { beginnings, hour, spikes, validBulletin, type Radar, type EditionRow } from './metrics'
import { useBulletin, useMinute } from './feed'
import { lang as l } from './renders'

const n = (x: number) => x.toLocaleString(getLocale(), { maximumFractionDigits: 1 })
const sign = (x: number) => (x > 0 ? '+' : '') + n(x)
function ratio(m: number, s: number) {
  return m === 0 ? '—' : n((100 * s) / m) + '%'
}
function labels() {
  return {
    minted: l('민팅', 'Mint', '発行'),
    sent: l('전송', 'Transfer', '転送'),
    spun: l('스핀', 'Spin', 'スピン'),
    net: l('순증', 'Net', '純増'),
  }
}
type Period = Market['periods'][number]
type Key = keyof ReturnType<typeof labels>
export function MemberGrid({ period }: { period: Period }) {
  const [metric, set] = useState<Key>('minted')
  const [selected, choose] = useState<string>('')
  const terms = labels()
  const keys = Object.keys(terms) as Key[]
  const rows = members.map(({ id }) => {
    const counts = period.members.find((r) => r.id === id)
    return {
      id,
      minted: counts?.minted ?? 0,
      spun: counts?.spun ?? 0,
      sent: counts?.sent ?? 0,
      net: counts?.net ?? 0,
    }
  })
  const peak = rows.reduce((a, b) => (Math.abs(b[metric]) > Math.abs(a[metric]) ? b : a))
  const active = rows.find((r) => r.id === selected) ?? peak
  const total = period.totals
  return (
    <section className="v15Map">
      <div className="v15Top">
        <h4>{l('멤버별 유통 지도', 'Member activity', 'メンバー別の流通')}</h4>
        <div className="v15Choices">
          {keys.map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={metric === k}
              onClick={() => {
                set(k)
                choose('')
              }}
            >
              {terms[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="v15Heat">
        {rows.map((row) => {
          const value = row[metric]
          const weight = Math.sqrt(Math.abs(value) / Math.max(Math.abs(peak[metric]), 1))
          const amount = metric === 'net' ? sign(value) : n(value)
          return (
            <button
              type="button"
              key={row.id}
              aria-pressed={active.id === row.id}
              aria-label={[row.id, nameFor(row.id), terms[metric], amount].join(' ')}
              style={{
                backgroundColor:
                  'color-mix(in srgb, ' +
                  (value < 0 ? 'var(--muted)' : 'var(--accent)') +
                  ' ' +
                  Math.round(weight * 30) +
                  '%, var(--panel))',
              }}
              onClick={() => choose(row.id)}
            >
              <span>{row.id}</span>
              <strong>{nameFor(row.id)}</strong>
              <b>{amount}</b>
            </button>
          )
        })}
      </div>
      <div className="v15Detail">
        <div className="v15Top">
          <strong>
            {active.id}　{nameFor(active.id)}
          </strong>
          <a className="text-link" href={href('objekt', 'catalog', { member: active.id })}>
            {l('도감 보기', 'View collection', '図鑑へ')}
          </a>
        </div>
        <div className="paceMetrics">
          {keys.map((k) => (
            <div key={k}>
              <span>{terms[k]}</span>
              <b>{k === 'net' ? sign(active.net) : n(active[k])}</b>
            </div>
          ))}
        </div>
        <p className="v15Ratio">
          <span>
            {l('민팅 대비 스핀', 'Spins / mints', '発行に対するスピン')} {ratio(active.minted, active.spun)}
          </span>
          <span>
            {l('전체', 'All', '全体')} {ratio(total.minted, total.spun)}
          </span>
        </p>
      </div>
      <p>
        {l(
          '색이 진할수록 변동 폭이 커요 순증이 음수인 칸은 회색이에요',
          'Intensity tracks absolute units Negative net counts are grey',
          '濃さは数量の絶対値を表し、純減は灰色です',
        )}
      </p>
    </section>
  )
}
export function EditionNet({ data }: { data: Edition }) {
  const { minted, spun } = data.totals
  return (
    <div className="v15Net">
      <div className="v15Top">
        <span>
          {l('기간 순증', 'Net change', '期間純増')} <b>{sign(minted - spun)}</b>
        </span>
        <span>
          {l('민팅 대비 스핀', 'Spins / mints', '発行に対するスピン')} <b>{ratio(minted, spun)}</b>
        </span>
      </div>
      <p>
        {l(
          '이전에 발행된 카드도 스핀에 투입돼 비율이 100%를 넘을 수 있어요',
          'Older cards may be spun, so this ratio can exceed 100%.',
          '過去の発行分も含むため100%を超えることがあります',
        )}
      </p>
    </div>
  )
}
function useClosedMinutes(origin?:string,through?:number) {
  const [current,set]=useState<{origin:string;data:Radar}>()
  useEffect(()=>{
    if(!supabaseOrigin(origin)||!through)return
    const base=origin
    let active:AbortController|undefined
    function check(){
      if(document.hidden||navigator.onLine===false){active?.abort();active=undefined;return}
      if(active)return
      const task=active=new AbortController()
      const guard=setTimeout(()=>task.abort(),6500)
      fetch(new URL('/functions/v1/objekt-sync?view=radar',base),{cache:'no-store',redirect:'error',credentials:'omit',signal:task.signal})
        .then(r=>pulseJson(r,20000)).then(raw=>{
          const msg:unknown={schema:1,radar:raw}
          if(active!==task||task.signal.aborted||!validBulletin(msg)||!msg.radar)return
          const data=msg.radar
          set(old=>old?.origin===base&&old.data.through>=data.through?old:{origin:base,data})
        }).catch(()=>{}).finally(()=>{clearTimeout(guard);if(active===task)active=undefined})
    }
    check()
    document.addEventListener('visibilitychange',check)
    window.addEventListener('online',check)
    return ()=>{active?.abort();active=undefined;document.removeEventListener('visibilitychange',check);window.removeEventListener('online',check)}
  },[origin,through])
  return current?.origin===origin?current?.data:undefined
}
export function EditionRadar({
  origin, through,
  title,
  Trace,
}: {
  origin?: string
  through?: number
  title: (id: string) => string
  Trace: ComponentType<{ id: string }>
}) {
  const { radar:fallback } = useBulletin() ?? {}
  const current=useClosedMinutes(origin,through)
  const radar=current&&(!fallback||current.through>=fallback.through)?current:fallback
  const [mode, set] = useState<'sent' | 'minted'>('sent')
  const [chosen, select] = useState('')
  const now = useMinute()
  const mint = mode === 'minted'
  const rows = radar ? (mint ? beginnings(radar) : spikes(radar)) : []
  const partial = radar && radar.through - radar.since < (mint ? 168 : 24) * hour
  const late = radar && now - radar.through > 3 * 60000
  function stat(row: EditionRow) {
    if (mint) return l('민팅 ', 'Mints ', '発行 ') + n(row.minted)
    if (!row.prior) return l('직전 23시간 전송 없음', 'None in prior 23h', '直前23時間は転送なし')
    return n((row.sent * 23) / row.prior) + l('배', '×', '倍')
  }
  return (
    <section className="v15Radar">
      <div className="v15Top">
        <span className="v15Kicker">EDITION / 1H</span>
        <div className="v15Choices">
          {(['sent', 'minted'] as const).map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={mode === k}
              onClick={() => {
                set(k)
                select('')
              }}
            >
              {k === 'sent'
                ? l('전송 급상승', 'Rising', '転送急増')
                : l('7일 내 첫 민팅', 'First in 7d', '7日間で初発行')}
            </button>
          ))}
        </div>
      </div>
      {radar && (
        <time className="v15At">
          {late ? l('갱신 지연　', 'Delayed　', '更新遅延　') : ''}
          {kstTimestamp(new Date(radar.through).toISOString())}
        </time>
      )}
      <p>
        {mint
          ? l(
              '앞선 167시간 동안 민팅이 없다가 최근 한 시간에 발행된 카드예요',
              'Minted this hour after 167 hours without mints',
              '直前167時間に発行がなく、この1時間に発行されたカードです',
            )
          : l(
              '지난 1시간에 3장 이상 전송된 카드 중 직전 23시간의 시간당 평균을 두 배 이상 기록한 카드예요',
              'At least 3 transfers in the last hour, at least twice the prior 23-hour average',
              '直近1時間に3枚以上かつ直前23時間の時間平均の2倍以上転送されたカードです',
            )}
      </p>
      {!radar || partial ? (
        <p className="v15Empty">
          {l('집계 구간을 확인하고 있어요', 'Waiting for a complete interval', '集計中です')}
        </p>
      ) : !rows.length ? (
        <p className="v15Empty">
          {l(
            '이 구간에 조건을 충족한 에디션이 없어요',
            'No matching editions this hour',
            'この時間帯に該当するカードはありません',
          )}
        </p>
      ) : (
        rows.map((r, i) => (
          <button
            className="v15Rise"
            type="button"
            key={r.key}
            aria-expanded={chosen === r.key}
            onClick={() => select(chosen === r.key ? '' : r.key)}
          >
            <small>{String(i + 1).padStart(2, '0')}</small>
            <span>
              <strong>{title(r.key)}</strong>
              <small>
                {labels().sent} {n(r.sent)}　{labels().spun} {n(r.spun)}
              </small>
            </span>
            <b>{stat(r)}</b>
          </button>
        ))
      )}
      {chosen && (
        <div className="v15Pinned">
          <div className="v15Top">
            <strong>{title(chosen)}</strong>
            <button onClick={() => select('')}>{l('접기', 'Close', '閉じる')}</button>
          </div>
          <Trace key={chosen} id={chosen} />
        </div>
      )}
    </section>
  )
}
