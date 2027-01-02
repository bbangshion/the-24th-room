import {useEffect,useMemo,useState} from 'react'
import {useWav} from '../../app/wavState'
import {records,type ActionLog} from '../../app/record15'
import {href} from '../../app/routes'
import {memberIndex} from '../../data/catalog'
import type {MemberId,Video} from '../../data/model'
import {asset,useFeed} from '../../data/DataSyncService'
import {useKstMinute} from '../archive/activity186'
import {albumPortrait,firstLook,focusPoint} from '../members/portraitSet205'
import {nameFor,recordText} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {index212,interest212,pickUnseen212,sixMonths212,visits212} from './journalStats212'
import {clearPlays212,optKey212,parsePlays212,playKey212,playsOn212,setPlays212} from './journalPlay212'
import './journal212.css'

function playState(){
 try{return {plays:parsePlays212(localStorage.getItem(playKey212)),on:playsOn212(),error:false}}
 catch{return {plays:[],on:playsOn212(),error:true}}
}
function Shot212({id}:{id:MemberId}){
 const m=memberIndex.get(id)
 if(!m)return null
 const index=firstLook[m.index-1]
 return <img loading="lazy" src={asset(albumPortrait(m,index))} style={{objectPosition:focusPoint(m,index)+' 30%'}} alt=""/>
}
function Film212({video}:{video?:Video}){
 return video&&!video.unavailable?<a href={href('media','all',{video:video.id})}>{recordText(video.title)}</a>:
  <span>{L('영상 정보 확인 중','Video details unavailable','動画情報を確認中')}</span>
}
export default function Journal212({ids}:{ids:MemberId[]}){
 const [state,refresh]=useState(playState)
 const [actions,fill]=useState<ActionLog[]>([])
 const [missing,report]=useState(false)
 const [error,warn]=useState(false)
 const [ask,confirm]=useState(false)
 const [month,pick]=useState('')
 const [source,change]=useState<'play'|'watched' | undefined>()
 const [limit,more]=useState(8)
 const [showAll,toggle]=useState(false)
 const [favoritesOnly,filter]=useState(false)
 useEffect(()=>{
  let alive=true
  const update=()=>refresh(playState())
  const stored=(e:StorageEvent)=>{if(!e.key||e.key===playKey212||e.key===optKey212)update()}
  const fail=()=>warn(true)
  const read=()=>{void records().then(rows=>{
   if(alive){fill(rows.filter(r=>r.action==='favorite'||r.action==='unfavorite'));report(false)}
  }).catch(()=>{if(alive)report(true)})}
  read();update()
  window.addEventListener('wav:activity',read)
  window.addEventListener('storage',stored)
  window.addEventListener('wav:plays212',update)
  window.addEventListener('wav:playError212',fail)
  return ()=>{alive=false;window.removeEventListener('wav:activity',read);window.removeEventListener('storage',stored)
   window.removeEventListener('wav:plays212',update);window.removeEventListener('wav:playError212',fail)}
 },[])
 const {watched,saved}=useWav(),feed=useFeed('videos'),videos=feed.value.items
 const stamp=useKstMinute(),today=stamp.slice(0,10),current=today.slice(0,7),period=month||current
 const index=useMemo(()=>index212(videos),[videos])
 const {events,all}=useMemo(()=>visits212(index,state.plays,watched,saved,actions,today),[index,state.plays,watched,saved,actions,today])
 const periods=useMemo(()=>[...new Set([period,current,...all.map(e=>e.day.slice(0,7)),...sixMonths212(current)])].sort().reverse(),[period,current,all])
 const kind=source??(state.plays.length||!Object.keys(watched).length?'play':'watched')
 const data=useMemo(()=>interest212(events,kind,period),[events,kind,period])
 const unseen=useMemo(()=>pickUnseen212(videos,events,ids,stamp),[videos,events,ids,stamp])
 const history=all.filter(e=>e.day.startsWith(period)&&(!favoritesOnly||e.kind==='favorite'||e.kind==='unfavorite'))
 const months=sixMonths212(period)
 const labels={favorite:L('최애 등록','Added favorite','推しに登録'),unfavorite:L('최애 해제','Removed favorite','推しを解除'),
  play:L('재생 기록','Plays','再生記録'),watched:L('시청 완료 표시','Marked watched','視聴済み'),saved:L('영상 보관','Saved video','動画を保存')}
 const first=data.first
 const repeated=data.repeat
 const shown=kind==='play'?L('재생 횟수','Plays','再生回数'):L('완료한 영상','Marked watched','視聴済み動画')
 const summary=L('저장 공간을 확인해 주세요','Check browser storage','保存領域をご確認ください')
 return <section className="journal212">
  <div className="jMast212">
   <div><span className="jTag212">MY WAV　/　{period.replace('-','　')}</span>
    <h2>{L('다시 보고 싶었던 순간들','Moments on repeat','何度も見たくなった瞬間')}</h2>
   </div>
   <div className="jToggle212">
    <select aria-label={L('감상한 달','Viewing month','記録月')} value={period} onChange={e=>{pick(e.target.value);more(8)}}>
     {periods.map(m=><option key={m} value={m}>{m}</option>)}
    </select>
    <button type="button" aria-pressed={state.on} onClick={()=>warn(!setPlays212(!state.on))}>{L('재생 기록','Log plays','再生記録')}　{state.on?'ON':'OFF'}</button>
   </div>
  </div>
  <details className="jPrivacy212"><summary>{L('이 브라우저에만 남는 재생 기록 관리','Manage playback history on this browser','このブラウザだけの再生記録を管理')}</summary>
   <p>{L('켜고 나서 여는 영상은 기본 플레이어에서 화면이 보이는 동안 재생이 10초 이상 진행되면 한 번 기록해요　미리보기는 빼고 같은 영상을 1분 안에 다시 열면 한 번만 세요','After opting in, newly opened videos count once after 10 seconds of visible playback in the main player　Previews and repeats within one minute are excluded','オンにした後に開いた動画をメインプレーヤーで10秒以上再生すると1回記録します　プレビューと1分以内の重複は除きます')}</p>
   <p>{L('최근 4,096회의 영상 ID와 시간만 남겨요　기록을 꺼도 이전 기록은 남아요　삭제해도 시청 완료 표시와 최애 기록은 그대로예요','Only the last 4,096 video IDs and times are kept　Switching off keeps old plays　Clearing leaves watched marks and favorites intact','直近4,096回の動画IDと日時のみ保存　オフにしても履歴は残り、削除しても視聴済みと推し登録は変わりません')}</p>
   {ask?<div className="jToggle212">
    <button type="button" onClick={()=>{warn(!clearPlays212());confirm(false);change(undefined);pick('')}}>{L('재생 기록 전부 삭제','Confirm clear plays','再生記録をすべて削除')}</button>
    <button type="button" onClick={()=>confirm(false)}>{L('취소','Cancel','キャンセル')}</button>
   </div>:<button type="button" disabled={!state.plays.length&&!state.error} onClick={()=>confirm(true)}>{L('재생 기록 삭제','Clear plays','再生記録を削除')}</button>}
  </details>
  {(error||state.error)&&<p role="alert">{summary}</p>}
  <div className="jNav212">
   {(['play','watched'] as const).map(k=><button type="button" key={k} aria-pressed={kind===k} onClick={()=>change(k)}>{labels[k]}</button>)}
  </div>
  <div className="jPages212">
   <section className="jPaper212">
    <div className="jTag212">{kind==='play'?'PLAYBACK':'WATCHED'}　/　{period}</div>
    <h3>{L('이달에 자주 본 멤버','Members this month','今月よく見たメンバー')}</h3>
    <div className="jNumbers212">
     <span>{shown}<b>{data.total}</b></span>
     {kind==='play'&&<span>{L('두 번 이상 본 영상','Revisited videos','見返した動画')}<b>{repeated.length}</b></span>}
     <span>{L('출연 멤버','Members','出演メンバー')}<b>{data.ranked.length}</b></span>
    </div>
    {data.ranked.slice(0,showAll?24:4).map(([id,n])=><a className="jRank212" href={href('members',id)} key={id}>
     <Shot212 id={id}/><span>{nameFor(id)}</span><span className="jMeter212"><i style={{width:100*n/data.credits+'%'}}/></span>
     <b>{n}</b><small>{(100*n/data.credits).toFixed(1)}%</small>
    </a>)}
    {data.ranked.length>4&&<button type="button" aria-expanded={showAll} onClick={()=>toggle(!showAll)}>{showAll?L('접기','Show less','閉じる'):L('멤버 전체 보기','All members','全員を見る')}</button>}
    {!data.ranked.length&&<div className="jStart212">
     <img src={asset('media/entrance-group-640.jpg')} alt="tripleS"/>
     <div><p>{data.total?L('개별 출연이 확인된 영상이 없어요','No individually credited videos this month','個人出演の確認された動画がありません'):
     kind==='play'&&!state.on?L('재생 기록을 켜면 다음에 본 영상부터 이곳에 쌓여요','Enable logging to see your next plays here','再生記録をオンにすると次の動画から記録できます'):
      L('이달에 남긴 기록이 아직 없어요','No records yet this month','この月の記録はまだありません')}</p>
     <a href={href('media','all')}>{L('영상 보러 가기','Browse videos','動画を見る')}</a>
     </div></div>}
    <small>{L('각 영상을 본 횟수만큼 출연 멤버마다 한 번씩 합산한 비율이에요　24인 단체 영상과 제목 태그는 제외해요','Share of member appearances per view　All-member clips and title-only tags are excluded','延べ出演回数に占める割合です　24人全員の動画とタイトルだけのタグは除きます')}</small>
   </section>
   <section className="jSeasons212"><div className="jTag212">MY FOUR　/　06 MONTHS</div>
    <h3>{L('네 명과 보낸 여섯 달','Six months with my four','推しの4人と過ごした半年')}</h3>
    <div className="jMonth212"><small>{shown}</small>{months.map(m=><button type="button" key={m} aria-pressed={period===m} disabled={m<'2022-01'} title={m} aria-label={m} onClick={()=>{pick(m);more(8)}}>{m.slice(5)}</button>)}</div>
    {ids.map(id=><div className="jMonth212" key={id}>
     <a href={href('members',id)}><Shot212 id={id}/><span>{nameFor(id)}</span></a>
     {months.map(m=><span key={m} data-has={!!data.monthly.get(m)?.get(id)}>{data.monthly.get(m)?.get(id)??'–'}</span>)}
    </div>)}
    <small>{months[0]}　/　{period}　KST</small>
   </section>
  </div>
  <div className="jPairs212">
   <section>
    <h3>{kind==='play'?L('다시 꺼내 본 영상','On repeat','見返した動画'):L('시청 완료한 영상','Marked watched','視聴済み動画')}</h3>
    {kind==='play'?repeated.slice(0,6).map(({row,count})=><div className="jLine212" key={row.id}><Film212 video={row.video}/><b>× {count}</b></div>):
     historyFrom(events,period).map(row=><div className="jLine212" key={row.id}><Film212 video={row.video}/><time>{row.day}</time></div>)}
    {!(kind==='play'?repeated.length:data.total)&&<p>{L('이달에 해당하는 영상이 아직 없어요','Nothing here for this month yet','該当する動画はまだありません')}</p>}
   </section>
   <section><h3>{period.slice(0,4)}　{kind==='play'?L('처음 기록한 영상','First logged plays','初めて記録した動画'):L('첫 완료 표시','First marked watched','初めて視聴済みにした動画')}</h3>
    {first.slice(0,6).map(row=><div className="jLine212" key={row.id}><Film212 video={row.video}/><time>{row.day}</time></div>)}
    {!first.length&&<p>{L('이 해에 처음 기록된 영상은 아직 없어요','No first entries for this year','この年に初めて記録された動画はありません')}</p>}
   </section>
  </div>
  <section className="jQueue212">
   <div className="jTag212">MY FOUR　/　NEXT</div>
   <h3>{L('아직 감상 기록에 없는 네 사람의 영상','Missing from your history','まだ記録にない4人の動画')}</h3>
   <div>{unseen.map(({id,video})=><a key={id} href={href('media','all',{video:video.id})}>
    <Shot212 id={id}/><div><small>{id}　{nameFor(id)}</small><strong>{recordText(video.title)}</strong><time>{video.date}</time></div>
   </a>)}</div>
   {!unseen.length&&<p>{L('추천할 공식 영상이 아직 없어요','No matching official videos yet','おすすめの公式動画はまだありません')}</p>}
  </section>
  <section className="jHistory212">
   <div className="jMast212"><h3>{L('내가 남긴 기록','My timeline','私の記録')}</h3>
    <button type="button" aria-pressed={favoritesOnly} onClick={()=>{filter(!favoritesOnly);more(8)}}>{L('최애 변경만','Favorite changes only','推しの変更のみ')}</button></div>
   {missing&&<p role="status">{L('최애 변경 이력을 열 수 없어요','Favorite history unavailable','推しの変更履歴を開けません')}</p>}
   {history.slice(0,limit).map((row,i)=><div className="jEvent212" key={i}>
    <time>{row.day}</time><small>{labels[row.kind]}</small>
    {row.kind==='favorite'||row.kind==='unfavorite'?<a href={href('members',row.id)}>{nameFor(row.id as MemberId)}</a>:<Film212 video={row.video}/>}
   </div>)}
   {!history.length&&<p>{L('이달에 남긴 기록이 아직 없어요','No records yet this month','この月の記録はまだありません')}</p>}
   {history.length>limit&&<button type="button" onClick={()=>more(limit+16)}>{L('기록 더 보기','Show more','さらに見る')}</button>}
  </section>
 </section>
}
function historyFrom(rows:ReturnType<typeof visits212>['events'],period:string){
 return rows.filter(r=>r.kind==='watched'&&r.day.startsWith(period)).reverse().slice(0,6)
}
