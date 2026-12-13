import '../../i18n/daily-copy'
import './daily.css'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Undo2 } from 'lucide-react'
import { grade, validPick } from '../../../supabase/functions/_shared/daily'
import type { Level, MemberCode, Round } from '../../../supabase/functions/_shared/daily'
import { useToday } from '../../app/dates'
import { href } from '../../app/routes'
import { saveFile } from '../../app/export'
import { workerTask } from '../../app/workerTask'
import { memberIndex, members } from '../../data/catalog'
import { asset } from '../../data/DataSyncService'
import { t, useLocale } from '../../i18n/locale'
import { nameFor, recordText } from '../../i18n/records'
import { invitation, invite } from './codec'
import { currentAttempt, pendingAnswer, updateAttempt, slot } from './session'
import type { Attempt } from './session'
import { ranking, publish, ticket } from './board'
import type { Board } from './board'
import type { DailyRequest } from '../dimension/unitCover.worker'

const title={portrait:'사진 한 조각',number:'S번호',release:'발매 순서',unit:'디멘션 추리',gravity:'Gravity와 발매'}
const levelName={normal:'보통',advanced:'고급'}
// Eye centres in the packaged 585px portraits. Percentages keep the crop stable on rotation.
const eyes=[
  [62,30.5],[54,33],[49,19.7],[44,23],[57,26.4],[54,30.4],
  [45,28],[47,26],[50,29.4],[42,31],[50,27],[48,26.5],
  [46,22.6],[46,26.5],[44,23.5],[50,34.5],[50,19],[47,27],
  [45,24.5],[58,22.5],[50,27.6],[41,22],[47,29],[48,22],
]
function generate<T>(req:DailyRequest,signal:AbortSignal){
  return workerTask<DailyRequest,T>(new Worker(new URL('../dimension/unitCover.worker.ts',import.meta.url),{type:'module'}),req,signal,12000)
}
function Portrait({id,level}:{id:MemberCode;level:Level}){
  const [broken,mark]=useState(false)
  const [x,y]=eyes[Number(id.slice(1))-1]
  const member=memberIndex.get(id)!
  return <div className="daily-portrait">
    {!broken?<img style={{width:level==='normal'?'205%':'420%',transform:'translate(-'+x+'%,-'+y+'%)'}}
      src={asset(member.portrait.high||member.portrait.image!)} alt={t('멤버 사진 일부')} onError={()=>mark(true)}/>:<strong>{t('공개일 힌트')} · {member.reveal}</strong>}
    <span className="visually-hidden">{t('공개일 힌트')} {member.reveal}</span>
  </div>
}
function clueText(round:Extract<Round,{clue:string[]}>){
  if(round.type==='number'&&round.clue.length===2){
    return round.clue.map(id=>nameFor(id as MemberCode)).join(' → ? → ')
  }
  return round.clue.join('  ×  ')
}
function Question({round,index,level,save}:{round:Round;index:number;level:Level;save:(pick:number[])=>void}){
  const [pick,choose]=useState<number[]>([])
  const multiple=round.type==='gravity'||round.type==='release'
  const label=round.type==='portrait'?'사진 속 멤버는 누구일까요':round.type==='number'?(level==='advanced'?'S번호 순서에서 두 멤버 사이에 들어갈 사람은':'이 S번호의 주인공은 누구일까요'):
    multiple?'오래된 기록부터 차례로 눌러주세요':level==='normal'?'이 디멘션에 참여한 멤버는 누구일까요':'두 디멘션에 모두 참여한 멤버는 누구일까요'
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{if(index>0)heading.current?.focus({preventScroll:true})},[index])
  return <div className="daily-question">
    <div className="daily-progress">{[0,1,2,3,4].map(n=><i key={n} className={n<=index?'lit':''}/>)}</div>
    <div className="daily-line"><span className="eyebrow">{t(title[round.type])} · {t(levelName[level])}</span><span>0{index+1} / 05</span></div>
    <h3 ref={heading} tabIndex={-1}>{t(label)}</h3>
    {round.type==='portrait'?<Portrait id={round.choices[round.answer[0]]} level={level}/>:
      'clue' in round?<p className="daily-clue">{clueText(round)}</p>:
        <p className="daily-note">{t(round.type==='release'?'음원 발매일 기준':'Gravity 시작일과 음원 발매일 기준')} · KST</p>}
    <div className={'daily-choices'+(multiple?' chronology':'')}>
      {round.choices.map((choice,i)=>{
        const picked=pick.indexOf(i)
        return <button key={i} type="button" aria-pressed={picked!==-1} onClick={()=>{
          if(!multiple)choose([i])
          else choose(picked<0?[...pick,i]:pick.filter(n=>n!==i))
        }}>
          <span className="daily-mark">{multiple?(picked<0?'–':picked+1):picked>=0?<Check size={16}/>:String.fromCharCode(65+i)}</span>
          {typeof choice==='string'?nameFor(choice):<span><small>{choice.kind==='gravity'?'GRAVITY':'RELEASE'}</small>{recordText(choice.name)}</span>}
        </button>
      })}
    </div>
    <div className="daily-actions">
      {multiple&&<button type="button" className="button outline" onClick={()=>choose([])} disabled={!pick.length}><Undo2 size={16}/>{t('다시 정렬')}</button>}
      <button type="button" className="button primary" disabled={!validPick(round,pick)} onClick={()=>save(pick)}>{t(index===4?'결과 보기':'다음 문제')}</button>
    </div>
  </div>
}
function Results({attempt,plan}:{attempt:Attempt;plan:Round[]}){
  const {day,level,picks}=attempt
  const {score,hits}=grade(plan,picks)
  const [state,set]=useState('')
  const task=useRef<AbortController|null>(null)
  useEffect(()=>()=>task.current?.abort(),[])
  const link=new URL(href('lab','daily',{challenge:invite(day,level)}),location.href.split('?')[0].split('#')[0]).href
  async function exportPng(){
    task.current?.abort()
    const control=task.current=new AbortController()
    set('saving')
    try{
      const data=await generate<{blob?:Blob}>({kind:'recap',draft:{
        day,level:t(levelName[level]),headline:t('오늘의 24인 챌린지'),hits,labels:plan.map(item=>t(title[item.type])),
        palette:members.map(m=>m.room.accent),fonts:[asset('fonts/ui-sans.woff2'),asset('fonts/ui-ja.woff2')],
        serif:asset('fonts/instrument.woff2'),light:document.documentElement.dataset.theme==='light'
      }},control.signal)
      if(data.blob?.type!=='image/png')throw Error()
      saveFile('WAV-'+day+'-'+level+'.png',data.blob)
      set('saved')
    }catch{if(!control.signal.aborted)set('noexport')}
  }
  const photo=plan[0]
  const portrait=photo.type==='portrait'?memberIndex.get(photo.choices[photo.answer[0]])?.portrait:null
  return <section className="daily-result">
    <span className="eyebrow">DAILY EDITION · {t(levelName[level])}</span>
    <h3>{score} <small>/ 100</small></h3>
    <p>{t('다섯 문제 중 {0}개 정답',score/20)}</p>
    <div className="daily-actions">
      <button className="button primary" type="button" disabled={state==='saving'} onClick={()=>void exportPng()}><Download size={16}/> {t('스토리 PNG 저장')}</button>
      <button className="button outline" type="button" disabled={state==='saving'} onClick={async()=>{try{await navigator.clipboard.writeText(link);set('copied')}catch{set('copy')}}}><Copy size={16}/> {t('도전 링크 복사')}</button>
    </div>
    <p className="daily-note" role="status">{state==='copy'?<input aria-label={t('도전 링크 복사')} readOnly onFocus={e=>e.currentTarget.select()} value={link}/>:t(state==='saved'?'PNG 저장을 요청했어요':state==='saving'?'결과 카드를 만들고 있어요':state==='noexport'?'이 브라우저에서 PNG를 만들 수 없어요':state==='copied'?'링크를 복사했어요':'정답과 닉네임은 링크에 담지 않아요')}</p>
    <h4>{t('오늘의 정답')}</h4>
    {plan.map((q,i)=><details key={i}>
      <summary>{'0'+(i+1)} · {t(title[q.type])} <strong>{t(hits[i]?'정답':'오답')}</strong></summary>
      {'clue' in q&&q.clue.length>0&&<p>{clueText(q)}</p>}
      {q.answer.map(k=>{
        const option=q.choices[k]
        return typeof option==='string'?<a key={k} href={href('members',option)}>{option} · {nameFor(option)} ↗</a>:
          <a key={k} href={option.kind==='release'?href('archive','discography',{release:option.id}):href('archive','gravity',undefined,option.id)}>{option.day} · {recordText(option.name)} ↗</a>
      })}
      {!hits[i]&&<p className="daily-note">{t('내 선택')} · {picks[i].map(k=>{
        const v=q.choices[k]
        return typeof v==='string'?nameFor(v):recordText(v.name)
      }).join(' → ')}</p>}
    </details>)}
    {portrait&&<p className="daily-note"><a href={portrait.source} target="_blank" rel="noreferrer">{t('사진 일부 사용')} · {portrait.credit} ↗</a></p>}
  </section>
}
function Scoreboard({level,day,attempt}:{level:Level;day:string;attempt?:Attempt}){
  const [standings,show]=useState<Board>()
  const [status,set]=useState<'loading'|'read'|'sending'|'failed'|'invalid'|'unavailable'>('loading')
  const [name,rename]=useState('')
  const req=useRef<AbortController|null>(null)
  useEffect(()=>{
    const controller=req.current=new AbortController()
    const guard=setTimeout(()=>controller.abort(),7500)
    let active=true
    void ranking(day,level,controller.signal).then(next=>{
      if(active&&controller===req.current){show(next);set('read')}
    }).catch(()=>{if(active&&controller===req.current)set('unavailable')}).finally(()=>clearTimeout(guard))
    return ()=>{active=false;clearTimeout(guard);req.current?.abort()}
  },[day,level])
  async function submit(){
    if(!attempt||status==='sending'||attempt.picks.length!==5)return
    if(!/^[\p{L}\p{N}_ -]{0,16}$/u.test(name.normalize('NFKC').trim())){set('invalid');return}
    req.current?.abort()
    const controller=req.current=new AbortController()
    const guard=setTimeout(()=>controller.abort(),15000)
    set('sending')
    try{
      const board=await publish(attempt,name,controller.signal)
      if(controller!==req.current)return
      show(board)
      set('read')
      await updateAttempt(day,{kind:'submitted',device:attempt.device})
    }catch{if(req.current===controller)set('failed')}
    finally{clearTimeout(guard)}
  }
  return <aside className="daily-board">
    <span className="eyebrow">GLOBAL / {t(levelName[level])}</span><h3>{t('오늘의 순위')}</h3>
    {attempt?.picks.length===5&&<form onSubmit={e=>{e.preventDefault();void submit()}}>
      {!attempt.submitted&&<><label>{t('공개 닉네임 · 비워두면 익명')}<input maxLength={16} value={name} onChange={e=>rename(e.currentTarget.value)}/></label>
      <p className="daily-note">{t('등록하면 닉네임과 점수가 공개돼요. 7일간 보관해요')}</p></>}
      <button className="button outline" disabled={status==='sending'}>{t(attempt.submitted?'내 순위 확인':'순위에 등록')}</button>
    </form>}
    <p role="status" className="daily-note">{status==='failed'?t('순위를 확인할 수 없어요. 기기에 결과를 보관했어요'):
      status==='invalid'?t('문자, 숫자, 공백, 밑줄과 붙임표만 쓸 수 있어요'):
      status==='unavailable'?t('지금은 순위에 연결할 수 없어요. 퀴즈는 계속할 수 있어요'):
      status==='loading'||status==='sending'?t('순위를 확인하고 있어요'):standings?.total?t('오늘 {0}명 참여',standings.total):t('아직 등록된 점수가 없어요')}</p>
    {standings?.me&&<p className="daily-rank">{t('{0}위 · 백분위 {1}',standings.me.rank,standings.me.percentile)}</p>}
    <ol>{standings?.top.map((row,i)=><li key={i}><span>{String(row.rank).padStart(2,'0')}</span><span>{row.nickname||t('익명 WAV')}</span><b>{row.score}</b></li>)}</ol>
    <p className="daily-note">{t('동점자는 같은 순위예요. 백분위는 내 점수 이하인 참가자의 비율이에요')}</p>
  </aside>
}
function Edition({day,token}:{day:string;token:string|null}){
  const entry=invitation(token)
  const [attempt,load]=useState(()=>currentAttempt(day))
  const [difficulty,set]=useState<Level>(entry?.day===day?entry.level:'normal')
  const level=attempt?.level??difficulty
  const [batch,store]=useState<{level:Level;plan?:Round[]}>()
  const plan=batch?.level===level?batch.plan:undefined
  const [error,fail]=useState(false)
  useEffect(()=>{
    const sync=()=>load(currentAttempt(day))
    window.addEventListener('storage',sync);window.addEventListener(slot,sync)
    sync()
    return ()=>{window.removeEventListener('storage',sync);window.removeEventListener(slot,sync)}
  },[day])
  useEffect(()=>{
    const controller=new AbortController()
    void Promise.resolve().then(()=>generate<{plan?:Round[]}>({kind:'daily',day,level},controller.signal)).then(({plan})=>{
      if(!controller.signal.aborted)store({level,plan})
    }).catch(()=>{if(!controller.signal.aborted)store({level})})
    return ()=>controller.abort()
  },[day,level])
  const device=attempt?.device
  useEffect(()=>{
    if(!device)return
    const row=currentAttempt(day)
    if(!row||row.ticket||row.device!==device||row.picks.length===5)return
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),8000)
    void ticket(row,controller.signal).then(value=>updateAttempt(day,{kind:'ticket',device,ticket:value})).catch(()=>undefined).finally(()=>clearTimeout(timer))
    return ()=>{clearTimeout(timer);controller.abort()}
  },[device,day])
  useEffect(()=>{
    const row=currentAttempt(day)
    if(!plan||!row||row.device!==device||row.level!==level)return
    const pick=pendingAnswer(row,plan)
    if(pick)void updateAttempt(day,pick).catch(()=>fail(true))
  },[day,device,level,plan])
  const position=attempt?.picks.length??0
  const ok=plan&&attempt?.picks.every((a,i)=>validPick(plan[i],a))!==false
  function change(action:Parameters<typeof updateAttempt>[1]){
    void updateAttempt(day,action).then(load).catch(()=>fail(true))
  }
  return <div className="daily-page">
    <div className="daily-main">
      <div className="daily-line"><span className="eyebrow">THE DAILY WAV</span><time>{day.replaceAll('-','.')} KST</time></div>
      <h2>{t('오늘의 24인 챌린지')}</h2>
      {token&&entry?.day!==day&&<p className="daily-note">{t('지난 링크예요. 오늘의 문제를 열었어요')}</p>}
      {!attempt&&<>
        <p className="daily-note">{t('하루 한 번, 다섯 문제예요. 시작한 난이도로 자정 전까지 이어 풀 수 있어요')}</p>
        <div className="daily-levels">{(['normal','advanced'] as const).map((id,i)=><button type="button" key={id} aria-pressed={level===id} onClick={()=>set(id)}>
          <small>{i?'02 / ADVANCED':'01 / NORMAL'}</small><strong>{t(levelName[id])}</strong>
          <span>{t(i?'눈매 한 조각 · 두 유닛의 공통 멤버 · 가까운 날짜 네 개':'사진과 S번호 · 한 유닛의 멤버 · 날짜 세 개')}</span></button>)}</div>
        <button className="button primary" type="button" disabled={!plan} onClick={()=>change({kind:'start',level})}>{t('오늘의 도전 시작')}</button>
      </>}
      {error||batch?.level===level&&!ok?<p className="daily-note" role="alert">{t('문제를 열지 못했어요. 다시 불러와 주세요')}</p>:
        !plan?<p role="status">{t('기록을 불러오는 중')}</p>:
        attempt&&position<5?<Question key={position} level={level} index={position} round={plan[position]} save={pick=>change({kind:'pick',device:attempt.device,pick,round:plan[position],position})}/>:
        attempt?<Results attempt={attempt} plan={plan}/>:null}
      <a className="text-link" href={href('lab','quiz')}>{t('WAV 퀴즈로 연습하기')} ↗</a>
    </div>
    <Scoreboard key={level} day={day} level={level} attempt={attempt}/>
  </div>
}
export default function Daily({token}:{token:string|null}){
  const day=useToday()
  useLocale()
  return <Edition key={day+(token??'')} day={day} token={token}/>
}

