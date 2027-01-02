import {camera220} from './cameras.mjs'
import {official220} from './official.mjs'
import {stage220,stageIndex220} from './stage.mjs'
import {appendFileSync,writeFileSync} from 'node:fs'

const exact=/^S(?:0[1-9]|1[0-9]|2[0-4])$/
const key=/^[\w-]{11}$/
const types=['signal','official','stage','fancam','fan']
const norm=t=>t.normalize('NFKC').toLowerCase().replace(/^#+/,'').replace(/[\s_・.-]/gu,'')
const aliases=new WeakMap()
function names(members){
 if(aliases.has(members))return aliases.get(members)
 const m=new Map()
 for(const s of members)for(const name of [s.ko,s.en,s.ja,s.fullNameEn]){
  if(!name)continue
  const n=norm(name)
  if(n.length<2)continue
  m.set(n,m.has(n)&&m.get(n)!==s.id?null:s.id)
 }
 aliases.set(members,m)
 return m
}
// Keywords are discovery hints only. Never add them to confirmed appearances or duos.
export function mentions220(row,core,tags=[]){
 if(row.members.length||row.unavailable||row.descriptionState==='roster')return []
 const title=String(row.title||'')
 if(!/트리플\s*에스|트에스|트리플s|triple\s*s|トリプルエス/iu.test(title)&&row.channel!=='tripleS official')return []
 if(/아이즈원|르세라핌|nmixx|iz\*one|newjeans|스테이씨|에스파|아이브|illit|이달의\s*소녀/iu.test(title))return []
 const map=names(core.members),ids=new Set()
 const candidates=[...Array.from(title.matchAll(/#([\p{L}\p{N}_・.-]{2,45})/gu),m=>m[1]),...tags]
 for(const word of candidates){
  if(typeof word!=='string'||word.length>64)continue
  const n=norm(word).replace(/^(triples|트리플에스|トリプルエス)/u,'')
  const hit=n.match(/^s(0?[1-9]|1\d|2[0-4])([^\d].+)$/u)
  const id=map.get(hit?hit[2]:n)
  if(!id)continue
  if(hit&&'S'+hit[1].padStart(2,'0')!==id)return []
  if(row.date&&core.members.find(m=>m.id===id)?.reveal>row.date)continue
  ids.add(id)
 }
 return ids.size<=6?[...ids].sort():[]
}
// Reuse the existing official Data API requests without additional searches or credentials.
export function collectKeywords220(out,fetcher=fetch){
 return async (u,options)=>{
  const url=new URL(u)
  const ok=url.origin==='https://www.googleapis.com'&&url.pathname==='/youtube/v3/videos'
  if(ok&&url.searchParams.get('fields')?.includes('snippet(channelId,description)')){
   url.searchParams.set('fields',url.searchParams.get('fields').replace('snippet(channelId,description)','snippet(channelId,description,tags)'))
  }
  const r=await fetcher(url,options)
  if(ok&&r.ok)try{
   const requested=new Set(url.searchParams.get('id')?.split(','))
   const records=(await r.clone().json()).items
   if(Array.isArray(records)&&records.length<=50)for(const item of records){
    if(!requested.has(item.id)||item.status?.privacyStatus!=='public'||!Array.isArray(item.snippet?.tags))continue
    out.set(item.id,item.snippet.tags.filter(t=>typeof t==='string'&&t.length<=64).slice(0,100))
   }
  }catch{/* An incomplete keyword response never invalidates the original result. */}
  return r
 }
}
const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x))
const valid=ids=>Array.isArray(ids)&&ids.length<=24&&new Set(ids).size===ids.length&&ids.every(id=>exact.test(id))
export function changes220(row,proposal,core){
 if(!proposal||!valid(proposal.members)||!proposal.members.length||!['add','replace'].includes(proposal.mode))return
 if(row.unavailable||row.fanFocus||row.series||row.broadcast?.cut==='focus'||['official','description','episode'].includes(row.memberBasis))return
 const ids=(proposal.mode==='replace'?proposal.members:[...new Set([...row.members,...proposal.members])]).slice().sort()
 if(!valid(ids)||same(row.members,ids)||ids.some(id=>!row.members.includes(id)&&core.members.find(s=>s.id===id)?.reveal>row.date))return
 if(row.members.some(x=>!ids.includes(x))&&(row.memberBasis==='explorer'||proposal.mode!=='replace'))return
 if(ids.length===24&&proposal.basis!=='verified-roster'&&!(proposal.basis==='stage-linked'&&proposal.sources?.length))return
 const reason=String(proposal.basis)
 const group=reason==='stage-linked'||!!row.broadcast||row.kind==='stage'
 const method=group?'broadcast':/^episode|guide|verified-roster|interview/.test(reason)?'episode':/unit/.test(reason)?'unit':/official|source|description/.test(reason)?'source':'title'
 row.members=ids
 row.credit220=method
 row.memberBasis=method==='source'&&row.official?'official':'title'
 row.evidence=typeof proposal.evidence==='string'&&/^https:\/\/(?:triples\.fandom\.com|www\.youtube\.com|www\.triplescosmos\.com)\//.test(proposal.evidence)
   ?proposal.evidence:'https://www.youtube.com/watch?v='+row.id
 delete row.descriptionState
 return true
}
export function reconcile220(items,core,tags=new Map(),env={},previous=[]){
 const priorMatches=new Map(previous.filter(v=>v.credit220==='broadcast'&&v.members?.length).map(v=>[v.id,v.members]))
 let rechecked=0
 const ids=new Set(),index=stageIndex220(items,core)
 const labels=Object.fromEntries(types.map(k=>[k,{total:0,before:0,linked:0,expanded:0,mentioned:0,missing:0}]))
 const updates=[],pending=[],flagged=[]
 for(const row of items){
  if(!key.test(row.id)||ids.has(row.id)||!valid(row.members)||!valid(row.tagged??[])||!types.includes(row.kind))throw Error('Invalid video or cast '+row.id)
  ids.add(row.id)
  const c=labels[row.kind],prior=row.members.slice()
  c.total++
  if(prior.length)c.before++
  // withBroadcasts rebuilds stage and full-cam rows with an empty roster.
  // Clear only metadata generated by our own previous match and verify again.
  if(!row.members.length&&row.credit220==='broadcast'&&row.memberBasis==='title'&&
     ['stage','group'].includes(row.broadcast?.cut)&&!row.locked&&!row.manual&&
     row.evidence==='https://www.youtube.com/watch?v='+row.id){
    delete row.memberBasis
    delete row.credit220
    delete row.evidence
  }
  const fixer=row.kind==='stage'||row.broadcast?.cut==='group'||row.id==='BmzLocJLKtU'?stage220:row.kind==='official'||row.kind==='signal'?official220:camera220
  const p=fixer(row,core,index)
  if(changes220(row,p,core)){
    const old=priorMatches.get(row.id)??prior
    if(old.length&&same(old,row.members)){
      rechecked++
    }else{
      c[old.length?'expanded':'linked']++
      updates.push({id:row.id,before:old,after:row.members,basis:p.basis,evidence:row.evidence,sources:p.sources||[]})
    }
  }
  if(!row.members.length){
    const extra=mentions220(row,core,tags.get(row.id))
    if(extra.length)row.tagged=[...new Set([...(row.tagged??[]),...extra])].sort()
    if(row.tagged?.length)c.mentioned++
    c.missing++
    pending.push({id:row.id,kind:row.kind,reason:row.id==='rJfYToWalAE'?'unnamed':row.unavailable?'unavailable':row.tagged?.length?'mentioned':row.descriptionState||'unconfirmed'})
  }else{
    const early=row.members.filter(id=>core.members.find(m=>m.id===id)?.reveal>row.date)
    if(early.length)flagged.push({id:row.id,reason:'before-reveal',check:early})
  }
 }
 const report={schema:1,total:items.length,tagged:items.length-pending.length,labels,updates,pending,flagged,rechecked}
 if(env.WAV_CAST_REVIEW)writeFileSync(env.WAV_CAST_REVIEW,JSON.stringify(report)+'\n')
 if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,'\n### Video member tags 22.0\n\nKind | Total | New cast | Expanded | Mention only | No confirmed cast\n---|---:|---:|---:|---:|---:\n'+Object.entries(labels).map(([k,v])=>[k,v.total,v.linked,v.expanded,v.mentioned,v.missing].join(' | ')).join('\n')+'\n\n'+rechecked+' broadcast credits rechecked without changes\n\n'+flagged.length+' early appearances flagged for review, no automatic deletion\n')
 return report
}
export function fallback220(fallback,items){
 const map=new Map(items.map(v=>[v.id,v]))
 for(const group of [fallback.latest.videos,fallback.videos.items])for(const row of group){
   const v=map.get(row.id)
   if(!v||(!v.credit220&&!row.credit220&&!v.tagged?.length))continue
   for(const k of ['members','tagged','descriptionState','memberBasis','credit220','evidence']){
    if(v[k]===undefined)delete row[k]
    else row[k]=v[k]
   }
 }
}
