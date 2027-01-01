import './seasonCopy191'
import {calendar191,special191,units191} from './tokyo191'
import {recordText,memberNames} from '../../i18n/records'
import data from '../../data/programs.json'
import shows from '../../data/airings.json'
import {fansigns} from './fansigns'
import type {Activity} from '../../data/model'
import {href} from '../../app/routes'
import {registerCopy} from '../../i18n/locale'

registerCopy({
  "tripleS Aura 케이팝업 차트쇼 27회":["tripleS Aura on K-Pop Up Chart Show, Ep. 27","tripleS Aura ケイポップアップチャートショー 第27回"],
  "2026 MBC 가요대제전 : 샤라웃":["2026 MBC Gayo Daejejeon Shout Out","2026 MBC 歌謡大祭典 シャラウト"]
})

export function programs(locale:'ko'|'en'|'ja',existing:Activity[]){
 const l=(ko:string,en:string,ja:string)=>({ko,en,ja})[locale]
 const cancelled=new Set(data.sign.filter(x=>x.cancelled).map(x=>x.source))
 const records=calendar191(existing).map(e=>{
  if(e.source!==special191&&e.source!==units191)return e
  const names=e.members.length?memberNames(e.members,locale):''
  return {...e,status:cancelled.has(e.source)?'cancelled' as const:e.status,
    title:recordText(e.title,locale),detail:[recordText(e.detail,locale),names].filter(Boolean).join(' · ')}
 })
 const fans=fansigns(locale,records),applications:Activity[]=[]
 const entries=records.filter(e=>e.id.startsWith('entry-fs-'))
 const base=records.filter(e=>!e.id.startsWith('fs-meet-')&&!e.id.startsWith('entry-fs-'))
 const windows:Record<string,string[][]>={...data.windows}
 for(const s of data.sign){
  if(s.windows)windows[s.source]=s.windows
  const prev=fans.find(x=>x.source===s.source)
  if(prev){if(s.cancelled)for(const row of fans)if(row.source===s.source)row.status='cancelled';continue}
  fans.push({id:'fs-'+s.kind+'-'+s.key,title:s.host+' '+(s.kind==='both'?l('대면 영상통화','Meet & call','対面・通話'):s.kind==='call'?l('영상통화','Video call','ビデオ通話'):l('대면 팬싸','Fansign','サイン会')),date:s.date,time:s.time,type:'event',status:s.cancelled?'cancelled':'announced',source:s.source,members:[]})
 }
 const seen=new Set<string>()
 for(const f of fans){
  const periods=windows[f.source]
  if(!periods||f.status==='cancelled')continue
  const label=l('응모','Entry','応募')
  if(f.source!==special191&&f.source!==units191)f.detail=[f.detail,...periods.map(([a,b],i)=>label+' '+(i+1)+' '+a+' – '+b+' KST')].filter(Boolean).join(' / ')
  if(seen.has(f.source))continue
  seen.add(f.source)
  periods.forEach((pair,i)=>pair.forEach((stamp,j)=>{
   const [date,time]=stamp.split(' ')
   const id='entry-'+f.id+'-'+i+j
   const saved=entries.find(e=>e.id===id)
   if(saved&&saved.date===date&&saved.time===time){applications.push(saved);return}
   const {endTime:_,...source}=f
   applications.push({...source,id,date,time,members:[],title:label+' '+(i+1)+' '+(j?l('마감','closes','締切'):l('시작','opens','開始'))+' '+f.title,detail:pair.join(' – ')+' KST '+l('행사일','Event','開催日')+' '+f.date})
  }))
 }
 for(const saved of entries)if(!applications.some(e=>e.id===saved.id))applications.push(saved)
 const featured=applications.filter(e=>entries.some(saved=>saved.id===e.id))
 const live:Activity[]=data.live.filter(x=>!existing.some(e=>e.date===x.date&&(e.source===x.source||(/도쿄|Tokyo/i.test(e.title)&&/Tokyo/i.test(x.title))))).map(x=>({...x,id:x.key,type:'tour',status:'announced',members:[]}))
 const links=new Map<string,string>()
 const air:Activity[]=shows.map(x=>{
  const id='air-'+x.date+'-'+x.show
  links.set(id,href('media','stage',{q:x.date.replaceAll('-',''),show:x.show}))
  return {id,date:x.date,title:x.show+' '+x.songs.join(' / '),detail:l('방송사 영상','Broadcaster clips','放送局の動画')+' × '+x.count,type:'broadcast',status:'confirmed',members:[],source:'https://www.youtube.com/watch?v='+(x.stage||x.group||x.focus)}
 })
 return {base,featured,fans:fans.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')),live,air,applications,links}
}
