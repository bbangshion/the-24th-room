import {useMemo,useState} from 'react'
import {L} from '../os/common'
import {voices,type Cut} from './mvParts197'
import {breakdown,following,indexAt,portion,precise} from './partAnalysis199'
import {seekFilm} from './useMVClock'
import type {PlayerProps} from './MVCompanion'

export type LiveProps={
  film:PlayerProps
  rows:Cut[]
  now:number
  duration:number
  auto:boolean
  names:(ids:number[])=>string
}
const seconds=(ms:number)=>(ms/1000).toFixed(1)+L('초','s','秒')
const list=(flags:number)=>voices(flags).filter(n=>n!==0)
export function PartRail({film,rows,duration,now,focus=0}:LiveProps&{focus?:number}){
  const sections=useMemo(()=>rows.map(([start,mask],i)=>{
    const until=Math.min(duration,rows[i+1]?.[0]??start)
    if(!mask||until<=start)return null
    return <i key={start} data-kind={portion(mask)} data-on={focus?!!(mask&(1<<focus)):undefined}
      style={{left:100*start/duration+'%',width:100*(until-start)/duration+'%'}}/>
  }),[duration,rows,focus])
  if(!duration)return null
  return <div className="mp199-rail">
    <div aria-hidden="true">{sections}<b style={{left:Math.min(100,100*now/duration)+'%'}}/></div>
    <input aria-label={L('파트 구간 이동','Seek in video','パートを移動')} type="range"
      min={0} max={duration} value={Math.min(now,duration)} step={100} aria-valuetext={precise(now)}
      onChange={e=>seekFilm(film,e.currentTarget.valueAsNumber)}/>
  </div>
}
export function PartAnalysis(props:LiveProps){
  const {film,rows,now,auto,names}=props
  const order=useMemo(()=>list(rows.reduce((mask,row)=>mask|row[1],0)),[rows])
  const [pick,setPick]=useState(0)
  const pos=indexAt(rows,now),flags=rows[pos]?.[1]??0
  const who=order.includes(pick)?pick:list(flags)[0]||order[0]||0
  const data=useMemo(()=>breakdown(rows,now,who),[rows,now,who])
  const {totals,mine,spread,time,runs,best,wait}=data
  const coming=who?following(rows,now,who):undefined
  const labels=[L('공백','Gap','空白'),L('단독','Solo','ソロ'),L('2인','Duo','2人'),L('단체','Group','グループ')]
  const labels2=[L('가창 횟수','Entries','回数'),L('최장 연속','Longest run','最長連続'),L('최장 대기','Longest wait','最長間隔')]
  return <div className="mp199-analysis">
    <div className="mp199-line">
      <strong>{auto?L('예상 가창 시간','Estimated vocals','推定歌唱時間'):L('기록된 가창 시간','Timed vocals','記録した歌唱時間')}</strong>
      <b>{seconds(now-totals[0])}</b>
    </div>
    <PartRail {...props} focus={pick===who?who:0}/>
    <dl className="mp199-metrics">{[1,2,3,0].map(kind=>
      <div key={kind} data-kind={kind}><dt>{labels[kind]}</dt><dd>{seconds(totals[kind])}</dd></div>)}</dl>
    {who>0&&<>
      <div className="mp199-line mp199-target">
        <select aria-label={L('멤버 고정','Follow a member','メンバーを固定')} value={pick===who?pick:0}
          onChange={e=>setPick(Number(e.target.value))}>
          <option value="0">{L('자동 선택','Automatic','自動選択')}</option>
          {order.map(n=><option value={n} key={n}>S{String(n).padStart(2,'0')}　{names([n])}</option>)}
        </select>
        <strong>{names([who])}</strong><b>{seconds(time[who])}</b>
      </div>
      <div className="mp199-stack" aria-hidden="true">
        {[1,2,3].map(k=><i data-kind={k} key={k} style={{width:100*mine[k]/(time[who]||1)+'%'}}/>)}
      </div>
      <dl className="mp199-metrics">{[1,2,3].map(k=>
        <div key={k}><dt>{labels[k]}</dt><dd>{seconds(mine[k])}</dd></div>)}</dl>
      <dl className="mp199-metrics">{[String(runs),seconds(best),wait===null?'—':seconds(wait)].map((v,k)=>
        <div key={k}><dt>{labels2[k]}</dt><dd>{v}</dd></div>)}</dl>
      <div className="mp199-line mp199-jump">
        {coming?<button onClick={()=>seekFilm(film,coming[0])}>
          {auto?L('다음 예상 파트','Next estimate','次の推定パート'):L('다음 파트','Next part','次のパート')}　{precise(coming[0])}</button>:
          <span>{L('다음 파트 없음','No later part','次のパートなし')}</span>}
        {spread!==null&&<span>{L('최대 분량 차이','Time spread','最大差')}　{seconds(spread)}</span>}
      </div>
    </>}
    <div className="mp199-flow">{[pos-1,pos,pos+1].map((i,j)=>{
      const item=rows[i],prev=rows[i-1]
      if(!item||!item[1]&&!rows[i+1]&&!prev)return null
      const text=item[1]?names(voices(item[1])):labels[0]
      return <button type="button" key={j} aria-current={j===1?'step':undefined} onClick={()=>seekFilm(film,item[0])}>
        <small>{[L('이전','Previous','前'),L('현재','Current','現在'),L('다음','Next','次')][j]}　{precise(item[0])}</small>{text}
      </button>
    })}</div>
    <p>{L('현재 위치까지 계산해요  세 명 이상과 단체 표기는 단체로 묶고 이름이 있는 멤버에게만 개인 시간을 더해요  공백은 기록이 없는 시간이에요',
      'Totals end at the playhead. Group includes three or more singers or a group credit. Only named members receive individual time. Gaps are unmarked.',
      '再生位置まで集計　3人以上と全員表記はグループです　個人の時間は名前がある場合のみ加算します　空白は記録のない時間です')}</p>
    {spread!==null&&<p>{L('분량 차이는 지금까지 부른 멤버 중 최장과 최단의 차이예요','The spread compares the longest and shortest totals among members heard so far.','最大差はここまで歌ったメンバーの最長と最短の差です')}</p>}
  </div>
}
