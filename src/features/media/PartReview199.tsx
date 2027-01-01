import {useEffect,useMemo,useRef,useState} from 'react'
import {L} from '../os/common'
import {bits,voices,type Cut} from './mvParts197'
import {indexAt,precise,reviewWindow,type Break} from './partAnalysis199'
import type {Anchor} from './partTiming198'
import {seekFilm} from './useMVClock'
import type {LiveProps} from './PartLive199'

type ReviewProps=LiveProps&{
  source:Cut[]
  original?:number[][]
  changeMember:(index:number,flags:number)=>void
  initial:Cut[]
  anchors:Anchor[]
  gaps:Break[]
  playing:boolean
  ended:boolean
  readonly:boolean
  update:(index:number,at:number|null)=>boolean
  gap:(index:number,at:number|null)=>boolean
  undo?:()=>void
}
const offset=(ms:number)=>(ms>0?'+':'')+(ms/1000).toFixed(2)+L('초','s','秒')
function useWindow(props:ReviewProps,index:number,at:number){
  const {film,now,duration,playing,ended}=props
  const [start,end]=reviewWindow(at,duration)
  const [active,toggle]=useState(false)
  const armed=useRef(false)
  const pending=useRef(0)
  const replay=()=>{
    armed.current=false
    pending.current=performance.now()
    return seekFilm(film,start,true)
  }
  useEffect(()=>{
    const hide=()=>{if(document.hidden)toggle(false)}
    document.addEventListener('visibilitychange',hide)
    return ()=>document.removeEventListener('visibilitychange',hide)
  },[])
  useEffect(()=>{toggle(false)},[index])
  useEffect(()=>{
    if(!active)return
    if(!armed.current){
      if(now>=start-300&&now<end&&!ended)armed.current=true
      else if(performance.now()-pending.current>3500)toggle(false)
      return
    }
    if(now<start-600||now>end+1250){toggle(false);return}
    if((playing||ended)&&now>=end)replay()
  },[active,now,start,end,playing,ended])
  return {active,start,end,listen:()=>{if(active)toggle(false);else toggle(replay())}}
}
function SingerPicker({props,index,original}:{props:ReviewProps;index:number;original:number[][]}){
  const current=props.source[index][1],base=bits(original[index])
  const [selected,choose]=useState(current)
  return <details className="mp199-singers">
    <summary>{L('이 구간 멤버 수정','Edit singers for this part','このパートのメンバーを編集')}
      {current!==base&&<strong>{L('수정됨','Changed','変更済み')}</strong>}</summary>
    <p>{L('기본 표기','Original credit','元の表記')}　{props.names(original[index])}</p>
    <div className="mp199-grid">
      {voices(bits(original.flat())|1).map(n=><button key={n} type="button" data-voice={n}
        aria-pressed={!!(selected&(1<<n))} onClick={()=>choose(selected^(1<<n))}>
        {!!n&&<small>S{String(n).padStart(2,'0')}</small>}{props.names([n])}
      </button>)}
    </div>
    <div className="mp199-actions">
      <button disabled={!selected||current===selected} onClick={()=>props.changeMember(index,selected)}>{L('선택 반영','Apply changes','選択を反映')}</button>
      <button disabled={base===current&&base===selected} onClick={()=>{choose(base);props.changeMember(index,base)}}>
        {L('기본 멤버로','Restore original','元に戻す')}</button>
    </div>
    <p>{L('이 영상의 선택한 구간만 바뀌어요  여러 명을 함께 선택할 수 있어요',
       'Only this part changes. Select multiple singers for a shared part.',
       'この映像の選択したパートだけを変更します　複数選択できます')}</p>
  </details>
}
export function PartReview(props:ReviewProps){
  const {film,now,auto,source,initial,anchors,gaps,names,update,readonly,undo,gap,ended}=props
  const [selected,select]=useState(()=>Math.max(0,indexAt(source,now)))
  const index=Math.min(selected,source.length-1)
  const [at]=source[index]
  const checked=useMemo(()=>new Map(anchors),[anchors])
  const title=(row:Cut,i:number)=>row[1]?names(voices(row[1])):i===source.length-1?
    L('마지막 파트 끝','End of vocals','歌唱終了'):L('파트 끝','End of part','パート終了')
  const entries=useMemo(()=>source.map((row,i)=>String(i+1).padStart(2,'0')+'　'+title(row,i)),[source,names])
  const nextOpen=source.findIndex((_,i)=>i>index&&!checked.has(i))
  const missing=nextOpen>=0?nextOpen:source.findIndex((_,i)=>!checked.has(i))
  const loop=useWindow(props,index,at)
  const before=source[index-1]?.[0]
  const pause=gaps.find(pair=>pair[0]===index)?.[1]
  const canGap=auto&&index>0&&index<source.length-1&&checked.has(index)&&checked.has(index-1)
  const fixed=auto&&checked.has(index)
  const deltas=initial.map(([start],i)=>checked.has(i)?checked.get(i)!-start:null)
  const max=Math.max(100,...deltas.map(ms=>Math.abs(ms??0)))
  const livePin=()=>{
    if(update(index,now)&&!loop.active&&auto&&index+1<source.length)select(index+1)
  }
  return <div className="mp199-review">
    <div className="mp199-line">
      <strong>{auto?L('확인한 전환점','Marked boundaries','確認した切り替え'):L('구간 확인','Review intervals','区間を確認')}</strong>
      <b>{auto?checked.size:index+1} / {source.length}</b>
      {auto&&<span>{Math.floor(checked.size*100/source.length)}%</span>}
    </div>
    {auto&&<div className="mp199-chart" aria-hidden="true">{deltas.map((ms,i)=>
      <i key={i} data-marked={ms!==null} data-selected={i===index} style={{
        height:(ms===null?3:Math.max(6,Math.abs(ms)/max*48))+'%',top:'50%',transform:ms!==null&&ms<0?'none':'translateY(-100%)'
      }}/>)}</div>}
    <div className="mp199-choose">
      <button disabled={!index} onClick={()=>select(index-1)}>{L('이전','Prev','前へ')}</button>
      <select aria-label={L('검수할 전환점','Review boundary','確認する位置')} value={index} onChange={e=>select(Number(e.target.value))}>
        {entries.map((label,i)=><option key={i} value={i}>{label}{auto&&checked.has(i)?L('　확인','　Set','　済'):''}</option>)}
      </select>
      <button disabled={index===source.length-1} onClick={()=>select(index+1)}>{L('다음','Next','次へ')}</button>
    </div>
    <div className="mp199-line mp199-when">
      <button onClick={()=>seekFilm(film,at)}>{precise(at)}</button>
      {auto&&<span>{fixed?L('기본 추정 대비','From estimate','初期値との差')+' '+offset(deltas[index]!):
        L('미확인','Unmarked','未確認')}</span>}
      <button aria-pressed={loop.active} onClick={loop.listen}>{loop.active?
        L('반복 해제','Stop loop','リピート解除'):L('앞뒤 2초 반복','Loop ±2 s','前後2秒リピート')}</button>
    </div>
    {loop.active&&<p role="status">{precise(loop.start)}　{L('부터','to','から')}　{precise(loop.end)}</p>}
    {!readonly&&<div className="mp199-adjust">
      <button onClick={()=>update(index,at-50)}>{L('0.05초 앞당김','0.05 s earlier','0.05秒早く')}</button>
      <button className="mp199-pin" disabled={ended&&index!==source.length-1} onClick={livePin}>
        {L('지금 맞추기','Set now','今に合わせる')}</button>
      <button onClick={()=>update(index,at+50)}>{L('0.05초 늦춤','0.05 s later','0.05秒遅く')}</button>
    </div>}
    <div className="mp199-actions">
      {auto&&missing>=0&&<button onClick={()=>select(missing)}>{L('다음 미확인','Next unmarked','次の未確認')}</button>}
      {fixed&&<button onClick={()=>update(index,null)}>{L('이 지점 해제','Clear mark','この位置を解除')}</button>}
      {undo&&<button onClick={undo}>{L('되돌리기','Undo','元に戻す')}</button>}
      {canGap&&(pause!==undefined?<button onClick={()=>gap(index,null)}>
        {L('간주 해제','Clear break','間奏を解除')}　{precise(pause)}</button>:
        <button disabled={now<=before||now>=at} onClick={()=>gap(index,now)}>
          {L('여기부터 간주','Start break here','ここから間奏')}</button>)}
    </div>
    {auto&&props.original&&index<props.original.length&&
      <SingerPicker key={index+'-'+source[index][1]} index={index} props={props} original={props.original}/>}
    {readonly?<p>{L('원본을 유지하며 구간을 들어볼 수 있어요','Review only. Original timings are preserved.','元の記録を保持して試聴できます')}</p>:
      auto?<p>{L('파트가 시작할 때 지금 맞추기를 누르면 다음으로 넘어가요  막대는 기본 추정에서 늦춘 시간은 위로 앞당긴 시간은 아래로 표시해요',
        'Set now advances to the next part unless looping. Bars show changes from the original estimate, later above and earlier below.',
        '今に合わせると次に進みます　リピート中はそのままです　初期値より遅いと上に、早いと下に表示します')}</p>:
        <p>{L('바뀐 시간은 이 기기의 내 기록에 저장돼요','Changes save to this device.','変更はこの端末に保存されます')}</p>}
    {canGap&&pause===undefined&&<p>{L('앞 파트가 끝나는 순간에 여기부터 간주를 누르면 선택한 파트 전까지 집계에서 빠져요',
      'Start a break when the previous part ends to exclude the gap before this one.','直前の歌唱が終わったら間奏を設定すると選んだパートの前まで除外されます')}</p>}
  </div>
}
