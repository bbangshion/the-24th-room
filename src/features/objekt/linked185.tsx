import {useMemo,useSyncExternalStore} from 'react'
import {useWav} from '../../app/wavState'
import {kstDay,kstTimestamp} from '../../app/dates'
import {L} from '../../i18n/inline183'
import type {Snapshot184} from './Cosmo183'
import './linked185.css'

// An explicitly selected view for this page session. Never mutate the manual collection.
let active:Snapshot184|undefined
const listeners=new Set<()=>void>()
const subscribe=(f:()=>void)=>{listeners.add(f);return ()=>{listeners.delete(f)}}
export function ready185(next:Snapshot184){
 return next.source==='index'&&!!next.bag.cards.length&&!next.bag.unmatched.length&&
   next.verified===next.view.account.total&&next.copies.size===next.verified
}
export function link185(next?:Snapshot184){
 if(next&&!ready185(next))return false
 if(active!==next){active=next;listeners.forEach(fn=>fn())}
 return true
}
export const current185=()=>active
export const useActive185=()=>useSyncExternalStore(subscribe,current185)
if(typeof window!=='undefined')window.addEventListener('storage',e=>{
 if(!e.key||e.key==='wav.device.objekt.alias.183'||e.key==='the-24th-room:platform:1'&&!e.newValue)link185()
})
export function useStock185(union=false){
 const wav=useWav(),snap=useActive185()
 return useMemo(()=>{
  if(!snap)return wav
  const owned:Record<string,string>=union?{...wav.owned}:{}
  const copies:Record<string,number>=union?{...wav.copies}:{}
  for(const {item,tokens} of snap.bag.cards){
   owned[item.id]=kstDay(new Date(snap.view.account.at))
   copies[item.id]=tokens.length
  }
  return {...wav,owned,copies}
 },[wav,snap,union])
}
export function Linked185({union=false}:{union?:boolean}){
 const snap=useActive185()
 if(!snap)return null
 return <div className="linked185"><div><strong>{union?L('직접 등록과 지갑','Manual & wallet','手動登録とウォレット'):L('연결한 지갑','Linked wallet','接続中のウォレット')}　{snap.name}</strong>
 <time>{kstTimestamp(new Date(snap.view.account.at).toISOString())}</time></div>
 <button type="button" onClick={()=>link185()}>{L('연결 해제','Disconnect','接続解除')}</button></div>
}
