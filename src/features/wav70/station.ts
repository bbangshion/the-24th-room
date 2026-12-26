import {validDay} from '../../app/dates'
import {secretBase} from '../../data/secretBase'
import {isOfficialMusicVideo} from '../../data/pulseSources'
import type {Video,MemberId} from '../../data/model'
import type {WavState} from '../../app/wavState'
export const units:Record<string,RegExp>={
 'Acid Angel from Asia':/acid angel|\bAAA\b/i,
 '+(KR)ystal Eyes':/\bKRE\b|krystal eyes|ystal eyes|크리스탈 아이즈/i,
 LOVElution:/lovelution|러블루션/i,EVOLution:/evolution|에볼루션/i,
 Aria:/\baria\b|아리아/i,NXT:/\bNXT\b/i,Glow:/\bglow\b/i,
 'Visionary Vision':/visionary vision|\bVV\b|비저너리 비전/i,
 '∞!':/∞!|アンタイトル|untitled/i,MSNZ:/msnz|미소녀즈|my secret new zone/i,
 'Acid Eyes':/acid eyes|애시드 아이즈/i
}
export const formats=['All','SIGNAL','SecretBase','MV','Stage','Fancam','Official','Saved','Music & Focus','Shorts','Variety','Live events','Talk','Units','Overseas',...Object.keys(units),'Playlist']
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
  const title=v.title+' '+(v.channel||'')
  const unitTitle=v.title+' '+(v.dimension||'')
  if(Object.hasOwn(units,s.format))return units[s.format].test(unitTitle)
  switch(s.format){
   case 'Music & Focus':return !!v.broadcast||v.kind==='stage'||(v.kind==='fancam'&&v.members.length===1)||/음악중심|뮤직뱅크|인기가요|엠카운트다운|music bank|show champion|m countdown/i.test(title)
   case 'Shorts':return v.official&&(v.shortForm===true||/#shorts\b|쇼츠/i.test(title))
   case 'Variety':return v.catalogGenre==='variety'||!!v.series||/badge\s*war|배지\s*전쟁|나서지유|자체예능|13년 차 신인|strong girl/i.test(title)
   case 'Live events':return /콘서트|팬콘|팬미팅|축제|페스티벌|행사|대동제|팬사인회|concert|fancon|tour|festival|kcon|fanmeet|fansign|showcase|쇼케이스|장충/i.test(title)
   case 'Talk':return v.catalogGenre==='radio'||/interview|radio|라디오|인터뷰|예능|주간아|돌들의침묵|아이돌극장|정오의 희망곡|러브게임|온더스팟|weekly idol|idol human theater/i.test(title)
   case 'Units':return Object.values(units).some(pattern=>pattern.test(unitTitle))
   case 'Overseas':return /해외|일본|도쿄|오사카|미주|유럽|대만|홍콩|日本|東京|大阪|台北|香港|japan|tokyo|osaka|australia|sydney|london|paris|berlin|taipei|bangkok|manila|singapore|new york|nyc|toronto|atlanta|america|pas[ae]dena|hong kong|los angeles|\bUSA\b|mexico|canada|europe|jakarta/i.test(title)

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
