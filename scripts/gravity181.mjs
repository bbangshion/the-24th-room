// Runs in the existing Pages pipeline, never in the browser. Only calendar info,
// round totals and half-hour bins are kept. No account or individual vote data.
import { readFile, writeFile, appendFile, rename } from 'node:fs/promises'
import { aggregate181, round181, isSnapshot181 } from '../src/features/gravity/tally181.ts'
import { pulseJson } from '../src/data/pulseSources.ts'
const read=async path=>JSON.parse(await readFile(path,'utf8'))
const put=async (path,data)=>{await writeFile(path+'.next',JSON.stringify(data));await rename(path+'.next',path)}
const output=async (key,value)=>{console.log(key+'='+value);if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,key+'='+value+'\n')}
const calendar='public/data/gravity.json',file='public/data/gravity-live.json'
const now=Date.now(),hour=3600000
const opts=()=>({signal:AbortSignal.timeout(12000),credentials:'omit',redirect:'error',headers:{Accept:'application/json'}})
const existing=await read(calendar)
const cached=await read(file).catch(()=>null)
const prior=key=>cached?.schema===1&&Array.isArray(cached.items)?cached.items.find(v=>isSnapshot181(v,key,now)):undefined
const rounds=index=>index.items.flatMap(row=>row.polls.map(round181)).filter(k=>k&&k.start<=now&&now-k.end<9*24*hour).sort((a,b)=>b.start-a.start).slice(0,10)
const needs=index=>rounds(index).some(k=>{
 const old=prior(k)
 if(old&&old.revealed===old.votes&&old.votes>0&&old.at>=k.end)return false
 return now-k.end<36*hour&&(!old||now-old.at>40*60000)
})
if(process.argv.includes('--probe')){
 let newer=false
 try{
  const r=await fetch('https://apollo.cafe/gravity',{...opts(),headers:{Accept:'text/html'}})
  if(!r.ok||Number(r.headers.get('content-length'))>3000000)throw Error()
  const text=(await r.text()).slice(0,3000000)
  const known=new Set(existing.items.map(x=>x.id))
  newer=[...text.matchAll(/href=["']\/gravity\/triples\/(\d{1,8})(?=[?"'\/])/ig)].some(m=>!known.has('cosmo-'+Number(m[1])))
 }catch{console.log('Calendar unavailable, keeping the last published schedule')}
 const pending=existing.items.some(row=>!row.result&&row.polls.some(p=>p.tallyBlock&&now>=Date.parse(p.end)&&now-Date.parse(p.end)<36*hour))
 // A correction to an existing round may leave both the highest ID and vote totals unchanged.
 // Probe runs before npm ci. No scraper dependencies may be loaded in this branch.
 const active=existing.items.some(row=>row.polls.some(p=>Date.parse(p.start)<=now+hour&&Date.parse(p.end)>=now-hour))
 await output('needed',newer||active||pending||needs(existing))
 process.exit(0)
}
let index=existing,changed=false
if(process.argv.includes('--quick')){
 try{
  const {liveGravities,mergeGravities,verifyCompetitions}=await import('./lib/competitions.mjs')
  const core=await read('src/data/core.json'),seed=await read('content/competitions/gravity.json')
  const fresh=await liveGravities(existing,core.members,new Date(now+9*hour).toISOString().slice(0,10))
  if(fresh.length){
   const next=mergeGravities(seed,existing,fresh,core)
   verifyCompetitions(next,await read('public/data/badge-war.json'),core,await read('public/data/videos.json'))
   if(JSON.stringify(next)!==JSON.stringify(existing)){
    await put(calendar,next);index=next;changed=true
   }
  }
 }catch{console.warn('Gravity calendar retained after unavailable or incomplete update')}
}
const items=[]
for(const k of rounds(index)){
 const old=prior(k)
 let value=old
 if(!old||old.at<k.end||!old.votes||old.revealed<old.votes){
  try{
   const r=await fetch('https://apollo.cafe/api/gravity/'+k.id+'/aggregated',opts())
   const raw=await pulseJson(r,1400000)
   const reading=aggregate181(raw,k,Date.now())
   if(!reading||old&&(old.votes>reading.votes||old.como>reading.como||old.revealed>reading.revealed))throw Error()
   value=reading
  }catch{console.warn('Gravity '+k.id+' unavailable, retaining verified totals')}
 }
 if(value)items.push(value)
}
if(items.length&&JSON.stringify(items)!==JSON.stringify(cached?.items)){
 await put(file,{schema:1,items})
 changed=true
}
console.log('Gravity snapshots',items.map(v=>[v.id,v.votes,v.como,v.revealed]))
await output('changed',changed)
