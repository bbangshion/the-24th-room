// Persist only public publication timestamps. Never infer a shoot date, singer or performance.
const idOK=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id)
function canonical(value,now){
 if(typeof value!=='string'||!/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value))return
 const at=Date.parse(value)
 if(!Number.isFinite(at)||at>now||at<Date.UTC(2005,0,1))return
 const iso=new Date(at).toISOString()
 if(iso.slice(0,19)!==value.slice(0,19))return
 return iso
}
export async function repairDates216(items,old,key,fetcher=fetch,now=Date.now()){
 const saved=new Map(old.filter(r=>r.dateBasis==='published'&&!r.unavailable).map(r=>[r.id,r.published]))
 const restored=new Map(),needed=new Map()
 const apply=(r,stamp)=>{
  if(!stamp)return false
  const day=new Date(Date.parse(stamp)+32400000).toISOString().slice(0,10)
  r.date=day;r.published=stamp;r.dateBasis='published'
  restored.set(r.id,stamp);return true
 }
 for(const row of items){
  if(row.date||row.unavailable||row.sameAs||!idOK(row.id)||row.dateBasis==='title')continue
  if(!apply(row,canonical(row.published??saved.get(row.id),now)))needed.set(row.id,row)
 }
 const report={kept:restored.size,missing:needed.size,added:0,failed:0}
 if(!key||!needed.size)return report
 // Bound quota to two list calls even if a source disappears.
 const ids=[...needed.keys()].sort(),start=Math.floor(now/86400000)*100%ids.length
 const pick=ids.slice(start).concat(ids.slice(0,start)).slice(0,100)
 for(let i=0;i<pick.length;i+=50){
  const batch=pick.slice(i,i+50)
  const url=new URL('https://www.googleapis.com/youtube/v3/videos')
  url.search=new URLSearchParams({part:'snippet,status',fields:'items(id,snippet(publishedAt,liveBroadcastContent),status(privacyStatus))',id:batch.join(',')})
  try{
   const r=await fetcher(url,{signal:AbortSignal.timeout(9000),redirect:'error',headers:{'X-Goog-Api-Key':key}})
   if(!r.ok||Number(r.headers.get('content-length'))>125000)throw Error()
   const text=await r.text()
   if(text.length>125000)throw Error()
   const raw=JSON.parse(text).items
   if(!Array.isArray(raw)||raw.length>batch.length||new Set(raw.map(x=>x?.id)).size!==raw.length||raw.some(x=>!batch.includes(x?.id)))throw Error()
   for(const x of raw){
    if(x.status?.privacyStatus!=='public'||x.snippet?.liveBroadcastContent!=='none')continue
    if(apply(needed.get(x.id),canonical(x.snippet?.publishedAt,now)))report.added++
   }
  }catch{report.failed++;console.warn('::warning::영상 게시일을 확인하지 못해 날짜를 비워 두었습니다');break}
 }
 console.log('Verified publication dates',report)
 return report
}
