import { Check, Play } from 'lucide-react'
import { useMemo, useState } from 'react'
import { dateText } from '../../app/dates'
import { href } from '../../app/routes'
import { toggleItem, useWav } from '../../app/wavState'
import { CompetitionLoading, MemberLinks } from '../../components/Competition'
import { Bars } from '../../components/Statistics'
import { Empty, External, Eyebrow, FeedNote, LazyImage, SectionTitle, Tabs, TextLink, formatted } from '../../components/ui'
import { memberIndex, namesOf } from '../../data/catalog'
import { useBadgeFeed } from '../../data/CompetitionFeeds'
import { badgeTotals } from '../../data/competitions'
import type { BadgeEpisode, BadgeSeason } from '../../data/competitions'

const clip = (id: string) => `https://www.youtube.com/watch?v=${id}`
const player = (id: string) => memberIndex.get(id as `S${string}`)
const rankLabel = (id: string) => `${id} ${player(id)?.ko ?? ''}`

function Episode({ episode, watched }: { episode:BadgeEpisode; watched:boolean }) {
  return <article className="badge-episode" data-reveal>
    <External href={clip(episode.id)} className="badge-thumbnail">
      <LazyImage src={`https://i.ytimg.com/vi/${episode.id}/hqdefault.jpg`} alt="" label="BADGE WAR" aspect="16 / 9" />
      <span className="badge-play"><Play size={16} aria-hidden/>공식 본편</span>
    </External>
    <div className="badge-episode-body">
      <div className="competition-card-top"><Eyebrow>EP {String(episode.number).padStart(2,'0')}</Eyebrow><time className="mini-meta" dateTime={episode.date}>{dateText(episode.date)}</time></div>
      <h3>{episode.title}</h3>{episode.place && <span className="mini-meta">{episode.place}</span>}{episode.rule && <p>{episode.rule}</p>}
      {(!!episode.rounds?.length || !!episode.steps?.length) && <details className="badge-disclosure">
        <summary>미션 결과와 배지 내역</summary>
        {episode.rounds?.map(round => {
          const nonzero = round.changes.filter(change=>change.count !== 0)
          return <div key={round.label} className="badge-round"><h4>{round.label}</h4>
            {nonzero.length ? <div className="badge-changes">{nonzero.map(row => <a key={row.id} href={href('members',row.id)} className="small-link">{player(row.id)?.ko} <b>{row.count > 0 ? '+' : '−'}{Math.abs(row.count)}</b></a>)}</div> : <p className="mini-meta">수록된 배지 이동 없음</p>}
          </div>
        })}
        {episode.steps?.length ? <ol className="badge-timeline">{episode.steps.map(step => <li key={step.label}><h4>{step.label}</h4>
          {step.groups.map(group => <div key={group.label}><span>{group.label}</span><MemberLinks members={group.members}/></div>)}
        </li>)}</ol> : null}
      </details>}
      <div className="badge-episode-actions"><button type="button" aria-pressed={watched} aria-label={`EP ${episode.number} 시청 완료`} className={`button ${watched ? 'primary' : 'outline'}`}
        onClick={()=>toggleItem('watched',episode.id)}><Check size={16} aria-hidden/>{watched ? '시청 완료' : '시청 체크'}</button></div>
    </div>
  </article>
}

function SeasonResults({ season }: { season:BadgeSeason }) {
  const best = Math.max(0,...season.players.map(item=>item.badges))
  const leaders = season.players.filter(item=>item.badges === best).map(item=>item.id)
  return <details className="badge-season-results badge-disclosure" data-reveal>
    <summary>시즌 결과 보기</summary>
    <div className="badge-season-result-body">
      <div className="badge-winner"><Eyebrow>FINAL RESULT</Eyebrow><h3>{season.result || '시즌 우승'}</h3><MemberLinks members={season.winners}/>
        {leaders.length > 0 && <p>게임 배지 최다 보유 · {namesOf(leaders)} · {best}개</p>}
        {season.scoring && <p className="feed-note">{season.scoring}</p>}
      </div>
      {season.players.length > 0 && <Bars label="시즌 종료 게임 배지" data={[...season.players].sort((a,b)=>b.badges-a.badges).map(item=>({
        count:item.badges,label:rankLabel(item.id),color:player(item.id)?.room.accent,
        hint:item.benefits ? `베네핏 ${item.benefits}개` : undefined,
      }))}/>}
    </div>
  </details>
}

