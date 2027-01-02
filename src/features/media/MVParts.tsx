import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {members} from '../../data/catalog'
import {guide201,align201,fineStep,fine201} from './sync201'
import {href} from '../../app/routes'
import {useLocale} from '../../i18n/locale'
import {memberName} from '../../i18n/records'
import {L,portrait} from '../os/common'
import {memberCaptions} from '../os/cues'
import type {PlayerProps} from './MVCompanion'
import {useMVClock,seekFilm} from './useMVClock'
import {useRank215} from './useRank215'
import type {ShareSource} from './share215'
import {bits,voices,closeDraft,distribution,creditCounts,mark,packParts,unpackParts,labelledParts,limit,type Cut} from './mvParts197'
import {pinPart,readAnchors,type Anchor} from './partTiming198'
import {following,readBreaks,moveCut,personalOrder,creditEdits,type CreditEdit,type Break} from './partAnalysis199'
import {PartReview} from './PartReview199'
import {ReviewExport} from './ReviewExport200'
import {partsRoster} from './partCheck200'
import {PartAnalysis} from './PartLive199'
import './mvParts197.css'
import './parts199.css'
import './motion215.css'
import {shares215} from './share215'

const roster=[...members].sort((a,b)=>a.id.localeCompare(b.id))
const aliases=new Map<string,number>([['all',0],['합창',0],['단체',0],['全員',0]])
for(const [i,m] of roster.entries()){
  for(const name of [m.id,'S'+(i+1),m.ko,m.en,m.ja])aliases.set(name.toLowerCase(),i+1)
  if([1,2,3,4,5,6,7,8,10,12,14,19,20,21].includes(i+1))aliases.set(m.ko.slice(1),i+1)
}
const title=(n:number)=>n?memberName(roster[n-1]).replaceAll('・',' '):L('단체','Group','全員')
const names=(ids:number[])=>ids.map(title).join(' / ')
const seconds=(n:number)=>(n/1000).toFixed(1)+L('초','s','秒')
const two=(n:number)=>String(n).padStart(2,'0')
const stamp=(n:number)=>two(Math.floor(n/60000))+':'+two(Math.floor(n/1000)%60)
const face=(n:number)=>n?<img key={n} alt="" width="38" height="38" src={portrait(roster[n-1].id)}/>:<span key={n} className="mp197-all">S</span>
function stored(key:string,id:string){
  try{return unpackParts(id,localStorage.getItem(key))??[]}catch{return []}
}
function persist(key:string,id:string,after:Cut[]){
  try{
    if(after.length)localStorage.setItem(key,packParts(id,after))
    else localStorage.removeItem(key)
    return true
  }catch{return false}
}
function shared(id:string){
  const q=new URLSearchParams(location.hash.split('?')[1])
  return q.get('video')===id?unpackParts(id,q.get('parts')):null
}

