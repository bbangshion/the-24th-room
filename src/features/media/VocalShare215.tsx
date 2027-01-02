import {useMemo,useState,type CSSProperties} from 'react'
import {members} from '../../data/catalog'
import {memberName} from '../../i18n/records'
import {L,portrait} from '../os/common'
import {usePicks212} from '../brief/picks212'
import {shares215,type ShareSource,type Report215} from './share215'

const cast=[...members].sort((a,b)=>a.id.localeCompare(b.id))
const status=(source:ShareSource)=>({
 reviewed:L('검수 완료','Reviewed','確認済み'),estimate:L('곡 전체 추정','Estimated total','全曲の推定'),
 adjusted:L('내 보정 반영','My adjustments','補正を反映'),local:L('내 기록 기준','My entries','自分の記録'),
 captions:L('이름 자막 기준','Named captions','名前付き字幕'),pending:L('준비 중','Pending','準備中')
})[source]
const secs=(n:number)=>(n/1000).toFixed(1)+L('초','s','秒')
const who=(n:number)=>memberName(cast[n-1]).replaceAll('・',' ')
const title=()=>L('멤버별 가창 비율','Vocal share','メンバー別歌唱比率')
type Mode='rank'|'s'|'four'

export default function VocalShare215({report,song}:{report:Report215;song:string}){
 const {rows,duration,source,active,go}=report
 const result=useMemo(()=>shares215(rows,duration),[rows,duration])
 const [more,expand]=useState(false),[mode,sort]=useState<Mode>('rank')
 const {ids}=usePicks212()
 if(!result)return <section className="share215 pending215" aria-label={title()} data-source="pending">
   <h3>{title()}</h3>
   <p>{source==='local'?L('기록 중인 파트를 마치면 비율을 계산해요','Finish the current entry to calculate shares','記録中のパートが終わると計算します'):
     L('이 판본은 멤버별 시간을 확인한 뒤 비율을 표시해요','Shares will appear when timing for this edition is available','この版の歌唱時間を確認してから表示します')}</p>
 </section>
 const {singers,sum,group}=result
 const picks=singers.filter(x=>ids.includes(cast[x.n-1].id))
 const view=mode==='four'&&picks.length?'four':mode==='s'?'s':'rank'
 const ordered=view==='four'?picks:view==='s'?[...singers].sort((a,b)=>a.n-b.n):singers
 const visible=more?ordered:ordered.slice(0,6)
 const now=singers.filter(x=>active&(1<<x.n))
 const solo=source==='local'||source==='captions'
 return <section className="share215" aria-label={title()} data-source={source}>
  <div className="sh215-kicker"><span>{solo?'Recorded parts':'Vocal share'}</span><i/><span>{status(source)}</span></div>
  <div className="sh215-title"><h3>{song}</h3><span>{singers.length}{L('명',' singers','人')}</span></div>
  <div className="sh215-band" aria-hidden="true">{singers.map(({n,ms})=>
   <i key={n} data-lit={!!(active&(1<<n))} style={{flex:ms,backgroundColor:cast[n-1].color}} title={who(n)}/>)}</div>
  {go&&<div className="sh215-now">
   <span>{L('현재 파트','Current part','現在のパート')}</span>
   <strong key={active}>{now.length?now.map(x=><span key={x.n}>{who(x.n)} <b>{(x.units/10).toFixed(1)}%</b></span>):
     active?L('단체','Group','全員'):L('가창 구간 밖','Between parts','歌唱なし')}</strong>
  </div>}
  <div className="sh215-sort">
    <strong>{title()}</strong>
    <select value={view} onChange={e=>sort(e.target.value as Mode)} aria-label={L('비율표 정렬','Share table order','表示順')}>
     <option value="rank">{L('비율순','By share','比率順')}</option>
     <option value="s">{L('S번호순','S number','S番号順')}</option>
     {!!picks.length&&<option value="four">MY FOUR</option>}
    </select>
  </div>
  <table aria-label={song+' '+title()}>
   <thead><tr><th scope="col">{L('멤버','Member','メンバー')}</th><th scope="col">{L('가창 시간','Time','歌唱時間')}</th><th scope="col">{L('비율','Share','比率')}</th></tr></thead>
   <tbody>{visible.map(({n,ms,units})=>{
    const m=cast[n-1]
    const name=<><img width="27" height="27" alt="" src={portrait(m.id)} loading="lazy"/><span>{who(n)}</span><small>{m.id}</small></>
    return <tr key={n} data-voice-id={m.id} data-lit={!!(active&(1<<n))} style={{'--voice215':m.color} as CSSProperties}>
     <th scope="row">{go?<button onClick={()=>go(n)} aria-label={who(n)+' '+L('파트로 이동','Go to part','のパートへ')}>{name}</button>:<div>{name}</div>}</th>
     <td>{secs(ms)}</td><td data-share={units}>{(units/10).toFixed(1)}%</td>
    </tr>
   })}</tbody>
  </table>
  {ordered.length>6&&<button className="sh215-more" aria-expanded={more} onClick={()=>expand(!more)}>
    {more?L('접기','Show less','閉じる'):L(ordered.length+'명 전체 보기','Show all '+ordered.length,ordered.length+'人を表示')}
  </button>}
  <div className="sh215-sum"><span>{view==='four'?'MY FOUR':L('전체 '+singers.length+'명 합계','All '+singers.length+' singers',singers.length+'人の合計')}</span>
    <b>{secs(view==='four'?picks.reduce((s,r)=>s+r.ms,0):sum)}</b>
    <b>{view==='four'?(picks.reduce((s,r)=>s+r.units,0)/10).toFixed(1)+'%':'100%'}</b>
  </div>
  {go&&<p className="sh215-jump">{L('이름을 누르면 다음 파트로, 마지막 파트 뒤엔 첫 파트로 돌아가요','Select a singer for their next part or return to their first','名前を押すと次のパートへ、最後の後は最初に戻ります')}</p>}
  <details><summary>{L('비율 계산 기준','How shares work','集計方法')}</summary>
    <p>{L('이름이 표시된 멤버의 가창 시간을 더해 100%로 잡았어요  함께 부른 시간은 각자에게 더하고 간주와 단체 명의 구간은 뺐어요','All credited singer times make up 100%  Duets count for both singers  Breaks and unnamed group vocals are excluded','記名の歌唱時間の合計を100%とし、一緒に歌う部分は各自に加算します　間奏と全員表記は除きます')}</p>
    <p>{L('표시 비율은 합이 100%가 되도록 소수 첫째 자리에서 조정해요  MY FOUR도 전체 멤버 기준이에요','Displayed tenths add to 100%  MY FOUR keeps the same denominator','小数第一位で合計100%に調整し、MY FOURも全員を基準にします')}</p>
    {!!group&&<p>{L('단체 명의','Group only','全員表記')}　{secs(group)}</p>}
    {solo&&<p>{L('기록한 구간 안에서만 비교해요','Only recorded parts are included','記録した区間のみ集計します')}</p>}
    {(source==='estimate'||source==='adjusted')&&<p>{L('추정 시각을 사용해 실제 분량과 다를 수 있어요','Estimates can differ from the performance','推定値のため実際と異なる場合があります')}</p>}
  </details>
 </section>
}