function CareerBadges({ seasons }: { seasons:BadgeSeason[] }) {
  const data = useMemo(() => [...badgeTotals(seasons)].sort((a,b)=>b[1].badges-a[1].badges || a[0].localeCompare(b[0])).map(([id,total])=>({
    count:total.badges,label:rankLabel(id),color:player(id)?.room.accent,hint:`${total.seasons}시즌`,
  })),[seasons])
  return <details className="badge-season-results badge-disclosure" data-reveal>
    <summary>역대 게임 배지 누적 순위</summary>
    <div className="badge-career">
      <p className="feed-note">본편 시즌별 최종 보유량 합계 · 기본 지급분과 게임 정산 포함 · 베네핏과 외전 제외</p>
      <Bars label="멤버별 역대 게임 배지 최종 보유 합계" data={data}/>
    </div>
  </details>
}

export default function BadgeWar({ params }: { params:URLSearchParams }) {
  const feed = useBadgeFeed()
  const seasons = feed.value?.seasons
  const [view,setView] = useState('all')
  const {watched} = useWav()
  const season = seasons?.find(item=>item.id===params.get('season')) || seasons?.[0]
  const displayed = season?.episodes.filter(item=>view==='all' || (view==='watched' ? watched[item.id] : !watched[item.id]))
  return <section aria-label="배지전쟁 회차 아카이브" className="competition badge-war">
    <SectionTitle tag="BADGE WAR" title="배지전쟁"/>
    {!season || !seasons ? <CompetitionLoading failed={feed.status==='unavailable'} retry={feed.retry}/> : <>
      <FeedNote fallback={feed.status==='fallback'}/>
      <div className="tabs route-tabs" role="group" aria-label="배지전쟁 시즌">{seasons.map(item=>
        <a href={href('media','badge-war',{season:item.id})} key={item.id} aria-current={item.id===season.id ? 'page' : undefined}>{item.number ? `시즌 ${item.number}` : item.title}</a>)}</div>
      <div className="badge-season" data-reveal>
        <div><Eyebrow>{season.number ? `SEASON ${String(season.number).padStart(2,'0')}` : 'SIDE STORIES'}</Eyebrow><h3>{season.title}</h3>
          <p>{season.theme}</p>
          <div className="competition-links">{season.gravity && <TextLink href={href('archive','gravity',undefined,season.gravity)}>연결된 Gravity</TextLink>}<TextLink href={season.source} external>자료 출처</TextLink></div>
        </div>
        <dl><div><dt>공개 회차</dt><dd>{season.episodes.length}편</dd></div>
          {season.members.length > 0 && <div><dt>촬영 참여</dt><dd>{season.members.length}인</dd></div>}
          {season.place && <div><dt>촬영지</dt><dd>{season.place}</dd></div>}
          <div><dt>시청 완료</dt><dd>{season.episodes.filter(item=>watched[item.id]).length} / {season.episodes.length}</dd></div></dl>
      </div>
      {season.rules.length > 0 && <ul className="badge-rules">{season.rules.map(rule=><li key={rule}>{rule}</li>)}</ul>}
      <div className="badge-filters"><Tabs label="배지전쟁 시청 필터" choices={[[ "all","전체 회차" ],[ "unwatched","미시청" ],[ "watched","시청 완료" ]]} value={view} onChange={setView}/></div>
      <div className="badge-episodes">{displayed?.map(item=><Episode key={item.id} episode={item} watched={!!watched[item.id]}/>)}</div>
      {!displayed?.length && <Empty action={<button className="button outline" type="button" onClick={()=>setView('all')}>전체 회차</button>}>이 조건에 해당하는 회차가 없어요</Empty>}
      {(season.winners.length>0 || season.players.length>0) && <SeasonResults key={season.id} season={season}/>}
      <CareerBadges seasons={seasons}/>
      <p className="feed-note">배지와 생존 흐름은 회차별로 확인된 장면 및 공개 기록 기준</p>
    </>}
  </section>
}
