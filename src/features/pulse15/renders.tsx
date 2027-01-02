import { useState } from 'react'
import { getLocale, useLocale } from '../../i18n/locale'
import { recordText } from '../../i18n/records'
import { kstTimestamp } from '../../app/dates'
import { minute, recentMV, projection, livePace2041, type Pace } from './metrics'
import { useMinute, useSecond } from './feed'
import './pulse15.css'

export const lang = (ko: string, en: string, ja: string) =>
  getLocale() === 'ko' ? ko : getLocale() === 'en' ? en : ja
const format = (v: number, n = 0) => v.toLocaleString(getLocale(), { maximumFractionDigits: n })
const stamp = (t: number) => kstTimestamp(new Date(t).toISOString())
const smallRate = (n: number) => (n > 0 && n < 0.01 ? '<0.01' : format(n, 2))
export function RunningTotal({ stats, compact = false, now=Date.now() }: { stats:Pace; compact?:boolean; now?:number }) {
  const fresh=recentMV(stats.last.at,now)
  return <span className={'mvCounter'+(compact?' isMini':'')} data-estimate="false">
    <span className="mvCap">{fresh?lang('확인된 조회수','Confirmed','確認済み'):lang('마지막 확인','Last reading','最終確認')}</span>
    <strong className={compact?'live-number':'mvCount'}>{format(stats.last.views)}</strong>
  </span>
}
function EstimatedTotal({stats}:{stats:Pace}){
  const now = useSecond()
  const estimate = projection(stats, now)
  const hasEstimate = estimate !== null
  const value = estimate ?? stats.last.views
  const late = !recentMV(stats.last.at,now)
  return (
    <span className="mvCounter" data-estimate={hasEstimate}>
      <span className="mvCap">
        {hasEstimate
          ? lang('현재 추정', 'Estimate', '現在の推定')
          : late
            ? lang('마지막 확인', 'Last reading', '最終確認')
            : lang('확인된 조회수', 'Confirmed', '確認済み')}
      </span>
      <strong className="mvCount" aria-live="off">
        {format(value)}
      </strong>
      {hasEstimate && (
        <small className="mvOfficial">
          {lang('실측', 'Verified', '実測')} <span>{format(stats.last.views)}</span>
        </small>
      )}
    </span>
  )
}
export function PacePanel({ stats }: { stats: Pace }) {
  const now = Math.max(useMinute(), Date.now())
  const locale = useLocale()
  const [estimate, change] = useState(false)
  const { goal, last, span, achieved } = stats
  const { rate, comparison, eta, state } = livePace2041(stats, now)
  const distance = goal - last.views
  const share = (last.views % 1000000) / 10000
  const printed = stamp(stats.end)
  const delta = comparison === null ? '—' : (comparison > 0 ? '+' : '') + format(comparison, 1) + '%'
  return (
    <section
      className="pacePanel"
      aria-label={lang('조회 속도와 목표', 'View velocity and goal', '再生ペースと目標')}
    >
      <div className="v15Top">
        <span className="v15Kicker">MV / PACE</span>
        <div className="v15Choices">
          {[false, true].map((x) => (
            <button type="button" key={String(x)} aria-pressed={x === estimate} onClick={() => change(x)}>
              {x ? lang('1초 추정', '1s estimate', '1秒推定') : lang('실측만', 'Verified', '実測のみ')}
            </button>
          ))}
        </div>
      </div>
      <h2>{recordText(last.title)}</h2>
      {estimate ? <EstimatedTotal stats={stats}/> : <RunningTotal stats={stats} now={now}/>}
      <time dateTime={last.at}>
        {printed} {lang('확인', 'observed', '確認')}
        {state==='stale'&&'　'+lang('갱신 지연','Delayed','更新遅延')}
      </time>
      <div className="paceMetrics">
        <div>
          <span>{lang('초당 평균', 'Per second', '秒平均')}</span>
          <b>{rate === null ? '—' : smallRate(rate / 3600)}</b>
        </div>
        <div>
          <span>{lang('시간당 평균', 'Per hour', '時間平均')}</span>
          <b>{rate === null ? '—' : format(rate, 1)}</b>
        </div>
        <div>
          <span>{lang('어제 같은 시간 대비', 'vs yesterday', '前日同時刻比')}</span>
          <b>{delta}</b>
        </div>
      </div>
      <div className="paceMilestone">
        <div className="v15Top">
          <span>{lang('다음 기록', 'Next goal', '次の目標')}</span>
          <strong>
            {locale === 'en' ? format(goal / 1000000) + 'M' : format(goal / 10000) + lang('만 회', '', '万回')}
          </strong>
        </div>
        <div
          className="paceRule"
          role="progressbar"
          aria-label={lang('다음 100만 회 달성률', 'Next million', '次の100万回')}
          aria-valuemin={goal - 1000000}
          aria-valuemax={goal}
          aria-valuenow={last.views}
        >
          <i style={{ width: share + '%' }} />
        </div>
        <div className="v15Top">
          <span>
            {format(distance)}
            {lang('회 남음', ' left', '回で達成')}
          </span>
          <span>
            {estimate && eta
              ? lang('예상 ', 'Est ', '予想 ') + stamp(eta)
              : lang('실측 기준', 'Verified only', '実測基準')}
          </span>
        </div>
        {achieved && (
          <strong className="paceAchieved">
            {format(goal - 1000000)}
            {lang('회 돌파 확인', ' reached', '回突破を確認')}
          </strong>
        )}
      </div>
      <p data-pace={state}>
        {state==='correction'?lang('조회수가 낮아진 구간은 속도와 예상 시각 계산에서 제외해요','A downward revision interrupted this window','下方修正を含む区間のペースと予想時刻は表示しません'):
          state==='gap'?lang('관측이 끊긴 구간이 있어 속도와 예상 시각을 보류해요','Missing readings in this interval pause the rate and ETA','観測に空白があるためペースと予想時刻は保留中です'):
          state==='stale'?lang('마지막 실측 이후 2분이 지나 속도와 예상 시각을 숨겼어요','No reading for two minutes. Rate and ETA are paused','最終観測から2分が経過したためペースと予想時刻は保留中です'):
          state==='future'?lang('기기와 자료의 시각을 다시 확인해 주세요','Check your clock and the reading time','端末と観測時刻を確認してください'):
          rate===null?lang('다음 실측값을 기다리고 있어요','Waiting for another reading','次の実測値を待っています'):
          lang('최근 '+format(span/minute,1)+'분 평균이에요　관측이 지연되면 추정을 멈춰요',
            'Average over '+format(span/minute,1)+' min. Estimates pause on delays',
            '直近'+format(span/minute,1)+'分の平均です。更新が遅れると推定を停止します')}
      </p>
    </section>
  )
}
export {Broadcasts} from '../live/Broadcasts2041'
