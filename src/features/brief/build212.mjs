// Build a small public index. No member preferences or visitor data enter this file.
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

const day=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const kst=ms=>new Date(ms+32400000).toISOString().slice(0,10)
const order=(a,b)=>b.date.localeCompare(a.date)||b.at-a.at||a.id.localeCompare(b.id)
const kinds=['photo','video','objekt']
const cut=200
function compress(kind,rows,reveals,now){
 const seen=new Set(),list=[]
 for(const r of rows){
  if(!r||r.unavailable||r.sameAs||!day(r.date)||r.date>kst(now)||typeof r.id!=='string'||!r.id||!r.title||r.id.length>160)continue
  const published=kind==='video'&&r.published?.includes('T')?Date.parse(r.published):NaN
  if(Number.isFinite(published)&&published>now)continue
  if(kind==='video'&&!/^[\w-]{11}$/.test(r.id))continue
  const title=String(r.title).replace(/\s+/gu,' ').trim().slice(0,190)
  if(!title)continue
  const aliases=kind==='video'?(r.alternateIds??[]):[]
  if(seen.has(r.id)||aliases.some(id=>seen.has(id)))continue
  seen.add(r.id);aliases.forEach(id=>seen.add(id))
  const trusted=r.memberBasis!=='title'&&r.descriptionState!=='roster'&&r.descriptionState!=='review'
  const ids=trusted?[...new Set(r.members)].filter(id=>reveals.has(id)&&reveals.get(id)<=r.date):[]
  list.push({kind,id:r.id,date:r.date,title,ids:ids.length<24?ids:[],at:Number.isFinite(published)?published:0})
 }
 return list.sort(order)
}
export function publish212({archive,videos,members,old,previous,now}){
 const reveals=new Map(members.map(m=>[m.id,m.reveal]))
 const result={schema:1,rows:[]}
 const inputs=[archive.photos,videos.items,archive.objekts]
 const stored=new Map((previous?.schema===1?previous.rows:[]).map(r=>[r.kind+':'+r.id,r]))
 kinds.forEach((kind,i)=>{
  const src=inputs[i],base=old?.[i]
  const before=base&&new Set(base.filter(r=>!r.unavailable).flatMap(r=>[r.id,...(kind==='video'?r.alternateIds??[]:[])]))
  const list=compress(kind,src,reveals,now)
  if(!list.length)throw Error('No verified '+kind+' for the personal briefing')
  // Older uploads may be indexed after their publication day. Keep their arrival
  // priority over the archive tail across rebuilds without redating the work.
  const arrivals=[]
  for(const row of list){
   const prev=stored.get(kind+':'+row.id)
   const added=prev?.added||(before&&!before.has(row.id)?now:0)
   if(added){row.added=added;arrivals.push(row)}
  }
  arrivals.sort((a,b)=>b.added-a.added||order(a,b))
  const byId=new Map([...list.slice(0,cut),...arrivals.slice(0,cut)].map(r=>[r.id,r]))
  result.rows.push(...byId.values())
 })
 return result
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dir='public/data/',path=dir+'brief212.json'
 const read=p=>JSON.parse(readFileSync(p,'utf8'))
 const fromGit=name=>JSON.parse(execFileSync('git',['show','HEAD:'+dir+name+'.json'],{maxBuffer:160*1024*1024,encoding:'utf8',stdio:['ignore','pipe','ignore']}))
 let old
 if(existsSync('.git')){
  try{const ar=fromGit('archive');old=[ar.photos,fromGit('videos').items,ar.objekts]}
  catch{console.warn('Prior media tree unavailable, using the verified release window')}
 }
 const doc=publish212({archive:read(dir+'archive.json'),videos:read(dir+'videos.json'),members:read('src/data/core.json').members,
    previous:existsSync(path)?read(path):undefined,old,now:Date.now()})
 const body=JSON.stringify(doc)
 if(Buffer.byteLength(body)>1350000)throw Error('Briefing index exceeds budget')
 writeFileSync(path+'.tmp',body);renameSync(path+'.tmp',path)
 console.log('21.2 index',doc.rows.length,'records',Buffer.byteLength(body),'bytes')
}
