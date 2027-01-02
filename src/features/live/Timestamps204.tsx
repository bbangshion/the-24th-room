import {kstTimestamp} from '../../app/dates'
import {latestActivity,usableCharts,type ChartSnapshot,type ObjektActivity} from '../../data/archivePulse'
import {useFeed} from '../../data/DataSyncService'
import {lang as L} from '../pulse15/renders'
import {age204,schedule204} from './readingAge204'
import './timestamps204.css'

type Props={
  now:number
  health:{success:number;at:number;failed:boolean}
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

export default function Timestamps204({now,health,feed,videos,charts,primary,backup}:Props){
  const latest=useFeed('latest')
  const schedule=schedule204(latest.value,latest.status,now)
  const activity=latestActivity(primary,backup,now)
  const valid=usableCharts(charts,now)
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
    <summary>{L('자료별 기준 시각','Data timestamps','データの基準時刻')}　{health.failed&&L('연결 지연','Delayed','更新遅延')}</summary>
    <div className="stamp204 requests204">
      <span>{L('최근 연결 시도','Last attempt','最終試行')}</span><span>{time(health.at)}</span>
      <span>{L('실시간 응답 성공','Pulse received','速報の受信')}</span><span>{time(health.success)}</span>
      <span>{L('아카이브 응답','Archive received','アーカイブ受信')}</span><span>{feed.retained?states.retained:time(feed.checked)}</span>
      <span>{L('일정 파일 수신','Schedule received','日程の受信')}</span><span>{time(latest.receivedAt)}</span>
    </div>
    <p>{L('자료를 다시 받아도 측정 시각은 그대로예요','Reloading does not change measurement times','再取得しても測定時刻は変わりません')}</p>
    {videos.map(v=>row('MV  '+v.title,L('조회수 측정','Views measured','再生回数の測定'),v.at,age204('mv',v.at,now),undefined,v.id))}
    {row('Objekt',L('집계 범위 끝','Covered through','集計終了'),activity?.through,age204('chain',activity?.through,now))}
    {valid.length?valid.map(c=>row('Apple Music  '+c.region.toUpperCase(),L('차트 발표','Published','チャート発表'),c.publishedAt,
      Date.parse(c.publishedAt)>now?'unknown':age204('chart',c.checkedAt,now),c.checkedAt)):row('Apple Music',L('차트 확인','Chart check','チャート確認'),undefined,'unknown')}
    {row(L('공식 일정','Schedule','公式日程'),L('파일 동기화','File synced','ファイル同期'),schedule.at,schedule.state)}
    <p>{L('지연 기준은 조회수 2분, Objekt 집계와 차트 확인 3분, 일정 파일 동기화 6시간이에요',
      'Delay limits are 2 min for views, 3 min for Objekt and chart checks, 6 h for schedule file sync',
      '遅延基準は再生数が2分、Objekt集計とチャート確認が3分、日程ファイルの同期が6時間です')}</p>
  </details>
}
