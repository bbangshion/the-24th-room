import {useMemo} from 'react'
import {useFeed} from '../../data/DataSyncService'
import {href} from '../../app/routes'
import {L,useLocal,storageWarning} from '../os/common'
import {t} from '../../i18n/locale'
import {groupShows} from './shows'
import './records.css'

export default function SavedShows(){
 const [ids,save,failed]=useLocal<string[]>('show.pinned',[])
 if(!Array.isArray(ids)||!ids.length)return null
 return <section className="recordPage"><h3>{L('이 기기에 저장한 방송','Saved shows on this device','端末に保存した放送')} · {ids.length}</h3>
 <List ids={ids} remove={id=>save(ids.filter(x=>x!==id))}/>
 {failed&&<p role="alert">{storageWarning()}</p>}</section>
}
function List({ids,remove}:{ids:string[],remove:(id:string)=>void}){
 const {value}=useFeed('videos')
 const shows=useMemo(()=>new Map(groupShows(value.items).map(e=>[e.id,e])),[value])
 return ids.map(id=>{
  const e=shows.get(id)
  return <div className="recLine" key={id}><a href={href('media','record',{event:id})}>{e?e.date+'　'+t(e.show)+' · '+e.songs.join(' / '):id} ↗</a>
   <button onClick={()=>remove(id)}>{L('저장 해제','Unsave','保存解除')}</button></div>})
}
