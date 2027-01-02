import {useEffect,useState,useMemo} from 'react'
import {asset} from '../../data/DataSyncService'
import {cueStore,type Cue} from '../os/cues'
import {href} from '../../app/routes'
import {L} from '../os/common'
import type {Video} from '../../data/model'
export const timeLabel=(sec:number)=>new Date(sec*1000).toISOString().slice(11,19)
export const timeHref=(video:string,sec:number)=>new URL(href('media','all',{video,at:String(sec)}),location.origin+location.pathname).href
export const idFor=(c:Cue)=>c.video+':'+c.sec
export function languages(){return [['all',L('모든 장면','All segments','すべての場面')],['ko','한국어'],['en','English'],['ja','日本語'],['other',L('기타 언어','Other','その他')],['und',L('언어 미지정','Unspecified','未指定')]] as const}
export const valid=(c:Cue)=>c&&/^[\w-]{11}$/.test(c.video)&&Number.isSafeInteger(c.sec)&&c.sec>=0&&c.sec<86400&&typeof c.text==='string'&&!!c.text.trim()
export function useSegments(enabled=true){
 const [pub,set]=useState<Cue[]>(),[local,keep]=useState<Cue[]>()
 const [failed,warn]=useState(false)
 useEffect(()=>{
  if(!enabled)return
  const controller=new AbortController()
  const signal=controller.signal
  const fail=()=>{if(!signal.aborted)warn(true)}
  fetch(asset('data/os/chapters.json'),{signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then((d:Cue[])=>{
   if(!signal.aborted)set(d.filter(c=>valid(c)&&c.kind==='chapter'))
  }).catch(fail)
  let ticket=0
  const reload=()=>{
   const n=++ticket
   cueStore().then(data=>{if(!signal.aborted&&n===ticket)keep(data.filter(valid))}).catch(fail)
  }
  reload()
  window.addEventListener('focus',reload)
  window.addEventListener('wav:segments',reload)
  return ()=>{controller.abort();window.removeEventListener('focus',reload);window.removeEventListener('wav:segments',reload)}
 },[enabled])
 const byVideo=useMemo(()=>{
  const m=new Map<string,Cue[]>()
  for(const c of [...pub||[],...local||[]]){
    const list=m.get(c.video)??[]
    list.push(c);m.set(c.video,list)
  }
  for(const rows of m.values())rows.sort((a,b)=>a.sec-b.sec)
  return m
 },[pub,local])
 return {pub,local,failed,byVideo,ready:!!pub&&!!local}
}
export function hasEvidence(v:Video,key:string,index:Map<string,Cue[]>){
 switch(key){
 case 'linked220':return !!v.members.length&&!!v.credit220
 case 'missing':return !v.members.length
 case 'missing-pending':return !v.members.length&&!v.descriptionState
 case 'missing-review':case 'missing-roster':case 'missing-none':
  return !v.members.length&&key==='missing-'+v.descriptionState
 case 'description':return !!v.members.length&&v.memberBasis==='description'
 case 'sources':return !!v.members.length&&['episode','explorer','official','description'].includes(v.memberBasis||'')
 case 'mentioned':return !v.members.length&&!!v.tagged?.length
 case 'title':return v.memberBasis==='title'
 case 'officialSignal':return v.kind==='signal'&&v.official
 case 'chapters':return !!index.get(v.id)?.some(c=>c.kind==='chapter')
 case 'subs':return !!index.get(v.id)?.some(c=>c.kind==='sub')
 case 'notes':return !!index.get(v.id)?.some(c=>c.kind==='note')
 default:return key.startsWith('sub-')?!!index.get(v.id)?.some(c=>c.kind==='sub'&&(c.lang||'und')===key.slice(4)):true
 }
}
