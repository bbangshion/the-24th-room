import {useEffect,useState} from 'react'
import {asset} from '../../data/DataSyncService'
import {L,useJson} from '../os/common'
type Row={id:string;permalink:string;day:string;caption?:string}
export function Reels(){
 const {months}=useJson<{months:{month:string}[]}>('data/instagram-history/index.json',{months:[]})
 const [month,pick]=useState(''),[rows,set]=useState<Row[]|null>(null),[failed,fail]=useState(false)
 const active=month||months[0]?.month
 useEffect(()=>{
  if(!active)return
  const c=new AbortController()
  set(null);fail(false)
  fetch(asset('data/instagram-history/'+active+'.json'),{signal:c.signal}).then(r=>r.json()).then(({items}:{items:Row[]})=>{
   const unique=new Map<string,Row>()
   for(const item of items)if(/^https:\/\/www\.instagram\.com\/reel\/[\w-]+\/?$/.test(item.permalink))unique.set(item.id,item)
   if(!c.signal.aborted)set([...unique.values()].sort((a,b)=>b.day.localeCompare(a.day)))
  }).catch(()=>{if(!c.signal.aborted)fail(true)})
  return ()=>c.abort()
 },[active])
 return <div><div className="line70"><select aria-label="Instagram Reels" value={active||''} onChange={e=>pick(e.target.value)}>{months.map(x=><option key={x.month}>{x.month}</option>)}</select>
 <a href="https://www.instagram.com/triplescosmos/reels/" target="_blank" rel="noreferrer">Instagram ↗</a></div>
 <div className="queue118">{rows?.map(x=><a className="track70" key={x.id} href={x.permalink} target="_blank" rel="noreferrer"><small>{x.day}</small>{x.caption?.split('\n')[0]||'Reel'} ↗</a>)}
 {failed||rows?.length===0?L('표시할 릴스가 없어요','No reels available','表示できません'):!rows&&'…'}</div></div>
}
