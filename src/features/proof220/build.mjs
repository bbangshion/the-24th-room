// Offline release gate. Uses the existing artwork / edition bindings, never loads media from a player.
import {readFileSync,writeFileSync,renameSync,appendFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {edition204,verifyFiles204} from '../media/edition204.ts'
import {editionMap204} from '../media/editionMap204.ts'
import {musicIndex196} from '../../data/musicIndex196.ts'

import camera from '../../../scripts/lib/cameraIndex193.mjs'
import press from '../../../scripts/lib/pressIndex194.mjs'
import room from '../../../scripts/lib/roomIndex190.mjs'
import official from '../../../scripts/lib/xIndex189.mjs'

const json=p=>JSON.parse(readFileSync(p,'utf8'))
const base=json(new URL('cohort.json',import.meta.url))
// 2027-01-02 oEmbed title/uploader comparison and pinned public member-archive JSON.
// A mention establishes a metadata match, never evidence of an on-screen appearance.
const receipts=json(new URL('receipts.json',import.meta.url))
const digest=text=>createHash('sha256').update(text).digest('hex')
const fingerprint=text=>digest(String(text||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,''))
function videoReceipt(row){
 const receipt=receipts.youtube[row?.id]
 if(!receipt||receipt[0]!==fingerprint(row.title)||receipt[1]!==fingerprint(row.channel))return null
 return {checked:receipts.asOf,member:receipt[2],evidence:receipt[3],label:receipt[4],
  source:'https://www.youtube.com/oembed?url='+encodeURIComponent('https://www.youtube.com/watch?v='+row.id)+'&format=json'}
}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const ok=(v,k)=>{if(!v)throw Error('WAV 22 release check failed: '+k)}
const day=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const roster='윤서연 정혜린 이지우 김채연 김유연 김수민 김나경 공유빈 카에데 서다현 코토네 곽연지 니엔 박소현 신위 마유 린 주빈 정하연 박시온 김채원 설린 서아 지연'.split(' ')
const sid=n=>'S'+String(n).padStart(2,'0')
const list=(xs,limit,name)=>ok(Array.isArray(xs)&&xs.length>=limit,name+'.short')
const take=(xs,limit,name)=>{
 list(xs,limit,name)
 const dict=new Map()
 for(const x of xs){
  ok(x&&typeof x.id==='string'&&x.id.trim()&&!dict.has(x.id),name+'.key')
  dict.set(x.id,x)
 }
 return dict
}
const sameSet=(a,b)=>eq([...a].sort(),[...b].sort())
export function load220(root='.'){
 const read=key=>json(join(root,key+'.json')),data=key=>read('public/data/'+key)
 const {photos,objekts}=data('archive')
 return {photos,objekts,video:data('videos').items,core:read('src/data/core'),names:read('content/member-identities'),
  latest:data('latest'),gravity:data('gravity').items,history:read('content/competitions/gravity').items,
  refs:data('objekt-reference'),focus:read('content/fan-focus').items,descriptions:read('content/description-credits'),
  wiki:[0,1,2,3,4,5].flatMap(i=>read('content/member-photos/set-'+i)).concat(read('content/member-photos/additional')),
  explorer:read('content/explorer-clips').rows,clips:read('content/broadcast-index').clips,
  curated:read('content/curated145'),upstream:read('content/upstream').repositories,
  expanded:read('content/member-photos/expanded'),appearances:read('content/member-photos/appearances'),
  extra:read('content/media16').photos,blog:read('content/official-blog').posts,
  artwork:path=>new Uint8Array(readFileSync(join(root,'public',path))).buffer}
}
function roster220(d){
 const {members}=d.core
 ok(members.length===24&&d.names.length===24,'member.total')
 members.forEach((m,i)=>{
  const [ko,en,,,,slug]=d.names[i]
  ok(m.id===sid(i+1)&&m.index===i+1&&m.ko===roster[i]&&m.slug===slug&&m.en.toLowerCase()===slug&&m.fullName===ko&&m.fullNameEn===en&&day(m.birth)&&day(m.reveal)&&m.birth<m.reveal,'member.identity.'+sid(i+1))
 })
 ok(new Set(members.map(m=>m.slug)).size===24,'member.slug')
 return new Map(members.map(m=>[m.id,m]))
}
function checkedMembers(xs,people,key){
 ok(Array.isArray(xs)&&new Set(xs).size===xs.length&&xs.every(m=>people.has(m)),key+'.members')
}
function ballot220(d,people,warnings){
 const ids=new Map([...people].map(([id,m])=>[m.slug,id]))
 const polls=new Map(),history=new Map()
 for(const group of d.history)for(const p of group.polls)history.set(p.id,p)

 take(d.gravity,137,'gravity')
 for(const g of d.gravity){
  checkedMembers(g.members,people,'gravity')
  list(g.polls,1,'gravity.polls')
  for(const p of g.polls){
   ok(typeof p.id==='string'&&p.id&&!polls.has(p.id),'poll.key')
   polls.set(p.id,p)
   list(p.choices,1,'poll.choices')
   const seen=new Set()
   for(const c of p.choices){
    ok(typeof c.title==='string'&&c.title.trim(),'poll.label')
    checkedMembers(c.members,people,'choice')
    if(c.chainId){
     ok(typeof c.chainId==='string'&&!seen.has(c.chainId.toLowerCase()),'choice.id')
     const key=c.chainId.toLowerCase(),id=ids.get(key)
     seen.add(key)
     if(id)ok(eq(c.members,[id])&&g.members.includes(id)&&(!ids.has(c.title.toLowerCase())||ids.get(c.title.toLowerCase())===id),'choice.identity')
    }
    ok(c.como===null||Number.isSafeInteger(c.como)&&c.como>=0,'choice.como')
   }
   const expected=base.polls[p.id],old=history.get(p.id)
   if(expected)ok(expected.every(k=>seen.has(k)),'choice.missing')
   if(old){
    // Archived labels can be localized or re-ordered. Bind candidates by member set and title.
    const bind=c=>JSON.stringify([c.title,[...c.members].sort()])
    const unchanged=sameSet(old.choices.map(bind),p.choices.map(bind))
    if(!unchanged){
     ok(g.changes203?.some(e=>e.pollId===p.id&&(e.added?.length||e.removed?.length)),'choice.archive')
     warnings.add('gravity.revised')
    }
   }
   if(p.totalComo!==null){
    ok(Number.isSafeInteger(p.totalComo)&&p.totalComo>=0,'poll.total')
    if(p.choices.some(c=>c.como===null)||p.choices.reduce((s,c)=>s+c.como,0)!==p.totalComo){
     // Seven historical Two Big WAVes rounds have selected totals only. No invented percentages.
     ok(g.id==='cosmo-10'&&old&&old.totalComo===p.totalComo&&eq(old.choices,p.choices),'poll.sum')
     warnings.add('gravity.partialArchive')
    }
   }
  }
 }
 for(const id of [...history.keys(),...Object.keys(base.polls)])ok(polls.has(id),'poll.missing')
 return polls.size
}
async function films220(d,videos){
 const films=musicIndex196(d.video,d.core.releases)
 const included=new Set(films.map(f=>f.id))
 ok(included.size===films.length&&included.size>=20&&Object.keys(base.films).every(id=>included.has(id)),'mv.total')
 const report=[]
 for(const f of films){
  const original=videos.get(f.id),binding=editionMap204[f.id]
  if(Object.hasOwn(base.films,f.id)){
   const [title,members,channel]=base.films[f.id]
   ok(fingerprint(original.title)===fingerprint(title)&&sameSet(original.members,members)&&original.channel===channel,'mv.source.'+f.id)
  }
  ok(!edition204(f,d.core.releases).issue,'mv.edition.'+f.id)
  const issue=await verifyFiles204(f.id,d.artwork(binding.cover))
  ok(!issue,'mv.'+issue+'.'+f.id)
  report.push({id:f.id,edition:binding.region,album:f.album,cover:binding.cover,title:f.title,status:'local-binding'})
 }
 return report
}
// Secondary catalogue metadata corroborates an ID only. It cannot authenticate the people in a photo.
function evidence220(d){
 const refs=new Set(d.refs.map(r=>r[0]))
 const focus=new Map(d.focus.map(x=>[x.id,x]))
 const photo=new Map(d.wiki.map(x=>[x.original,x]))
 const wiki16=new Map(d.extra.map(x=>[x[2],x[3]]))
 const expanded=new Map(d.expanded.map(x=>[x[3],x[1]]))
 const credits=new Map(d.explorer.map(x=>[x.id,x.members]))
 const posts=new Map(d.blog.flatMap(p=>p.photos.map(url=>[url,p])))
 return (r,m,t)=>{
  if(!r||r.unavailable)return null
  if(t==='objekt'){
   const slug=r.id.split('-')[1]
   return refs.has(r.id)&&(slug===m.slug||slug===m.id.toLowerCase())?'objekt.reference':null
  }
  if(t==='video'){
   const f=focus.get(r.id)
   if(f?.member===m.id&&f.channel===r.channel)return 'fan-focus'
   if(camera.some(x=>x[0]===r.id&&x[1]===m.id&&x[3]===r.channel))return 'camera193'
   if(d.clips.some(x=>x.id===r.id&&x.member===m.id&&x.channel===r.channel))return 'broadcast'
   if(eq(credits.get(r.id),[m.id]))return 'explorer'
   const credit=d.descriptions[r.id]
   if(credit?.[0]==='description'&&credit.includes(m.id))return 'description'
   const record=videoReceipt(r)
   if(record?.member===m.id)return 'youtube.'+record.evidence
  }else{
   const frame=d.curated.frames[r.id]
   if(frame&&eq(frame[0],[m.id])&&frame[2]===r.evidence&&posts.get(r.original)?.published===r.date)return 'blog.frame'
   if(d.curated.profiles.some(([id,num])=>m.id===id&&r.id==='gallery7-jp-'+id+'-'+num&&r.original==='https://www.triples-official.jp/assets/images/profile/s'+Number(id.slice(1))+'-img0'+num+'.jpg'))return 'japan.profile'
   const pinned=receipts.photos[r.id]
   if(pinned&&pinned[0]===m.id&&pinned[1]===r.origin&&pinned[1]===m.slug+'-archive'&&pinned[3]===digest(r.source||''))return 'photo.upstream'
   const ref=photo.get(r.original)
   if(ref&&eq(ref.members,[m.id]))return 'member-photos'
   if(r.id.startsWith('gallery7-w16-')&&eq(wiki16.get(r.id.slice(13)),[m.id]))return 'media16'
   if(eq(d.appearances[r.id],[m.id]))return 'appearances'
   if(eq(expanded.get(r.original),[m.id]))return 'expanded'
   if(press.some(x=>r.source==='https://enews.imbc.com/News/RetrieveNewsInfo/'+x[0]&&r.date===x[1]&&eq(x[4],[m.id])&&x[5].some(file=>r.original?.endsWith('/'+file))))return 'press194'
   const includes=images=>images.some(key=>key&&r.original?.startsWith('https://pbs.twimg.com/media/'+key.split('.')[0]+'?'))
   if(official.some(x=>x[0]===m.id&&r.source==='https://x.com/triplescosmos/status/'+x[1]&&x[2]===r.date&&includes(x[5])))return 'official189'
   if(room.some(x=>x[0]===m.id&&r.source==='https://x.com/'+x[3]+'/status/'+x[4]&&x[2]===r.date&&includes(x[6])))return 'shared190'
   const blog=posts.get(r.original)
   if(blog?.slug?.toLowerCase().includes(m.slug)&&blog.published===r.date)return 'blog.slug'
  }
  return null
 }
}
function review220(d,people,index,warnings,now){
 const correlate=evidence220(d)
 const seen=new Set(),counts=new Map()
 const sample=base.cohort.map(([member,kind,id,date])=>{
  ok(!seen.has(id),'sample.duplicate');seen.add(id)
  const key=member+'/'+kind
  counts.set(key,(counts.get(key)||0)+1)
  const row=index[kind].get(id)
  if(row)ok(eq(row.members,[member]),'sample.member.'+member)
  const available=!!row&&!row.unavailable
  const agreement=correlate(row,people.get(member),kind)
  const currentDate=row?.date||null
  if(!available)warnings.add('sample.unavailable')
  if(date&&date!==currentDate)warnings.add('sample.dateChanged')
  const receipt=receipts.photos[id]
  const evidence=kind==='video'?videoReceipt(row):agreement==='photo.upstream'?{
   checked:receipts.asOf,member:receipt[0],archiveId:receipt[2],identityVerified:receipt[4],
   source:'https://raw.githubusercontent.com/bbangshion/'+receipt[1]+'/'+d.upstream[receipt[1]].revision+'/public/data/photos.json'}:null
  return {member,kind,id,evidence,title:row?.title??null,source:kind==='video'?'https://www.youtube.com/watch?v='+id:row?.source??null,
   date:currentDate,previousDate:date,available,agreement,review:'pending'}
 })
 for(const id of people.keys())for(const kind of ['photo','video','objekt'])ok(counts.get(id+'/'+kind)===(kind==='photo'?4:3),'sample.quota')
 ok(sample.length===240,'sample.size')
 const queue=base.queue.map(([id,reason])=>{
  const r=index.video.get(id)
  const timestamp=Date.parse(r?.published)
  const published=Number.isFinite(timestamp)&&timestamp>0&&timestamp<=now&&r.dateBasis==='published'&&
   new Date(timestamp+32400000).toISOString().slice(0,10)===r.date?r.published:null
  if(reason==='date'&&day(r?.date)&&!published)warnings.add('video.dateEvidence')
  return {id,reason,published,title:r?.title??null,channel:r?.channel??null,source:'https://www.youtube.com/watch?v='+id,date:r?.date??null,
   undated:!day(r?.date)||(reason==='date'&&!published),unavailable:!r||!!r.unavailable,missing:!r}
 })
 ok(queue.length===85&&new Set(queue.map(x=>x.id)).size===85,'queue.size')
 return {sample,queue}
}
export async function audit220(d,now=Date.now()){
 const warnings=new Set()
 const people=roster220(d)
 const index={photo:take(d.photos,24512,'photo'),video:take(d.video,11965,'video'),objekt:take(d.objekts,12348,'objekt')}
 const refs=new Set(d.refs.map(x=>x[0]))
 const slugs=new Map([...people].map(([id,m])=>[m.slug,id]))
 for(const [kind,all] of Object.entries(index)){
  const total=d.latest.totals[kind+'s']
  ok(total===all.size,'totals.'+kind)
  for(const r of all.values()){
   checkedMembers(r.members,people,kind)
   if(kind==='objekt'){
    const token=r.id.split('-')[1]
    const id=slugs.get(token)
    if(id)ok(eq(r.members,[id]),'objekt.member')
    const duo=/^[^-]+-s(\d{1,2})-x-s(\d{1,2})-[^-]+$/.exec(r.id)
    if(duo)ok(sameSet(r.members,[sid(Number(duo[1])),sid(Number(duo[2]))]),'objekt.members')
    if(!refs.has(r.id))warnings.add('objekt.reference')
   }
  }
 }
 ok(d.latest.totals.signal===d.video.filter(x=>x.kind==='signal').length,'totals.signal')
 const polls=ballot220(d,people,warnings)
 const films=await films220(d,index.video)
 const {sample,queue}=review220(d,people,index,warnings,now)
 const summary={schema:1,generated:new Date(now).toISOString(),members:people.size,editions:films.length,polls,
  sample:{size:sample.length,matched:sample.filter(x=>x.agreement).length,manual:sample.length,confirmed:0},
  queue:{size:queue.length,undated:queue.filter(x=>x.undated).length,unavailable:queue.filter(x=>x.unavailable).length,pending:queue.filter(x=>x.undated||x.unavailable).length},warnings:[...warnings].sort()}
 return {summary,source:base.source,films,sample,queue}
}
function write(file,data){
 writeFileSync(file+'.tmp',JSON.stringify(data)+'\n')
 renameSync(file+'.tmp',file)
}
export async function build220(env=process.env){
 const report=await audit220(load220())
 const {summary:s}=report
 write(env.PROOF220_OUTPUT||'public/data/proof220.json',s)
 if(env.PROOF220_REVIEW)write(env.PROOF220_REVIEW,report)
 const message='WAV 22 | '+s.editions+' local MV bindings | '+s.polls+' polls | '+s.sample.matched+'/240 secondary metadata matches | '+s.sample.manual+' original checks pending | '+s.queue.pending+'/85 video issues open'
 console.log(message)
 if(env.GITHUB_STEP_SUMMARY)appendFileSync(env.GITHUB_STEP_SUMMARY,'\n'+message+'\n')
 return s
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await build220()
