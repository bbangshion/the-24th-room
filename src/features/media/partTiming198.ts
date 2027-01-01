import {bits,cap,type Cut} from './mvParts197.ts'

export type Anchor=[part:number,at:number]
type Guide={order:number[][];weights:number[]}

// Only explicit corrections are persisted. They are keyed by the exact edition.
// Part 0 marks the first voice, part N marks the start of the outro.
export function readAnchors(data:unknown,n:number,duration=cap):Anchor[]{
  if(!Array.isArray(data)||data.length>n+1)return []
  let prior=-1,last=-1
  for(const pair of data){
    if(!Array.isArray(pair)||pair.length!==2)return []
    const [index,at]=pair
    if(!Number.isInteger(index)||index<=prior||index>n||!Number.isSafeInteger(at)||at<0||at<=last||
      at<index||duration-at<n-index||at-last<index-prior)return []
    prior=index;last=at
  }
  return data
}
export function pinPart(anchors:Anchor[],index:number,at:number,n:number,duration:number){
  const merged:Anchor[]=[...anchors.filter(([i])=>i!==index),[index,at]]
  merged.sort((a,b)=>a[0]-b[0])
  return readAnchors(merged,n,duration).length?merged:null
}

// Map credit lengths to the *reported* playback duration. Interpolate only
// between adjacent anchors, so a later adjustment keeps earlier anchors fixed.
export function previewParts(guide:Guide|undefined,duration:number,anchors:Anchor[]=[]):Cut[]{
  if(!guide||!Number.isSafeInteger(duration)||duration<1000||duration>=cap)return []
  const {order,weights}=guide,n=order.length
  if(!n||weights.length!==n||weights.some(w=>!Number.isSafeInteger(w)||w<1))return []
  const stops=readAnchors(anchors,n,duration).slice()
  if(stops[0]?.[0]!==0)stops.unshift([0,0])
  if(stops.at(-1)?.[0]!==n)stops.push([n,duration])
  const cuts:Cut[]=[]
  for(let k=1;k<stops.length;k++){
    const [from,start]=stops[k-1],[to,end]=stops[k]
    const size=weights.slice(from,to).reduce((a,b)=>a+b,0)
    let used=0
    for(let i=from;i<to;i++){
      const boundary=start+Math.round((end-start)*used/size)
      const at=Math.min(end-(to-i),Math.max((cuts.at(-1)?.[0]??-1)+1,boundary))
      cuts.push([at,bits(order[i]),i+1])
      used+=weights[i]
    }
  }
  cuts.push([stops.at(-1)![1],0,n])
  return cuts
}
