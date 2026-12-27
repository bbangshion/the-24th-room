import type {Video,Photo,Release} from '../../data/model'

export type Cut=Video & {date:string;broadcast:NonNullable<Video['broadcast']>}
export function showId(date:string,show:string){return 'air-'+date+'-'+show}
export function groupShows(videos:Video[]){
 const grouped=new Map<string,Cut[]>()
 for(const v of videos){
   if(!v.broadcast||!v.date||v.unavailable)continue
   const id=showId(v.date,v.broadcast.show)
   let group=grouped.get(id)
   if(!group){group=[];grouped.set(id,group)}
   if(!group.some(x=>x.id===v.id))group.push(v as Cut)
 }
 const priority={stage:0,group:1,focus:2}
 return [...grouped].map(([id,clips])=>{
   clips.sort((a,b)=>priority[a.broadcast.cut]-priority[b.broadcast.cut]||
     Number(!!a.broadcast.edition)-Number(!!b.broadcast.edition)||(a.members[0]||'').localeCompare(b.members[0]||''))
   const first=clips[0]
   return {id,date:first.date,show:first.broadcast.show,clips,songs:[...new Set(clips.map(x=>x.broadcast.song))]}
 }).sort((a,b)=>b.date.localeCompare(a.date)||a.show.localeCompare(b.show))
}
export type Show=ReturnType<typeof groupShows>[number]
const trackKey=(s:string)=>s.normalize('NFKC').replace(/[’‘]/g,"'").trim().toLowerCase()
export function musicFor(event:Show,releases:Release[]){
 const songs=event.songs.map(trackKey)
 return releases.filter(r=>!r.upcoming&&r.kind!=='instrumental').flatMap(r=>r.tracks.filter(t=>songs.includes(trackKey(t.title))).map(t=>({r,t})))
}
// Only use curated source anchors. An upload date alone cannot identify the performance.
const signals:Record<string,string>={
 'air-2023-08-31-엠카운트다운':'hOiDaA7ZSMQ',
 'air-2023-06-29-엠카운트다운':'MAV8VIqk1wU'
}
// A dated gallery filename or a reviewed post from the specific program is required.
// Each event key is also the stable calendar and MY WAV ID.
const files:Record<string,RegExp>={
 'air-2024-11-01-뮤직뱅크':/_naver_music_bank_241101/i,
 'air-2024-05-23-엠카운트다운':/_girls_never_die_mcountdown_240523/i,
 'air-2023-10-18-쇼챔피언':/_invincible_show_champion_231018/i,
 'air-2023-08-30-쇼챔피언':/_girls(?:%27|')_capitalism_show_champion_230830/i,
 'air-2023-07-05-쇼챔피언':/_(?:touch|cherry_talk)_show_champion_230705/i,
 'air-2023-05-04-엠카운트다운':/_cherry_talk_mcountdown_230504/i,
 'air-2023-02-16-엠카운트다운':/_rising_mcountdown_230216/i,
}
const posts:Record<string,string[]>={
 'air-2023-02-28-더 쇼':['sbsmtvtheshow/status/1630396576358342659'],
 'air-2023-02-21-더 쇼':['1627958212954853378','1627958171770949632','1627958264234393600','1627929231027224582'].map(id=>'sbsmtvtheshow/status/'+id),
 'air-2022-11-16-쇼챔피언':['showchampion1/status/1592797363747577856'],
 'air-2022-11-15-더 쇼':['sbsmtvtheshow/status/1592443428935434240'],
}
const galleryKeys=[...Object.keys(files),...Object.keys(posts)]
export function photoFile(id:string){
 const i=galleryKeys.indexOf(id)
 return i<0?'':'show-'+id.slice(4,14)+'-'+(files[id]?'archive':'post')+'.json'
}
export function associated(event:Show,videos:Video[],photos:Photo[]){
 const signal=videos.find(v=>v.id===signals[event.id]&&v.official&&v.kind==='signal'&&v.date===event.date&&v.title.includes('엠카'))
 const found=new Set<string>()
 const images=photos.filter(p=>{
   if(!p.source||p.date!==event.date)return false
   const src=p.source
   const byPost=posts[event.id]?.some(path=>src==='https://x.com/'+path)
   const byFile=files[event.id]?.test(src)&&/^https:\/\/triples\.fandom\.com\/wiki\/File:[^#?/]+_\d{6}(?:_\d+)?\.(?:jpe?g|webp|png)$/i.test(src)
   const key=p.original||p.image
   if((!byFile&&!byPost)||!key||found.has(key))return false
   found.add(key)
   return true
 })
 return {signal,images}
}
