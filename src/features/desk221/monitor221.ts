import {useSyncExternalStore} from 'react'
import {memberIndex} from '../../data/catalog'
import {memberName} from '../../i18n/records'
import {L} from '../../i18n/inline183'
import {absorb221,emptyLive,sample221,state221} from './sessions221'

type Pick221=()=>Promise<FileSystemFileHandle[]>
const picker=()=> (window as unknown as {showOpenFilePicker?: (opts:object)=>ReturnType<Pick221>}).showOpenFilePicker
export const supportsFile=()=>typeof picker()==='function'
const initial=()=>({feed:emptyLive(),connected:false,alerts:false,problem:false})
let view=initial(),timer=0,generation=0
const listeners=new Set<()=>void>()
const subscribe=(f:()=>void)=>{listeners.add(f);return ()=>{listeners.delete(f)}}
const current=()=>view
export function useMonitor221(){return useSyncExternalStore(subscribe,current)}
function publish(v:typeof view){
 view=v
 listeners.forEach(f=>f())
}
export function disconnect221(){
 generation++
 window.clearTimeout(timer)
 document.removeEventListener('visibilitychange',wake)
 handle=undefined
 publish(initial())
}
let handle:FileSystemFileHandle|undefined
let reading=0
function wake(){if(!document.hidden)void read221()}
export async function connect221(){
 try{
  const pick=picker()
  if(!pick)return
  const [h]=await pick.call(window,{multiple:false,types:[{description:'WAV Live',accept:{'application/json':['.json']}}],excludeAcceptAllOption:true})
  if(!h)return
  if(h.name!=='wav-live.json'){publish({...view,problem:true});return}
  disconnect221()
  handle=h
  document.addEventListener('visibilitychange',wake)
  publish({...view,connected:true})
  await read221()
 }catch(e){
  if(!(e instanceof DOMException&&e.name==='AbortError'))publish({...view,problem:true})
 }
}
export async function alerts221(){
 const g=generation
 if(view.alerts){publish({...view,alerts:false});return}
 try{
  const ok=await Notification.requestPermission()==='granted'
  if(g===generation)publish({...view,alerts:ok})
 }catch{/* browser notification support is optional */}
}
async function read221(){
 const g=generation
 if(!handle||reading===g)return
 window.clearTimeout(timer)
 reading=g
 let data:unknown
 try{
  const f=await handle.getFile()
  if(f.name==='wav-live.json'&&f.size<4096)data=JSON.parse(await f.text())
 }catch{/* Permission and read errors are unknown, never offline */}
 if(g!==generation)return
 reading=0
 const next=absorb221(view.feed,sample221(data,Date.now()))
 const previous=view.feed
 publish({...view,feed:next,problem:false})
 if(view.alerts&&next.at>previous.at&&!next.failed){
  for(const row of next.rows){
   const before=previous.rows.find(r=>r.id===row.id)
   const status=state221(row,next,Date.now())
   const change=status==='live'&&(!before||before.ended)?L('방송 확인','Live now','配信を確認'):
    status==='ended'&&before&&!before.ended?L('종료 추정','Likely ended','終了の可能性'):null
   if(change)try{
    new Notification('COSMO LIVE',{body:memberName(memberIndex.get(row.id)!)+'  '+change,tag:'wav221-'+row.id})
   }catch{publish({...view,alerts:false});break}
  }
 }
 if(g===generation)timer=window.setTimeout(read221,10000)
}
export function refresh221(){void read221()}
