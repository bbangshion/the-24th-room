import data from '../../content/curated145.json' with {type:'json'}
import {date,videoId,sortNewest} from './records.mjs'

const cleaned=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const key=v=>cleaned(v.channel)+'|'+cleaned(v.title)
const equal=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x))
const jp='https://www.triples-official.jp/'
const fullSource=id=>'https://www.youtube.com/watch?v='+id
const safeEvidence=/^https:\/\/(?:triples\.fandom\.com\/wiki\/|www\.triplescosmos\.com\/|www\.youtube\.com\/watch\?v=)/
export function review(archive,videos,core,day,plan=data){
 const byId=new Map(core.members.map(x=>[x.id,x]))
 const eligible=(ids,d)=>ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>byId.has(id)&&(!d||byId.get(id).reveal<=d))
 const approved=d=>date(d)&&d<=day
 const lookup=new Map(archive.photos.map(p=>[p.id,p]))
 const uri=p=>(p.original||p.image||'').split('?')[0]
 const known=new Set(archive.photos.map(uri))
 const report={photos:0,frames:0,years:0,days:0,videos:0,casts:0,posted:0}
 const hashes=new Set()
 for(const [id,num,digest] of plan.profiles){
   if(!eligible([id],day)||!Number.isInteger(num)||num<1||num>4||!/^[a-f0-9]{64}$/.test(digest)||hashes.has(digest))throw Error('Invalid profile record')
   hashes.add(digest)
   const url=jp+'assets/images/profile/s'+Number(id.slice(1))+'-img0'+num+'.jpg'
   const uid='gallery7-jp-'+id+'-'+num
   if(day<'2026-12-27'||known.has(url)||lookup.has(uid))continue
   const row={id:uid,kind:'photo',title:byId.get(id).en+' · tripleS Japan '+String(num).padStart(2,'0'),
     members:[id],image:url,original:url,source:jp+'profile/',reference:true,credit:'tripleS Japan',collection:'official',origin:'japan-profile-archive'}
   archive.photos.push(row)
   known.add(url);lookup.set(uid,row);report.photos++
 }
 for(const [id,[members,linked,ref]] of Object.entries(plan.frames)){
   const row=lookup.get(id),other=lookup.get(linked)
   if(!row||row.origin!=='official-blog'||!eligible(members,row.date)||!safeEvidence.test(ref))continue
   // An individual frame has either a matching labelled file or a specific publisher caption.
   if(linked?(!other||other.source!==ref||!equal(other.members,members)):ref!==row.source)continue
   if(row.members.length&&!equal(members,row.members))continue
   if(!row.members.length){row.members=[...members];report.frames++}
   if(linked){
     row.evidence=ref;row.sameAs=linked
     if(row.original?.startsWith('https://cdn.publishingkit.net/'))other.albumOriginal=row.original
     if(other.image)row.image=other.image
     if(other.era&&!row.era)row.era=other.era
     if(!other.date&&row.date&&approved(row.date)&&(!other.year||row.date.startsWith(other.year))){
       other.date=row.date;other.year=row.date.slice(0,4);other.dateBasis='blog'
       other.publishedSource=row.source;report.days++
     }
   }
 }
 for(const [id,d] of Object.entries(plan.days)){
   const row=lookup.get(id)
   if(row&&!row.date&&approved(d)&&eligible(row.members,d)){
    row.date=d;row.year=d.slice(0,4);report.days++
   }
 }
 for(const [year,rows] of Object.entries(plan.years)){
   if(!/^202[2-6]$/.test(year)||year>day.slice(0,4))continue
   for(const id of rows){
     const p=lookup.get(id)
     if(p&&!p.date&&!p.year&&eligible(p.members,year+'-12-31')){p.year=year;report.years++}
   }
 }
 const used=new Set(videos.items.flatMap(x=>[x.id,...x.alternateIds??[]]))
 const existing=new Set(videos.items.map(key))
 for(const entry of plan.videos){
   if(!videoId(entry.id)||!entry.channel||!entry.title||!approved(entry.date)||!eligible(entry.members,entry.date)||
      entry.published&&!approved(entry.published)||used.has(entry.id)||existing.has(key(entry)))continue
   videos.items.push({...entry,members:[...entry.members]})
   used.add(entry.id);existing.add(key(entry));report.videos++
 }
 for(const row of videos.items){
   const published=plan.posted[row.id]
   if(!row.date&&approved(published)){
     row.date=row.published=published;row.dateBasis='published';report.posted++
   }
   const evidence=plan.credits[row.id]
   if(!evidence||!row.official||row.channel!=='tripleS official'||row.members.length||!eligible(evidence.members,row.date)||!safeEvidence.test(evidence.ref))continue
   if(evidence.dateCode){
    if(row.kind!=='signal'||!row.title.includes(evidence.dateCode))continue
    row.memberBasis='episode'
    row.evidence=evidence.ref
   }else{
    if(evidence.ref!==fullSource(row.id))continue
    row.memberBasis='official'
   }
   row.members=[...evidence.members]
   report.casts++
 }
 archive.photos.sort(sortNewest)
 videos.items.sort(sortNewest)
 return report
}
export function measure(photos,videos){
 const stats=rows=>{
   const byOrigin={},byKind={},seen=new Set()
   let untagged=0,noDay=0,noYear=0,broken=0
   for(const r of rows){
    if(seen.has(r.id)||new Set(r.members).size!==r.members.length)throw Error('Duplicate record or member: '+r.id)
    seen.add(r.id)
    if(!r.members.length){
     untagged++
     const source=r.origin||r.kind
     byOrigin[source]=(byOrigin[source]||0)+1
     byKind[r.kind]=(byKind[r.kind]||0)+1
    }
    if(!r.date){noDay++;if(!r.year)noYear++}
    if(r.unavailable)broken++
   }
   return {total:rows.length,untagged,byOrigin,byKind,noDay,noYear,broken}
 }
 return {schema:1,photos:stats(photos),videos:stats(videos),matchedFrames:photos.filter(p=>p.sameAs).length}
}
