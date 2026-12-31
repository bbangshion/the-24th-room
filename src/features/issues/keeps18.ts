import {validDay} from '../../app/dates'
import {type MemberId} from '../../data/model'
import {type Cue17,videoId,offset17} from '../desktop/model17'
import {sight,type Sight} from '../haus/moments'
import {seats,tones176,type Tone176} from '../haus/arenaSeats'
import {safeDesign, type Design} from '../haus/furnishing'
import {meterKey,parseTime,type Log18} from './meter18'

export type Artifact={id:string;name:string;member:MemberId|'';date:string;kind:'signed'|'goods';concert:string}
export type Capsule={day:string;text:string;stage:string}
type Memory18={
 time?:Log18
 decor?:Design
 lamps?:{power:number;kelvin:number}
 prints?:string[]
 albums?:string[]
 tour?:string[]
 cues?:Cue17[]
 frame?:string
 items?:Artifact[]
 capsule?:Capsule|null
 view?:(Sight&{name:string;tone:Tone176;dim:boolean})|null
}
export const keys18={time:meterKey,lamps:'haus.v15.lamps',prints:'wav.os.9.prints17',albums:'wav.os.9.sleeves17',
 tour:'wav.os.9.tour176',cues:'wav.os.9.moments17',frame:'wav.os.9.frame18',items:'wav.os.9.items18',capsule:'wav.os.9.capsule18',view:'wav.os.9.sight176'} as const
const fields=Object.keys(keys18) as (keyof typeof keys18)[]
function check(ok:unknown):asserts ok{if(!ok)throw Error('Invalid personal record')}
function text(v:unknown,max=180){
 check(typeof v==='string'&&v.length<=max)
 return v
}
function ids(list:unknown,cap:number){
 check(Array.isArray(list)&&list.length<=cap)
 return [...new Set(list.map(k=>text(k,240)))]
}
const person=(id:string)=>/^S(0[1-9]|1\d|2[0-4])$/.test(id)
export function parse18(raw:Memory18):Memory18{
 check(!!raw&&typeof raw==='object'&&!Array.isArray(raw))
 const m:Memory18={}
 if(raw.time!==undefined)m.time=parseTime(raw.time)
 if(raw.decor!==undefined){
  const d=raw.decor
  check(d&&d.layout&&d.poster&&typeof d.layout==='object')
  const clean=safeDesign(d)
  check(Object.entries(clean.layout).every(([key,v])=>{
   const p=d.layout[key as keyof Design['layout']]
   return p&&v.q===p.q&&v.x===p.x&&v.z===p.z
  }))
  m.decor=clean
 }
 if(raw.lamps!==undefined){
  const {power,kelvin}=raw.lamps
  check(Number.isInteger(power)&&power>=15&&power<=135&&Number.isInteger(kelvin)&&kelvin>=2600&&kelvin<=5400)
  m.lamps={power,kelvin}
 }
 if(raw.prints!==undefined)m.prints=ids(raw.prints,24)
 if(raw.albums!==undefined)m.albums=ids(raw.albums,500)
 if(raw.tour!==undefined){m.tour=ids(raw.tour,24);check(m.tour.every(person))}
 if(raw.view!==undefined){
  const v=raw.view
  if(v===null)m.view=null
  else{
   check(seats.some(s=>s.name===v.name)&&tones176.includes(v.tone)&&typeof v.dim==='boolean'&&[v.x,v.y,v.zoom].every(Number.isFinite))
   m.view={...sight(v),name:v.name,tone:v.tone,dim:v.dim}
  }
 }
 if(raw.frame!==undefined)m.frame=text(raw.frame,500)
 if(raw.items!==undefined){
  check(Array.isArray(raw.items)&&raw.items.length<=500)
  m.items=raw.items.map(r=>{
   check(validDay(r.date)&&(!r.member||person(r.member))&&['signed','goods'].includes(r.kind))
   return {id:text(r.id,96),name:text(r.name,90),member:text(r.member,3) as MemberId|'',date:r.date,kind:r.kind,concert:text(r.concert,110)}
  })
  check(new Set(m.items.map(v=>v.id)).size===m.items.length)
 }
 if(raw.cues!==undefined){
  check(Array.isArray(raw.cues)&&raw.cues.length<=160)
  m.cues=raw.cues.map(c=>{
   const cams=ids(c.ids,4)
   check(cams.length&&cams.length===c.ids.length&&cams.every(videoId)&&cams.includes(c.main)&&Number.isInteger(c.at)&&c.at>=0&&c.at<86400)
   if(c.offsets!==undefined)check(Array.isArray(c.offsets)&&c.offsets.length===cams.length&&c.offsets.every(n=>Number.isFinite(n)&&offset17(n)===n))
   return {key:text(c.key,80),name:text(c.name,500),ids:cams,at:c.at,main:c.main,title:text(c.title,500),offsets:c.offsets}
  })
 }
 if(raw.capsule!==undefined){
  const v=raw.capsule
  if(v===null)m.capsule=null
  else{check(validDay(v.day)&&v.day.startsWith('2027-'));m.capsule={day:v.day,text:text(v.text,1600),stage:text(v.stage,500)}}
 }
 return m
}
export function current18(decor?:Design){
 const raw:Record<string,unknown>={decor}
 for(const k of fields){
  const v=localStorage.getItem(keys18[k])
  if(v!==null)raw[k]=JSON.parse(v)
 }
 return parse18(raw)
}
export function merge18(first:Memory18,other:Memory18){
 const m={...other,...first}
 for(const k of ['prints','tour','albums'] as const)if(first[k]&&other[k])m[k]=[...new Set([...first[k]!,...other[k]!])]
 if(first.items&&other.items)m.items=[...new Map([...other.items,...first.items].map(i=>[i.id,i])).values()]
 if(first.cues&&other.cues)m.cues=[...new Map([...other.cues,...first.cues].map(i=>[i.key,i])).values()]
 if(first.time&&other.time){
  m.time={...other.time}
  for(const [date,t] of Object.entries(first.time)){
   const old=other.time[date]||t
   m.time[date]={song:Math.max(t.song,old.song),haus:Math.max(t.haus,old.haus),video:Math.max(t.video,old.video)}
  }
 }
 return parse18(m)
}
export function restore18(data:Memory18){
 for(const k of fields)if(data[k]!==undefined)localStorage.setItem(keys18[k],JSON.stringify(data[k]))
}
