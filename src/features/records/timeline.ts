import type {Photo,Video} from '../../data/model'

export type Moment=Photo|Video
export type Filter={q:string;member:string;with:string;date:string;year:string;era:string;look:string;mode:string;scope:string;order:string;pure:string}
export const empty:Filter={q:'',member:'',with:'',date:'',year:'',era:'',look:'',mode:'',scope:'',order:'',pure:''}
export const recordYear=(x:Moment)=>x.date?.slice(0,4)??(x.kind==='photo'?x.year:'')??''
export function initial(query:URLSearchParams){
 const data={...empty}
 for(const k of Object.keys(data) as (keyof Filter)[])data[k]=(query.get(k)||'').trim().slice(0,125)
 if(data.pure!=='1')data.pure=''
 if(query.get('saved')==='1')data.mode='saved'
 for(const k of ['member','with'] as const)if(!/^S(?:0[1-9]|1\d|2[0-4])$/.test(data[k]))data[k]=''
 if(!data.member||data.with===data.member)data.with=''
 if(data.date&&!/^\d{4}-\d\d-\d\d$/.test(data.date))data.date=''
 if(data.date)data.year=''
 if(data.mode==='saved')data.order='saved'
 if(data.look&&data.mode!=='saved')data.mode='photo'
 if(data.scope==='description'&&(data.mode==='saved'||data.mode==='photo'))data.scope=''
 return data
}
// Only explicit source metadata is considered. Unmarked cross-posts may remain.
const instagram=/instagram|instagr\.am|인스타|인별|cdninstagram|(?:^|[^a-z])(?:ig|insta)(?![a-z])/i
export function pureMedia(item:Moment){
 const metadata=item.kind==='photo'?[item.title,item.source,item.origin,item.credit,item.original,item.image,item.gallery,item.collection].join(' '):[item.title,item.channel].join(' ')
 if(item.unavailable||item.kind==='photo'&&!item.image||instagram.test(metadata))return false
 if(/%[a-f0-9]{2}/i.test(metadata)){
  const decoded=metadata.replace(/(?:%[a-f0-9]{2})+/gi,part=>{try{return decodeURIComponent(part)}catch{return part}})
  return !instagram.test(decoded)
 }
 return true
}
export function result(index:{item:Moment;words:string;looks:string[];pure?:boolean}[],f:Filter,saved:string[]){
 const keep=new Map(saved.map((id,i)=>[id,i]))
 const terms=f.q.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean)
 const found=index.filter(({item:r,words,looks,pure})=>{
  if(f.pure==='1'&&!(pure??pureMedia(r)))return false
  if(f.scope==='description'&&(r.kind==='photo'||r.memberBasis!=='description'||!r.members.length))return false
  if(f.scope==='sourced'&&(r.kind==='photo'?!r.members.length||!r.evidence:!r.members.length||!['episode','official','explorer','description'].includes(r.memberBasis||'')))return false
  if(f.mode==='saved'&&(r.kind!=='photo'||!keep.has(r.id)))return false
  if(f.mode==='photo'&&r.kind!=='photo'||f.mode==='video'&&r.kind==='photo')return false
  if(f.member&&!r.members.some(s=>s===f.member)||f.with&&!r.members.some(s=>s===f.with))return false
  if(f.scope==='pair'&&r.members.length!==2||f.scope==='solo'&&r.members.length!==1||
    f.scope==='unknown'&&r.members.length||f.scope==='nodate'&&r.date||f.scope==='tagged'&&!r.members.length)return false
  if(f.date&&r.date!==f.date||f.year&&recordYear(r)!==f.year||f.era&&r.era!==f.era)return false
  if(f.look&&!looks.includes(f.look))return false
  return terms.every(s=>words.includes(s))
 }).map(x=>x.item)
 // An album may use a different title or publication date. Preserve a match if its other source is filtered out.
 const ids=new Set(found.map(r=>r.id))
 const picked=found.filter(r=>r.kind!=='photo'||!r.sameAs||!ids.has(r.sameAs))
 if(f.mode==='saved'&&f.order==='saved')return picked.sort((a,b)=>keep.get(a.id)!-keep.get(b.id)!)
 return picked.sort((a,b)=>{
  const x=a.date||recordYear(a),y=b.date||recordYear(b)
  if(!x||!y)return x?-1:y?1:0
  if(x===y)return Number(a.kind==='photo')-Number(b.kind==='photo')
  return (f.order==='old'?1:-1)*(x<y?-1:1)
 })
}
