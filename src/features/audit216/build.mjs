// No credentials or remote calls. The report must also work on quick jobs before npm ci.
import {readFileSync,appendFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {buildSocial192} from '../../data/socialIndex192.ts'
const read=(name,or)=>!existsSync(name)&&or!==undefined?or:JSON.parse(readFileSync(name,'utf8'))
const at=(v,now)=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=now&&Date.parse(v)>0?new Date(v).toISOString():null
const valid=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const states=new Set(['ok','off','partial','failed','stale','unknown'])
const normalize=s=>states.has(s)?s:s==='unconfigured'?'off':s==='error'?'failed':'unknown'
const origin=(p,key)=>p.filter(x=>x.origin===key)
const resultOf=(source,pattern)=>{
 const m=source.filter(r=>pattern.test(r.label))
 const ok=m.find(r=>r.status==='ok')
 const via=!ok?'none':/Data API/.test(ok.label)?'api':/uploads RSS/.test(ok.label)?'playlist':'rss'
 return {state:ok?'ok':m.some(x=>x.reason==='stale')?'stale':m.length?'failed':'unknown',via}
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
 const make=(key,status,count,last,via,checkedAt,previousSuccess)=>{
  const state=normalize(status),checked=at(checkedAt,now)
  const success=state==='ok'&&checked?checked:at(old[key]?.successAt,now)??at(previousSuccess,now)
  return {state:state==='ok'&&!checked?'unknown':state,count,latest:last,via,checkedAt:checked,successAt:success}
 }
 const video=(key,clips,regex)=>{
  if(!full&&key==='one'&&old.one){
   const p=old.one
   return make(key,p.state,clips.length,recent(clips),p.via,p.checkedAt,p.successAt)
  }
  const {state,via}=resultOf(latest.sources,regex)
  const probe=!full&&key==='youtube'&&!!env.VIDEO_RESULT
  const mode=probe?env.VIDEO_VIA:via
  const known=['api','playlist','rss'].includes(mode)?mode:'none'
  // Holding a previous feed never certifies its age from the global sync timestamp.
  return make(key,probe?env.VIDEO_RESULT:state,clips.length,recent(clips),known,
    probe?stamp:full&&state!=='unknown'?stamp:null)
 }
 const feed=key=>{
  const rows=posts.filter(p=>(p.handle==='triplescosmos')===(key==='x'))
  const frames=rows.reduce((n,p)=>n+(p.archived?.length??p.images.filter(Boolean).length),0)
  const s=social?.schema===1?social[key]:undefined
  if(s&&(s.photos!==frames||s.posts!==rows.length))issues.push('social.'+key)
  return {...make(key,s?.status,frames,recent(rows,'day'),'x',s?.checkedAt,s?.successAt),posts:rows.length}
 }
 const rows={
  blog:make('blog',env.BLOG_RESULT,blogRows.length,recent(blog.posts,'published'),'public',env.BLOG_RESULT?stamp:null),
  youtube:video('youtube',videosOfficial,/^tripleS official.*YouTube/i),
  ig:make('ig',env.IG_RESULT,meta.length,recent(meta,'day'),'meta',env.IG_RESULT&&env.IG_RESULT!=='unconfigured'?stamp:null,ig.syncedAt),
  x:feed('x'),room:feed('room'),one:video('one',one,/1theK Originals/i)}
 const missingDates=xs=>xs.filter(x=>!valid(x.date)).length
 const gaps={undatedPhotos:missingDates(photos),undatedVideos:missingDates(items),unavailable:items.filter(v=>v.unavailable).length,
  notTagged:photos.filter(p=>!p.members?.length).length}
 const warnings=[...new Set(issues)]
 return {schema:1,generated:stamp,archiveTime:snap,totals,rows,albums:blog.posts.length,
  reels:meta.filter(p=>p.kind==='video').length,profiles:coverage.filter(m=>m.profile).length,gaps,issues:warnings}
}
export function changed216(before,after){
 if(!before||before.schema!==1||!before.rows||!Number.isFinite(Date.parse(before.generated))||Date.parse(after.generated)-Date.parse(before.generated)>=3600000)return true
 // A status change merits a deployment. An unchanged clock tick does not.
 const comparable=r=>JSON.stringify({...r,generated:null,rows:Object.fromEntries(Object.entries(r.rows).map(([key,x])=>[key,{...x,successAt:null,checkedAt:null}]))})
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
 const rows=Object.entries(doc.rows).map(([k,r])=>[k,r.state,r.count,r.latest??'unknown',r.successAt??'unknown'].join(' | '))
 if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,'\n### WAV 21.6\n\nSource | Status | Items | Latest KST | Last success UTC\n---|---|---:|---|---\n'+rows.join('\n')+'\n\n'+doc.gaps.undatedVideos+' videos without dates, '+doc.gaps.unavailable+' unavailable\n')
 console.log(rows.join('\n'))
 for(const [k,r] of Object.entries(doc.rows))if(r.state!=='ok')console.warn('::warning::Source '+k+' = '+r.state+'  No unverified content added')
 return doc
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)build216()
