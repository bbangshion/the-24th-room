// Fifteen-minute wall clock buckets. Never infer health between samples.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {guard} from './seal.mjs'
export const PERIOD=900000, WINDOW=1344
const limits={youtube:30,blog:30,ig:30,x:480,room:480,one:480}
const names=['mv','gravity','chart','objekt','schedule',...Object.keys(limits)]
const stamp=n=>new Date(n).toISOString(), slot=ms=>Math.floor(ms/PERIOD)
const validTime=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))
export function sourceState(rows,live,at){
 const out={}
 for(const k of names){
  if(!(k in limits)){out[k]=live[k]==='recent'?1:k==='gravity'&&live[k]==='idle'?-1:0;continue}
  const row=rows?.[k], lag=at-Date.parse(row?.throughAt)
  out[k]=row?.state==='ok'&&lag>=0&&lag<=limits[k]*60000?1:0
 }
 return out
}
function events(rows,ms,history){
 const seen=new Set(history.flatMap(r=>r.events.map(e=>e.id))),out=[]
 for(const [k,min] of Object.entries(limits)){
  const item=rows?.[k]?.marker
  if(!item||typeof item.id!=='string'||item.id.length>160||!validTime(item.publishedAt))continue
  const t=Date.parse(item.publishedAt),id=k+'/'+item.id
  // Never grade pre-observation history. Only the newest visible marker per source is known.
  if(!history.length||seen.has(id)||t>ms||t<history[0].at||rows[k].state!=='ok')continue
  out.push({key:k,id,lagSeconds:Math.ceil((ms-t)/1000),inTime:ms-t<=min*60000})
 }
 return out
}
export function readHistory(file){
 if(!file||!existsSync(file))return []
 const data=JSON.parse(readFileSync(file,'utf8'))
 guard(data.schema===1&&Array.isArray(data.history)&&data.history.length<=WINDOW,'bad probe history')
 let prev=-1
 for(const r of data.history){
  guard(Number.isSafeInteger(r?.at)&&(r.first===undefined||Number.isSafeInteger(r.first)&&r.first<=r.at)&&slot(r.at)>prev&&typeof r.ok==='boolean'&&typeof r.release==='string'
    &&typeof r.reason==='string'&&/^[a-z0-9_-]{0,36}$/.test(r.reason)&&Array.isArray(r.events)&&r.events.length<=6
    &&names.every(k=>[1,0,-1].includes(r.samples?.[k])),'invalid probe bucket')
  prev=slot(r.at)
 }
 return data.history
}
export function record(history,{at,release='',ok,reason='',rows={},live={}}){
 guard(Number.isFinite(at)&&typeof ok==='boolean'&&(!history.length||at>=history.at(-1).at),'invalid probe clock')
 const out=history.filter(r=>slot(r.at)>slot(at)-WINDOW)
 const row={at,first:history.at(-1)?.first??history[0]?.at??at,release,ok,reason,samples:sourceState(rows,live,at),events:ok?events(rows,at,out):[]}
 const prev=out.at(-1)
 if(prev&&slot(prev.at)===slot(at)){
  // Retries within the same bucket do not erase a failure or count as extra samples.
  row.ok=prev.ok&&ok
  if(!prev.ok)row.reason=prev.reason
  for(const k of names)row.samples[k]=prev.samples[k]===-1?row.samples[k]:row.samples[k]===-1?prev.samples[k]:Math.min(prev.samples[k],row.samples[k])
  row.events=[...prev.events,...row.events].filter((e,i,a)=>a.findIndex(q=>q.key===e.key)===i)
  out.pop()
 }
 return [...out,row]
}
export function summary(history,at){
 const end=slot(at),first=history.at(-1)?.first??history[0]?.at
 const list=history.filter(r=>slot(r.at)>end-WINDOW&&slot(r.at)<=end)
 const last=list.at(-1)
 const expected=first?Math.max(0,Math.min(WINDOW,end-slot(first)+1)):0
 const sources=Object.fromEntries(names.map(k=>{
  const observed=list.flatMap(r=>r.events).filter(e=>e.key===k)
  return [k,{expected:expected-list.filter(r=>r.samples[k]===-1).length,fresh:list.filter(r=>r.samples[k]===1).length,
   markers:observed.length,onTime:observed.filter(e=>e.inTime).length}]
 }))
 return {schema:1,asOf:expected?stamp(at):null,startedAt:expected?stamp(Math.max(first,(end-WINDOW+1)*PERIOD)):null,
  window:WINDOW,expected,observed:list.length,passed:list.filter(r=>r.ok).length,missing:expected-list.length,
  last:last?{release:last.release,at:stamp(last.at),ok:last.ok,reason:last.reason}:null,sources}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const hist=readHistory(process.argv[2]),now=Date.now()
 // The in-progress interval has not expired yet.
 const end=hist.length?Math.max(hist.at(-1).at,slot(now)*PERIOD-1):now
 writeFileSync('dist/data/monitor220.json',JSON.stringify(summary(hist,end))+'\n')
}
