import posts from './roomIndex190.mjs'
import {sortNewest} from './records.mjs'

// Only reviewed public posts. The first tag identifies whose Room post was shared.
// Guest tags describe the whole post and are not per-image appearance credits.
const prefix='gallery7-room190-'
const accounts=new Set(['gapyeonghaus','S21Base'])
export function roomPhotos(photos,members,day,rows=posts){
 const list=photos.filter(p=>!p.id.startsWith(prefix))
 const roster=new Map(members.map(m=>[m.id,m]))
 const ids=new Set(),keys=new Set(),sources=new Set(),existing=new Set()
 for(const p of list){
  const x=p.source?.match(/^https:\/\/(?:www\.)?(?:twitter|x)\.com\/\w+\/status\/(\d+)/i)
  if(x)sources.add(x[1])
  for(const url of [p.image,p.high,p.original]){
   const key=url?.match(/^https:\/\/pbs\.twimg\.com\/media\/([\w-]+)/)
   if(key)existing.add(key[1])
  }
 }
 for(const [member,en,date,account,post,tagged,files] of rows){
  const person=roster.get(member)
  if(!person||person.en!==en||!accounts.has(account)||!/^\d{19}$/.test(post)||ids.has(post)||
    !Array.isArray(tagged)||new Set(tagged).size!==tagged.length||tagged.some(id=>id===member||!roster.has(id))||
    !Array.isArray(files)||files.length>20||!files.some(Boolean))throw Error('Check public Room source '+post)
  ids.add(post)
  const ms=Number((BigInt(post)>>22n)+1288834974657n)+9*3600000
  const posted=new Date(ms).toISOString().slice(0,10)
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||new Date(date).toISOString().slice(0,10)!==date||
    Math.abs(Date.parse(date)-Date.parse(posted))>4*86400000||date<person.reveal)throw Error('Check Room date '+post)
  const source='https://x.com/'+account+'/status/'+post
  for(const [i,file] of files.entries()){
   // Null entries maintain the original order when a frame was excluded.
   if(file===null)continue
   const match=file.match(/^([\w-]{12,24})\.(jpg|png|jpeg)$/)
   if(!match||keys.has(match[1]))throw Error('Check Room photo '+post)
   const [,key,format]=match
   keys.add(key)
   if(date>day||posted>day||sources.has(post)||existing.has(key))continue
   const url='https://pbs.twimg.com/media/'+key+'?format='+format+'&name='
   list.push({
    id:prefix+post+'-'+String(i+1).padStart(2,'0'),kind:'photo',date,year:date.slice(0,4),
    members:[member],title:'COSMO Room #'+en+'　'+(i+1)+'/'+files.length,
    credit:'COSMO Room · X @'+account,reference:true,origin:'cosmo-room',collection:'x-post',
    roomPost:{posted,tagged},source,image:url+'small',high:url+'large',original:url+'orig'
   })
  }
 }
 return list.sort(sortNewest)
}
