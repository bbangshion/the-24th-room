import {useSectionRail210} from '../../components/useSectionRail210'
import './Lab.205.css'
import SectionArt from '../../components/SectionArt'
import './section.css'
import {registerCopy as addCaptions} from '../../i18n/locale'
import '../../i18n/daily-copy'
import '../../i18n/v6-copy'
import { memberName, nameFor, recordText } from '../../i18n/records'
import { t, useLocale } from '../../i18n/locale'
import { lazy, Suspense, useMemo, useState } from 'react'
import { href } from '../../app/routes'
import type { MemberId } from '../../data/model'
import type { IntranetRoute } from '../../app/routes'
import { useToday } from '../../app/dates'
import { Bars } from '../../components/Statistics'
import { Eyebrow, FeedNote, Heading, Select, Tabs, TextLink, formatted } from '../../components/ui'
import { dimensions, members, releases, videoLabels } from '../../data/catalog'
import './folio210.css'
import {albumPortrait,firstLook,focusPoint} from '../members/portraitSet205'
import { asset,useFeed } from '../../data/DataSyncService'
import { useBadgeFeed, useGravityFeed } from '../../data/CompetitionFeeds'
import { badgeTotals } from '../../data/competitions'
import { CompetitionLoading } from '../../components/Competition'
import { shuffle } from '../objekt/bracket'

const Daily=lazy(()=>import('../daily/Daily'))
const Cosmos=lazy(()=>import('../cosmos/Cosmos'))
const Heatmap=lazy(()=>import('../heatmap/Heatmap'))
const DimensionStudio=lazy(()=>import('../dimension/DimensionStudio'))
const Chemistry=lazy(()=>import('../chemistry/ChemistryAnalyzer'))

