import {useEffect,useMemo,useRef,useState} from 'react'
import {kstTimestamp} from '../../app/dates'
import {href} from '../../app/routes'
import {asset,DataSyncService,useFeed} from '../../data/DataSyncService'
import {useGravityFeed} from '../../data/CompetitionFeeds'
import {releases} from '../../data/catalog'
import {archiveMVIds,pulseJson,mergeCharts} from '../../data/pulseSources'
import {chartRegions,latestActivity,liveMeasurement,usableCharts} from '../../data/archivePulse'
import {L,num} from '../os/common'
import {schedule204} from '../live/readingAge204'
import {recheckPulse,useArchivePulse,usePulseHealth203} from '../live/useArchivePulse'
import {mvCount2041} from '../live/pulseGuard2041'
import {useLiveArchive} from '../live/useLiveArchive'
import {useMusic,useMinute} from '../pulse15/feed'
import type {Snapshot181,Window181} from '../gravity/tally181'
import {local} from '../objekt/portrait210'
import {verifyFiles204} from '../media/edition204'
import {active212,audit212,editions212,gravity212,mergeGravity212,oldest212,reading212,type State212} from './healthChecks212'
import './health212.css'
import VideoAudit220 from '../video220/VideoAudit220'
import Coverage216 from '../audit216/Coverage216'

function useVotes212(windows:Window181[],refresh:number){
 const key=JSON.stringify(windows)
 const [data,set]=useState<{items:Snapshot181[];key:string;retained:boolean;failed:boolean}>({items:[],key:'',retained:false,failed:false})
 useEffect(()=>{
  const active:Window181[]=JSON.parse(key)
  if(!active.length)return
  let stopped=false,loading:AbortController|undefined
  async function check(){
   if(document.hidden||loading||!navigator.onLine)return
   const ctl=loading=new AbortController()
   const timer=setTimeout(()=>ctl.abort(),8000)
   try{
    const raw=await pulseJson(await fetch(asset('data/gravity-live.json'),{cache:'no-cache',credentials:'omit',signal:ctl.signal}),620000)
    const now=Date.now(),fresh=gravity212(raw,active,now)
    if(!fresh)throw Error()
    if(!stopped)set(old=>({...mergeGravity212(fresh,old.items,active,now),failed:false,key}))
   }catch{
    if(!stopped)set(old=>({key,items:old.key===key?old.items:[],retained:old.key===key&&old.items.length>0,failed:true}))
   }finally{clearTimeout(timer);loading=undefined}
  }
  void check()
  const timer=setInterval(check,60000)
  window.addEventListener('online',check)
  document.addEventListener('visibilitychange',check)
  return ()=>{stopped=true;clearInterval(timer);loading?.abort();window.removeEventListener('online',check);document.removeEventListener('visibilitychange',check)}
 },[key,refresh])
 return data.key===key?data:undefined
}

const labels=():Record<State212,string>=>({
 pending:L('확인 중','Checking','確認中'),unknown:L('시각 미확인','No timestamp','時刻未確認'),
 recent:L('기준 이내','On time','基準内'),delayed:L('갱신 지연','Delayed','更新遅延'),
 error:L('수신 실패','Unavailable','取得失敗'),partial:L('일부 누락','Partial','一部不足'),
 fallback:L('기본 자료','Bundled data','初期データ'),retained:L('이전 자료','Last known','前回分'),idle:L('진행 없음','No active poll','開催なし')
})
const time=(at?:string)=>kstTimestamp(at)?.replaceAll('.','-')??'—'
const iso=(n?:number)=>n?new Date(n).toISOString():undefined
type Source={key:'pulse'|'mv'|'gravity'|'objekt'|'chart'|'schedule';name:string;note:string;url:string;state:State212;at?:string}
function artworkStatus(key:string){
 switch(key){
  case 'artwork':return L('표지 불일치','Cover mismatch','表紙の不一致')
  case 'catalogue':return L('판본 불일치','Edition mismatch','作品の不一致')
  case 'timing':return L('구간 파일 불일치','Timing file mismatch','区間の不一致')
  case 'duplicate':return L('번호 중복','Duplicate ID','番号の重複')
  case 'ok':return L('파일 일치','Files matched','ファイル一致')
  case 'error':return L('파일 확인 불가','File check unavailable','ファイル未確認')
  default:return L('수록 정보 미확인','Missing or unavailable','情報未確認')
 }
}

