import type {MemberId,Photo} from './model'
import {roomVideo192} from './roomVideo192.ts'

// The compact index contains a single record per post. A missing frame keeps its original slot.
export type SocialRecord192={
 post:string;handle:'triplescosmos'|'gapyeonghaus'|'S21Base';day:string
 owner:MemberId|null;guests:MemberId[];images:(string|null)[];clips:number;archived?:Photo[]
}
export type SocialIndex192={schema:1;posts:SocialRecord192[]}
const id=/^\d{19}$/
const key=/^[\w-]{12,24}\.(jpg|jpeg|png)$/
const member=/^S(?:0[1-9]|1\d|2[0-4])$/
export const posted192=(post:string)=>Number((BigInt(post)>>22n)+1288834974657n)
export const kst192=(post:string)=>new Date(posted192(post)+32400000).toISOString().slice(0,10)
export const source192=(r:SocialRecord192)=>'https://x.com/'+r.handle+'/status/'+r.post

// Some original posts are represented only by a reviewed portrait in the
// catalogue. Preserve the source photo's ID, credit and original image.
const archiveFields=new Set(['id','title','kind','date','members','reference','image','original','source','credit','origin','era','dimension','high','collection','gallery'])
const archivedAsset=(s:unknown)=>typeof s==='string'&&!s.includes('..')&&/^(?:portraits\/dec26\/andless-s\d{2}-1-(?:m|hd)\.webp|https:\/\/(?:pbs\.twimg\.com\/media\/|static\.wikia\.nocookie\.net\/triples\/images\/|res\.cloudinary\.com\/daqjejuta\/image\/upload\/)[\w/.,?=&-]+)$/.test(s)
function archivedFrame(p:Photo,owner:MemberId,day:string,post:string){
 return p?.kind==='photo'&&p.reference===true&&typeof p.id==='string'&&/^(?:photo-[a-f\d]+|portrait-[a-f\d]+|andless-reference-s\d{2})$/.test(p.id)&&
   p.source==='https://x.com/triplescosmos/status/'+post&&p.date===day&&Array.isArray(p.members)&&p.members.length===1&&p.members[0]===owner&&
   archivedAsset(p.image)&&archivedAsset(p.original)&&(p.high===undefined||archivedAsset(p.high))&&
   (p.gallery===undefined||/^https:\/\/(?:jiyeonarchive\.com\/entry\/\d+|triples\.fandom\.com\/wiki\/File:[\w.-]+)$/.test(p.gallery))&&
   typeof p.title==='string'&&typeof p.credit==='string'&&Object.entries(p).every(([k,v])=>archiveFields.has(k)&&(k==='reference'||k==='members'||typeof v==='string'))
}

export function parseSocial192(data:unknown):SocialIndex192|null{
 const feed=data as SocialIndex192
 if(feed?.schema!==1||!Array.isArray(feed.posts)||feed.posts.length>5000)return null
 const posts=new Set<string>(),files=new Set<string>()
 for(const r of feed.posts){
  if(!r||typeof r.post!=='string'||!id.test(r.post)||posts.has(r.post)||
     !['triplescosmos','gapyeonghaus','S21Base'].includes(r.handle)||
     typeof r.day!=='string'||!/^20\d\d-\d\d-\d\d$/.test(r.day)||!Number.isFinite(Date.parse(r.day))||
     new Date(r.day).toISOString().slice(0,10)!==r.day||
     (r.handle==='triplescosmos'?kst192(r.post)!==r.day:Math.abs(Date.parse(kst192(r.post))-Date.parse(r.day))>4*86400000)||
     !(r.handle==='triplescosmos'&&r.owner===null)&&!(typeof r.owner==='string'&&member.test(r.owner))||
     !Array.isArray(r.guests)||r.guests.some(g=>typeof g!=='string'||!member.test(g)||g===r.owner)||
     new Set(r.guests).size!==r.guests.length||!Number.isInteger(r.clips)||r.clips<0||r.clips>20||
     !Array.isArray(r.images)||r.images.length>20||(!r.images.some(Boolean)&&!r.clips&&!r.archived))return null
  if(r.archived!==undefined){
   if(!Array.isArray(r.archived)||!r.archived.length||r.archived.length>20||r.handle!=='triplescosmos'||!r.owner||r.images.length||r.clips)return null
   for(const p of r.archived){
    if(!archivedFrame(p,r.owner,r.day,r.post)||files.has(p.id))return null
    files.add(p.id)
   }
  }
  const approved=roomVideo192.find(v=>v.post===r.post)
  if(r.clips&&(!approved||r.handle!=='gapyeonghaus'||approved.count!==r.clips||approved.day!==r.day||approved.member!==r.owner))return null
  posts.add(r.post)
  for(const file of r.images){
   if(file===null)continue
   if(typeof file!=='string'||!key.test(file)||files.has(file.split('.')[0]))return null
   files.add(file.split('.')[0])
  }
 }
 return feed
}

