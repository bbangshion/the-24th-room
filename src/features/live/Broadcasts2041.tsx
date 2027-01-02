import {useEffect,useRef} from 'react'
import {href} from '../../app/routes'
import {kstTimestamp} from '../../app/dates'
import {useFeed} from '../../data/DataSyncService'
import {VideoThumbnail} from '../../components/VideoThumbnail'
import {lastMoment} from '../records/resume'
import {wording} from '../../i18n/wording.js'
import {getLocale,useLocale} from '../../i18n/locale'
import {useMinute} from '../pulse15/feed'
import type {Bulletin} from '../pulse15/metrics'
import {broadcasts2041,replay2041,type Row2041,type Trace2041} from './broadcastState2041'

const L=(ko:string,en:string,ja:string)=>getLocale()==='ko'?ko:getLocale()==='en'?en:ja
const stamp=(t:number)=>kstTimestamp(new Date(t).toISOString())
const channel='https://www.youtube.com/channel/UCJnL-TBcsYrF2SLs7tmiC8Q/streams'

function Times({row}:{row:Row2041}){
 const labels={upcoming:L('예정','Scheduled','予定'),live:L('시작','Started','開始'),ended:L('종료','Ended','終了')}
 return <>{(['upcoming','live','ended'] as const).map(key=>{
   const t=row.times[key]
   return t===undefined?null:<time key={key} dateTime={new Date(t).toISOString()}>{labels[key]}　{stamp(t)}</time>
 })}</>
}

function Replay({row,fresh}:{row:Row2041;fresh:boolean}){
 const {show}=row
 const feed=useFeed('videos')
 const state=replay2041(show,feed.value.items,fresh&&feed.status==='live')
 const linked=state==='archive'
 const moment=linked?lastMoment():null
 const sec=moment?.id===show.id?moment.sec:0
 const body=<><VideoThumbnail id={show.id} label="YouTube"/><div>
   <b>{L('방송 종료','Ended','終了')}</b>
   <strong>{wording(show.title)}</strong>
   <Times row={row}/>
   <small>{state==='unavailable'?L('다시보기 이용 불가','Replay unavailable','アーカイブ視聴不可'):
    sec?L('이어보기','Resume','続きから')+'　'+new Date(sec*1000).toISOString().slice(11,19):
    linked?L('보관 영상에서 다시보기 확인','Check replay in archive','アーカイブで再生を確認'):
    L('다시보기 공개 확인 대기','Replay availability unconfirmed','アーカイブの公開確認待ち')}</small>
 </div></>
 if(!linked)return <div className="v15Show" data-replay={state}>{body}</div>
 return <a className="v15Show" data-replay={state} href={href('media','all',{video:show.id,...(sec?{at:String(sec)}:{})})}>{body}</a>
}
export function Broadcasts({music,brief=false}:{music:Bulletin['music'];brief?:boolean}){
 const locale=useLocale()
 useMinute()
 const last=useRef<Trace2041>(new Map())
 const {rows,history,fresh}=broadcasts2041(music,Date.now(),brief,last.current)
 useEffect(()=>{last.current=history},[history])
 if(brief&&!rows.length)return null
 return <section className="v15Broadcast" aria-label={L('공식 라이브','Official broadcasts','公式ライブ')}>
  <div className="v15Top"><span className="v15Kicker">tripleS / LIVE</span>
   <a className="text-link" target="_blank" rel="noreferrer" href={channel}>{L('공식 채널','Channel','公式チャンネル')}</a>
  </div>
  {rows.map(row=>{
   const s=row.show
   if(s.state==='ended')return <Replay key={s.id} row={row} fresh={fresh}/>
   return <a key={s.id} className="v15Show" href={'https://www.youtube.com/watch?v='+s.id} target="_blank" rel="noreferrer">
    <VideoThumbnail id={s.id} label="YouTube"/>
    <div>
      <b>{s.state==='live'?L('방송 중','Live','配信中'):row.waiting?L('시작 확인 대기','Awaiting start','開始確認待ち'):L('방송 예정','Upcoming','配信予定')}
       {s.state==='live'&&s.viewers!==undefined?'　'+s.viewers.toLocaleString(locale)+L('명 시청 중',' watching','人視聴中'):''}
      </b>
      <strong>{wording(s.title)}</strong>
      <Times row={row}/>
    </div>
   </a>
  })}
  {!rows.length&&<small>{fresh?L('현재 확인된 공식 방송이 없어요','No verified broadcast right now','確認された放送はありません'):
    L('새 방송 정보를 기다리고 있어요','Waiting for broadcast updates','放送情報を待っています')}</small>}
  {music&&<small>{L('마지막 확인 ','Checked ','最終確認 ')}{stamp(music.at)}
    {!fresh&&'　'+L('갱신 지연','Delayed','更新遅延')}</small>}
 </section>
}
