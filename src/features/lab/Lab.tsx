import { useMemo, useState } from 'react'
import { href } from '../../app/routes'
import type { IntranetRoute } from '../../app/routes'
import { useToday } from '../../app/dates'
import { Bars } from '../../components/Statistics'
import { Eyebrow, FeedNote, Heading, Select, Tabs, TextLink, formatted } from '../../components/ui'
import { dimensions, members, releases, videoLabels } from '../../data/catalog'
import { useFeed } from '../../data/DataSyncService'
import { useBadgeFeed, useGravityFeed } from '../../data/CompetitionFeeds'
import { badgeTotals } from '../../data/competitions'
import { CompetitionLoading } from '../../components/Competition'
import { shuffle } from '../objekt/bracket'

interface Question { question:string; options:string[]; answer:string }
function questions():Question[] {
  const draw=shuffle(members).slice(0,3).map(member=>({question:`${member.id}의 멤버는 누구일까요`,answer:member.ko,
    options:shuffle([member.ko,...shuffle(members.filter(item=>item.id!==member.id)).slice(0,3).map(item=>item.ko)])}))
  const units=shuffle(dimensions.filter(dim=>['moon','sun','neptune','zenith','aura','aaa','kre'].includes(dim.id))).slice(0,2)
  return [...draw,...units.map(unit=>{
    const answer=shuffle(members.filter(member=>unit.members.includes(member.id)))[0].ko
    const options=shuffle([answer,...shuffle(members.filter(member=>!unit.members.includes(member.id))).slice(0,3).map(member=>member.ko)])
    return {question:`${unit.title}에 참여한 멤버는 누구일까요`,answer,options}
  })]
}
function Quiz() {
  const [items,setItems]=useState(questions)
  const [position,setPosition]=useState(0)
  const [answers,setAnswers]=useState<string[]>([])
  const current=items[position]
  const done=position>=items.length
  const score=items.filter((item,index)=>item.answer===answers[index]).length
  const selected=answers[position]
  return <section className="stat-panel quiz"><Eyebrow>WAV QUIZ</Eyebrow>{done?<><h2>{items.length}문제 중 {score}개 정답</h2>
    <ol className="quiz-results">{items.map((item,index)=><li key={item.question}>{item.question} <strong>{item.answer}</strong>{answers[index]!==item.answer&&<small>내 선택 · {answers[index]}</small>}</li>)}</ol>
    <button type="button" className="button primary" onClick={()=>{setItems(questions());setPosition(0);setAnswers([])}}>새 문제로 다시 시작</button></>:
    <><p className="result-count">{position+1} / {items.length}</p><h2>{current.question}</h2><div className="quiz-options">
      {current.options.map(option=><button key={option} type="button" className="button outline" aria-pressed={selected===option} disabled={selected!==undefined}
        data-correct={selected!==undefined&&option===current.answer||undefined} onClick={()=>setAnswers([...answers,option])}>{option}</button>)}
    </div>{selected&&<div className="inline-actions"><p role="status">{selected===current.answer?'정답':`정답은 ${current.answer}`}</p><button type="button" className="button primary" onClick={()=>setPosition(position+1)}>{position===items.length-1?'결과 보기':'다음 문제'}</button></div>}</>}
  </section>
}
function CompetitionStatistics() {
  const gravity=useGravityFeed()
  const badge=useBadgeFeed()
  const gravityBars=useMemo(()=>{
    const rows=gravity.value?.items
    return rows ? members.map(member=>({label:`${member.id} ${member.ko}`,count:rows.filter(row=>row.members.includes(member.id)).length,color:member.room.accent}))
      .sort((a,b)=>b.count-a.count) : undefined
  },[gravity.value])
  const badgeBars=useMemo(()=>{
    if (!badge.value) return
    const counts=badgeTotals(badge.value.seasons)
    return members.flatMap(member=>{
      const row=counts.get(member.id)
      return row ? [{label:`${member.id} ${member.ko}`,count:row.badges,color:member.room.accent,hint:`${row.seasons}시즌`}] : []
    }).sort((a,b)=>b.count-a.count)
  },[badge.value])
  return <div className="statistics-grid lab-grid competition-lab">
    <section className="stat-panel"><Eyebrow>GRAVITY</Eyebrow><h2>멤버별 Gravity 참여</h2>
      <p className="feed-note">참여가 확인된 투표 기록마다 1회 집계</p>
      {gravityBars ? <Bars data={gravityBars} label="Gravity 기록별 멤버 참여 횟수"/> :
        <CompetitionLoading failed={gravity.status==='unavailable'} retry={gravity.retry}/>}
      <TextLink href={href('archive','gravity')}>Gravity 기록</TextLink>
    </section>
    <section className="stat-panel"><Eyebrow>BADGE WAR</Eyebrow><h2>멤버별 배지 보유 합계</h2>
      <p className="feed-note">시즌 종료 시점의 게임 배지 합계 · 기본 지급과 게임 정산 포함 · 베네핏과 외전 제외</p>
      {badgeBars ? <Bars data={badgeBars} label="배지전쟁 게임 배지 누적"/> :
        <CompetitionLoading failed={badge.status==='unavailable'} retry={badge.retry}/>}
      <TextLink href={href('media','badge-war')}>배지전쟁 기록</TextLink>
    </section>
  </div>
}
function Dashboard() {
  const archive=useFeed('archive'),videos=useFeed('videos')
  const [scope,setScope]=useState('dimension')
  const [order,setOrder]=useState('entry')
  const today=useToday()
  const unitCount=useMemo(()=>{
    const selected=scope==='dimension'?dimensions.filter(dim=>dim.kind==='dimension'):dimensions
    const rows=members.map(member=>({label:`${member.id} ${member.ko}`,count:selected.filter(dim=>dim.members.includes(member.id)).length,color:member.room.accent}))
    return order==='count'?rows.sort((a,b)=>b.count-a.count):rows
  },[scope,order])
  const discography=useMemo(()=>{
    const items=releases.filter(row=>!row.upcoming&&row.date<=today)
    const count=new Map<string,number>()
    for(const item of items) count.set(item.date.slice(0,4),(count.get(item.date.slice(0,4)) || 0)+1)
    return [...count.entries()].sort().map(([label,count])=>({label,count}))
  },[today])
  const media=Object.entries(videoLabels).map(([value,label])=>({label,count:videos.value.items.filter(video=>video.kind===value).length}))
  const photoCount=archive.value.photos.length
  const objektCount=archive.value.objekts.length
  return <>
    <FeedNote fallback={archive.status==='fallback'||videos.status==='fallback'}/>
    <div className="figures-strip lab-totals" aria-label="계산된 자료 수">{[['사진 기록',photoCount],['Objekt',objektCount],['영상',videos.value.items.length],['발매',discography.reduce((sum,row)=>sum+row.count,0)]].map(([label,count])=><div key={label}><span>{label}</span><strong>{formatted(Number(count))}</strong></div>)}</div>
    <div className="statistics-grid lab-grid"><section className="stat-panel stat-tall"><Eyebrow>DIMENSION PARTICIPATION</Eyebrow><h2>멤버별 디멘션 참여</h2>
      <div className="filters"><Select label="집계 범위" value={scope} onChange={setScope} choices={[["dimension","유닛 디멘션"],["all","그룹 · 협업 포함"]]}/><Select label="순서" value={order} onChange={setOrder} choices={[["entry","S넘버순"],["count","참여 횟수순"]]}/></div><Bars data={unitCount} label="멤버별 디멘션 참여 횟수"/></section>
      <div className="stat-stack"><section className="stat-panel"><Eyebrow>DISCOGRAPHY</Eyebrow><h2>연도별 발매 기록</h2><Bars data={discography} label="연도별 수록된 발매 수"/></section>
        <section className="stat-panel"><Eyebrow>MEDIA COVERAGE</Eyebrow><h2>영상 수집 현황</h2><Bars data={media} label="분류별 영상 수"/></section>
        <section className="stat-panel"><Eyebrow>CATALOG COVERAGE</Eyebrow><h2>사진 · Objekt</h2><Bars data={[{label:'사진',count:photoCount},{label:'Objekt',count:objektCount}]} label="사진 및 Objekt 수"/></section>
      </div></div>
    <CompetitionStatistics/>
  </>
}
export default function Lab(_props:{route:IntranetRoute}) {
  const [mode,setMode]=useState<'stats'|'quiz'>('stats')
  return <div className="wrap page lab-page"><Heading tag="WAV LAB" title="The Data Room" description="수록된 기록으로 보는 tripleS의 디멘션과 활동"/>
    <Tabs label="WAV LAB 기능" choices={[["stats","통계"],["quiz","WAV 퀴즈"]]} value={mode} onChange={setMode}/>
    <div className="feature-body">{mode==='stats'?<Dashboard/>:<Quiz/>}</div>
  </div>
}
