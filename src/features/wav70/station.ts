import {validDay} from '../../app/dates'
import {secretBase} from '../../data/secretBase'
import {isOfficialMusicVideo} from '../../data/pulseSources'
import type {Video,MemberId} from '../../data/model'
import type {WavState} from '../../app/wavState'
export const formats=['All','SIGNAL','SecretBase','MV','Stage','Fancam','Official','Saved']
export type Station={ids:MemberId[],every:boolean,format:string,from:string,to:string,reverse:boolean,unseen:boolean}
export function parseStation(q:URLSearchParams,today:string):Station{
 const ids=[...new Set((q.get('cast')||'').split(',').filter(x=>/^S(0[1-9]|1\d|2[0-4])$/.test(x)))] as MemberId[]
 const date=(k:string)=>{const d=q.get(k);return validDay(d)&&d<=today?d:''}
 const format=q.get('format')||''
 return {ids,every:q.get('every')==='1',format:formats.includes(format)?format:'All',from:date('from'),to:date('to'),reverse:q.get('old')==='1',unseen:q.get('unseen')==='1'}
}
export function params(s:Station){
 return {custom:'1',cast:s.ids.join(','),every:s.every?'1':'0',format:s.format,from:s.from,to:s.to,old:s.reverse?'1':'0',unseen:s.unseen?'1':'0'}
}
export function queue(videos:Video[],s:Station,w:WavState){
 return videos.filter(v=>{
  if(v.unavailable||!/^[-\w]{11}$/.test(v.id))return false
  if((s.from||s.to)&&(!validDay(v.date)||s.from&&v.date<s.from||s.to&&v.date>s.to))return false
  if(s.ids.length&&!(s.every?s.ids.every(id=>v.members.includes(id)):s.ids.some(id=>v.members.includes(id))))return false
  const marked=(map:Record<string,string>)=>[v.id,...v.alternateIds||[]].some(id=>map[id])
  if(s.unseen&&marked(w.watched))return false
  switch(s.format){
   case 'Saved':return marked(w.saved)
   case 'SIGNAL':return v.kind==='signal'
   case 'SecretBase':return secretBase(v)
   case 'MV':return v.official&&isOfficialMusicVideo(v.title)
   case 'Stage':return v.kind==='stage'||v.broadcast?.cut==='stage'
   case 'Fancam':return v.kind==='fancam'
   case 'Official':return v.official
   default:return true
  }
 }).sort((a,b)=>((b.date||'').localeCompare(a.date||'')||a.id.localeCompare(b.id))*(s.reverse?-1:1))
}
