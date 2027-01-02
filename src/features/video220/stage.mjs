// Only transfer credits between documented cuts of the *same* performance.
// In particular, a group name, a release line-up or the same date alone is never cast evidence.
import {createHash} from 'node:crypto'
import broadcasts from '../../../content/broadcast-index.json' with {type:'json'}
import explorer from '../../../content/explorer-clips.json' with {type:'json'}
import specials from './stageLinks220.json' with {type:'json'}

const clips=new Map(broadcasts.clips.map(c=>[c.id,c]))
const casts=new Map(explorer.rows.map(r=>[r.id,r]))
// Encore and separate feature cuts have different line-ups even when the song/date/show coincide.
const excluded=new Set(['Cnf1UDqURJo'])
const key=c=>JSON.stringify([c.date,c.show,c.song])
const pin=r=>createHash('sha256').update(JSON.stringify([r.channel,r.title])).digest('hex').slice(0,24)
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&new Set(a).size===a.length&&a.every(m=>b.includes(m))
const guard=(r,c)=>!!(r&&c&&r.id===c.id&&r.date===c.date&&r.channel===c.channel&&
  r.broadcast?.cut===c.cut&&r.broadcast.show===c.show&&r.broadcast.song===c.song&&!excluded.has(c.id)&&
  r.kind===(c.cut==='stage'?'stage':'fancam'))
const finite=r=>!!(r&&!r.unavailable&&!r.deleted&&!r.hidden&&Array.isArray(r.members)&&(!r.shortForm||r.broadcast?.cut==='focus')&&!r.unlisted)
const duplicateFree=rows=>{
 const map=new Map()
 for(const r of rows)if(r&&typeof r.id==='string')map.set(r.id,map.has(r.id)?null:r)
 return map
}
const add=(m,k,credit)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(credit)}
const okAt=(people,ids,date)=>ids.length>0&&ids.every(id=>people.has(id)&&people.get(id)<=date)
export function stageIndex220(items,core){
 const rows=duplicateFree(items)
 const people=new Map(core.members.map(m=>[m.id,m.reveal]))
 const groups=new Map(),extra=new Map()
 for(const c of broadcasts.clips){
  const row=rows.get(c.id)
  if(!finite(row)||!guard(row,c)||!okAt(people,row.members,c.date))continue
  if(c.cut==='focus'){
   if(!c.member||!same(row.members,[c.member]))continue
  }else{
   const ref=casts.get(c.id)
   if(!ref||ref.date!==c.date||ref.channel!==c.channel||row.memberBasis!=='explorer'||
     !same(row.members,ref.members)||/앵콜|앙코르|encore/i.test(ref.title))continue
  }
  add(groups,key(c),{id:c.id,members:[...row.members]})
 }
 // These independently checked cut links store both the performance date and upload date.
 // Pin both channel/title strings as well as video IDs to avoid lending credits to a renamed clip.
 for(const e of specials){
  for(const [id,date,hash] of e.targets){
   const target=rows.get(id)
   if(!finite(target)||target.date!==date||pin(target)!==hash)continue
   for(const [source,member,stamp] of e.links){
    const r=rows.get(source)
    if(!finite(r)||!['fancam','fan'].includes(r.kind)||r.date!==e.performed||pin(r)!==stamp||
      !same(r.members,[member])||!okAt(people,[member],e.performed))continue
    add(extra,id,{id:source,members:[member]})
   }
  }
 }
 return {rows,groups,extra}
}
export function stage220(row,core,items){
 if(!finite(row)||excluded.has(row.id)||row.members.length||row.memberBasis||row.manual||row.locked||
    (row.kind!=='stage'&&!(row.kind==='fancam'&&(row.broadcast?.cut==='group'||row.id==='BmzLocJLKtU'))))return null
 const data=Array.isArray(items)?stageIndex220(items,core):items
 const saved=data?.rows?.get(row.id)
 if(!saved||saved.date!==row.date||saved.kind!==row.kind||pin(saved)!==pin(row))return null
 const clip=clips.get(row.id)
 if(clip&&!guard(row,clip))return null
 const credits=[...(clip?data.groups.get(key(clip))??[]:[]),...(data.extra.get(row.id)??[])].filter(c=>c.id!==row.id)
 if(!credits.length)return null
 const members=[...new Set(credits.flatMap(x=>x.members))].sort()
 const sources=[...new Set(credits.map(x=>x.id))].sort()
 return {members,mode:'add',basis:'stage-linked',sources}
}
