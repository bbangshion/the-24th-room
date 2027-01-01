import { href } from '../../app/routes'
import { useFeed } from '../../data/DataSyncService'
import { lastMoment } from '../records/resume'
import { wording } from '../../i18n/wording.js'
import { useState } from 'react'
import { getLocale, useLocale } from '../../i18n/locale'
import { recordText } from '../../i18n/records'
import { kstTimestamp } from '../../app/dates'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import { minute, recentMV, projection, type Bulletin, type Pace, type Show } from './metrics'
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
  const now = useMinute()
  const locale = useLocale()
  const [estimate, change] = useState(false)
  const { rate, goal, last, comparison, eta, span, achieved } = stats
  const distance = goal - last.views
  const near = stats.end <= now + minute && now < stats.until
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
        {!recentMV(last.at,now)&&' · '+lang('갱신 지연','Delayed','更新遅延')}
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
            {estimate && near && eta && eta > now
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
      <p>
        {rate === null
          ? lang(
              '비교할 실측값이 부족하거나 조회수가 정정됐어요',
              'Not enough readings or a count was corrected',
              'データ不足または再生数の訂正がありました',
            )
          : lang(
              '최근 ' +
                format(span / minute, 1) +
                '분 평균 기준 새 실측값이 오면 보정하고, 지연 시 추정을 멈춰요',
              'Based on ' +
                format(span / minute, 1) +
                ' min Estimates reset on new readings and pause on delays',
              '直近' + format(span / minute, 1) + '分の平均。新しい実測値で補正し、遅延時は推定を停止します',
            )}
      </p>
    </section>
  )
}
// An ended stream can still be processing. Only open the archive for the
// exact public-channel ID, and leave verification to the player.
function Replay203({show}:{show:Show}){
  const feed=useFeed('videos')
  const linked=feed.status==='live'&&feed.value.items.some(v=>v.id===show.id&&v.official&&!v.unavailable)
  const moment=linked?lastMoment():null
  const sec=moment?.id===show.id?moment.sec:0
  const link=linked?href('media','all',{video:show.id,...(sec?{at:String(sec)}:{})}):'https://www.youtube.com/watch?v='+show.id
  return <a className="v15Show" href={link} target={linked?undefined:'_blank'} rel="noreferrer">
    <VideoThumbnail id={show.id} label="YouTube"/>
    <div>
      <b>{lang('방송 종료','Ended','終了')}</b>
      <strong>{wording(show.title)}</strong>
      <time>{stamp(show.time)}</time>
      <small>{sec?lang('이어보기','Resume','続きから')+'　'+new Date(sec*1000).toISOString().slice(11,19)
        :linked?lang('보관 영상에서 다시보기 확인','Check replay in archive','アーカイブで再生を確認')
        :lang('YouTube에서 다시보기 공개 여부 확인','Check replay availability on YouTube','YouTubeでアーカイブの公開状況を確認')}</small>
    </div>
  </a>
}
export function Broadcasts({ music, brief = false }: { music: Bulletin['music']; brief?: boolean }) {
  const now = useMinute()
  const age = music ? now - music.at : Infinity
  const fresh = age <= 2 * minute
  const priority={live:0,upcoming:1,ended:2}
  const items = (music?.shows.filter((s) =>
      s.state === 'ended'
        ? s.time<=now && s.time > now - (brief?30:360)*minute && (!brief||fresh)
        : s.state === 'upcoming'
          ? s.time >= now - 30 * minute && age < 3 * 60 * minute
          : fresh,
    ) ?? []).sort((a,b)=>priority[a.state]-priority[b.state]||(a.state==='ended'?b.time-a.time:a.time-b.time))
  if (brief && !items.length) return null
  return (
    <section className="v15Broadcast" aria-label={lang('공식 라이브', 'Official broadcasts', '公式ライブ')}>
      <div className="v15Top">
        <span className="v15Kicker">tripleS / ON AIR</span>
        <a
          className="text-link"
          target="_blank"
          rel="noreferrer"
          href="https://www.youtube.com/channel/UCJnL-TBcsYrF2SLs7tmiC8Q/streams"
        >
          {lang('공식 채널', 'Channel', '公式チャンネル')}
        </a>
      </div>
      {items.slice(0, brief ? 1 : 4).map((s) => s.state==='ended'?<Replay203 key={s.id} show={s}/>:(
        <a
          className="v15Show"
          href={'https://www.youtube.com/watch?v=' + s.id}
          key={s.id}
          target="_blank"
          rel="noreferrer"
        >
          <VideoThumbnail id={s.id} label="YouTube" />
          <div>
            <b>
              {s.state === 'live'
                ? lang('방송 중', 'Live', '配信中')
                : lang('방송 예정', 'Upcoming', '配信予定')}
              {s.state === 'live' && s.viewers !== undefined
                ? '　' + format(s.viewers) + lang('명 시청 중', ' watching', '人視聴中')
                : ''}
            </b>
            <strong>{wording(s.title)}</strong>
            <time>{stamp(s.time)}</time>
          </div>
        </a>
      ))}
      {!items.length && (
        <small>
          {fresh
            ? lang(
                '현재 확인된 공식 방송이 없어요',
                'No verified broadcast right now',
                '確認された放送はありません',
              )
            : lang(
                '새 방송 정보를 기다리고 있어요',
                'Waiting for broadcast updates',
                '放送情報を待っています',
              )}
        </small>
      )}
      {music && (
        <small>
          {lang('마지막 확인 ', 'Checked ', '最終確認 ')}
          {stamp(music.at)}
        </small>
      )}
    </section>
  )
}
