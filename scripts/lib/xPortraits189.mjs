import posts from './xIndex189.mjs'
import {sortNewest} from './records.mjs'

// One reviewed public @triplescosmos photo post per row. Never scrape or infer
// assignments at build time. The date is the post date in Korea, not a shoot date.
export function officialPhotos(photos,members,day,rows=posts){
 const prefix='gallery7-x189-'
 const catalogue=photos.filter(p=>!p.id.startsWith(prefix))
 const roster=new Map(members.map(m=>[m.id,m]))
 const urls=new Set(),sources=new Set(),ids=new Set(),keys=new Set()
 for(const p of catalogue){
  const post=p.source?.match(/^https:\/\/(?:www\.)?(?:twitter|x)\.com\/\w+\/status\/(\d+)/i)
  if(post)sources.add(post[1])
  for(const url of [p.image,p.original,p.high]){
   const file=url?.match(/^https:\/\/pbs\.twimg\.com\/media\/([\w-]+)/)
   if(file)urls.add(file[1])
  }
 }
 for(const [id,post,date,en,ko,files] of rows){
  const m=roster.get(id)
  if(!m||m.en!==en||!ko||!(m.ko===ko||m.ko.slice(1)===ko)
    ||!/^\d{19}$/.test(post)||ids.has(post)||files.length<1||files.length>4)
   throw Error('Review X attribution '+post)
  const kst=Number((BigInt(post)>>22n)+1288834974657n)+9*3600000
  if(date!==new Date(kst).toISOString().slice(0,10)||date<m.reveal)throw Error('Review X date '+post)
  ids.add(post)
  for(const [i,filename] of files.entries()){
   if(filename===null)continue
   const part=filename.match(/^([a-zA-Z0-9_-]{12,24})\.(jpg|png|jpeg)$/)
   if(!part||keys.has(part[1]))throw Error('Review X image '+filename)
   const [,key,ext]=part
   keys.add(key)
   if(date>day||sources.has(post)||urls.has(key))continue
   const url='https://pbs.twimg.com/media/'+key+'?format='+ext+'&name='
   catalogue.push({
    id:prefix+post+'-'+(i+1),kind:'photo',members:[id],date,year:date.slice(0,4),
    title:'#'+ko+' · #'+en+'　'+(i+1)+'/'+files.length,
    origin:'official-x',collection:'x-post',reference:true,credit:'X · @triplescosmos',
    source:'https://x.com/triplescosmos/status/'+post,
    image:url+'small',high:url+'large',original:url+'orig'
   })
  }
 }
 return catalogue.sort(sortNewest)
}
