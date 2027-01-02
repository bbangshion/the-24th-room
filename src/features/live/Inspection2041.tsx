import {useEffect,useState} from 'react'
import {kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {L} from '../os/common'
import {useLiveArchive} from './useLiveArchive'
import {recheckPulse,useArchivePulse,usePulseHealth203} from './useArchivePulse'
import {readScan2041,compare2041,issues2041,status2041,type Topic} from './inspection2041'
import './live2041.css'

const day=(stamp:number)=>kstTimestamp(new Date(stamp).toISOString())?.slice(5)
function read(key:string){
 try{
  const raw=localStorage.getItem(key)
  if(raw&&raw.length<=5000)return readScan2041(JSON.parse(raw),Date.now())
 }catch{/* Checks work without local storage. */}
 return readScan2041(null,0)
}
function Panel({origin}:{origin:string}){
 const key='wav.live.checks2041.'+origin
 const state=usePulseHealth203(origin)
 const pulse=useArchivePulse(origin)
 const [scan,save]=useState(()=>read(key))
 const [volatile,warn]=useState(false)
 useEffect(()=>{
  if(!state.at||state.offline||state.checking||state.at<=scan.at)return
  const next=compare2041(scan,issues2041(pulse,state,state.at),state.at)
  save(next)
  try{localStorage.setItem(key,JSON.stringify(next));warn(false)}catch{warn(true)}
 },[state,pulse,scan,key])
 const titles:Record<Topic,string>={
   connection:L('실시간 연결','Live connection','速報の接続'),MV:L('뮤비 20편','20 MVs','MV 20本'),
   air:L('공식 라이브 조회','Stream check','配信の確認'),
   KR:'Apple Music KR',JP:'Apple Music JP',US:'Apple Music US',Objekt:L('Objekt 활동 통계','Objekt activity','Objekt 集計')}
 const flag={new:L('신규','New','新規'),open:L('계속','Ongoing','継続'),resolved:L('복구','Recovered','復旧'),again:L('재발','Recurred','再発')}
 const home=[href('home'),L('홈','Home','ホーム')]
 const mv=[href('home','os',{},'pulse'),L('조회 추이','Trend','推移')]
 const obj=[href('objekt','live'),L('Objekt 통계','Objekt activity','Objekt 集計')]
 const links=(k:Topic)=>k==='connection'?[home,mv,obj]:k==='Objekt'?[home,obj]:k==='MV'||k==='air'?[home,mv]:[home]
 const focus=scan.open.includes('connection')?['connection'] as Topic[]:scan.open
 const visible=focus.concat(scan.events.filter(e=>e.at===scan.at&&e.flag==='resolved').map(e=>e.key))
 return <section className="inspect2041">
   <div><strong>{L('실시간 자료 점검','Live source checks','速報の点検')}</strong>
   <button disabled={state.checking||state.offline} onClick={()=>recheckPulse(origin)}>{state.checking?L('확인 중','Checking','確認中'):L('지금 재검사','Recheck now','再点検')}</button></div>
   <p role="status">{state.offline?L('오프라인　최근 점검을 표시해요','Offline　Showing last check','オフライン　前回の点検'):
     !scan.at?L('응답 대기','Waiting for response','応答待ち'):day(scan.at)+'　'+L('확인 필요 ','Needs review ','要確認 ')+focus.length}</p>
   {visible.map(k=><div className="issue2041" key={k}>
    <span>{titles[k]}　<b>{flag[status2041(scan,k)??'open']}</b></span>
    <span>{links(k).map(([url,label])=><a key={url} href={url}>{label}</a>)}</span>
   </div>)}
   <small>{L('원본 응답의 누락과 지연을 확인해요. 연결이 끊기면 개별 자료의 복구 판정을 보류해요',
    'Checks for missing or delayed source data. Recovery requires a verified response.',
    '配信元の未取得と遅延を確認し、切断時は復旧判定を保留します')}</small>
   {!!scan.events.length&&<details><summary>{L('최근 상태 변화','Recent status changes','最近の状態変化')}</summary>
      {scan.events.map(e=><p key={e.key+e.at}>{day(e.at)}　{titles[e.key]}　{flag[e.flag]}</p>)}
   </details>}
   {volatile&&<small>{L('기록은 이 화면에서만 유지돼요','History is temporary','履歴は一時的です')}</small>}
 </section>
}
export function Inspection2041(){
 const {value,checked}=useLiveArchive('home')
 const origin=value?.kind==='home'?value.pulseBase:undefined
 return origin?<Panel key={origin} origin={origin}/>:checked?<p>{L('실시간 자료원 미연결','Live source unavailable','速報データ未接続')}</p>:null
}
