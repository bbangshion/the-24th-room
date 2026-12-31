import {useEffect,useState} from 'react'
import {asset} from '../../data/DataSyncService'
import {pulseJson} from '../../data/pulseSources'
import {L,num} from '../os/common'
import {recordText} from '../../i18n/records'
import {baseTable182,comparison182,type Direct182,type BaseReading} from './direct182'
import './compare182.css'

export function useDirect182(){
 const [items,set]=useState<Direct182[]>([])
 useEffect(()=>{
  const ctl=new AbortController()
  let busy=false,at=0
  async function update(){
   if(document.hidden||busy||Date.now()-at<240000)return
   busy=true
   const req=new AbortController(),timer=setTimeout(()=>req.abort(),9000)
   const stop=()=>req.abort()
   ctl.signal.addEventListener('abort',stop)
   try{
    const raw=await pulseJson(await fetch(asset('data/gravity-base.json'),{signal:req.signal,cache:'no-cache',credentials:'omit'}),1050000)
    const sorted=baseTable182(raw).filter(x=>x.reading)
    if(!ctl.signal.aborted&&sorted.length){
     set(old=>old.some(a=>sorted.some(b=>a.id===b.id&&a.reading!.at>b.reading!.at))?old:sorted)
     at=Date.now()
    }
   }catch{/* The archive and 18.1 live panel still work without this file */}
   finally{clearTimeout(timer);ctl.signal.removeEventListener('abort',stop);busy=false}
  }
  void update()
  const timer=setInterval(update,300000)
  document.addEventListener('visibilitychange',update)
  return ()=>{ctl.abort();clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[])
 return items
}

const sign=(n:number)=>(n>0?'+':'')+num(n)
function elapsed(slot:number){return Math.floor(slot/2)+'h '+(slot%2?'30':'00')+'m'}
function Chart({a,b}:{a:number[];b:number[]}){
 const hi=Math.max(1,...a,...b)
 const line=(v:number[])=>'0,88 '+v.map((x,i)=>((i+1)*600/v.length)+','+(88-x*82/hi)).join(' ')
 return <svg aria-hidden="true" viewBox="0 0 600 94" preserveAspectRatio="none">
  {[6,47,88].map(y=><path key={y} d={'M0 '+y+'H600'} stroke="currentColor" opacity=".15"/>)}
  <polyline fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" points={line(b)}/>
  <polyline fill="none" stroke="var(--accent)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" points={line(a)}/>
 </svg>
}
export function Compare182({data,items}:{data:BaseReading;items:Direct182[]}){
 const [id,select]=useState(0)
 const others=items.filter(row=>row.reading&&row.id!==data.id)
 const other=others.find(row=>row.id===id)||others.find(row=>row.start<data.start)||others[0]
 const value=other?.reading&&comparison182(data,other.reading)
 if(!other)return null
 return <details className="compare182">
  <summary>{L('다른 회차와 비교하기','Compare votes at equal elapsed time','同じ経過時間で比較')}</summary>
  <select aria-label={L('비교 회차','Compare with','比較対象')} value={other.id} onChange={e=>select(Number(e.target.value))}>
   {others.map(r=><option key={r.id} value={r.id}>#{r.id}　{recordText(r.title)}</option>)}
  </select>
  {value?<><div className="line181">
   <strong>{L('시작 후','First','開始から')} {elapsed(value.length)}</strong>
   <b className="numbers183"><span>{sign(value.a.como-value.b.como)} COMO</span><span>{sign(value.a.votes-value.b.votes)} {L('건','votes','件')}</span></b>
  </div>
  <Chart a={value.a.values} b={value.b.values}/>
  <div className="legend182">
   {([[data.id,value.a],[other.id,value.b]] as const).map(([n,v])=>
    <div key={n}>
     <b>#{n}</b>
     <span>{num(v.como)} COMO</span><span>{num(v.votes)} {L('건','votes','件')}</span>
     <small>{L('COMO가 가장 많이 모인 시간','Peak COMO','最多COMO')}　{v.como?elapsed(v.peak)+' – '+elapsed(v.peak+1):'—'}</small>
    </div>)}
  </div>
  <p>{L('두 투표가 시작한 시각을 맞춰 30분 단위로 모인 COMO를 비교해요','Compare cumulative COMO at matching half-hour intervals from the start of each vote','累計COMO 開始から両方で完了した30分単位を比較')}</p>
  </>:<p>{L('두 투표 모두 시작한 지 30분이 지나면 비교할 수 있어요','Available after both polls have run for 30 minutes','両方とも30分経過後に表示')}</p>}
 </details>
}
