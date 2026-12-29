import { wording } from '../../i18n/wording.js'
import {useEffect,useMemo,useState} from 'react'
import {L,link} from './common'
import {recordText} from '../../i18n/records'
import type {Video} from '../../data/model'
import {readBlocks} from './blocks'
function clock(t:number){
 return new Date(t+32400000).toISOString().slice(11,19)
}
const lengthMs=180000
export function Air({videos}:{videos:Video[]}){
 const [now,tick]=useState(Date.now),[play,start]=useState(false)
 const [station,tune]=useState('SIGNAL')
 const stations=useMemo(()=>{
  const pools:Record<string,Video[]>={}
  for(const x of videos){
   if(x.unavailable||!/^[-\w]{11}$/.test(x.id))continue
   const key=x.series?'MEMBER + UNIT':x.broadcast?.cut==='stage'?'STAGE':x.official&&x.kind==='signal'&&x.signalKind!=='LIVE'?'SIGNAL':''
   if(key)(pools[key]??=[]).push(x)
  }
  for(const pool of Object.values(pools))pool.sort((a,b)=>a.id<b.id?-1:1)
  return pools
 },[videos])
 const active=stations[station]?station:Object.keys(stations)[0]
 const list=stations[active]??[]
 useEffect(()=>{
  const wake=()=>{if(!document.hidden)tick(Date.now())}
  const timer=setInterval(wake,1000)
  document.addEventListener('visibilitychange',wake)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',wake)}
 },[])
 if(!list.length)return null
 const slot=Math.floor(now/lengthMs),current=list[slot%list.length]
 return <article className="osPanel wavAir"><div className="osBetween"><select aria-label={L('채널','Channel','チャンネル')} value={active} onChange={e=>tune(e.target.value)}>{Object.keys(stations).map(x=><option key={x}>{x}</option>)}</select><span className="osTiny">　24 7　　{clock(now)} KST</span>
 <button className="osBtn" aria-pressed={play} onClick={()=>start(!play)}>{play?L('방송 닫기','Close','閉じる'):L('채널 켜기','Tune in','視聴する')}</button></div>
 {play&&<Frame key={slot+current.id} video={current} offset={Math.floor(now%lengthMs/1000)}/>}
 <h2>{recordText(current.title)}</h2>
 <progress aria-label={active} style={{width:'100%',accentColor:'var(--accent)'}} max={lengthMs} value={now%lengthMs}/>
 <p>{L('영상 앞부분을 3분씩 편성해요 짧은 영상은 다음 순서까지 멈출 수 있어요','Three-minute opening slots Short videos may end before the next slot','冒頭を3分枠で放送。短い動画は次の枠まで停止することがあります')}</p>
 <details><summary>{L('편성표 전체 영상 보기','Guide Full videos','番組表 全編')}</summary>
 {Array.from({length:10},(_,i)=>{const x=list[(slot+i)%list.length];return <a className="osLine" key={slot+i} href={'https://www.youtube.com/watch?v='+x.id} target="_blank" rel="noreferrer"><b>{clock((slot+i)*lengthMs).slice(0,5)}</b><span>{recordText(x.title)}</span></a>})}</details>
 </article>
}
function Frame({video,offset}:{video:Video;offset:number}){
 const [at]=useState(offset)
 return <iframe title={wording(video.title)} style={{width:'100%',aspectRatio:'16/9'}} src={'https://www.youtube-nocookie.com/embed/'+video.id+'?autoplay=1&playsinline=1&mute=1&start='+at} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
}
export function Tape(){
 const [seconds,rate]=useState(5)
 const [on,toggle]=useState(false),[data,set]=useState<Awaited<ReturnType<typeof readBlocks>>>(),[fail,error]=useState(false)
 useEffect(()=>{
  if(!on)return
  let stop=false,task:AbortController|undefined
  async function refresh(){
   if(stop||task||document.hidden)return
   const c=task=new AbortController()
   const tm=setTimeout(()=>c.abort(),8000)
   try{const v=await readBlocks(c.signal);if(!stop){set(v);error(false)}}
   catch{if(!stop)error(true)}
   finally{clearTimeout(tm);task=undefined}
  }
  const id=setInterval(refresh,seconds*1000)
  document.addEventListener('visibilitychange',refresh)
  void refresh()
  return ()=>{stop=true;clearInterval(id);task?.abort();document.removeEventListener('visibilitychange',refresh)}
 },[on,seconds])
 return <article className="osPanel tape"><div className="osBetween"><span className="osTiny">BASE　 /　 {seconds} s　 　PUBLICNODE</span>
 <button className="osBtn" aria-pressed={on} onClick={()=>{toggle(!on);set(undefined);error(false)}}>{on?L('중지','Stop','停止'):L(seconds+'초 관측 시작','Start '+seconds+'s feed',seconds+'秒観測開始')}</button></div>
 <select aria-label={L('관측 간격','Refresh rate','更新間隔')} value={seconds} onChange={e=>rate(Number(e.target.value))}>{[2,5,15].map(n=><option value={n} key={n}>{n} s</option>)}</select>
 <small>{L('전체 계약 최근 15블록의 잠정 수치 켜면 공개 RPC에 직접 연결해요 아래 멤버 필터는 분 단위 자료에 적용돼요','All contract events, last 15 blocks, provisional Connects to public RPC Filters apply below','全体の直近15ブロックの暫定値。公開RPCに接続。フィルターは下の集計に適用')}</small>
 {on&&(!data||fail)&&<p role="status">{fail?L('연결 지연 아래 기록을 확인하세요','Feed delayed See archive below','接続遅延 下の記録を確認してください'):'…'}</p>}
 {data&&<><h2>#{data.height} {clock(data.time)} KST</h2>
 <div className="osActions">{[L('민팅','Mints','発行'),L('전송','Transfers','転送'),L('스핀','Spins','スピン')].map((label,i)=><b key={i}>{label} {data.totals[i]}</b>)}</div>
 <div style={{display:'flex',gap:4,height:60,alignItems:'end'}}>{data.bars.map((n,i)=><div key={i} title={'#'+(data.height-14+i)+' '+n} style={{flex:1,height:Math.max(2,60*n/Math.max(...data.bars,1)),background:'var(--accent)',opacity:n?1:.25}}/>)}</div></>}
 </article>
}
