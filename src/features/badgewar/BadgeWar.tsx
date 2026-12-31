import {Source183} from '../../components/Sources183'
import {Cast} from '../../components/Cast'
import {useScreenCredits} from '../../components/useScreenCredits'
import { memberNames, nameFor, recordText } from '../../i18n/records'
import { t, useLocale } from '../../i18n/locale'
import { Check, Play } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { dateText } from '../../app/dates'
import { href } from '../../app/routes'
import { toggleItem, useWav } from '../../app/wavState'
import { CompetitionLoading, MemberLinks } from '../../components/Competition'
import { Bars } from '../../components/Statistics'
import { Empty, External, Eyebrow, FeedNote, SectionTitle, Tabs, TextLink, formatted } from '../../components/ui'
import { VideoThumbnail } from '../../components/VideoThumbnail'
import { memberIndex } from '../../data/catalog'
import { useBadgeFeed } from '../../data/CompetitionFeeds'
import { badgeTotals } from '../../data/competitions'
import type { BadgeEpisode, BadgeSeason } from '../../data/competitions'

const clip = (id: string) => `https://www.youtube.com/watch?v=${id}`
const player = (id: string) => memberIndex.get(id as `S${string}`)
const rankLabel = (id: string) => `${id} ${nameFor(id as `S${string}`)}`

function Episode({ episode, watched, members }: { episode:BadgeEpisode; members:import('../../data/model').MemberId[]; watched:boolean }) {
  return <article className="badge-episode" id={`episode-${episode.id}`} tabIndex={-1} data-reveal>
    <External href={clip(episode.id)} className="badge-thumbnail">
      <VideoThumbnail id={episode.id} label="BADGE WAR"/>
      <span className="badge-play"><Play size={16} aria-hidden/>{t('공식 본편')}</span>
    </External>
    <div className="badge-episode-body">
      <div className="competition-card-top"><Eyebrow>EP {String(episode.number).padStart(2,'0')}</Eyebrow><time className="mini-meta" dateTime={episode.date}>{dateText(episode.date)}</time></div>
      <h3>{recordText(episode.title)}</h3><Cast video={{members}}/>{episode.place && <span className="mini-meta">{recordText(episode.place)}</span>}{episode.rule && <p>{recordText(episode.rule)}</p>}
      {(!!episode.rounds?.length || !!episode.steps?.length) && <details className="badge-disclosure">
        <summary>{t('미션 결과와 배지 내역')}</summary>
        {episode.rounds?.map(round => {
          const nonzero = round.changes.filter(change=>change.count !== 0)
          return <div key={recordText(round.label)} className="badge-round"><h4>{recordText(round.label)}</h4>
            {nonzero.length ? <div className="badge-changes">{nonzero.map(row => <a key={row.id} href={href('members',row.id)} className="small-link">{nameFor(row.id)} <b>{row.count > 0 ? '+' : '−'}{Math.abs(row.count)}</b></a>)}</div> : <p className="mini-meta">{t('수록된 배지 이동 없음')}</p>}
          </div>
        })}
        {episode.steps?.length ? <ol className="badge-timeline">{episode.steps.map(step => <li key={recordText(step.label)}><h4>{recordText(step.label)}</h4>
          {step.groups.map(group => <div key={recordText(group.label)}><span>{recordText(group.label)}</span><MemberLinks members={group.members}/></div>)}
        </li>)}</ol> : null}
      </details>}
      <div className="badge-episode-actions"><button type="button" aria-pressed={watched} aria-label={t('EP {0} 시청 완료',episode.number)} className={`button ${watched ? 'primary' : 'outline'}`}
        onClick={()=>toggleItem('watched',episode.id)}><Check size={16} aria-hidden/>{watched ? t('시청 완료') : t('시청 체크')}</button></div>
    </div>
  </article>
}

function SeasonResults({ season }: { season:BadgeSeason }) {
  const best = Math.max(0,...season.players.map(item=>item.badges))
  const leaders = season.players.filter(item=>item.badges === best).map(item=>item.id)
  return <details className="badge-season-results badge-disclosure" data-reveal>
    <summary>{t('시즌 결과 보기')}</summary>
    <div className="badge-season-result-body">
      <div className="badge-winner"><Eyebrow>FINAL RESULT</Eyebrow><h3>{recordText(season.result) || t('시즌 우승')}</h3><MemberLinks members={season.winners}/>
        {leaders.length > 0 && <p>{t('게임 배지 최다 보유 · {0} {1}개',memberNames(leaders),best)}</p>}
        {season.scoring && <p className="feed-note">{recordText(season.scoring)}</p>}
      </div>
      {season.players.length > 0 && <Bars label={t('시즌 종료 게임 배지')} data={[...season.players].sort((a,b)=>b.badges-a.badges).map(item=>({
        count:item.badges,label:rankLabel(item.id),color:player(item.id)?.room.accent,
        hint:item.benefits ? t('베네핏 {0}개',item.benefits) : undefined,
      }))}/>}
    </div>
  </details>
}