function Covers({rows}:{rows:ReturnType<typeof editions212>}){
 const [checks,save]=useState<Record<string,string>>({})
 const [checking,busy]=useState(false)
 const pending=useRef<AbortController|null>(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 async function verify(){
  if(pending.current)return
  const ctl=pending.current=new AbortController()
  const timer=setTimeout(()=>ctl.abort(),24000)
  busy(true);save({})
  const files=new Map<string,ArrayBuffer>()
  try{
   // Only local poster images and the bundled cue data are read, once per shared image.
   for(const {id,reference,issue} of rows){
    if(issue)continue
    let result='error'
    try{
     let bytes=files.get(reference.cover)
     if(!bytes){
      const r=await fetch(asset(reference.cover),{cache:'no-cache',signal:ctl.signal,redirect:'error'})
      if(!r.ok)throw Error()
      bytes=await r.arrayBuffer()
      files.set(reference.cover,bytes)
     }
     result=await verifyFiles204(id,bytes)??'ok'
    }catch{/* Keep unreadable and mismatched files distinct */}
    if(ctl.signal.aborted)break
    save(prev=>({...prev,[id]:result}))
   }
  }finally{clearTimeout(timer);pending.current=null;busy(false)}
 }
 const matched=rows.filter(r=>!r.issue).length
 const files=Object.values(checks).filter(s=>s==='ok').length
 return <section className="healthArt212">
  <header><div><small>MV EDITIONS</small><h3>{L('뮤비와 앨범 표지','MV artwork','MVとジャケット')}</h3></div>
   <button type="button" onClick={verify} disabled={checking||!matched}>{checking?labels().pending:L('표지 파일 검사','Check cover files','画像を検査')}</button>
  </header>
  <p role="status">{L('판본 정보 일치','Metadata matched','作品情報一致')} {matched} / {rows.length}　{Object.keys(checks).length?L('원본 대조 일치','Files matched','ファイル一致')+' '+files+' / '+matched:L('파일 검사 전','Files not checked','ファイル未検査')}</p>
  <p>{L('한국판과 일본판은 각각의 영상 번호로 대조해요　영상 재생과 실제 가창은 검사에 포함되지 않아요','Each edition is matched by its video ID　Playback and vocal credits are outside this check','映像番号ごとに照合します　再生や歌唱パートの確認は含みません')}</p>
  <div className="healthPosters212">
   {[...rows].sort((a,b)=>Number(!!b.issue)-Number(!!a.issue)||Number(!!b.reference?.album.startsWith('baby-flower'))-Number(!!a.reference?.album.startsWith('baby-flower'))).map(({id,reference,issue})=>{
    const result=issue??checks[id]
    return <a key={id} href={href('media','mv',{video:id})} data-problem={!!result&&result!=='ok'||undefined}>
     {reference&&<img loading="lazy" src={asset(reference.cover)} alt=""/>}
     <span><strong>{reference?.title??id}</strong><small>{reference?.region.toUpperCase()}　{id}</small>
      {result&&<b>{artworkStatus(result)}</b>}</span>
    </a>
   })}
  </div>
 </section>
}

export default function Health212(){
 const archive=useFeed('archive'),videos=useFeed('videos'),dates=useFeed('latest')
 const gravity=useGravityFeed()
 const home=useLiveArchive('home')
 const source=home.value?.kind==='home'?home.value:null
 const origin=source?.pulseBase
 const pulse=useArchivePulse(origin),health=usePulseHealth203(origin)
 const now=Math.max(useMinute(),Date.now())
 const {latest}=useMusic(liveMeasurement(pulse?.videos,now),liveMeasurement(source?.observations?.videos,now))
 const [epoch,recheck]=useState(0),[waiting,wait]=useState(false)
 const open=active212(gravity.value?.items??[],now)
 const vote=useVotes212(open,epoch)
 const oldest=oldest212(vote?.items.map(v=>iso(v.at))??[],now)
 const voting:State212=gravity.status!=='live'?reading212(undefined,now,'mv',gravity.status):!open.length?'idle':!vote?'pending':
  vote.retained?'retained':vote.failed?'error':vote.items.length!==open.length?'partial':reading212(oldest,now,'mv','live')
 const schedule=schedule204(dates.value,dates.status,now)
 const activity=latestActivity(pulse?.objekt,source?.activity,now)
 const charts=usableCharts(mergeCharts(source?.appleCharts??null,pulse?.charts?.charts??[]),now)
 const mv=mvCount2041(latest,now),at=oldest212(latest.filter(x=>archiveMVIds.includes(x.id)).map(x=>x.at),now)
 const offline=health.offline||!navigator.onLine
 const files=[archive,videos,dates]
 const retained=dates.value.sources.filter(s=>s.status==='retained')
 const stamp=dates.status==='fallback'?undefined:dates.value.syncedAt
 const sources:Source[]=[
  {key:'pulse',name:'Live Pulse',note:L('마지막 응답','Last response','最終応答'),at:iso(health.success),url:href('home'),state:
   health.failed||offline?health.success?'retained':'error':!origin?home.checked?'error':'pending':!health.success?'pending':health.blocked.length?'partial':reading212(iso(health.success),now,'mv','live')},
  {key:'mv',name:L('뮤비 조회수','MV views','MV再生数'),note:L('2분 이내','Within 2 min','直近2分')+'　'+mv.recent+' / '+mv.total,at,url:href('home','os',{},'pulse'),
   state:health.blocked.includes('MV')?'retained':!mv.seen?'unknown':mv.seen<mv.total?'partial':reading212(at,now,'mv','live')},
  {key:'gravity',name:'Gravity',url:href('archive','gravity'),note:L('투표 집계 파일','Vote snapshots','投票集計ファイル')+(open.length?'　'+(vote?.items.length??0)+' / '+open.length:''),state:voting,at:oldest},
  {key:'objekt',name:'Objekt',url:href('objekt','live'),note:L('5분 집계 마감','5 min cutoff','5分集計時刻'),at:activity?.through,
   state:reading212(activity?.through,now,'activity','live',health.blocked.includes('Objekt')||!!activity&&activity===source?.activity&&home.retained)},
  {key:'chart',name:'Apple Music',url:href('home'),note:charts.map(c=>c.region.toUpperCase()).join(' / ')||L('차트 확인','Chart check','チャート確認'),
   at:oldest212(charts.map(c=>c.checkedAt),now),state:health.blocked.some(b=>b!=='MV'&&b!=='Objekt')?'retained':!charts.length?'unknown':
    charts.length<chartRegions.length?'partial':reading212(oldest212(charts.map(c=>c.checkedAt),now),now,'chart','live')},
  {key:'schedule',name:L('공식 일정','Schedule','公式日程'),note:L('일정 파일 동기화','Schedule file sync','日程ファイル同期'),at:schedule.at,url:href('archive','schedule'),
   state:dates.status==='fallback'?'fallback':schedule.state},

 ]
 const counts=useMemo(()=>[
  audit212(archive.value.photos),audit212(archive.value.objekts,local),audit212(videos.value.items),audit212(dates.value.events),
  audit212(gravity.value?.items??[])
 ],[archive.value,videos.value,dates.value,gravity.value])
 const editions=useMemo(()=>editions212(videos.value.items,releases),[videos.value])
 const names=[L('사진','Photos','写真'),'Objekt',L('영상','Video','映像'),L('일정','Schedule','日程'),'Gravity']
 const categories=[['duplicates',L('중복 번호','Duplicate IDs','番号の重複')],['invalid',L('멤버 연결 오류','Member errors','メンバー紐付けエラー')],['unavailable',L('이용 불가 표시','Marked unavailable','公開停止の記録')]] as const
 const status=labels(),ready=offline?0:sources.filter(x=>x.state==='recent').length
 async function refresh(){
  wait(true);recheck(n=>n+1);gravity.retry();recheckPulse(origin)
  try{await Promise.all([DataSyncService.latest.refresh(true),DataSyncService.archive.refresh(true),DataSyncService.videos.refresh(true)])}
  finally{wait(false)}
 }
 return <section className="health212">
  <header className="healthHead212">
   <div><small>ARCHIVE STATUS</small><h2>{L('기록 점검','Archive checks','記録の確認')}</h2>
   <p>{offline?L('오프라인에서 마지막 기록을 보고 있어요','Offline　Showing saved readings','オフライン　保存済みの記録を表示中'):
    L('자료마다 마지막으로 확인한 시각이 달라요','Each source keeps its own timestamp','資料ごとに確認時刻が異なります')}</p></div>
   <div><strong>{ready} <i>/ {sources.filter(x=>x.state!=='idle').length}</i></strong><span>{L('실시간 기준 이내','Live sources on time','リアルタイム基準内')}</span></div>
   <button disabled={waiting||health.checking||offline} type="button" onClick={refresh}>{waiting||health.checking?status.pending:L('다시 확인','Refresh','再確認')}</button>
  </header>
  <Coverage216 epoch={epoch} now={now} offline={offline} archive={archive.status==='live'?archive.value.photos.length:undefined} videos={videos.status==='live'?videos.value.items.length:undefined}/>
  <div className="healthSources212">
   {sources.map(s=><a key={s.key} href={s.url} data-source220={s.key} data-state={offline&&s.state==='recent'?'retained':s.state}><strong>{s.name}</strong><b>{status[offline&&s.state==='recent'?'retained':s.state]}</b>
    <span>{s.note}</span><time dateTime={s.at}>{time(s.at)}</time></a>)}
  </div>
  <details className="healthNotes212"><summary>{L('동기화 기준과 이전 자료','Sync rules and retained sources','同期基準と前回の資料')}　{dates.status!=='fallback'&&retained.length?retained.length:''}</summary>
   <p>{L('연결과 조회수, 투표 집계 파일은 2분, 차트는 3분, Objekt는 8분, 일정은 6시간을 기준으로 해요','Limits are 2 min for the connection, views and polls, 3 min for charts, 8 min for Objekt and 6 h for files','接続、再生数と投票は2分、チャートは3分、Objektは8分、日程とアーカイブは6時間が基準です')}</p>
   <p>{L('여러 건은 확인된 시각 중 가장 이른 값을 표시해요　원본 게시일과 수집 성공 시각은 달라요　실시간 득표는 Gravity에서 확인해 주세요','Groups use the oldest known reading　Receipt times differ from publication dates　See Gravity for direct vote readings','複数の場合は最も古い確認時刻を表示します　受信時刻は公開日時と異なります　最新の得票はGravityで確認できます')}</p>
   <p>{L('아카이브 동기화','Archive sync','アーカイブ同期')}　{time(stamp)}</p>
   {dates.status!=='fallback'&&retained.map((r,i)=><p key={i}>{status.retained}　{L(r.label,r.label,r.label)}</p>)}
  </details>
  <section className="healthAudit212">
   <small>CATALOGUE</small><h3>{L('보관 중인 기록','Catalogue checks','アーカイブ点検')}</h3>
   <p>{files.some(f=>f.status!=='live')||gravity.status!=='live'?L('현재 열 수 있는 자료만 점검했어요','Only currently available data was checked','取得済みの資料のみ確認しました'):L('자료 유형별로 번호와 멤버 연결을 확인했어요','Checked IDs and member references within each collection','種類ごとに番号とメンバーを照合しました')}</p>
   <p>{counts.map((c,i)=>names[i]+' '+num(c.size)).join('　 /　 ')}</p>
   {categories.map(([key,title])=>{
    const issues=counts.flatMap((c,i)=>c[key].map(row=>({row,kind:names[i]})))
    return <details key={key}><summary>{title}<b>{num(issues.length)}</b></summary>
     {key==='unavailable'&&<p>{L('보관함에 이용 불가로 기록된 항목이에요　삭제 여부는 따로 확인해야 해요','Based on availability flags in the archive　Deletion is unconfirmed','アーカイブの公開状況を参照し、削除の有無は未確認です')}</p>}
     {key==='invalid'&&<p>{L('S번호 범위와 중복, 대표 Objekt 24장의 소유 멤버를 확인해요','Checks member numbers, repetitions and the assigned member of each cover card','S番号の範囲と重複、表紙カードのメンバーを照合します')}</p>}
     {!issues.length?<p>{L('확인한 자료에서 발견되지 않았어요','None found in the checked records','確認済みの資料では見つかりませんでした')}</p>:issues.slice(0,50).map(({row,kind},i)=><p key={i}><b>{kind}　{row.id}</b>　{row.title}</p>)}
     {issues.length>50&&<p>{L('첫 50건만 표시해요','Showing the first 50','最初の50件を表示')}</p>}
    </details>
   })}
  </section>
  {videos.status==='live'&&<VideoAudit220 rows={videos.value.items}/>}
  <Covers rows={editions}/>
 </section>
}
