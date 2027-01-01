import {useEffect,useMemo,useRef,useState} from 'react'
import {members} from '../../data/catalog'
import {partOrder197} from '../../data/partOrder197'
import {href} from '../../app/routes'
import {useLocale} from '../../i18n/locale'
import {memberName} from '../../i18n/records'
import {L,portrait} from '../os/common'
import {memberCaptions} from '../os/cues'
import type {PlayerProps} from './MVCompanion'
import {useMVClock} from './useMVClock'
import {bits,voices,closeDraft,distribution,creditCounts,mark,packParts,unpackParts,labelledParts,limit,type Cut} from './mvParts197'
import {pinPart,previewParts,readAnchors,type Anchor} from './partTiming198'
import './mvParts197.css'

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
  const {id,compact}=props
  const key='wav.os.9.mvparts.'+id
  const time=useMVClock(props)
  const guide=useMemo(()=>partOrder197(id),[id])
  const order=guide?.order
  const count=useMemo(()=>creditCounts(order??[]),[order])
  const [track,save]=useState<Cut[]>(()=>stored(key,id))
  const [link,open]=useState(()=>props.share?shared(id):null)
  const [captions,importCues]=useState<Cut[]>([])
  const [undo,stash]=useState<Cut[][]>([])
  const [edit,editing]=useState(false),[duo,combine]=useState(false)
  const [expand,showAll]=useState(false),[view,setView]=useState<'counts'|'time'|'order'|null>(null)
  const [failed,warn]=useState(false),[copy,say]=useState('')
  useEffect(()=>{
    let ticket=0
    const read=()=>{
      const req=++ticket
      memberCaptions(id).then(all=>{if(req===ticket)importCues(labelledParts(id,all,aliases))}).catch(()=>{})
    }
    read()
    window.addEventListener('wav:segments',read)
    return ()=>{ticket++;window.removeEventListener('wav:segments',read)}
  },[id])
  const rows=link??(track.length?track:captions)
  const now=time?.now??0,duration=time?.duration??0
  const anchorKey='wav.os.9.mvSync.'+id
  const [anchors,storeAnchors]=useState<Anchor[]>(()=>{
    try{return readAnchors(JSON.parse(localStorage.getItem(anchorKey)??'[]'),order?.length??0)}catch{return []}
  })
  const [pinError,setPinError]=useState('')
  const [tuning,tune]=useState(false)
  const estimated=useMemo(()=>edit||rows.length?[]:previewParts(guide,duration,anchors),
    [edit,rows.length,guide,duration,anchors])
  const auto=estimated.length>0
  const live=auto?estimated:rows
  const {mask,step,total,sum}=distribution(live,now)
  const active=time&&!time.ended?mask:0
  const current=voices(active),next=order?.[step]
  const mode=view??(live.length||!order?'time':'counts')
  const activeStep=active&&step>0?step-1:-1
  const upcoming=auto?order?.[step]:!rows.length?order?.[1]:undefined
  const sync=(index:number|null)=>{
    if(!order||!auto||!time||time.ended)return
    const updated=index===null?[]:pinPart(readAnchors(anchors,order.length,duration),index,now,order.length,duration)
    if(!updated){
      setPinError(L('다른 시작점과 순서가 겹쳐요','This conflicts with another start time','他の開始位置と重なります'))
      return
    }
    try{
      if(updated.length)localStorage.setItem(anchorKey,JSON.stringify(updated))
      else localStorage.removeItem(anchorKey)
      setPinError('')
    }catch{setPinError(L('이번 재생에만 적용돼요','Only applied for this playback','今回の再生のみに適用'))}
    storeAnchors(updated);tune(false)
  }
  const values=mode==='counts'?count:total
  const rank=values.map((value,n)=>({value,n})).filter(r=>r.n>0&&r.value>0).sort((a,b)=>b.value-a.value||a.n-b.n)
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
  const hit=(flags:number,cursor=step)=>{
    if(!time||time.ended||link||flags===mask)return
    const index=next&&bits(next)===flags?step+1:cursor
    const after=mark(rows,[now,flags,index])
    if(after.length===limit&&after.at(-1)?.[1])return
    commit(after)
  }
  const share=async()=>{
    const url=new URL(href('media','mv',{video:id,parts:packParts(id,closeDraft(rows,now))}),location.origin+location.pathname).href
    try{await navigator.clipboard.writeText(url);say('ok')}catch{say(url)}
  }
  const enabled=!!time&&!time.ended
  const heading=active?auto?L('예상 파트','Estimated part','推定パート'):L('현재 파트','Now singing','現在のパート'):
    live.length?time?.ended?L('재생 완료','Finished','再生終了'):!time?L('재생 대기','Ready','再生待ち'):L('파트 사이','Between parts','パート間'):
    L('첫 파트','First part','最初のパート')
  const lead=active?current:!live.length&&order?order[0]:[]
  const timing=link?'shared':track.length?'local':captions.length?'captions':auto?'estimate':'none'
  const badge=auto?L('자동 전환','Auto','自動切替'):link?L('공유 기록','Shared track','共有記録'):
    track.length?L('내 기록','My timing','自分の記録'):captions.length?L('이름 자막','Timed captions','名前付き字幕'):''
  const label=L('파트 분배','Line distribution','パート分け')
  const skip=()=>{
    if(edit&&draft.current)put(closeDraft(draft.current.items,draft.current.end))
    editing(!edit);combine(false);tune(false);setPinError('');setView(null)
  }
  return <section className="mp197" aria-label={label} data-film={id} data-timing={timing} data-small={compact||undefined}>
    <div className="mp197-bar"><strong>{label}</strong>
      {time&&<time>{stamp(now)}</time>}
      {badge&&<span className="mp198-status">{badge}</span>}
    </div>
    <div className="mp197-now">
      {lead.length>0&&<span className="mp197-photo">{lead.slice(0,3).map(face)}</span>}
      <div>
        <small>{live.length||order?heading:L('이 버전의 순서 미확인','Order unverified for this edition','この版の順番は未確認')}</small>
        {lead.length>0?<strong data-lead={lead.join(',')}>{names(lead)}</strong>:live.length>0?
          <strong>{auto?step===0?L('전주','Intro','イントロ'):L('마무리','Outro','アウトロ'):badge}</strong>:
          <strong>{L('재생하며 기록하기','Mark while watching','再生しながら記録')}</strong>}
      </div>
      {upcoming?<div className="mp197-next"><small>{L('다음 파트','Following','次のパート')}</small><strong>{names(upcoming)}</strong></div>:
        !auto&&active!==0&&current.length===1&&<b>{seconds(total[current[0]])}</b>}
    </div>
    {auto&&activeStep>=0&&<div className="mp198-progress" aria-hidden>
      <span style={{width:100*(now-estimated[activeStep][0])/(estimated[activeStep+1][0]-estimated[activeStep][0])+'%'}}/>
    </div>}
    {link?<div className="mp197-tools">
      <span>{L('공유 기록 미리보기','Previewing shared timing','共有記録を表示中')}</span>
      <button onClick={()=>open(null)}>{L('내 기록 보기','My track','自分の記録')}</button>
      <button onClick={()=>{
        if(track.length&&!window.confirm(L('이 곡의 기록을 교체할까요?','Replace local timing for this video?','この曲の記録を置き換えますか？')))return
        commit(link);open(null)
      }}>{L('이 기기에 저장','Save on device','この端末に保存')}</button>
    </div>:<div className="mp197-tools">
      {order&&<button aria-pressed={mode==='counts'} onClick={()=>setView('counts')}>{L('파트 횟수','Counts','回数')}</button>}
      {order&&<button aria-pressed={mode==='order'} onClick={()=>setView('order')}>{L('순서','Order','順番')}</button>}
      {!!live.length&&<button aria-pressed={mode==='time'} onClick={()=>setView('time')}>{auto?L('예상 분량','Estimate','推定時間'):L('누적 시간','Duration','累計時間')}</button>}
      <button className="mp197-edit" onClick={skip} aria-pressed={edit}>{edit?L('기록 닫기','Hide controls','閉じる'):L('시간 기록','Mark timing','時間を記録')}</button>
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
      <div className="mp197-pick">{roster.map((m,i)=><button key={m.id} disabled={!enabled} data-s={m.id}
        aria-pressed={!!(active&(1<<(i+1)))} onClick={()=>hit(duo?active^(1<<(i+1)):1<<(i+1))}>{title(i+1)}</button>)}</div>
      <div className="mp197-tools">
        <button disabled={!enabled} onClick={()=>hit(1)}>{title(0)}</button>
        {!!track.length&&<button onClick={()=>{if(window.confirm(L('이 곡의 시간 기록을 지울까요?','Clear timing for this video?','この曲の記録を消しますか？'))){commit([]);setView(null)}}}>{L('기록 지우기','Clear timing','記録を消す')}</button>}
      </div>
      <p>{L('목소리가 바뀔 때 이름을 누르고 간주가 시작되면 파트 끝을 눌러주세요','Tap a name when the voice changes and end the part at a break','歌い手が変わったら名前を押し、間奏でパート終了を押してください')}</p>
      {rows.length>=limit-1&&<p role="alert">{L('저장 가능한 구간을 모두 썼어요','Timing limit reached','記録の上限です')}</p>}
    </div>}
    {failed&&<p role="alert">{L('기기에 저장하지 못했어요','Device storage unavailable','端末に保存できませんでした')}</p>}
    {mode==='order'&&order?<>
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
      <div className="mp197-rank">{rank.slice(0,expand?24:3).map(({n,value})=>
        <div key={n} data-member={roster[n-1].id} data-active={!!(active&(1<<n))}>
          <span>{title(n)}</span><span className="mp197-meter"><i style={{width:(100*value/rank[0].value)+'%'}}/></span>
          <b>{mode==='counts'?value+L('회','','回'):seconds(value)}</b>
          {mode==='time'&&<small>{(100*value/sum).toFixed(1)}%</small>}
        </div>)}</div>
      {!!values[0]&&<p>{title(0)}　{mode==='counts'?values[0]+L('회','','回'):seconds(values[0])}</p>}
      {rank.length>3&&<button className="mp197-more" aria-expanded={expand} onClick={()=>showAll(!expand)}>{expand?L('접기','Less','閉じる'):L('전체 보기','Show all','すべて表示')}</button>}
      {mode==='counts'?<p>{L('같은 멤버가 이어 부른 구간을 한 번으로 세었어요','Consecutive parts by the same singers count once','同じメンバーの連続パートは1回と集計')}</p>:!!rows.length&&
        <p>{L('함께 부른 시간은 각각 반영하고 단체 파트는 비율에서 제외해요','Shared vocals count for each singer and group parts are separate','複数人は各自に加算し全員パートは比率から除外')}</p>}
    </>}
    {auto&&<p className="mp198-note">{L('가창 순서와 구간 길이로 추정해 실제 전환과 차이가 날 수 있어요','Estimates use the singing order and relative part lengths and may differ from the video','歌唱順と各パートの長さから推定しているため実際の切替とずれる場合があります')}</p>}
    {!!rows.length&&!link&&!rows.at(-1)?.[1]&&<div className="mp197-tools">
      <button onClick={share}>{copy==='ok'?L('복사 완료','Copied','コピー済み'):L('파트 링크 복사','Copy timing link','記録リンクをコピー')}</button>
      {copy.startsWith('http')&&<input aria-label="URL" readOnly value={copy} onFocus={e=>e.currentTarget.select()}/>}
    </div>}
  </section>
}
