import {readFile} from 'node:fs/promises'
import {blocked,titleMembers} from './castRules.mjs'
import {kstDate,clean} from './records.mjs'
import {channel} from '../../content/curation.mjs'
const queries=['트리플에스 음악방송 직캠','tripleS concert fancam','트리플에스 라디오','트리플에스 예능','tripleS KCON Japan','트리플에스 축제 직캠','tripleS world tour','tripleS LOVElution','tripleS EVOLution','tripleS VV','tripleS msnz','트리플에스 팬콘','tripleS interview','트리플에스 배지전쟁']
export async function additions(old,members,day,key,officialIndex=[]){
 const ids=new Set(old.flatMap(x=>[x.id,...x.alternateIds||[]]))
 const fingerprint=x=>[x.channel,x.title].join('|').normalize('NFKC').toLowerCase().replace(/\s+/g,'')
 const seen=new Set(old.map(fingerprint)),rows=[]
 function add(x){
  if(!/^[\w-]{11}$/.test(x.id)||ids.has(x.id)||!x.title||!x.date||x.date>day||seen.has(fingerprint(x)))return
  ids.add(x.id);seen.add(fingerprint(x));rows.push(x)
 }
 for(const x of JSON.parse(await readFile(new URL('../../content/video-expansion.json',import.meta.url),'utf8')))add(x)
 if(!key)return rows
 const slot=Math.floor(Date.now()/21600000)
 async function api(method,params){
  const url=new URL('https://www.googleapis.com/youtube/v3/'+method)
  url.search=new URLSearchParams({...params,maxResults:'50'})
  const r=await fetch(url,{redirect:'error',headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error('YouTube unavailable')
  return (await r.json()).items
 }
 const pending=officialIndex.filter(x=>!ids.has(x.id)&&!/signal|시그널|secret[ _-]*base/i.test(x.title))
 const batches=[null]
 if(pending.length>500){const start=(slot*499)%pending.length;pending.push(...pending.splice(0,start))}
 for(let i=0;i<Math.min(pending.length,500);i+=50)batches.push(pending.slice(i,i+50))
 for(const official of batches)try{
  const hits=official?official:await api('search',{part:'snippet',type:'video',q:queries[slot%queries.length],order:Math.floor(slot/queries.length)%2?'date':'relevance',videoEmbeddable:'true'})
  const batch=hits.map(x=>official?x.id:x.id.videoId).filter(id=>id&&!ids.has(id))
  if(!batch.length)continue
  for(const {id,snippet:s,status,contentDetails} of await api('videos',{part:'snippet,status,contentDetails',id:batch.join(',')})){
   if(!status.embeddable||status.privacyStatus!=='public'||status.uploadStatus!=='processed'||s.liveBroadcastContent!=='none')continue
   const title=clean(s.title),own=s.channelId===channel
   if(official&&!own||blocked.test(title)||blocked.test(s.channelTitle))continue
   if(!own&&(!/트리플에스|\btripleS\b|トリプルエス/i.test(title)||!/방송|캠|무대|예능|팬콘|콘서트|공연|축제|배지전쟁|라디오|인터뷰|fancam|concert|live|tour|festival|kcon|radio|interview|stage|badge war|チッケム/i.test(title)||/reaction|reupload|리액션|재업|커버댄스|dance cover|fan edit/i.test(title)))continue
   if(own&&/signal|시그널/i.test(title))continue
   const shortForm=own&&(/#shorts\b/i.test(title)||/#tripleS/i.test(title)&&/^PT(?:1M|2M)?(?:\d+S)?$/.test(contentDetails.duration))
   const ids=titleMembers(title,members,kstDate(s.publishedAt),own)
   add({id,title,channel:s.channelTitle,date:kstDate(s.publishedAt),dateBasis:'published',members:ids,...(ids.length?{memberBasis:'title'}:{}),official:own,shortForm,kind:own?'official':/직캠|fancam|チッケム/i.test(title)?'fancam':'fan'})
  }
 }catch{console.warn('Video discovery unavailable for '+(official?'uploads':'search')+'; retaining saved entries');if(official)break}
 return rows
}