interface Question { question:string; subject:string; options:MemberId[]; answer:MemberId }
function questions():Question[] {
  const draw=shuffle(members).slice(0,3).map(member=>({
    question:'{0}의 멤버는 누구일까요',subject:member.id,answer:member.id,
    options:shuffle([member.id,...shuffle(members.filter(item=>item.id!==member.id)).slice(0,3).map(item=>item.id)]),
  }))
  const units=shuffle(dimensions.filter(dim=>['moon','sun','neptune','zenith','aura','aaa','kre'].includes(dim.id))).slice(0,2)
  return [...draw,...units.map(unit=>{
    const answer=shuffle(members.filter(member=>unit.members.includes(member.id)))[0].id
    const options=shuffle([answer,...shuffle(members.filter(member=>!unit.members.includes(member.id))).slice(0,3).map(member=>member.id)])
    return {question:'{0}에 참여한 멤버는 누구일까요',subject:unit.title,answer,options}
  })]
}
function Quiz() {
  const [items,setItems]=useState(questions)
  const [position,setPosition]=useState(0)
  const [answers,setAnswers]=useState<MemberId[]>([])
  const current=items[position]
  const done=position>=items.length
  const score=items.filter((item,index)=>item.answer===answers[index]).length
  const selected=answers[position]
  return <section className="stat-panel quiz"><Eyebrow>WAV QUIZ</Eyebrow>{done?<><h2>{t('{0}문제 중 {1}개 정답',items.length,score)}</h2>
    <ol className="quiz-results">{items.map((item,index)=><li key={item.question}>{t(item.question,recordText(item.subject))} <strong>{nameFor(item.answer)}</strong>{answers[index]!==item.answer&&<small>{t('내 선택 ·')+ ' '}{nameFor(answers[index])}</small>}</li>)}</ol>
    <button type="button" className="button primary" onClick={()=>{setItems(questions());setPosition(0);setAnswers([])}}>{t('새 문제로 다시 시작')}</button></>:
    <><p className="result-count">{position+1} / {items.length}</p><h2>{t(current.question,recordText(current.subject))}</h2><div className="quiz-options">
      {current.options.map(option=><button key={option} type="button" className="button outline" aria-pressed={selected===option} disabled={selected!==undefined}
        data-correct={selected!==undefined&&option===current.answer||undefined} onClick={()=>setAnswers([...answers,option])}>{nameFor(option)}</button>)}
    </div>{selected&&<div className="inline-actions"><p role="status">{selected===current.answer?t('정답'):t('정답은 {0}',nameFor(current.answer))}</p><button type="button" className="button primary" onClick={()=>setPosition(position+1)}>{position===items.length-1?t('결과 보기'):t('다음 문제')}</button></div>}</>}
  </section>
}
function picture(member:typeof members[number]){
  const look=firstLook[member.index-1]
  return {src:asset(albumPortrait(member,look)),focus:focusPoint(member,look)}
}
function CompetitionStatistics() {
  const locale=useLocale()
  const gravity=useGravityFeed()
  const badge=useBadgeFeed()
  const gravityBars=useMemo(()=>{
    const rows=gravity.value?.items
    return rows ? members.map(member=>({label:`${member.id} ${memberName(member,locale)}`,count:rows.filter(row=>row.members.includes(member.id)).length,color:member.room.accent,portrait:picture(member)}))
      .sort((a,b)=>b.count-a.count) : undefined
  },[gravity.value,locale])
  const badgeBars=useMemo(()=>{
    if (!badge.value) return
    const counts=badgeTotals(badge.value.seasons)
    return members.flatMap(member=>{
      const row=counts.get(member.id)
      return row ? [{label:`${member.id} ${memberName(member,locale)}`,count:row.badges,color:member.room.accent,portrait:picture(member),hint:t('{0}시즌',row.seasons)}] : []
    }).sort((a,b)=>b.count-a.count)
  },[badge.value,locale])
  return <div className="statistics-grid lab-grid competition-lab">
    <section className="stat-panel"><Eyebrow>GRAVITY</Eyebrow><h2>{t('멤버별 Gravity 참여')}</h2>
      <p className="feed-note">{t('참여가 확인된 투표 기록마다 1회 집계')}</p>
      {gravityBars ? <Bars data={gravityBars} label={t('Gravity 기록별 멤버 참여 횟수')}/> :
        <CompetitionLoading failed={gravity.status==='unavailable'} retry={gravity.retry}/>}
      <TextLink href={href('archive','gravity')}>{t('Gravity 기록')}</TextLink>
    </section>
    <section className="stat-panel"><Eyebrow>BADGE WAR</Eyebrow><h2>{t('멤버별 배지 보유 합계')}</h2>
      <p className="feed-note">{t('시즌 종료 시점의 게임 배지 합계 · 기본 지급과 게임 정산 포함 · 베네핏과 외전 제외')}</p>
      {badgeBars ? <Bars data={badgeBars} label={t('배지전쟁 게임 배지 누적')}/> :
        <CompetitionLoading failed={badge.status==='unavailable'} retry={badge.retry}/>}
      <TextLink href={href('media','badge-war')}>{t('배지전쟁 기록')}</TextLink>
    </section>
  </div>
}
function Dashboard() {
  const locale=useLocale()
  const archive=useFeed('archive'),videos=useFeed('videos')
  const [scope,setScope]=useState('dimension')
  const [order,setOrder]=useState('entry')
  const today=useToday()
  const unitCount=useMemo(()=>{
    const selected=scope==='dimension'?dimensions.filter(dim=>dim.kind==='dimension'):dimensions
    const rows=members.map(member=>({label:`${member.id} ${memberName(member,locale)}`,count:selected.filter(dim=>dim.members.includes(member.id)).length,color:member.room.accent,portrait:picture(member)}))
    return order==='count'?rows.sort((a,b)=>b.count-a.count):rows
  },[scope,order,locale])
  const discography=useMemo(()=>{
    const items=releases.filter(row=>!row.upcoming&&row.date<=today)
    const count=new Map<string,number>()
    for(const item of items) count.set(item.date.slice(0,4),(count.get(item.date.slice(0,4)) || 0)+1)
    return [...count.entries()].sort().map(([label,count])=>({label,count}))
  },[today])
  const media=Object.entries(videoLabels).map(([value,label])=>({label:t(label),count:videos.value.items.filter(video=>video.kind===value).length}))
  const photoCount=archive.value.photos.length
  const objektCount=archive.value.objekts.length
  return <>
    <FeedNote fallback={archive.status==='fallback'||videos.status==='fallback'}/>
    <div className="figures-strip lab-totals" aria-label={t('계산된 자료 수')}>{[[t('사진 기록'),photoCount],['Objekt',objektCount],[t('영상'),videos.value.items.length],[t('발매'),discography.reduce((sum,row)=>sum+row.count,0)]].map(([label,count])=><div key={label}><span>{label}</span><strong>{formatted(Number(count))}</strong></div>)}</div>
    <div className="statistics-grid lab-grid"><section className="stat-panel stat-tall"><Eyebrow>DIMENSION PARTICIPATION</Eyebrow><h2>{t('멤버별 디멘션 참여')}</h2>
      <div className="filters"><Select label={t('집계 범위')} value={scope} onChange={setScope} choices={[["dimension",t('유닛 디멘션')],["all",t('그룹 · 협업 포함')]]}/><Select label={t('순서')} value={order} onChange={setOrder} choices={[["entry",t('S넘버순')],["count",t('참여 횟수순')]]}/></div><Bars data={unitCount} label={t('멤버별 디멘션 참여 횟수')}/></section>
      <div className="stat-stack"><section className="stat-panel"><Eyebrow>DISCOGRAPHY</Eyebrow><h2>{t('연도별 발매 기록')}</h2><Bars data={discography} label={t('연도별 수록된 발매 수')}/></section>
        <section className="stat-panel"><Eyebrow>MEDIA COVERAGE</Eyebrow><h2>{t('영상 수집 현황')}</h2><Bars data={media} label={t('분류별 영상 수')}/></section>
        <section className="stat-panel"><Eyebrow>CATALOG COVERAGE</Eyebrow><h2>{t('사진 · Objekt')}</h2><Bars data={[{label:t('사진'),count:photoCount},{label:'Objekt',count:objektCount}]} label={t('사진 및 Objekt 수')}/></section>
      </div></div>
    <CompetitionStatistics/>
  </>
}
export default function Lab({route}:{route:IntranetRoute}) {
  const mode=route.part==='daily'||route.part==='quiz'||route.part==='cosmos'||route.part==='heatmap'||route.part==='chemistry'||route.part==='dimension'?route.part:'stats'
  const choices=[['stats',t('통계')],['daily',t('오늘의 챌린지')],['quiz',t('WAV 퀴즈')],['cosmos','COSMOS NETWORK'],['heatmap',t('교차 통계')],['chemistry',t('케미스트리')],['dimension',t('가상 디멘션')]] as const
  useSectionRail210(mode)
  return <div className="wrap page lab-page"><Heading art={<SectionArt kind="lab"/>} tag="WAV LAB" title="The Data Room" description={t('누가 어떤 디멘션에서 만났는지, 활동 기록을 펼쳐봤어요')}/>
    <Tabs label={t('WAV LAB 기능')} choices={choices} value={mode} onChange={next=>{window.location.hash=href('lab',next==='stats'?undefined:next)}}/>
    <div className="feature-body"><Suspense fallback={<p className="feed-note">{t('기록을 불러오는 중')}</p>}>
      {mode==='stats'?<Dashboard/>:mode==='daily'?<Daily token={route.query.get('challenge')}/>:mode==='quiz'?<Quiz/>:mode==='heatmap'?<Heatmap/>:mode==='dimension'?<DimensionStudio/>:mode==='chemistry'?<Chemistry key={route.query.toString()} params={route.query} initialLeft={route.query.get('left')} initialRight={route.query.get('right')}/>:<Cosmos initial={route.query.get('member')}/>}
    </Suspense></div>
  </div>
}

addCaptions({
  "누가 어떤 디멘션에서 만났는지, 활동 기록을 펼쳐봤어요": [
    "See which members shared a Dimension",
    "どのディメンションで誰と一緒だったか、記録をたどってみよう", "어느 디멘션에서 누가 만났는지 모아봤어요"
  ]
})
