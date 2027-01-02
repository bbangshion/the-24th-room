import {kstTimestamp} from '../../app/dates'
import {L,num} from '../os/common'
import {verdict220,type Monitor220,type Release220,type Proof220} from './receipts220'
import './status220.css'
type Props={now:number;release?:Release220;monitor?:Monitor220;proof?:Proof220;offline:boolean;conflict:boolean;verified:boolean}
const date=(v?:string|null)=>kstTimestamp(v??undefined)?.replaceAll('.','-')??'—'
const ratio=(a:number,b:number)=>num(a)+' / '+num(b)
export default function Status220({now,release,monitor:m,proof:p,offline,conflict,verified}:Props){
 const last=m?.last
 const status=verdict220(m,now)
 const labels={
  empty:L('첫 기록 대기','Awaiting first check','初回確認待ち'),
  pending:L('관측 중','Monitoring','観測中'),
  late:L('점검 지연','Checks overdue','確認遅延'),
  issue:L('재확인 필요','Check failed','再確認が必要'),
  met:L('목표 충족','Target met','目標達成'),
  below:L('목표 미달','Below target','目標未達')
 }
 const sources:Record<string,string>={mv:L('뮤비 조회수','MV views','MV再生数'),gravity:'Gravity',chart:'Apple Music',objekt:'Objekt',schedule:L('공식 일정','Schedule','公式日程'),youtube:'YouTube',ig:'Instagram',blog:L('블로그','Blog','ブログ'),one:'1theK',x:'X',room:'COSMO Room'}
 const notice=conflict?L('다른 버전의 자료가 섞여 있어요　잠시 후 다시 확인해 주세요','Mixed versions detected　Try again shortly','異なるバージョンの記録です　しばらくしてから再確認してください'):
   offline?L('저장본','Saved','保存分'):!verified?L('자료 대조 전','Files unverified','照合前'):L('점검표 일치','Reports matched','点検表一致')
 const sourceRows=Object.entries(m?.sources??{}).filter(([key])=>Object.hasOwn(sources,key))
 const markers=sourceRows.filter(([,r])=>r.markers)
 return <section className="status220" aria-label={L('배포와 원본 검수','Release and evidence','公開と原本照合')} data-receipt={conflict?'conflict':offline?'offline':verified?'verified':'missing'}>
  <div className="statusTitle220"><small>MY WAV　 /　 22.0</small><span>{notice}</span></div>
  <div className="statusGrid220">
   <div><span>{L('14일 공개 화면 점검','Public checks over 14 days','14日間の公開確認')}</span>
    <strong>{m?.expected?ratio(m.passed,m.expected):'—'}</strong>
    <b>{offline||conflict||!verified?'—':labels[status]}</b></div>
   <div><span>{L('뮤비 판본 대조','MV edition files','MV版の照合')}</span>
    <strong>{p?ratio(p.editions,p.editions):'—'}</strong>
    <b>{L('가창자 검수는 별도','Vocal credits reviewed separately','歌唱者は別途確認')}</b></div>
   <div><span>{L('원본 확인을 마친 표본','Samples checked against originals','原本を確認した標本')}</span>
    <strong>{p?ratio(p.sample.confirmed,p.sample.size):'—'}</strong>
    <b>{p?L('기존 기록 일치 ','Local matches ','既存記録と一致 ')+num(p.sample.matched):L('기록 대기','Awaiting data','記録待ち')}</b></div>
  </div>
  <div className="statusDates220">
   <p>{L('현재 빌드','Current build','現在のビルド')}　{date(release?.builtAt)}　{release?.release}</p>
   <p>{L('마지막 공개 점검','Last public check','直近の公開確認')}　{date(last?.at)}　{last?.release}
    {last&&<b>　{last.ok?L('통과','Passed','成功'):L('실패','Failed','失敗')}</b>}</p>
  </div>
  {last&&(!release||last.release!==release.release)&&<p>{L('점검한 버전이 달라 현재 화면은 다음 점검에서 확인해요','The last check covered a different release','現在のバージョンは次回確認します')}</p>}
  <details><summary>{L('14일 점검 내역과 검수 대기 목록','Check history and pending reviews','14日間の履歴と確認待ち')}</summary>
   <p>{L('15분 간격으로 1,344회 중 1,338회 이상 정상 응답이 목표예요　비어 있는 회차도 실패에 포함해요','Target of 1,338 passes in 1,344 slots at 15 minute intervals　Missing slots count as failures','15分ごとに1,344回中1,338回以上の成功が目標です　欠測は失敗として数えます')}</p>
   {m&&m.expected>0&&<p>{date(m.startedAt)}　/　{date(m.asOf)}　{L('누락 ','Missing ','欠測 ')+num(m.missing)}</p>}
   {sourceRows.length>0&&<div className="statusRows220">{sourceRows.map(([k,r])=><div key={k}><span>{sources[k]}</span><b>{r.expected?ratio(r.fresh,r.expected):'—'}</b></div>)}</div>}
   {sourceRows.length>0&&<p>{L('출처별 최신 기준 충족 횟수와 대상 횟수예요　Gravity는 투표 중에만 집계해요','Fresh readings out of eligible checks　Gravity is counted during voting only','鮮度基準を満たした回数と対象回数です　Gravityは投票期間のみ集計します')}</p>}
   {markers.length>0&&<>
    <p>{L('발행 시각을 확인한 최신 글 중 제시간에 반영된 수예요　출처별 20건이 모일 때까지 판정을 보류해요','On-time publication for observed latest posts with exact timestamps　At least 20 per source are needed','公開時刻のある最新投稿のうち時間内に反映した件数です　各出典20件未満は判定を保留します')}</p>
    <div className="statusRows220">{markers.map(([k,r])=><div key={k}><span>{sources[k]}</span><b>{ratio(r.onTime!,r.markers!)}</b></div>)}</div>
   </>}
   {p&&<><p>{L('직접 확인이 필요한 표본 ','Manual review needed ','原本照合待ち ')}{num(p.sample.manual)}　{L('추가 검토 영상 중 미해결 ','Unresolved videos ','動画の未解決数 ')}{ratio(p.queue.pending,p.queue.size)}</p>
    <p>{L('기존 기록끼리 일치해도 원본을 확인하기 전까지는 검수 완료로 세지 않아요','Local matches alone do not count as original verification','既存の記録が一致しても原本を確認するまで照合済みには含めません')}</p></>}
  </details>
 </section>
}
