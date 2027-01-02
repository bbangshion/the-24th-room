import {distribution,validCut,voices,unpackParts,type Cut} from './mvParts197'
import {align201,guide201,duration201,fine201} from './sync201'
import {creditEdits,personalOrder,readBreaks} from './partAnalysis199'
import {readAnchors} from './partTiming198'
import {partsRoster,type Review200} from './partCheck200'
import type {Film196} from '../../data/musicIndex196'

export type ShareSource='reviewed'|'estimate'|'adjusted'|'local'|'captions'|'pending'
export type Sheet215={rows:Cut[];duration:number;source:ShareSource}
export type Report215=Sheet215 & {active:number;go?: (voice:number)=>void}
export const pending215:Sheet215={rows:[],duration:0,source:'pending'}

// Only completed intervals have a denominator. Unnamed group time and instrumental
// gaps stay outside it, and a duet gives both singers the full shared interval.
export function shares215(rows:Cut[],duration:number){
 if(!Number.isSafeInteger(duration)||duration<=0||!rows.length||rows.at(-1)?.[1]!==0||
   rows.some((r,i)=>!validCut(...r)||r[0]>duration||(i>0&&r[0]<=rows[i-1][0])))return null
 const {total,sum}=distribution(rows,duration)
 if(!sum)return null
 const singers=total.map((ms,n)=>({n,ms,units:Math.floor(ms*1000/sum),remainder:ms*1000%sum}))
   .filter(row=>row.n&&row.ms>0)
 // Apportion a thousand tenths without changing the underlying timings.
 const missing=1000-singers.reduce((s,x)=>s+x.units,0)
 singers.sort((a,b)=>b.remainder-a.remainder||a.n-b.n)
 for(let i=0;i<missing;i++)singers[i].units++
 singers.sort((a,b)=>b.ms-a.ms||a.n-b.n)
 return {sum,group:total[0],singers}
}
// Mirror the player's priority on first paint, before a media clock exists.
// Saved marks are scoped to this video ID, not its album or song title.
export function idle215(f:Film196,proof?:Review200):Sheet215{
 if(proof)return {source:'reviewed',rows:proof.cuts,duration:proof.sheet.duration}
 const id=f.id,duration=duration201(id)
 if(!duration)return pending215
 const read=(part:string)=>{try{return localStorage.getItem('wav.os.9.'+part+'.'+id)}catch{return null}}
 const parse=(suffix:string)=>{try{return JSON.parse(suffix)}catch{return []}}
 const local=unpackParts(id,read('mvparts'))
 if(local?.length){
  const cast=new Set(partsRoster(f))
  if(local.every(c=>voices(c[1]).every(n=>!n||cast.has(n))))return {source:'local',rows:local,duration}
 }
 const guide=guide201(id)
 if(!guide)return pending215
 const edits=creditEdits(parse(read('mvSpeakers')??'[]'),guide.order)
 const order=personalOrder(guide.order,edits)
 const anchors=readAnchors(parse(read('mvSync')??'[]'),order.length,duration)
 let raw='[]'
 try{raw=localStorage.getItem('wav.os.9.mvSync.'+id+'.breaks')??'[]'}catch{/* private session */}
 const gaps=readBreaks(parse(raw),order.length,anchors)
 const fine=fine201(Number(read('mvFine')))
 const plan=align201(id,{...guide,order},duration,anchors,gaps,fine)
 if(!plan.linked)return pending215
 return {source:anchors.length||edits.length||gaps.length||fine?'adjusted':'estimate',duration,rows:plan.live}
}
