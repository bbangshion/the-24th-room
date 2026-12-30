import {useEffect} from 'react'
import {useMoment} from '../records/resume'
import {LazyImage} from '../../components/ui'
import {memberNames,recordText} from '../../i18n/records'
import {toggleItem,useWav} from '../../app/wavState'
import {L,storageWarning,useLocal} from '../os/common'
import {replayLink,type Pick17} from './session'
import {useZoom} from './Zoom'
import {keepPhoto,useRoll} from '../records/roll'
export type Pin={label:string;url:string}
export default function Preview({item,at}:{item:Pick17;at:number}){
 const video=item.kind!=='photo'&&item.kind!=='objekt'?item:null
 const live=!!video&&!item.unavailable&&/^[\w-]{11}$/.test(item.id)
 const props=useMoment(item.id,live,at)
 const {frame,zoom,reset}=useZoom(item.id)
 const {ids}=useRoll(),wav=useWav()
 const [pins,save,err]=useLocal<Pin[]>('pins17',[])
 useEffect(()=>{
  const unpin=(e:Event)=>{const next=(e as CustomEvent<Pin[]>).detail;if(Array.isArray(next))save(next)}
  window.addEventListener('wav:unpin17',unpin)
  return ()=>window.removeEventListener('wav:unpin17',unpin)
 },[])
 const title=recordText(item.title)
 const url=video?'#/media/all?video='+item.id:item.kind==='objekt'?'#/objekt/catalog?edition='+encodeURIComponent(item.id):'#/archive/search?type='+item.kind+'&record='+encodeURIComponent(item.id)
 const pinned=pins.some(v=>v.url===url)
 useEffect(()=>{
  if(live||item.kind==='photo')void import('../issues/personalLog').then(m=>m.remember(live?'videos':'photos',item.id,item.members)).catch(()=>{})
 },[item.id,live])
 return <div className="preview17">
 {video?live?<iframe {...props} title={title} src={'https://www.youtube-nocookie.com/embed/'+item.id+'?autoplay=1&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin)+(at?'&start='+at:'')} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:<p>{L('재생할 수 없는 영상','Video unavailable','再生できません')}</p>:
 (item.kind==='photo'||item.kind==='objekt')&&<div ref={frame} className="lens17">
 <LazyImage src={item.high||item.original||item.image} backup={item.image} alt={title}/></div>}
 <section>{zoom>1&&<button onClick={reset}>↺ {Math.round(zoom*100)}%</button>}
 <small>{item.date}　{item.kind.toUpperCase()}</small><h2>{title}</h2><p>{memberNames(item.members)}</p>
 <button aria-pressed={pinned} onClick={()=>{save(pinned?pins.filter(v=>v.url!==url):[{label:title,url},...pins].slice(0,40));window.dispatchEvent(new Event('wav:pin17'))}}>{pinned?L('고정 해제','Unpin','固定解除'):L('데스크에 고정','Pin to desktop','デスクに固定')}</button>
 {item.kind==='photo'&&<button aria-pressed={ids.includes(item.sameAs||item.id)} onClick={()=>keepPhoto(item)}>{L('사진첩','Photos','アルバム')}</button>}
 {video&&<button aria-pressed={!!wav.saved[item.id]} onClick={()=>toggleItem('saved',item.id,video.alternateIds)}>{L('보관함','Saved','保存')}</button>}
 {err&&<p>{storageWarning()}</p>}
 <div>{item.members.length>0&&item.members.length<=6&&item.members.map(id=><a href={'#/members/'+id} key={id}>{id} ↗</a>)}</div>
 <div>{item.date&&<a href={'#/home/day?date='+item.date}>{L('이날의 기록','On this day','この日の記録')} ↗</a>}
 {video?.broadcast&&<a href={replayLink(item.id)}>STAGE REPLAY ↗</a>}
 <a href={video?'https://www.youtube.com/watch?v='+video.id:'source' in item?item.source:undefined} target="_blank" rel="noreferrer">{L('원문','Source','出典')} ↗</a></div>
 </section></div>
}
