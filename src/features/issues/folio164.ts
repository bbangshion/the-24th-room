import {useEffect,useState} from 'react'
import {asset} from '../../data/DataSyncService'
import {publicUrl} from '../../data/feedValidation'
import type {MemberId} from '../../data/model'
import {L} from '../os/common'
import {pad} from './model'
import type {Copy164} from './cabinet164'
import type {LeafData} from './Personal'
type Info={w?:number;h?:number;mid?:number;thumb?:boolean;member:MemberId;key:string;title:string;kind:string;date?:string;source?:string;era?:string}
export type Plates={v:number;items:Record<string,Info>;months:Record<string,Record<string,string[]>>}
let retained:Plates|undefined
export function usePlates(){
  const [plates,set]=useState(retained)
  useEffect(()=>{
    const ctrl=new AbortController()
    const timer=setTimeout(()=>ctrl.abort(),9000)
    fetch(asset('data/monthly164.json'),{cache:'no-cache',signal:ctrl.signal}).then(async r=>{
      if(!r.ok)return
      const x=await r.json()
      if(!ctrl.signal.aborted&&x?.v===1&&x.months&&x.items){retained=x;set(x)}
    }).catch(()=>{}).finally(()=>clearTimeout(timer))
    return ()=>{clearTimeout(timer);ctrl.abort()}
  },[])
  return plates
}
function localCuts(plates:Plates|undefined,id:MemberId,period:string,tag:string){
  if(!plates)return []
  const month=Object.keys(plates.months).filter(m=>/^20\d\d-(0[1-9]|1[0-2])$/.test(m)&&m.startsWith(period)).sort().at(-1)
  const ids=month&&plates.months[month]?.[id]
  if(!Array.isArray(ids))return []
  const rows:LeafData[]=[]
  for(const uid of ids.slice(0,24)){
    const info=plates.items[uid]
    if(!info||info.member!==id||typeof uid!=='string'||!/^[\w-]{1,155}$/.test(uid)||!/^[a-f0-9]{24}$/.test(info.key))continue
    const card=info.kind==='objekt'
    const title=card?'Objekt':typeof info.era==='string'&&info.era.length<30&&info.era?info.era:tag
    const date=typeof info.date==='string'?info.date:''
    const credit=card?'COSMO':date.startsWith(month||'-')?L('이달의 사진','This month','今月の一枚'):L('보관 사진','From the archive','アーカイブ')
    rows.push({uid,masterHeight:info.h&&Number.isSafeInteger(info.h)&&info.h<=2400&&info.h>0?info.h:undefined,masterWidth:info.mid===840&&info.w&&Number.isSafeInteger(info.w)&&info.w>840&&info.w<=2260?info.w:undefined,
      thumb:info.thumb?'media/press164/'+info.key+'-t.webp':undefined,head:card?'OBJEKT':'PORTRAIT',art:'media/press164/'+info.key+'.webp',title,source:publicUrl(info.source)?info.source:undefined,date,
      caption:[tag,credit,date].filter(Boolean).join('    /    ')})
  }
  return rows
}
export function numberPages(rows:LeafData[],tag:string,title?:string){
  return rows.map((p,i)=>{
    const kind=p.head.split('/').at(-1)?.trim()||'PORTRAIT'
    return {...p,title:i===0?title||tag:p.title,head:pad(i+1)+'     /     '+(!i?'COVER':kind==='COVER'?'PORTRAIT':kind)}
  })
}
export function makeEdition(base:LeafData[],plates:Plates|undefined,id:MemberId,period:string,tag:string,saved?:Copy164){
  const extra=localCuts(plates,id,period,tag)
  const fresh=extra.filter(p=>p.date?.startsWith(period)&&p.head!=='OBJEKT')
  const primary=fresh[0]|| (period>'2026-12'?extra.find(p=>p.head!=='OBJEKT'):undefined)||base[0]
  const verified=base.filter(p=>p.art?.startsWith('portraits/dec26/')||p.art?.startsWith('media/wav-editions/'))
  const portraits=verified.length+extra.length>=16?verified:base
  const data=[primary,...fresh,...portraits.slice(0,2),...extra,...portraits]
  const all:LeafData[]=[],arts=new Set<string>(),map=new Map<string,LeafData>()
  for(const p of data){
    if(!p?.uid||!p.art||arts.has(p.art)||map.has(p.uid))continue
    arts.add(p.art);map.set(p.uid,p);all.push(p)
  }
  const max=all.length>=16?16:8
  const initial=all.slice(0,max)
  // Resolve edited IDs from this member only. Never render a user-supplied URL from a backup.
  const savedPages=(saved?.order||[]).flatMap(uid=>map.get(uid)||[])
  const ordered=[...new Set([...savedPages,...all])].slice(0,max)
  return {initial,all,pages:numberPages(ordered,tag,saved?.title)}
}
