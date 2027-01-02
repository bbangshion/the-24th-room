import {validDay} from '../../app/dates'
import {memberIndex} from '../../data/catalog'
import type {MemberId, Photo, Video} from '../../data/model'
import {kstMinute} from '../archive/activity186'

export const priorities=['all','photo','video','stage','parts'] as const
export type Priority=typeof priorities[number]
export type Preferences=Partial<Record<MemberId,Priority>>
export function readPriorities(value:unknown):Preferences{
 const result:Preferences={}
 if(value&&typeof value==='object')for(const [id,v] of Object.entries(value)){
  if(memberIndex.has(id as MemberId)&&priorities.includes(v))result[id as MemberId]=v
 }
 return result
}

const sources=new Set(['explorer','episode','official','description'])
type Row={video:Video;cast:MemberId[]}
const available=(v:Video,stamp:string)=>{
 if(v.unavailable||!v.date||v.date>stamp.slice(0,10)||!validDay(v.date))return false
 const when=v.published?.includes('T')?Date.parse(v.published):NaN
 return !Number.isFinite(when)||kstMinute(when)<=stamp
}
const afterReveal=(id:MemberId,date:string)=>date>=(memberIndex.get(id)?.reveal??'9999')
const newest=(a:Row,b:Row)=>(b.video.date!).localeCompare(a.video.date!)||
 (b.video.published||'').localeCompare(a.video.published||'')||a.video.id.localeCompare(b.video.id)

// Members appearing in the same upload do not necessarily share a shot.
// Mentions, all-member rosters and title matches never establish a pair.
export function fourArchive(videos:readonly Video[],favorites:readonly MemberId[],stamp:string){
 const ids=[...new Set(favorites)].filter(id=>memberIndex.has(id)).slice(0,4)
 const all:Row[]=[],shared:Row[]=[],seen=new Set<string>()
 for(const video of videos){
  if(!video.members.length||video.members.length>=24||video.memberBasis==='title'||
     video.descriptionState==='roster'||video.descriptionState==='review'||!ids.some(id=>video.members.includes(id))||
     !available(video,stamp))continue
  const cast=ids.filter(id=>video.members.includes(id)&&afterReveal(id,video.date!))
  if(!cast.length||seen.has(video.id)||video.alternateIds?.some(id=>seen.has(id)))continue
  seen.add(video.id)
  video.alternateIds?.forEach(id=>seen.add(id))
  const row={video,cast}
  all.push(row)
  if(cast.length>=2&&(sources.has(video.memberBasis||'')||video.broadcast))shared.push(row)
 }
 all.sort(newest)
 shared.sort(newest)
 const pairs=ids.flatMap((left,n)=>ids.slice(n+1).map(right=>({
  left,right,key:left+'-'+right,rows:shared.filter(row=>row.cast.includes(left)&&row.cast.includes(right))
 })))
 return {all,shared,pairs}
}

export function personalPhotos(photos:readonly Photo[],id:MemberId,today:string){
 const kept=new Set<string>()
 return photos.filter(p=>p.members.length===1&&p.members[0]===id&&p.image&&!p.sameAs&&!p.unavailable&&
   validDay(p.date)&&p.date<=today&&afterReveal(id,p.date))
   .sort((a,b)=>b.date!.localeCompare(a.date!)||a.id.localeCompare(b.id))
   .filter(p=>{
    if(kept.has(p.id)||kept.has(p.image!))return false
    kept.add(p.id);kept.add(p.image!)
    return true
   })
}

export function withAtLeast(archive:ReturnType<typeof fourArchive>,threshold:number){
 if(threshold<=2)return archive
 const matches=(row:Row)=>row.cast.length>=threshold
 return {...archive,shared:archive.shared.filter(matches),pairs:archive.pairs.map(p=>({...p,rows:p.rows.filter(matches)}))}
}
