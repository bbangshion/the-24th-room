import { currentPortrait } from '../../data/currentPortrait'
import {useEffect,useState} from 'react'
import {getLocale} from '../../i18n/locale'
import {memberName} from '../../i18n/records'
import {members} from '../../data/catalog'
import type {MemberId} from '../../data/model'
import {href} from '../../app/routes'
import {asset} from '../../data/DataSyncService'
export const L=(ko:string,en:string,ja:string)=>getLocale()==='ko'?ko:getLocale()==='en'?en:ja
export const link=(part:string,query?:Record<string,string>)=>href('home','os',query,part)
export const portrait=(id:string)=>asset(currentPortrait(id).image)
export const num=(n:number)=>n.toLocaleString(getLocale())
export function read<T>(key:string,fallback:T):T{
  try{return JSON.parse(localStorage.getItem('wav.os.9.'+key)??'null')??fallback}catch{return fallback}
}
export function write(key:string,data:unknown){
  try{localStorage.setItem('wav.os.9.'+key,JSON.stringify(data));return true}catch{return false}
}
export function useLocal<T>(key:string,initial:T){
  const [value,set]=useState<T>(()=>read(key,initial))
  const [failed,warn]=useState(false)
  useEffect(()=>{
    const sync=(e:StorageEvent)=>{if(e.key==='wav.os.9.'+key)set(read(key,initial))}
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[key])
  return [value,(next:T)=>{set(next);warn(!write(key,next))},failed] as const
}
export const MemberSelect=({id,onChange,all=false,exclude}:{id:string;onChange:(s:MemberId)=>void;all?:boolean;exclude?:string})=>
  <select aria-label={L('멤버','Member','メンバー')} value={id} onChange={e=>onChange(e.target.value as MemberId)}>
    {all&&<option value="">{L('전체 멤버','All members','全メンバー')}</option>}
    {members.filter(m=>m.id!==exclude).map(m=><option key={m.id} value={m.id}>{m.id} · {memberName(m)}</option>)}
  </select>
export function CopyLink({url}:{url:string}){
  const [result,set]=useState('')
  return <><button className="osBtn" onClick={async()=>{try{await navigator.clipboard.writeText(url);set('ok')}catch{set('manual')}}}>
    {result==='ok'?L('복사 완료','Copied','コピー済み'):L('링크 복사','Copy link','リンクをコピー')}</button>
    {result==='manual'&&<input aria-label="URL" readOnly onFocus={e=>e.target.select()} value={url}/>}</>
}
export function useJson<T>(path:string,initial:T){
  const [value,set]=useState(initial)
  useEffect(()=>{const c=new AbortController()
    fetch(asset(path),{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{if(!c.signal.aborted)set(x)}).catch(()=>{})
    return ()=>c.abort()
  },[path])
  return value
}
export const empty=()=>L('일치하는 기록이 없어요','No matching records','該当する記録はありません')
export const storageWarning=()=>L('기기에 저장할 수 없어 이번 화면에서만 유지돼요','Local storage unavailable. Changes are temporary.','端末に保存できないため、一時的な変更です')
export const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')

