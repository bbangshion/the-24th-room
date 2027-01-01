import {bits,voices,cap,type Cut} from './mvParts197.ts'
import type {Anchor} from './partTiming198.ts'

export const portion=(mask:number)=>{
  if(!mask)return 0
  if(mask&1)return 3
  const rest=mask&(mask-1)
  return !rest?1:rest&(rest-1)?3:2
}
export function indexAt(rows:Cut[],now:number){
  let lo=0,hi=rows.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(rows[mid][0]<=now)lo=mid+1
    else hi=mid
  }
  return lo-1
}
export function following(rows:Cut[],now:number,member=0){
  const mask=member?bits([member]):0
  let present=!!((rows[indexAt(rows,now)]?.[1]??0)&mask)
  for(let i=indexAt(rows,now)+1;i<rows.length;i++){
    const row=rows[i]
    if(member?(!present&&(row[1]&mask)):row[1])return row
    present=!!(row[1]&mask)
  }
}
// A shared second is counted once on the song clock. A named vocalist keeps
// that second in their own profile, even if a group credit is present too.
export function breakdown(rows:Cut[],now:number,who=0){
  const totals=[0,0,0,0],mine=[0,0,0,0],time=Array<number>(25).fill(0)
  let through=0,best=0,began=-1,runs=0,wait=0,last=-1
  for(let i=0;i<rows.length&&rows[i][0]<now;i++){
    const [at,flags]=rows[i],end=Math.min(now,rows[i+1]?.[0]??now)
    if(at>through)totals[0]+=at-through
    through=end
    const kind=portion(flags),ms=end-at
    totals[kind]+=ms
    if(flags){
      for(let v=flags&~1;v;v&=v-1)time[31-Math.clz32(v&-v)]+=ms
    }
    if(who>0&&flags&(1<<who)){
      if(began<0){
        if(last>=0)wait=Math.max(wait,at-last)
        began=at
        runs++
      }
      mine[kind]+=ms
      best=Math.max(best,end-began)
      last=end
    }else began=-1
  }
  totals[0]+=Math.max(0,now-through)
  const named=time.filter(Boolean)
  const spread=named.length>=2?Math.max(...named)-Math.min(...named):null
  return {totals,mine,time,runs,best,wait:runs>1?wait:null,spread}
}

// An instrumental break between two confirmed starts is independent of the
// relative-length guide. Never insert it into a differently aligned interval.
export type Break=[before:number,at:number]
export function readBreaks(value:unknown,n:number,anchors:Anchor[]):Break[]{
  if(!Array.isArray(value)||value.length>n)return []
  const by=new Map(anchors),valid=new Map<number,number>()
  for(const pair of value){
    if(!Array.isArray(pair)||pair.length!==2)continue
    const [i,at]=pair
    if(!Number.isInteger(i)||i<=0||i>=n||!Number.isSafeInteger(at))continue
    if(at>(by.get(i-1)??Infinity)&&at<(by.get(i)??-1))valid.set(i,at)
  }
  return [...valid].sort((a,b)=>a[0]-b[0])
}
export function withBreaks(base:Cut[],gaps:Break[]):Cut[]{
  if(!gaps.length)return base
  const by=new Map(gaps),rows:Cut[]=[]
  base.forEach((cut,i)=>{
    const at=by.get(i)
    if(at!==undefined&&i>0&&i<base.length-1&&at>base[i-1][0]&&at<cut[0])rows.push([at,0,i])
    rows.push(cut)
  })
  return rows
}
export function moveCut(rows:Cut[],index:number,at:number,duration:number){
  if(!rows[index]||!Number.isSafeInteger(at)||at<0||at>=cap||at>(duration||cap-1)||
    (rows[index][1]&&at===duration)||at<=(rows[index-1]?.[0]??-1)||at>=(rows[index+1]?.[0]??cap))return null
  return rows.map((cut,i):Cut=>i===index?[at,cut[1],cut[2]]:cut)
}
export function reviewWindow(at:number,duration:number){
  return [Math.max(0,at-2000),Math.min(duration||cap-1,at+2000)] as const
}
export const precise=(ms:number)=>String(Math.floor(ms/60000)).padStart(2,'0')+':'+
  String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(Math.floor(ms%1000/10)).padStart(2,'0')

// A correction is bound to an edition, the ordinal position and the original
// cast of that segment. It may never introduce an unrelated member.
export type CreditEdit=[index:number,original:number,chosen:number]
export function creditEdits(data:unknown,order:number[][]):CreditEdit[]{
  if(!Array.isArray(data)||data.length>order.length)return []
  const allowed=bits(order.flat())|1,seen=new Set<number>()
  return data.filter((row):row is CreditEdit=>{
    if(!Array.isArray(row)||row.length!==3)return false
    const [i,previous,mask]=row
    if(!Number.isInteger(i)||i<0||i>=order.length||seen.has(i)||bits(order[i])!==previous||
       !Number.isSafeInteger(mask)||mask<1||mask>=2**25||(mask&allowed)!==mask||previous===mask)return false
    seen.add(i)
    return true
  })
}
export function personalOrder(order:number[][],changes:CreditEdit[]){
  const next=order.slice()
  for(const [i,,mask] of creditEdits(changes,order))next[i]=voices(mask)
  return next
}