export default function MVParts(props:PlayerProps){
  useLocale()
  const {id,compact,reviewed,desk}=props
  const key='wav.os.9.mvparts.'+id
  const [edit,editing]=useState(false),[duo,combine]=useState(false)
  const [expand,showAll]=useState(()=>!!desk&&!window.matchMedia('(max-width: 940px)').matches)
  const [view,setView]=useState<'counts'|'time'|'order'|'analysis'|'review'|null>(null)
  const interpolate=!edit&&(!view||view==='time')
  const {time,hold,visualNow}=useMVClock(props,interpolate)
  const unit=useMemo(()=>desk?new Set(partsRoster(desk)):null,[desk])
  const original=useMemo(()=>reviewed?undefined:guide201(id),[id,reviewed])
  const creditKey='wav.os.9.mvSpeakers.'+id
  const [corrections,correct]=useState<CreditEdit[]>(()=>{
    try{return creditEdits(JSON.parse(localStorage.getItem(creditKey)??'[]'),original?.order??[])}catch{return []}
  })
  const guide=useMemo(()=>original&&{...original,order:personalOrder(original.order,corrections)},[original,corrections])
  const order=guide?.order
  const count=useMemo(()=>creditCounts(order?.filter((group,i)=>!i||bits(group)!==bits(order[i-1]))??[]),[order])
  const [track,save]=useState<Cut[]>(()=>reviewed?[]:stored(key,id))
  const [link,open]=useState(()=>props.share&&!desk?shared(id):null)
  const [captions,importCues]=useState<Cut[]>([])
  const [undo,stash]=useState<Cut[][]>([])
  const [failed,warn]=useState(false),[copy,say]=useState('')
  useEffect(()=>{
    if(reviewed)return
    let ticket=0
    const read=()=>{
      const req=++ticket
      memberCaptions(id).then(all=>{if(req===ticket)importCues(labelledParts(id,all,aliases))}).catch(()=>{})
    }
    read()
    window.addEventListener('wav:segments',read)
    return ()=>{ticket++;window.removeEventListener('wav:segments',read)}
  },[id,reviewed])
  const local=track.length?track:captions
  const allowed=useMemo(()=>unit===null||local.every(r=>voices(r[1]).every(n=>!n||unit.has(n))),[unit,local])
  const rows=useMemo(()=>reviewed?.cuts??link??(allowed?local:[]),[reviewed,link,allowed,local])
  const now=time?.now??0,duration=time?.duration??0
  const anchorKey='wav.os.9.mvSync.'+id
  const [savedAnchors,storeAnchors]=useState<Anchor[]>(()=>{
    try{return readAnchors(JSON.parse(localStorage.getItem(anchorKey)??'[]'),order?.length??0)}catch{return []}
  })
  const breakKey=anchorKey+'.breaks'
  const [savedGaps,storeGaps]=useState<Break[]>(()=>{
    try{return readBreaks(JSON.parse(localStorage.getItem(breakKey)??'[]'),order?.length??0,savedAnchors)}catch{return []}
  })
  const anchors=useMemo(()=>duration?readAnchors(savedAnchors,order?.length??0,duration):savedAnchors,
    [duration,savedAnchors,order])
  const gaps=useMemo(()=>readBreaks(savedGaps,order?.length??0,anchors),[savedGaps,order,anchors])
  const [history,keep]=useState<{points:Anchor[];rests:Break[]}[]>([])
  const [pinError,setPinError]=useState('')
  const [tuning,tune]=useState(false)
  const fineKey='wav.os.9.mvFine.'+id
  const [fine,setFine]=useState(()=>{
    try{return fine201(Number(localStorage.getItem(fineKey)))}catch{return 0}
  })
  const [temporary,temp]=useState(false)
  const adjustFine=(value:number)=>{
    const delta=fine201(value)
    setFine(delta)
    try{
      if(delta)localStorage.setItem(fineKey,String(delta))
      else localStorage.removeItem(fineKey)
      temp(false)
    }catch{temp(true)}
  }
  const plan=useMemo(()=>align201(id,edit||rows.length?undefined:guide,duration,anchors,gaps,fine),
    [id,edit,rows.length,guide,duration,anchors,gaps,fine])
  const estimated=plan.source
  const initial=useMemo(()=>align201(id,guide,duration).source,[id,guide,duration])
  const auto=estimated.length>0
  const live=auto?plan.live:rows
  const displayNow=interpolate&&time?.playing&&!hold&&visualNow!==undefined?visualNow:now
  const {mask,step,total,sum}=distribution(live,displayNow)
  const active=time&&!time.ended&&!hold?mask:0
  const current=voices(active),next=order?.[step]
  const mode=(!edit&&time&&live.length?view:view==='review'||view==='analysis'?null:view)??(live.length||!order?'time':'counts')
  const activeStep=active&&step>0?step-1:-1
  const later=time&&!time.ended?following(live,displayNow):undefined
  const upcoming=later?voices(later[1]):undefined
  const confirmed=auto&&activeStep>=0&&anchors.some(([i])=>i===activeStep)
  const conflict=()=>{
    setPinError(L('다른 전환점이나 간주와 겹쳐요','This overlaps another boundary or break','別の切り替えや間奏と重なります'))
    return false
  }
  const write=(points:Anchor[],rests:Break[],remember=true)=>{
    if(remember)keep(h=>[...h.slice(-39),{points:anchors,rests:gaps}])
    storeAnchors(points);storeGaps(rests);tune(false)
    try{
      if(points.length)localStorage.setItem(anchorKey,JSON.stringify(points))
      else localStorage.removeItem(anchorKey)
      if(rests.length)localStorage.setItem(breakKey,JSON.stringify(rests))
      else localStorage.removeItem(breakKey)
      setPinError('')
    }catch{setPinError(L('이번 재생에만 적용돼요','Only applied for this playback','今回の再生のみに適用'))}
    return true
  }
  const sync=(index:number|null,at:number|null=now)=>{
    if(!order||!auto||!time)return false
    if(index===null)return write([],[])
    const points=at===null?anchors.filter(([i])=>i!==index):pinPart(anchors,index,at,order.length,duration)
    if(!points)return conflict()
    const rests=readBreaks(gaps,order.length,points)
    if(at!==null&&rests.length!==gaps.length)return conflict()
    return write(points,rests)
  }
  const gap=(index:number,at:number|null)=>{
    if(!auto||!order)return false
    const next=gaps.filter(([i])=>i!==index)
    if(at!==null)next.push([index,at])
    const rests=readBreaks(next,order.length,anchors)
    return next.length===rests.length?write(anchors,rests):conflict()
  }
  const changeMember=(index:number,flags:number)=>{
    if(!auto||!original?.order[index])return
    const previous=bits(original.order[index])
    const revised=creditEdits([...corrections.filter(([i])=>i!==index),[index,previous,flags]],original.order)
    if(flags!==previous&&!revised.some(([i])=>i===index))return
    try{
      if(revised.length)localStorage.setItem(creditKey,JSON.stringify(revised))
      else localStorage.removeItem(creditKey)
      setPinError('')
    }catch{setPinError(L('이번 재생에만 적용돼요','Only applied for this playback','今回の再生のみに適用'))}
    correct(revised)
  }
  const restore=()=>{
    const last=history.at(-1)
    if(last){write(last.points,last.rests,false);keep(history.slice(0,-1))}
  }
  const values=mode==='counts'?count:total
  // At the end use the same rounded tenths as the full-song table.
  const finalUnits=useMemo(()=>time?.ended&&mode==='time'?new Map(shares215(live,duration)?.singers.map(x=>[x.n,x.units])):null,[time?.ended,mode,live,duration])
  const rank=values.map((value,n)=>({value,n})).filter(r=>r.n>0&&(r.value>0||mode==='time'&&!!(active&(1<<r.n)))).sort((a,b)=>b.value-a.value||a.n-b.n)
  // A stable scale lets the very first bar grow from zero, even while it leads.
  const barCeiling=useMemo(()=>{
    if(!duration||live.at(-1)?.[1]!==0)return 10000
    const full=distribution(live,duration).total.slice(1)
    return Math.max(5000,Math.ceil(Math.max(...full)/1000)*1000)
  },[live,duration])
  const ceiling=Math.max(rank[0]?.value||1,mode==='time'?barCeiling:1)
  const showing=rank.filter(({n},i)=>expand||i<5||!!(active&(1<<n)))
  const rowKey=showing.map(r=>r.n).join(',')
  const rankRef=useRank215(!hold&&time&&mode==='time'?rowKey:'',displayNow,!!time?.playing&&!hold&&!edit)
  const draft=useRef<{items:Cut[];end:number}|null>(null)
  const put=(after:Cut[])=>{
    save(after);say('')
    draft.current=after.at(-1)?.[1]?{items:after,end:now}:null
    warn(!persist(key,id,closeDraft(after,now)))
  }
  useEffect(()=>{
    const flush=()=>{
      const d=draft.current
      if(d)persist(key,id,closeDraft(d.items,d.end))
    }
    window.addEventListener('pagehide',flush)
    return ()=>{window.removeEventListener('pagehide',flush);flush()}
  },[id,key])
  useEffect(()=>{
    const d=draft.current
    if(!d||!time)return
    if(now<d.end||now-d.end>2200||time.ended){
      const closed=closeDraft(d.items,now>=d.end&&now-d.end<=2200?now:d.end)
      draft.current=null
      save(closed);warn(!persist(key,id,closed))
    }else d.end=now
  },[time,now,key,id])
  const commit=(after:Cut[])=>{
    if(after===rows)return
    stash(stack=>[...stack.slice(-39),track]);put(after)
    setView('time')
  }
  const adjust=(index:number,at:number|null)=>{
    if(auto)return sync(index,at)
    if(!track.length||link||at===null)return false
    const moved=moveCut(track,index,at,duration)
    if(!moved)return conflict()
    setPinError('');commit(moved);setView('review')
    return true
  }
  const undoTrack=()=>{if(undo.length){put(undo.at(-1)!);stash(undo.slice(0,-1));setPinError('')}}
  const info={film:props,rows:live,now,duration,auto,names}
  const hit=(flags:number,cursor=step)=>{
    if(!time||time.ended||hold||link||flags===mask)return
    const index=next&&bits(next)===flags?step+1:cursor
    const after=mark(rows,[now,flags,index])
    if(after.length===limit&&after.at(-1)?.[1])return
    commit(after)
  }
  const share=async()=>{
    const url=new URL(href('media','mv',{video:id,parts:packParts(id,closeDraft(rows,now))}),location.origin+location.pathname).href
    try{await navigator.clipboard.writeText(url);say('ok')}catch{say(url)}
  }
  const enabled=!!time&&!time.ended&&!hold
  const waiting=!time||hold
  const heading=waiting?L('본편 재생 대기','Waiting for the video','本編の再生待ち'):active?confirmed?L('시작점 확인','Start marked','開始位置を確認済み'):auto?L('예상 파트','Estimated part','推定パート'):L('현재 파트','Now singing','現在のパート'):
    live.length?time?.ended?L('재생 완료','Finished','再生終了'):!time?L('재생 대기','Ready','再生待ち'):L('파트 사이','Between parts','パート間'):
    L('첫 파트','First part','最初のパート')
  const lead=active?current:[]
  const silence=time?.ended?auto?L('예상 분량 합계','Estimated total','推定合計'):L('최종 분량','Final totals','最終結果'):!time?L('재생 대기','Ready','再生待機'):
    auto||reviewed?step===0?L('전주','Intro','イントロ'):later?L('간주','Break','間奏'):L('마무리','Outro','アウトロ'):
    L('기록 없음','No entry','記録なし')
  const timing=reviewed?'reviewed':link?'shared':allowed&&track.length?'local':allowed&&captions.length?'captions':auto?'estimate':'none'
  const {player,onShare215}=props
  const position=useRef(now)
  useEffect(()=>{position.current=now},[now])
  const go=useCallback((voice:number)=>{
    const cut=following(live,position.current,voice)??live.find(c=>c[1]&(1<<voice))
    if(cut&&seekFilm({id,player},cut[0],true)){
      const screen=player.current,rect=screen?.getBoundingClientRect()
      if(screen&&rect&&(rect.top<70||rect.bottom>innerHeight-50))screen.scrollIntoView({block:'center'})
    }
  },[live,player,id])
  const source:ShareSource=reviewed?'reviewed':auto?
    fine||anchors.length||corrections.length||gaps.length?'adjusted':'estimate':
    timing==='captions'?'captions':timing==='local'?'local':'pending'
  const visit=enabled&&mode!=='review'&&!edit?go:undefined
  useEffect(()=>{
    if(onShare215&&duration)onShare215({rows:live,duration,source,active,go:visit})
  },[onShare215,duration,live,source,active,visit])
  const badge=reviewed?L('검수 완료','Reviewed','確認済み'):auto?corrections.length?L('내 멤버 지정','Edited singers','歌唱者を編集済み'):L('자동 전환','Auto','自動切替'):link?L('공유 기록','Shared track','共有記録'):
    allowed&&track.length?L('내 기록','My timing','自分の記録'):allowed&&captions.length?L('이름 자막','Timed captions','名前付き字幕'):''
  const label=desk?L('실시간 파트 분석','Live part analysis','リアルタイムパート分析'):L('파트 분배','Line distribution','パート分け')
  const skip=()=>{
    if(edit&&draft.current)put(closeDraft(draft.current.items,draft.current.end))
    editing(!edit);combine(false);tune(false);setPinError('');setView(null)
  }
  return <section className="mp197" aria-label={label} data-film={id} data-sync={auto?plan.linked?'cues':'relative':undefined} data-timing={timing} data-clock={hold?'hold':!time?'waiting':time.ended?'ended':time.playing?'playing':'paused'} data-small={compact||undefined}>
    <div className="mp197-bar"><strong>{label}</strong>
      {time&&<time>{stamp(displayNow)}</time>}
      {!waiting&&badge&&<span className="mp198-status">{badge}</span>}
    </div>
    <div className="mp197-now" data-voicing={active>0}>
      {lead.length>0&&<span className="mp197-photo" key={active}>{lead.slice(0,3).map(face)}</span>}
      <div className="mp215-lead">
        <small>{waiting||live.length||order?heading:L('이 버전의 순서 미확인','Order unverified for this edition','この版の順番は未確認')}</small>
        {waiting?<strong className="mp199-wait">{hold?
          L('본편이 재생되면 이어서 집계해요','Totals resume with the video','本編に戻ると集計を再開します'):
          L('영상이 시작되면 파트가 표시돼요','Parts appear when playback begins','本編が始まるとパートを表示します')}</strong>:
          lead.length>0?<strong key={active} data-lead={lead.join(',')}>{names(lead)}</strong>:live.length>0?
          <strong>{silence}</strong>:
          <strong>{L('재생하며 기록하기','Mark while watching','再生しながら記録')}</strong>}
      </div>
      {!waiting&&upcoming?<div className="mp197-next"><small>{L('다음 파트','Following','次のパート')}</small><strong key={upcoming.join()}>{names(upcoming)}</strong></div>:
        !auto&&active!==0&&current.length===1&&<b>{seconds(total[current[0]])}</b>}
    </div>
    {!allowed&&!reviewed&&<p className="mp198-note">{L('내 기록에 이 곡의 가창 명단과 다른 이름이 있어 적용하지 않았어요',
      'A personal record names someone outside this song’s cast and was ignored.',
      '歌唱者の一覧と異なる名前を含む記録は反映していません')}</p>}
    {hold?null:<>
    {!!live.length&&!!time&&!edit&&<div className="mp199-tabs">
      <button aria-pressed={mode==='analysis'} onClick={()=>{setView(mode==='analysis'?'time':'analysis');tune(false);setPinError('')}}>
        {L('가창 분석','Vocal analysis','歌唱分析')}</button>
      <button aria-pressed={mode==='review'} onClick={()=>{setView(mode==='review'?'time':'review');tune(false);setPinError('')}}>
        {L('싱크 검수','Review sync','タイミング確認')}</button>
      {auto&&<span>{anchors.length} / {estimated.length}　{L('확인','marked','確認')}</span>}
    </div>}
    {auto&&plan.linked&&anchors.length<estimated.length&&<details className="mp201-fine">
      <summary>
        <span>{L('싱크 미세 조정','Fine timing','タイミング調整')}</span>
        <output aria-live="polite">{plan.offset>0?'+':''}{(plan.offset/1000).toFixed(2)}{L('초',' s','秒')}</output>
      </summary>
      <div>
        <button type="button" data-fine="early" disabled={plan.offset<=plan.early} onClick={()=>adjustFine(plan.offset-fineStep)}>
          {L('0.05초 앞당김','0.05 s earlier','0.05秒早く')}</button>
        <button type="button" data-fine="reset" disabled={!plan.offset} onClick={()=>adjustFine(0)}>
          {L('초기화','Reset','リセット')}</button>
        <button type="button" data-fine="late" disabled={plan.offset>=plan.late} onClick={()=>adjustFine(plan.offset+fineStep)}>
          {L('0.05초 늦춤','0.05 s later','0.05秒遅く')}</button>
      </div>
      <p>{temporary?L('이번 재생에만 적용돼요','Only for this playback','今回の再生のみに適用'):
        L('이 영상의 자동 전환만 조절해요  직접 맞춘 시각은 그대로예요',
          'Only automatic cues for this video move. Your marks stay fixed.',
          'この映像の自動切替だけを調整します　手動で設定した位置は変わりません')}</p>
    </details>}
    {reviewed?null:link?<div className="mp197-tools">
      <span>{L('공유 기록 미리보기','Previewing shared timing','共有記録を表示中')}</span>
      <button onClick={()=>{open(null);setView(null)}}>{L('내 기록 보기','My track','自分の記録')}</button>
      <button onClick={()=>{
        if(track.length&&!window.confirm(L('이 곡의 기록을 교체할까요?','Replace local timing for this video?','この曲の記録を置き換えますか？')))return
        commit(link);open(null);setView(null)
      }}>{L('이 기기에 저장','Save on device','この端末に保存')}</button>
    </div>:<div className="mp197-tools">
      {time&&order&&<button aria-pressed={mode==='counts'} onClick={()=>setView('counts')}>{L('파트 횟수','Counts','回数')}</button>}
      {time&&order&&<button aria-pressed={mode==='order'} onClick={()=>setView('order')}>{L('순서','Order','順番')}</button>}
      {!!time&&!!live.length&&<button aria-pressed={mode==='time'} onClick={()=>setView('time')}>{auto?L('예상 분량','Estimate','推定時間'):L('누적 시간','Duration','累計時間')}</button>}
      {allowed&&<button className="mp197-edit" onClick={skip} aria-pressed={edit}>{edit?L('기록 닫기','Hide controls','閉じる'):L('시간 기록','Mark timing','時間を記録')}</button>}
    </div>}
    {edit&&!link&&<div className="mp197-editor">
      {next&&<button className="mp197-hit" data-step={step} disabled={!enabled} onClick={()=>hit(bits(next),step+1)}>
        <span>{step+1} / {order!.length}</span>{names(next)} {L('시작','starts','開始')}</button>}
      {!enabled&&<p>{L('영상을 재생하면 시간을 기록할 수 있어요','Start playback to mark times','再生すると記録できます')}</p>}
      <div className="mp197-tools">
        <button disabled={!enabled||!mask} onClick={()=>hit(0)}>{L('파트 끝','End part','パート終了')}</button>
        <button aria-pressed={duo} onClick={()=>combine(!duo)}>{L('함께 부름','Duet','複数人')}</button>
        <button disabled={!undo.length} onClick={()=>{put(undo.at(-1)!);stash(undo.slice(0,-1));setView(null)}}>{L('되돌리기','Undo','元に戻す')}</button>
      </div>
      <div className="mp197-pick">{roster.map((m,i)=>unit&&!unit.has(i+1)?null:<button key={m.id} disabled={!enabled} data-s={m.id}
        aria-pressed={!!(active&(1<<(i+1)))} onClick={()=>hit(duo?active^(1<<(i+1)):1<<(i+1))}>{title(i+1)}</button>)}</div>
      <div className="mp197-tools">
        <button disabled={!enabled} onClick={()=>hit(1)}>{title(0)}</button>
        {!!track.length&&<button onClick={()=>{if(window.confirm(L('이 곡의 시간 기록을 지울까요?','Clear timing for this video?','この曲の記録を消しますか？'))){commit([]);setView(null)}}}>{L('기록 지우기','Clear timing','記録を消す')}</button>}
      </div>
      <p>{L('목소리가 바뀔 때 이름을 누르고 간주가 시작되면 파트 끝을 눌러주세요','Tap a name when the voice changes and end the part at a break','歌い手が変わったら名前を押し、間奏でパート終了を押してください')}</p>
      {rows.length>=limit-1&&<p role="alert">{L('저장 가능한 구간을 모두 썼어요','Timing limit reached','記録の上限です')}</p>}
    </div>}
    {failed&&<p role="alert">{L('기기에 저장하지 못했어요','Device storage unavailable','端末に保存できませんでした')}</p>}
    {!time?null:mode==='analysis'?<PartAnalysis {...info}/>:mode==='review'?<>
      <PartReview key={timing} {...info} source={auto?estimated:live} initial={initial} anchors={anchors} gaps={gaps}
        playing={!!time?.playing} ended={!!time?.ended} readonly={!auto&&(!track.length||!!link)}
        original={original?.order} changeMember={changeMember} update={adjust} gap={gap} undo={auto?(history.length?restore:undefined):!link&&undo.length?undoTrack:undefined}/>
      {desk&&!reviewed&&!link&&(auto||(!order&&track.length>0))&&
        <ReviewExport film={desk} rows={live} duration={duration} marked={auto?anchors.length:0}/>}
      {pinError&&<p role="status">{pinError}</p>}
    </>:mode==='order'&&order?<>
      {auto&&enabled&&<div className="mp197-tools mp198-adjust">
        <button aria-pressed={tuning} onClick={()=>{tune(!tuning);setPinError('')}}>{tuning?L('취소','Cancel','取消'):L('시작점 맞추기','Adjust start','開始位置を合わせる')}</button>
        {anchors.length>0&&<button onClick={()=>sync(null)}>{L('보정 초기화','Reset timing','補正をリセット')}</button>}
        {tuning&&<button onClick={()=>sync(order.length)}>{L('마지막 파트 끝','End of vocals','歌唱終了')}</button>}
      </div>}
      {auto&&enabled&&tuning&&<p>{L('지금 시작하는 파트를 선택하세요','Select the part that starts now','今始まるパートを選択')}</p>}
      {auto&&pinError&&<p role="status">{pinError}</p>}
      <ol className="mp197-order">{order.map((group,i)=><li key={i} aria-current={i===activeStep?'step':undefined}>
        {auto&&tuning&&enabled?<button onClick={()=>sync(i)} data-pin={i}><span>{two(i+1)}</span>{names(group)}</button>:
          <><span>{two(i+1)}</span>{names(group)}</>}
      </li>)}</ol></>:<>
      {mode==='time'&&showing.length>0&&<div className="mp215-caption"><span>{L('지금까지의 분량','So far','ここまでの分量')}</span><span>{L('시간','Time','時間')}　 {L('비율','Share','比率')}</span></div>}
      <div className="mp197-rank" ref={rankRef}>{showing.map(({n,value})=>
        <div key={n} data-member={roster[n-1].id} data-active={!!(active&(1<<n))}
          style={{'--member':roster[n-1].color} as React.CSSProperties}>
          <span className="mp199-member">{face(n)}<span>{title(n)}</span></span>
          <span className="mp197-meter" role="meter" aria-label={title(n)} aria-valuemin={0}
            aria-valuemax={ceiling} aria-valuenow={value} aria-valuetext={mode==='counts'?String(value):seconds(value)}>
            <i style={{transform:'scaleX('+value/ceiling+')'}}/></span>
          <b>{mode==='counts'?value+L('회','','回'):seconds(value)}</b>
          {mode==='time'&&<small>{(finalUnits?.has(n)?finalUnits.get(n)!/10:sum?100*value/sum:0).toFixed(1)}%</small>}
        </div>)}</div>
      {!!values[0]&&<div className="mp199-group">{title(0)}　{mode==='counts'?values[0]+L('회','','回'):seconds(values[0])}</div>}
      {rank.length>5&&<button className="mp197-more" aria-expanded={expand} onClick={()=>showAll(!expand)}>{expand?L('접기','Less','閉じる'):L('전체 보기','Show all','すべて表示')}</button>}
      {mode==='counts'?<p>{L('같은 멤버가 이어 부른 구간을 한 번으로 세었어요','Consecutive parts by the same singers count once','同じメンバーの連続パートは1回と集計')}</p>:!!rows.length&&
        <p>{L('함께 부른 시간은 각각 반영하고 단체 파트는 비율에서 제외해요','Shared vocals count for each singer and group parts are separate','複数人は各自に加算し全員パートは比率から除外')}</p>}
    </>}
    {auto&&anchors.length===estimated.length?<p className="mp198-note">{L('모든 전환점을 이 기기에서 지정했어요  간주와 실제 가창 시각을 확인해 주세요','All boundaries set locally. Check breaks and vocal timing.','すべての位置をこの端末で設定しました　間奏と歌唱位置をご確認ください')}</p>:auto&&<p className="mp198-note">{plan.linked?
      L('참고 자료의 전환 시각을 뮤비에 맞춘 추정치예요','Estimates use reference cues aligned to this video','資料の切替時刻をこの映像に合わせた推定値です'):
      L('가창 순서와 구간 길이로 추정해 실제 전환과 차이가 날 수 있어요','Estimates use the singing order and relative part lengths and may differ from the video','歌唱順と各パートの長さから推定しているため実際の切替とずれる場合があります')}</p>}
    {!reviewed&&!!time&&!!rows.length&&!link&&!rows.at(-1)?.[1]&&<div className="mp197-tools">
      <button onClick={share}>{copy==='ok'?L('복사 완료','Copied','コピー済み'):L('파트 링크 복사','Copy timing link','記録リンクをコピー')}</button>
      {copy.startsWith('http')&&<input aria-label="URL" readOnly value={copy} onFocus={e=>e.currentTarget.select()}/>}
    </div>}
    </>}
  </section>
}
