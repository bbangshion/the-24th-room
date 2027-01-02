// No credentials or remote calls. The report must also work on quick jobs before npm ci.
import {readFileSync,appendFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {buildSocial192} from '../../data/socialIndex192.ts'
const read=(name,or)=>!existsSync(name)&&or!==undefined?or:JSON.parse(readFileSync(name,'utf8'))
const at=(v,now)=>typeof v==='string'&&/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[-+]\d{2}:\d{2})$/.test(v)&&valid(v.slice(0,10))&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=now&&Date.parse(v)>0?new Date(v).toISOString():null
const valid=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const states=new Set(['ok','off','partial','failed','stale','unknown'])
const normalize=s=>states.has(s)?s:s==='unconfigured'?'off':s==='error'?'failed':'unknown'
const origin=(p,key)=>p.filter(x=>x.origin===key)
const resultOf=(source,pattern)=>{
 const m=source.filter(r=>pattern.test(r.label))
 const ok=m.find(r=>r.status==='ok')
 const via=!ok?'none':/Data API/.test(ok.label)?'api':/uploads RSS/.test(ok.label)?'playlist':'rss'
 return {checkedAt:(ok??m.at(-1))?.checkedAt,state:ok?'ok':m.some(x=>x.reason==='stale')?'stale':m.length?'failed':'unknown',via}
}
export function report216({archive,videos,latest,blog,ig,gravity,core,social,previous,env={},now=Date.now()}){
 const {photos,objekts}=archive,items=videos.items
 const day=new Date(now+32400000).toISOString().slice(0,10)
 const full=env.SYNC_KIND==='archive'
 const stamp=new Date(now).toISOString()
 const snap=at(latest.syncedAt,now)
 const old=previous?.schema===1?previous.rows??{}:{}
 const recent=(xs,key='date')=>xs.reduce((s,r)=>valid(r[key])&&r[key]<=day&&(!s||s<r[key])?r[key]:s,null)
 const issues=[]
 const totals={photos:photos.length,objekts:objekts.length,videos:items.length,signal:items.filter(r=>r.kind==='signal').length}
 for(const k of Object.keys(totals))if(totals[k]!==latest.totals[k])issues.push('totals.'+k)
 const roster=new Set(core.members.map(m=>m.id))
 if(roster.size!==24||core.members.length!==24||core.members.some((m,i)=>m.id!=='S'+String(i+1).padStart(2,'0')||!m.ko||!m.en||!valid(m.birth)||!valid(m.reveal)))issues.push('profiles')
 const counts=new Map([...roster].map(id=>[id,[0,0]]))
 const groups={photos,videos:items,objekts,events:latest.events,gravity:gravity.items,releases:core.releases}
 for(const [name,rows] of Object.entries(groups)){
  const seen=new Set()
  for(const r of rows){
   if(!r.id||seen.has(r.id))issues.push('duplicate.'+name)
   seen.add(r.id)
   const ids=r.members??[]
   if(!Array.isArray(ids)||ids.some((m,i)=>!roster.has(m)||ids.indexOf(m)!==i)){issues.push('members.'+name);continue}
   if(!r.unavailable&&(name==='photos'||name==='videos'))for(const m of ids)counts.get(m)[name==='photos'?0:1]++
  }
 }
 const coverage=latest.coverage?.members??[]
 if(coverage.length!==24||[...counts].some(([id,[p,v]])=>{
  const m=coverage.find(x=>x.id===id)
  return !m?.profile||!p||!v||m.photos!==p||m.videos!==v
 }))issues.push('coverage')
 const byChannel=name=>items.filter(x=>x.channel===name&&!x.unavailable)
 const videosOfficial=byChannel('tripleS official'),one=byChannel('1theK Originals')
 const meta=ig.items.filter(x=>x.source==='meta')
 const blogRows=origin(photos,'official-blog')
 const posts=buildSocial192(photos,day).posts.filter(r=>r.archived||r.images.some(Boolean))
 // A report build, a source read and a durable content update are different events.
 // Never credit a quick probe with synchronising an archive, even if it succeeds.
 const marker=(list,time,last)=>{
  let found=null
  for(const row of list){
   const publishedAt=at(row[time],now)
   if(!publishedAt||typeof row.id!=='string'||!/^[-\w]{1,96}$/.test(row.id))continue
   if(last&&new Date(Date.parse(publishedAt)+32400000).toISOString().slice(0,10)<last)continue
   if(!found||publishedAt>found.publishedAt||publishedAt===found.publishedAt&&row.id>found.id)found={id:row.id,publishedAt}
  }
  return found
 }
 const make=(key,status,count,last,via,attempt,mode,saved,latestMarker=null,socialRow)=>{
  const prev=old[key]??{}
  const state=normalize(status)
  const checked=at(attempt,now)
  const priorThrough=at(prev.throughAt,now)
  const readOK=state==='ok'&&checked&&(!priorThrough||checked>=priorThrough)
  const sync=mode==='sync'&&readOK
  const priorSuccess=at(prev.successAt,now)
  const priorSaved=at(prev.ingestedAt,now)
  const changed=prev.count!==count||prev.latest!==last||latestMarker?.id!==prev.marker?.id
  const stamped=at(saved,now)
  // For X an apparently successful request may only finish a stale backlog.
  // Its covered-through timestamp must come from the collector in that case.
  const throughAt=socialRow?at(socialRow.throughAt,now)??priorThrough:readOK?checked:priorThrough
  const successAt=socialRow?at(socialRow.successAt,now)??priorSuccess:sync?checked:priorSuccess
  const ingestedAt=socialRow?stamped??priorSaved:
   sync&&changed&&stamped?stamped:priorSaved??(key==='ig'&&!prev.count?stamped:null)
  const reasons=['history','disabled','auth','credits','rate','account','unavailable','invalid','backlog','capacity','mixed','ok']
  const detail=key==='ig'?env.IG_REASON:socialRow?.reason
  const reason=reasons.includes(detail)?detail:null
  return {state:state==='ok'&&!readOK?'unknown':state,count,latest:last,via,mode,reason,
   checkedAt:checked??at(prev.checkedAt,now),throughAt,successAt,ingestedAt,marker:latestMarker}
 }
 const video=(key,clips,regex)=>{
  const last=recent(clips),sourceMarker=marker(clips,'published',last)
  const p=old[key]
  if(!full&&key==='one'&&p){
   const r=make(key,p.state,clips.length,last,p.via,null,'saved',null,sourceMarker)
   return {...r,state:normalize(p.state)}
  }
  const {state,via,checkedAt}=resultOf(latest.sources,regex)
  const probe=!full&&key==='youtube'&&!!env.VIDEO_RESULT
  const mode=probe?env.VIDEO_VIA:via
  const known=['api','playlist','rss'].includes(mode)?mode:'none'
  return make(key,probe?env.VIDEO_RESULT:state,clips.length,last,known,
    probe?env.VIDEO_CHECKED_AT:full?checkedAt:null,probe?'probe':full?'sync':'saved',
    full&&snap&&at(checkedAt,now)&&snap>=at(checkedAt,now)?snap:null,sourceMarker)
 }
 const feed=key=>{
  const rows=posts.filter(p=>(p.handle==='triplescosmos')===(key==='x'))
  const frames=rows.reduce((n,p)=>n+(p.archived?.length??p.images.filter(Boolean).length),0)
  const s=social?.schema===1?social[key]:undefined
  if(s&&(s.photos!==frames||s.posts!==rows.length))issues.push('social.'+key)
  const socialMarker=s?.marker&&rows.some(p=>p.post===s.marker.id)?marker([s.marker],'publishedAt',null):null
  return {...make(key,s?.status,frames,recent(rows,'day'),'x',s?.checkedAt,full?'sync':'saved',s?.ingestedAt,socialMarker,s),posts:rows.length}
 }
 const rows={
  blog:make('blog',env.BLOG_RESULT,blogRows.length,recent(blog.posts,'published'),'public',env.BLOG_CHECKED_AT,
   full?'sync':'probe',full&&env.BLOG_UPDATED==='true'?env.BLOG_CHECKED_AT:null),
  youtube:video('youtube',videosOfficial,/^tripleS official.*YouTube/i),
  ig:{...make('ig',env.IG_RECENT_RESULT||env.IG_RESULT,meta.length,recent(meta,'day'),'meta',env.IG_CHECKED_AT,'sync',ig.syncedAt,marker(meta,'timestamp',recent(meta,'day'))),
   history:normalize(env.IG_RESULT)},
  x:feed('x'),room:feed('room'),one:video('one',one,/1theK Originals/i)}
 const missingDates=xs=>xs.filter(x=>!valid(x.date)).length
 const gaps={undatedPhotos:missingDates(photos),undatedVideos:missingDates(items),unavailable:items.filter(v=>v.unavailable).length,
  notTagged:photos.filter(p=>!p.members?.length).length}
 const warnings=[...new Set(issues)]
 return {schema:1,generated:stamp,archiveTime:snap,totals,rows,albums:blog.posts.length,
  reels:meta.filter(p=>p.kind==='video').length,profiles:coverage.filter(m=>m.profile).length,gaps,issues:warnings}
}
export function changed216(before,after){
 if(!before||before.schema!==1||!before.rows||!Number.isFinite(Date.parse(before.generated))||Date.parse(after.generated)-Date.parse(before.generated)>=720000&&Object.entries(after.rows).some(([key,row])=>row.checkedAt!==before.rows[key]?.checkedAt))return true
 // A status change merits a deployment. An unchanged clock tick does not.
 const comparable=r=>JSON.stringify({...r,generated:null,rows:Object.fromEntries(Object.entries(r.rows).map(([key,x])=>[key,{...x,mode:null,successAt:null,throughAt:null,checkedAt:null}]))})
 return comparable(before)!==comparable(after)
}
export function build216(env=process.env){
 const file='public/data/coverage216.json',previous=read(file,null)
 const data=name=>read('public/data/'+name+'.json')
 const doc=report216({env,previous,archive:data('archive'),videos:data('videos'),latest:data('latest'),ig:data('instagram'),
  blog:read('content/official-blog.json'),gravity:data('gravity'),core:read('src/data/core.json'),
  social:read('public/data/social-status216.json',null)})
 if(doc.issues.length)throw Error('Archive check failed: '+doc.issues.join(', '))
 const changed=changed216(previous,doc)
 writeFileSync(file+'.tmp',JSON.stringify(doc)+'\n');renameSync(file+'.tmp',file)
 if(env.GITHUB_OUTPUT)appendFileSync(env.GITHUB_OUTPUT,'changed='+changed+'\n')
 const rows=Object.entries(doc.rows).map(([k,r])=>[k,r.state,r.count,r.latest??'unknown',r.checkedAt??'unknown',r.throughAt??'unknown',r.successAt??'unknown',r.ingestedAt??'unknown'].join(' | '))
 if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,'\n### WAV 22.0\n\nSource | Status | Items | Latest KST | Attempt UTC | Through UTC | Full read UTC | Saved UTC\n---|---|---:|---|---|---|---|---\n'+rows.join('\n')+'\n\n'+doc.gaps.undatedVideos+' videos without dates, '+doc.gaps.unavailable+' unavailable\n')
 console.log(rows.join('\n'))
 for(const [k,r] of Object.entries(doc.rows))if(r.state!=='ok')console.warn('::warning::Source '+k+' = '+r.state+'  No unverified content added')
 return doc
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)build216()