function CareerBadges({ seasons }: { seasons:BadgeSeason[] }) {
  const locale=useLocale()
  const data = useMemo(() => [...badgeTotals(seasons)].sort((a,b)=>b[1].badges-a[1].badges || a[0].localeCompare(b[0])).map(([id,total])=>({
    count:total.badges,label:rankLabel(id),color:player(id)?.room.accent,hint:t('{0}시즌',total.seasons),
  })),[seasons,locale])
  return <details className="badge-season-results badge-disclosure" data-reveal>
    <summary>{t('역대 게임 배지 누적 순위')}</summary>
    <div className="badge-career">
      <p className="feed-note">{t('본편 시즌별 최종 보유량 합계 · 기본 지급분과 게임 정산 포함 · 베네핏과 외전 제외')}</p>
      <Bars label={t('멤버별 역대 게임 배지 최종 보유 합계')} data={data}/>
    </div>
  </details>
}

export default function BadgeWar({ params }: { params:URLSearchParams }) {
  const cast=useScreenCredits()
  const feed = useBadgeFeed()
  const seasons = feed.value?.seasons
  const [view,setView] = useState('all')
  const {watched} = useWav()
  const season = seasons?.find(item=>item.id===params.get('season')) || seasons?.[0]
  const activeEpisode=params.get('episode')
  useEffect(()=>{
    if (!activeEpisode || !season) return
    const card=document.getElementById(`episode-${activeEpisode}`)
    card?.scrollIntoView({block:'center',behavior:'instant'})
    card?.focus({preventScroll:true})
  },[activeEpisode,season])
  const displayed = season?.episodes.filter(item=>item.id===activeEpisode || view==='all' || (view==='watched' ? watched[item.id] : !watched[item.id]))
  return <section aria-label={t('배지전쟁 회차 아카이브')} className="competition badge-war">
    <SectionTitle tag="BADGE WAR" title={t('배지전쟁')}/>
    {!season || !seasons ? <CompetitionLoading failed={feed.status==='unavailable'} retry={feed.retry}/> : <>
      <FeedNote fallback={feed.status==='fallback'}/>
      <div className="tabs route-tabs" role="group" aria-label={t('배지전쟁 시즌')}>{seasons.map(item=>
        <a href={href('media','badge-war',{season:item.id})} key={item.id} aria-current={item.id===season.id ? 'page' : undefined}>{item.number ? t('시즌 {0}',item.number) : recordText(item.title)}</a>)}</div>
      <div className="badge-season" data-reveal>
        <div><Eyebrow>{season.number ? `SEASON ${String(season.number).padStart(2,'0')}` : 'SIDE STORIES'}</Eyebrow><h3>{recordText(season.title)}</h3>
          <p>{recordText(season.theme)}</p>
          <div className="competition-links">{season.gravity && <TextLink href={href('archive','gravity',undefined,season.gravity)}>{t('연결된 Gravity')}</TextLink>}<Source183 url={season.source} label={recordText(season.title)} group="BADGE WAR"/></div>
        </div>
        <dl><div><dt>{t('공개 회차')}</dt><dd>{t('{0}편',season.episodes.length)}</dd></div>
          {season.members.length > 0 && <div><dt>{t('촬영 참여')}</dt><dd>{t('{0}인',season.members.length)}</dd></div>}
          {season.place && <div><dt>{t('촬영지')}</dt><dd>{recordText(season.place)}</dd></div>}
          <div><dt>{t('시청 완료')}</dt><dd>{season.episodes.filter(item=>watched[item.id]).length} / {season.episodes.length}</dd></div></dl>
      </div>
      {season.rules.length > 0 && <ul className="badge-rules">{season.rules.map(rule=><li key={rule}>{recordText(rule)}</li>)}</ul>}
      <div className="badge-filters"><Tabs label={t('배지전쟁 시청 필터')} choices={[[ "all",t('전체 회차') ],[ "unwatched",t('미시청') ],[ "watched",t('시청 완료') ]]} value={view} onChange={setView}/></div>
      <div className="badge-episodes">{displayed?.map(item=><Episode members={cast[item.id]||[]} key={item.id} episode={item} watched={!!watched[item.id]}/>)}</div>
      {!displayed?.length && <Empty action={<button className="button outline" type="button" onClick={()=>setView('all')}>{t('전체 회차')}</button>}>{t('이 조건에 해당하는 회차가 없어요')}</Empty>}
      {(season.winners.length>0 || season.players.length>0) && <SeasonResults key={season.id} season={season}/>}
      <CareerBadges seasons={seasons}/>
      <p className="feed-note">{t('배지와 생존 흐름은 회차별로 확인된 장면 및 공개 기록 기준')}</p>
    </>}
  </section>
}
