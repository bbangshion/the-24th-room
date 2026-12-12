import { boundedText, count, instant, object } from './archiveLive.ts'
import { activityMetrics } from './archivePulse.ts'
import type { ActivityMetric, ObjektActivity } from './archivePulse'
import type { MemberId } from '../types/archive-os'

export interface EditionInfo {
  readonly members:readonly MemberId[]
  readonly season:string
  readonly klass?:string
  readonly serial?:string
  readonly image?:string
}
export interface IndexedCard extends EditionInfo {
  readonly title:string
  readonly original?:string
}
export type RecentCard = ObjektActivity['recent'][number] & {
  readonly tokenId?:string
  readonly detail?:EditionInfo & {readonly tokenId:string}
}
export interface MinuteView {
  readonly schema:1
  readonly chain:'base'
  readonly through:string
  readonly cursor:number
  readonly retrying:boolean
  readonly recent:readonly RecentCard[]
  readonly minute:null|{readonly start:string; readonly events:readonly RecentCard[]; readonly counts:Readonly<Record<ActivityMetric,number>>}
}
const slug=(v:string)=>v.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
const members=(v:unknown):v is MemberId[]=>Array.isArray(v)&&v.length<=24&&v.length===new Set(v).size&&
  v.every(m=>typeof m==='string'&&/^S(0[1-9]|1[0-9]|2[0-4])$/.test(m))
const original=(v:unknown):v is string=>boundedText(v,240)&&(
  /^https:\/\/(?:resources|a6056a84169c4302bbb29edd133b91f1)\.cosmo\.fans\/images\/collection-front-image\/(?:[0-9]+\/)?[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png|avif)$/.test(v)||
  /^https:\/\/imagedelivery\.net\/qQuMkbHJ-0s6rwu8vup_5w\/[a-zA-Z0-9_-]+\/(?:original|[1-4]x)$/.test(v))
function detail(v:unknown):v is RecentCard['detail'] {
  return v===undefined||(object(v)&&members(v.members)&&boundedText(v.tokenId,18)&&/^[1-9]\d*$/.test(v.tokenId)&&
    boundedText(v.season,24)&&/^[a-z0-9]+$/i.test(v.season)&&
    (v.serial===undefined||boundedText(v.serial,20)&&/^[a-z0-9-]+$/i.test(v.serial))&&
    (v.klass===undefined||boundedText(v.klass,40)&&/^[a-z0-9 -]+$/i.test(v.klass))&&
    (v.image===undefined||original(v.image)))
}

export function validMinuteView(v:unknown,now=Date.now()):v is MinuteView {
  if(!object(v)||v.schema!==1||v.chain!=='base'||!instant(v.through)||!count(v.cursor)||typeof v.retrying!=='boolean'||
    !Array.isArray(v.recent)||v.recent.length>12)return false
  const until=Date.parse(v.through)
  if(until>now+60000)return false
  const m=v.minute
  if(m!==null){
    if(!object(m)||!instant(m.start)||Date.parse(m.start)!==Math.floor(until/60000)*60000-60000)return false
    const c=m.counts
    if(!object(c)||!activityMetrics.every(key=>count(c[key]))||!Array.isArray(m.events)||m.events.length>96)return false
    const ids=new Set<string>()
    const totals={sent:0,spun:0,minted:0}
    for(const r of m.events){
      if(!object(r)||!boundedText(r.id,40)||!/^\d+-\d+$/.test(r.id)||ids.has(r.id)||r.units!==1||
        !instant(r.at)||r.at<m.start||Date.parse(r.at)>=Date.parse(m.start)+60000||!boundedText(r.label,160)||
        !boundedText(r.editionId,144)||slug(r.label)!==r.editionId||!boundedText(r.tokenId,18)||
        !/^[1-9]\d*$/.test(r.tokenId)||!detail(r.detail)||r.detail&&r.detail.tokenId!==r.tokenId)return false
      const metric=activityMetrics.find(k=>k===r.metric)
      if(!metric||++totals[metric]>32||totals[metric]>Number(c[metric]))return false
      ids.add(r.id)
    }
  }
  const seen=new Set<string>()
  const sizes=new Map<string,number>()
  for(const r of v.recent){
    if(!object(r)||!boundedText(r.id,40)||!/^\d+-\d+$/.test(r.id)||seen.has(r.id)||r.units!==1||
      !instant(r.at)||Date.parse(r.at)>until||!boundedText(r.label,160)||!boundedText(r.editionId,144)||
      slug(r.label)!==r.editionId||!detail(r.detail)||typeof r.metric!=='string'||!activityMetrics.some(k=>k===r.metric))return false
    seen.add(r.id)
    const n=(sizes.get(r.metric)??0)+1
    if(n>4)return false
    sizes.set(r.metric,n)
  }
  return true
}

export function newerView(prev:MinuteView|undefined,next:MinuteView):MinuteView {
  if(!prev)return next
  if(next.through<prev.through||next.through===prev.through&&next.cursor<prev.cursor||
    prev.recent.length&&!next.recent.length)return prev
  return next
}

// Resolve by exact edition. Never substitute another card of the same member or series.
export const editionKey=(id:string)=>id==='atom01-kr-e-000z'?'atom01-kre-000z':id
export function lookupCard(shard:unknown,row:RecentCard):IndexedCard|undefined {
  const key=editionKey(row.editionId)
  if(!object(shard)||!Object.hasOwn(shard,key))return
  const x=shard[key]
  if(!object(x)||!boundedText(x.title,160)||editionKey(slug(x.title))!==key||editionKey(slug(row.label))!==key||
    !members(x.members)||!boundedText(x.season,32)||!boundedText(x.klass,48)||!boundedText(x.serial,32))return
  const d=row.detail
  if(d&&(d.season.toLowerCase()!==x.season.toLowerCase()||
    d.serial&&d.serial.toLowerCase()!==x.serial.toLowerCase()||
    d.members.length&&x.members.length&&[...d.members].sort().join()!==[...x.members].sort().join()))return
  const image=boundedText(x.image,350)&&/^https:\/\/media\.objekt\.top\/collection-images\/thumbnail\/[a-zA-Z0-9._-]+$/.test(x.image)?x.image:undefined
  return {title:x.title,members:x.members,season:x.season,klass:x.klass,serial:x.serial,image,
    original:original(x.original)?x.original:undefined}
}