// Build from the published photo catalogue, never from a new crawl or arbitrary external links.
export function buildSocial192(photos:Photo[],asOf:string):SocialIndex192{
 const rows=new Map<string,SocialRecord192>()
 for(const p of photos){
  if(p.unavailable||!p.date||p.date>asOf||!['official-x','cosmo-room'].includes(p.origin||''))continue
  const m=/^https:\/\/x\.com\/(triplescosmos|gapyeonghaus|S21Base)\/status\/(\d{19})$/.exec(p.source)
  const file=/^https:\/\/pbs\.twimg\.com\/media\/([\w-]{12,24})\?format=(jpg|jpeg|png)&name=orig$/.exec(p.original||'')
  const slot=/　(\d+)\/(\d+)$/.exec(p.title)
  if(!m||!file||!slot||p.members.length>1||(m[1]==='triplescosmos')!==(p.origin==='official-x'))throw Error('Invalid social record '+p.id)
  const index=Number(slot[1])-1,length=Number(slot[2])
  if(index<0||index>=length||length>20)throw Error('Invalid frame position '+p.id)
  if(kst192(m[2])>asOf)continue
  const r:SocialRecord192=rows.get(m[2])??{post:m[2],handle:m[1] as SocialRecord192['handle'],day:p.date,
    owner:p.members[0]??null,guests:p.roomPost?.tagged??[],images:Array(length).fill(null),clips:0}
  if(r.images[index]||r.images.length!==length||r.day!==p.date||r.owner!==(p.members[0]??null)||r.handle!==m[1])throw Error('Conflicting post '+p.id)
  r.images[index]=file[1]+'.'+file[2]
  rows.set(r.post,r)
 }
 for(const p of photos){
  if(p.unavailable||!p.date||p.date>asOf||p.origin==='official-x'||p.members.length!==1)continue
  const post=/^https:\/\/x\.com\/triplescosmos\/status\/(\d{19})$/.exec(p.source)?.[1]
  const owner=p.members[0]
  if(!post||kst192(post)!==p.date||!archivedFrame(p,owner,p.date,post))continue
  const row=rows.get(post)
  if(!row)rows.set(post,{post,handle:'triplescosmos',owner,day:p.date,guests:[],images:[],clips:0,archived:[p]})
  else if(row.archived&&row.owner===owner)row.archived.push(p)
 }
 for(const row of rows.values())row.archived?.sort((a,b)=>a.title.localeCompare(b.title,'ko',{numeric:true}))
 for(const v of roomVideo192){
  if(v.day>asOf||kst192(v.post)>asOf)continue
  const row=rows.get(v.post)??{post:v.post,handle:'gapyeonghaus',owner:v.member,day:v.day,guests:[],images:[],clips:0}
  row.clips=v.count
  rows.set(v.post,row)
 }
 const result=parseSocial192({schema:1,posts:[...rows.values()].sort((a,b)=>b.post.localeCompare(a.post))})
 if(!result)throw Error('Social feed validation failed')
 return result
}

export function socialPhotos192(row:SocialRecord192,en:string,ko:string):Photo[]{
 if(row.archived)return row.archived
 const official=row.handle==='triplescosmos'
 const tag=ko.length===3&&!['카에데','코토네'].includes(ko)?ko.slice(1):ko
 const prefix=official?row.owner?'gallery7-x189-':'gallery7-group192-':'gallery7-room190-'
 return row.images.flatMap((file,index):Photo[]=>{
  if(!file)return []
  const [key,format]=file.split('.')
  const url='https://pbs.twimg.com/media/'+key+'?format='+format+'&name='
  const group=row.post==='2138670299554230720'?'tripleS · Happy New Year 2027':'tripleS'
  const label=official?row.owner?'#'+tag+' · #'+en:group:'COSMO Room #'+en
  return [{id:prefix+row.post+'-'+String(index+1).padStart(official?1:2,'0'),kind:'photo',members:row.owner?[row.owner]:[],
   date:row.day,year:row.day.slice(0,4),source:source192(row),origin:official?'official-x':'cosmo-room',
   credit:(official?'X · @':'COSMO Room · X @')+row.handle,collection:'x-post',reference:true,
   ...(!official?{roomPost:{posted:kst192(row.post),tagged:row.guests}}:{}),title:label+'　'+(index+1)+'/'+row.images.length,
   image:url+'small',high:url+'large',original:url+'orig'}]
 })
}
