import {useMemo} from 'react'
import {memberIndex} from '../../data/catalog'
import type {MemberId} from '../../data/model'
import {useWav} from '../../app/wavState'
import {useLocal} from '../os/common'

export const defaults212:MemberId[]=['S23','S20','S12','S10']
export const isSet212=(ids:unknown):ids is MemberId[]=>Array.isArray(ids)&&ids.length===4&&new Set(ids).size===4&&ids.every(id=>memberIndex.has(id))
function previousFour():MemberId[]{
 try{
  for(const suffix of ['.fourpicks.ig20270101','.fourpicks','']){
   const list=JSON.parse(localStorage.getItem('the24th.myfour.prototype.v1'+suffix)||'null')?.cast
   if(isSet212(list))return defaults212.every(id=>list.includes(id))?defaults212:list
  }
 }catch{/* unavailable or malformed optional profile */}
 return []
}
export function usePicks212(){
 const {favorites}=useWav()
 const [custom,save,failed]=useLocal<MemberId[]|null>('brief212.four',null)
 const base=useMemo(()=>{
  const list=favorites.length?favorites:previousFour()
  return [...new Set([...list,...defaults212])].slice(0,4)
 },[favorites])
 const ids=isSet212(custom)?custom:base
 return {ids,failed,custom:isSet212(custom),base,save:(next:MemberId[]|null)=>{if(next===null||isSet212(next))save(next)}}
}
