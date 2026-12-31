import {useEffect,useMemo,useState} from 'react'
import {L} from '../os/common'
import {useFeed} from '../../data/DataSyncService'
import {records,type ActionLog} from '../../app/record15'
import {kstDay} from '../../app/dates'
import {nameFor,recordText} from '../../i18n/records'
import type {MemberId} from '../../data/model'
import {combine,useVolume} from './personalLog'
import {useEnabled,readTime,sumTime,toggleTime,meterKey} from './meter18'
import {shots} from './looks'
import {useRoll} from '../records/roll'
import './year18.css'

export function duration18(ms:number){
 const s=Math.trunc(ms/1000)
 return [Math.trunc(s/3600),Math.trunc(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function Durations({period}:{period:string}){
 const active=useEnabled()
 const [error,warn]=useState(false)
 const [tick,update]=useState(0)
 useEffect(()=>{
  const refresh=()=>{window.dispatchEvent(new Event('wav:flush'));update(x=>x+1)}
  refresh()
  window.addEventListener('pageshow',refresh)
  const stored=(e:StorageEvent)=>{if(e.key===meterKey||e.key===null)update(x=>x+1)}
  window.addEventListener('storage',stored)
  const timer=active?setInterval(refresh,30000):0
  return ()=>{clearInterval(timer);window.removeEventListener('pageshow',refresh);window.removeEventListener('storage',stored)}
 },[active])
 const times=useMemo(()=>sumTime(readTime(),period),[period,tick])
 return <section className="elapsed18">
  <div>
  {([['song',L('음악 감상','Audio','音楽')],['video',L('영상 감상','Video','動画')],['haus','HAUS']] as const).map(([k,v])=><div key={k}><small>{v}</small><strong>{times?duration18(times[k]):L('기록 없음','No data','記録なし')}</strong></div>)}
  </div>
  <div><button aria-pressed={active} onClick={()=>warn(!toggleTime(!active))}>{L('시간 기록','Track time','時間を記録')}　{active?'ON':'OFF'}</button>
  <small>{L('기록을 켠 뒤 화면을 열어 둔 시간만 세어요','Counts visible playback after opt-in','設定後に画面を開いていた時間のみ記録します')}</small><small>{L('같은 무대를 네 화면으로 봐도 한 번으로 쳐요','Playing four angles together counts once','4画面でも1回として記録します')}</small></div>
  {error&&<p role="alert">{L('저장 공간을 확인해 주세요','Check device storage','空き容量を確認してください')}</p>}
 </section>
}
const cats=['photo','video','MV','SIGNAL'] as const
export function Report18({period}:{period:string}){
 const log=useVolume()
 const {photos}=useFeed('archive').value
 const videos=useFeed('videos').value.items
 const [filter,set]=useState<typeof cats[number]>('photo')
 const [history,fill]=useState<ActionLog[]>([])
 const [cap,more]=useState(10)
 const counts=useMemo(()=>combine(log,period),[log,period])
 const {local}=useRoll()
 const pool=useMemo(()=>new Map([...shots,...local,...photos].map(p=>[p.id,p])),[photos,local])
 const movies=useMemo(()=>new Map(videos.map(v=>[v.id,v])),[videos])
 const labels={photo:L('사진','Photo','写真'),video:L('영상','Video','動画'),MV:'MV',SIGNAL:'SIGNAL'}
 const rows=Object.entries(filter==='photo'?counts.photos:counts.videos)
  .filter(([k])=>filter==='MV'?movies.get(k)?.catalogGenre==='mv':filter==='SIGNAL'?movies.get(k)?.kind==='signal':true)
  .sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,100)
 useEffect(()=>{
  let live=true
  const read=()=>void records().then(items=>{
   if(live)fill(items.filter(e=>e.member&&/^S(0[1-9]|1\d|2[0-4])$/.test(e.member)&&['favorite','unfavorite'].includes(e.action)).reverse())
  }).catch(()=>{})
  read();window.addEventListener('wav:activity',read)
  return ()=>{live=false;window.removeEventListener('wav:activity',read)}
 },[])
 const fav=history.filter(e=>kstDay(new Date(e.occurred_at)).startsWith(period))
 return <section className="report18">
  <div className="row18"><strong>{period}　/　MY WAV REPORT</strong><a href="#/home/haus/mine?panel=year18">MY 2026</a></div>
  <Durations period={period}/>
  <details><summary>{L('자주 본 기록','Most opened','よく開いた記録')}　/　TOP 100</summary>
  <div className="row18">{cats.map(k=><button key={k} aria-pressed={k===filter} onClick={()=>{set(k);more(10)}}>{labels[k]}</button>)}</div>
  {rows.slice(0,cap).map(([key,n],i)=>{
    const media=filter==='photo'?pool.get(key):movies.get(key)
    const url=filter==='photo'?'#/archive/search?type=photo&record='+encodeURIComponent(key):'#/media/all?video='+encodeURIComponent(key)
    return <div key={key} className="rank18"><span>{String(i+1).padStart(2,'0')}</span>
     {media&&!media.unavailable?<a href={url}>{recordText(media.title)}</a>:<span>{L('원본 확인 중','Source pending','確認中')}</span>}<b>× {n}</b></div>
  })}
  {!rows.length&&<small>{L('이 기간에 다시 본 기록은 아직 없어요','No recorded views this period','この期間には記録がありません')}</small>}
  {rows.length>cap&&<button onClick={()=>more(cap+20)}>{L('더 보기','More','もっと見る')}</button>}
  </details>
  <details><summary>{L('내가 고른 최애','Favorite history','推しの履歴')}　/　{fav.length}</summary>
  {fav.map(e=><p key={e.event_id}>{kstDay(new Date(e.occurred_at))}　{e.action==='favorite'?'＋':'－'}　{nameFor(e.member as MemberId)}</p>)}
  {!fav.length&&<small>{L('이 기기에 날짜가 남아 있는 기록만 보여요','Only dated changes on this device','この端末での日付のある変更のみ')}</small>}
  </details>
 </section>
}
