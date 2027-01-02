import {kstTimestamp} from '../../app/dates'
import {latestActivity,usableCharts,type ChartSnapshot,type ObjektActivity} from '../../data/archivePulse'
import {useFeed} from '../../data/DataSyncService'
import {lang as L} from '../pulse15/renders'
import {age204,schedule204} from './readingAge204'
import {recheckPulse} from './useArchivePulse'
import {mvCount2041,type Health2041} from './pulseGuard2041'
import './timestamps204.css'
import './live2041.css'

type Props={
  now:number
  health:Health2041
  origin?:string
  all:{id:string;at?:string}[]
  feed:{checked:number;retained:boolean}
  videos:{id:string;title:string;at?:string}[]
  charts:ChartSnapshot|null
  primary?:ObjektActivity|null
  backup?:ObjektActivity|null
}

function time(value?:string|number){
  const iso=typeof value==='number'&&value>0?new Date(value).toISOString():value
  return typeof iso==='string'&&kstTimestamp(iso)||L('확인 대기','Pending','確認待ち')
}

export default function Timestamps204({now,health,origin,all,feed,videos,charts,primary,backup}:Props){
  const latest=useFeed('latest')
  const schedule=schedule204(latest.value,latest.status,now)
  const activity=latestActivity(primary,backup,now)
  const valid=usableCharts(charts,now)
  const coverage=mvCount2041(all,now)
  const alert=health.offline?L('오프라인','Offline','オフライン'):health.failed?L('연결 지연','Delayed','更新遅延'):
    health.blocked.length?L('일부 보류','Partial','一部保留'):null
  const states={
    unknown:L('시각 미확인','Time unknown','時刻未確認'),
    delayed:L('갱신 지연','Delayed','更新遅延'),
    recent:L('기준 이내','On time','基準内'),
    retained:L('이전 자료 유지','Previous data','前回のデータ')
  }
  const row=(name:string,label:string,value:string|undefined,state:keyof typeof states,check?:string,key=name)=>(
    <div className="stamp204" key={key}>
      <strong>{name}</strong><em data-state={state}>{states[state]}</em>
      <span>{label}</span><span>{time(value)}</span>
      {check!==undefined&&<><span>{L('차트 확인','Chart check','チャート確認')}</span><span>{time(check)}</span></>}
    </div>
  )
  return <details className="pulse203">
    <summary>{L('자료별 기준 시각','Data timestamps','データの基準時刻')}　{alert}</summary>
    <div className="check2041">
      <strong>{L('최근 2분 내 확인한 뮤비','MVs checked within 2 min','直近2分のMV確認数')}　{coverage.recent} / {coverage.total}</strong>
      {origin&&<button type="button" disabled={health.offline||health.checking} onClick={()=>recheckPulse(origin)}>
       {health.checking?L('확인 중','Checking','確認中'):L('실시간 자료 재확인','Refresh live data','速報を再確認')}</button>}
    </div>
    {alert&&<p className="held2041" role="status">{health.offline||health.failed?
      L('연결이 돌아올 때까지 기존 자료를 유지해요','Keeping the last readings until reconnection','再接続まで前回の記録を表示します'):
      L('갱신을 보류한 자료','Updates on hold','更新を保留した項目')+'　'+health.blocked.join(', ')}</p>}
    <div className="stamp204 requests204">
      <span>{L('최근 연결 시도','Last attempt','最終試行')}</span><span>{time(health.at)}</span>
      <span>{L('실시간 응답 성공','Pulse received','速報の受信')}</span><span>{time(health.success)}</span>
      <span>{L('아카이브 응답','Archive received','アーカイブ受信')}</span><span>{feed.retained?states.retained:time(feed.checked)}</span>
      <span>{L('일정 파일 수신','Schedule received','日程の受信')}</span><span>{time(latest.receivedAt)}</span>
    </div>
    <p>{L('자료를 다시 받아도 측정 시각은 그대로예요','Reloading does not change measurement times','再取得しても測定時刻は変わりません')}</p>
    {videos.map(v=>row('MV  '+v.title,L('조회수 측정','Views measured','再生回数の測定'),v.at,age204('mv',v.at,now),undefined,v.id))}
    {row('Objekt',L('5분 집계 기준','Covered through','集計終了'),activity?.through,age204('activity',activity?.through,now))}
    {valid.length?valid.map(c=>row('Apple Music  '+c.region.toUpperCase(),L('차트 발표','Published','チャート発表'),c.publishedAt,
      Date.parse(c.publishedAt)>now?'unknown':age204('chart',c.checkedAt,now),c.checkedAt)):row('Apple Music',L('차트 확인','Chart check','チャート確認'),undefined,'unknown')}
    {row(L('공식 일정','Schedule','公式日程'),L('파일 동기화','File synced','ファイル同期'),schedule.at,schedule.state)}
    <p>{L('지연 기준은 조회수 2분, 차트 확인 3분, 일정 파일 6시간이에요',
      'Delay limits are 2 min for views, 3 min for chart checks and 6 h for schedule sync',
      '遅延基準は再生数が2分、チャート確認が3分、日程が6時間です')}<br/>
      {L('Objekt 통계는 5분 단위로 집계해 8분부터 지연으로 표시해요',
      'The 5 min Objekt summary is delayed after 8 min',
      '5分単位のObjekt集計は8分から遅延表示します')}</p>
  </details>
}
