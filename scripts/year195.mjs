import {readFileSync,readdirSync} from 'node:fs'
import {extras194} from './lib/guideIndex194.mjs'
import {makeTagReader192} from '../src/data/socialTags192.ts'

const read=name=>JSON.parse(readFileSync(name+'.json','utf8'))
const is26=d=>/^2026-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const yt=id=>'https://www.youtube.com/watch?v='+id
const kst=stamp=>new Date(Date.parse(stamp)+32400000).toISOString().slice(0,10)
const clean=s=>String(s??'').replace(/\s*·\s*/gu,'  ').replace(/\s+/gu,' ').trim()
const unique=arr=>[...new Set(arr)]
const memberIds=ids=>unique((ids??[]).map(n=>Number(String(n).replace(/^S/,''))).filter(n=>n>=1&&n<=24)).sort((a,b)=>a-b)
const linkKey=url=>{
 const ig=url?.match(/instagram\.com\/(?:p|reels?)\/([\w-]+)/)
 if(ig)return 'ig'+ig[1]
 const post=url?.match(/(?:twitter|x)\.com\/[^/]+\/status\/(\d+)/)
 if(post)return 'x'+post[1]
 return url
}
const order='tour release award stage music broadcast signal live log badge cosmo fan gravity date change mv base video news short cam fanclip social photo objekt'.split(' ')
export function year195(videos=read('public/data/videos').items){
 const extra=read('scripts/yearExtras195')
 const review=read('scripts/review1951')
 const limited=new Set(review.limited)
 const clipTypes=['video','mv','fanclip','cam','short','base','signal','live','badge']
 extra.events.push(...review.events)
 const core=read('src/data/core')
 const posts=read('public/data/archive')
 const list=[],seen=new Map()
 function add(r,key){
  if(!is26(r.d))return
  const m=memberIds(r.m)
  if(key&&seen.has(key)){
   const prev=seen.get(key)
   prev.m=memberIds([...(prev.m||[]),...m])
   return
  }
  const u=r.u.replace(/^http:/,'https:')
  if(!/^https:\/\//.test(u))throw Error('Missing source '+r.t)
  const row={d:r.d,k:r.k,t:clean(r.t),u}
  if(m.length)row.m=m
  if(r.b)row.b=clean(r.b)
  if(r.a?.length)row.a=r.a
  if(key)seen.set(key,row)
  list.push(row)
 }
 for(const r of extra.events)if(!clipTypes.includes(r.k)&&r.k!=='social')add(r)
 for(const member of core.members){
  add({d:'2026-'+member.birth.slice(5),k:'date',t:member.ko+' 생일',m:[member.id],u:core.officialProfile})
 }
 for(const r of core.releases){
  if(!is26(r.date))continue
  const songs=r.tracks.map(s=>s.title)
  const title=r.title==='Andless'?'LOVE&POP pt.2   Andless':r.title
  add({d:r.date,k:'release',t:title,u:r.source,b:[r.artist,r.kind,songs.length>1?songs.join(' / '):''].filter(Boolean).join('   '),m:r.members})
 }
 const episode=new Map()
 for(const season of read('public/data/badge-war').seasons){
  for(const e of season.episodes)if(is26(e.date)){
   episode.set(e.id,'배지전쟁 4 '+(season.id==='s4'?'EP.'+e.number+' ':season.id==='mvp'?'외전 WHO’S MVP '+e.number+' ':'')+e.title)
  }
 }
 for(const r of read('src/data/airings')){
  if(!is26(r.date))continue
  const clips=[['무대',r.stage],['단체',r.group],['직캠',r.focus]].filter(([,id])=>id&&/^[\w-]{11}$/.test(id))
  if(clips.length)add({d:r.date,k:'music',t:r.show+'   '+r.songs.join(' / '),u:yt(clips[0][1]),b:'방송일',a:clips.slice(1).map(([n,id])=>[n,yt(id)])})
 }
 for(const r of read('public/data/gravity').items){
  if(!r.start||!is26(kst(r.start)))continue
  add({d:kst(r.start),k:'gravity',t:r.title,u:r.source,m:r.members,b:'Gravity   KST '+kst(r.start)+(r.end?' ~ '+kst(r.end):'')})
 }
 // A next-year upload linked on its broadcast stays there even when a sync
 // replaces its publication day with the previous year's performance day.
 const laterUploads=new Map(extras194.filter(([,day])=>day>'2026-12-31').map(([id])=>[yt(id),id]))
 const videoKeys=new Set()
 for(const event of list)if(event.k==='broadcast'){
  for(const [,url] of event.a||[])if(laterUploads.has(url))videoKeys.add(laterUploads.get(url))
 }
 for(const r of videos){
  // Keep performances on their local day, including older recordings posted this year.
  const fix=review.dates[r.id]
  const published=r.published&&Number.isFinite(Date.parse(r.published))?kst(r.published):''
  const day=is26(r.date)?r.date:fix?.[0]||published
  if(!is26(day)||r.unavailable||limited.has(r.id))continue
  const aliases=[r.id,...(r.alternateIds||[])]
  if(aliases.some(i=>videoKeys.has(i)))continue
  aliases.forEach(id=>videoKeys.add(id))
  const k=r.kind==='signal'?(/SIGNAL LIVE/i.test(r.title)?'live':'signal'):episode.has(r.id)?'badge':
   r.kind==='fancam'?'cam':r.kind==='fan'?'fanclip':r.shortForm?'short':r.catalogGenre==='secretbase'?'base':r.catalogGenre==='mv'?'mv':'video'
  const t=episode.has(r.id)&&r.kind==='signal'?episode.get(r.id)+'   '+r.title.replace(/^프롤로그.*비하인드 [12]$/,''):episode.get(r.id)??r.title
  const basis=!is26(r.date)?fix?.[1]||[r.date&&r.date+' 촬영',published+' 게시'].filter(Boolean).join('   '):r.id==='igPL-IVytAs'?'1월 8일 생방송   1월 9일 게시':r.dateBasis==='title'?'직캠 제목 기준':r.dateBasis==='published'?'게시일':r.signalGuide?'SIGNAL #'+r.signalGuide.no:''
  const b=[basis,r.channel].filter(Boolean).join('   ')
  const m=unique([...(r.members||[]),...(r.tagged||[]),...(extra.credits[r.id]||[])])
  add({d:r.id==='igPL-IVytAs'?'2026-01-08':day,k,t:fix?.[2]||t,u:yt(r.id),m,b},'yt'+r.id)
 }
 for(const r of extra.events.filter(e=>clipTypes.includes(e.k))){
  const id=r.u.split('v=')[1]
  if(!videoKeys.has(id)){
   add(r,'yt'+id)
   videoKeys.add(id)
  }
 }
 const tag=makeTagReader192(core.members),dir='public/data/instagram-history'
 const insta=readdirSync(dir).filter(f=>/^2026-\d\d\.json$/.test(f)).sort().flatMap(f=>read(dir+'/'+f.slice(0,-5)).items)
 for(const r of [...insta,...read('public/data/instagram').items]){
  if(!is26(r.day))continue
  const kind=r.kind==='video'?'Instagram Reel':'Instagram'
  const t=clean((r.caption||'').split(/\n|https?:/)[0].replace(/#tripleS\b.*/i,'')).slice(0,84)
  add({d:r.day,k:'social',t:t||kind+'   '+r.id,u:r.permalink,m:tag(r.caption||''),b:kind},linkKey(r.permalink))
 }
 for(const r of extra.events.filter(e=>e.k==='social'))add(r,linkKey(r.u))
 const groups=new Map(),editions=new Map()
 for(const p of posts.photos){
  if(!is26(p.date)||!p.source||!/^https?:\/\//.test(p.source))continue
  const lk=linkKey(p.source)
  const key=lk.startsWith('ig')||lk.startsWith('x')?lk:'photo'+p.date+lk
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(p)
 }
 for(const [key,photos] of groups){
  const p=photos[0]
  const t=p.title.replace(/(?:\s*[·　]\s*\d+(?:\/\d+)?|\s+\d+\/\d+)$/,'')
  const b=(p.origin==='official-blog'?'공식 블로그 게시일':p.credit||'Photo')+'   '+photos.length+'장'
  const original=seen.get(key)
  if(original){
   original.b=clean([original.b,photos.length+'장'].join('   '))
   original.m=memberIds([...(original.m||[]),...photos.flatMap(x=>x.members||[])])
   original.gallery=true
   continue
  }
  // The post ID contains the UTC timestamp. A gallery date can precede the KST day.
  const stamp=/^x\d{17,20}$/.test(key)?Number(BigInt(key.slice(1))>>22n)+1288834974657:0
  const d=stamp?new Date(stamp+32400000).toISOString().slice(0,10):p.date
  add({d,k:'photo',t,u:p.source,m:photos.flatMap(x=>x.members||[]),b:d===p.date?b:b+'   한국 게시일'},key)
 }
 // Some official journal posts have no separate gallery card.
 const blogRoot='https://www.triplescosmos.com/channels/L2NoYW5uZWxzLzIyODk2/B00001/posts/'
 for(const entry of read('content/official-blog').posts){
  if(!is26(entry.published))continue
  const u=blogRoot+entry.slug
  const key='photo'+entry.published+u
  if(!seen.has(key))add({k:'photo',t:entry.title,d:entry.published,u,b:'공식 블로그 게시일'},key)
 }
 for(const o of posts.objekts){
  if(!is26(o.date)||!o.source)continue
  const key=[o.date,o.season,o.klass].join('/')
  if(!editions.has(key))editions.set(key,[])
  editions.get(key).push(o)
 }
 for(const group of editions.values()){
  const o=group[0],codes=unique(group.map(x=>x.serial)).sort()
  add({d:o.date,k:'objekt',t:o.season+'   '+o.klass+'   '+codes.join(' / '),m:group.flatMap(x=>x.members||[]),u:o.source,b:'도감 등록일   '+group.length+'장   대표 카드'})
 }
 for(const ref of review.related){
  const r=list.find(e=>e.d===ref.d&&e.k===ref.k&&e.u===ref.u)
  if(!r)continue
  if(ref.title)r.t=ref.title
  if(ref.caption)r.b=ref.caption
  const links=r.a??=[]
  for(const pair of ref.a)if(!links.some(([,u])=>u===pair[1])&&pair[1]!==r.u)links.push(pair)
 }
 const months=Array.from({length:12},()=>[])
 list.sort((a,b)=>a.d.localeCompare(b.d)||order.indexOf(a.k)-order.indexOf(b.k))
 for(const r of list)months[Number(r.d.slice(5,7))-1].push(r)
 const index={names:core.members.map(m=>[m.ko,m.en,m.ja]),stats:months.map(rows=>{
  const counts={}
  for(const row of rows)counts[row.k]=(counts[row.k]||0)+1
  return counts
 })}
 return {index,months}
}

// Vite only fetches a month's chunk when the reader opens it.
export function yearPlugin195(){
 let year
 const id='virtual:year195'
 return {
  name:'wav-year-195',
  resolveId(name){if(name===id||name.startsWith(id+'/'))return '\0'+name},
  load(name){
   if(!name.startsWith('\0'+id))return
   year??=year195()
   if(name==='\0'+id){
    const loaders=year.months.map((_,i)=>"()=>import('"+id+"/"+i+"').then(m=>m.default)")
    return 'export default {index:'+JSON.stringify(year.index)+',loaders:['+loaders.join(',')+']}'
   }
   const rows=year.months[Number(name.split('/').pop())]
   return 'export default JSON.parse('+JSON.stringify(JSON.stringify(rows))+')'
  }
 }
}
