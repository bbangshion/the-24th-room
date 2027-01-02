import {mvCues201} from '../../data/mvCues201.ts'
import {partOrder197} from '../../data/partOrder197.ts'
import {bits,type Cut} from './mvParts197.ts'
import {previewParts,readAnchors,type Anchor} from './partTiming198.ts'
import {withBreaks,type Break} from './partAnalysis199.ts'

const mapOf=(id:string)=>Object.hasOwn(mvCues201,id)?mvCues201[id]:undefined

// Japanese edit has a known runtime but no independent singer timeline.
export const duration201=(id:string)=>id==='QYJROwbyeHQ'?190856:mapOf(id)?.duration

// Never transfer a timeline between language versions or alternative cuts.
export function guide201(id:string){
  const cue=mapOf(id)
  if(cue?.cast)return {order:cue.cast.map(n=>[n]),weights:cue.cast.map((_,i)=>cue.at[i+1]-cue.at[i])}
  return partOrder197(id)
}
export const fineStep=50
export function fine201(value:number){
  return Number.isSafeInteger(value)&&!(value%fineStep)&&Math.abs(value)<=3000?value:0
}
type Plan={source:Cut[];live:Cut[];linked:boolean;early:number;late:number;offset:number}
type Guide={order:number[][];weights:number[]}

// Keep the editor's original indices, including simultaneous credits. Only the
// playback view merges them. An explicit local split takes precedence.
function playRows(source:Cut[],gaps:Break[],silences:[number,number][]){
  const merged:Cut[]=[]
  for(const [at,mask,step] of withBreaks(source,gaps)){
    const last=merged.at(-1)
    if(last&&last[0]===at){
      last[1]|=mask
      last[2]=step
    }else merged.push([at,mask,step])
  }
  for(const [left,right] of silences){
    const i=merged.findIndex(c=>c[0]>left)
    if(i<=0||merged[i][0]<right||!merged[i-1][1]||merged[i-1][0]===left)continue
    const [,mask,step]=merged[i-1]
    const pause:Cut[]=[[left,0,step]]
    if(merged[i][0]>right)pause.push([right,mask,step])
    merged.splice(i,0,...pause)
  }
  return merged
}

// Observed player time is immutable. Only the estimate moves. Unmarked
// transitions are interpolated on the reference timeline between fixed pins.
export function align201(id:string,guide:Guide|undefined,duration:number,points:Anchor[]=[],gaps:Break[]=[],fine=0):Plan{
  const cue=mapOf(id),n=guide?.order.length??0
  if(!guide||!cue||!Number.isSafeInteger(duration)||Math.abs(duration-cue.duration)>1100||cue.at.length!==n+1){
    // Reweighting a different cut to fill the player would invent both a
    // first vocal at time zero and a singer throughout every unmarked break.
    return {source:[],live:[],linked:false,early:0,late:0,offset:0}
  }
  const {at}=cue,anchors=readAnchors(points,n,duration)
  const early=-Math.min(3000,Math.floor(at[0]/fineStep)*fineStep)
  const late=Math.min(3000,Math.floor((duration-at[n-1]-1)/fineStep)*fineStep)
  const offset=Math.min(late,Math.max(early,fine201(fine)))
  const natural=at.map(ms=>Math.min(duration,ms+offset))
  const atIndex=new Map(anchors)
  let source:Cut[]
  // A small local edit must not shift neighbouring singers when it fits.
  const placed=natural.map((ms,i)=>atIndex.get(i)??ms)
  // A shared start is one transition. A single pin moves both credits
  // without marking the second singer as reviewed. Two distinct pins
  // explicitly split them. Keep the same rule when another pin requires
  // re-interpolation, otherwise a duet collapses into a 1 ms solo.
  const sharedStart=(i:number)=>at[i]===at[i-1]&&(!atIndex.has(i)||!atIndex.has(i-1))
  for(let i=1;i<n;i++){
    if(sharedStart(i))placed[i-1]=placed[i]=atIndex.get(i)??placed[i-1]
  }
  if(placed.every((ms,i)=>!i||ms>placed[i-1]||ms===placed[i-1]&&sharedStart(i))){
    source=guide.order.map((group,i)=>[placed[i],bits(group),i+1])
    source.push([placed[n],0,n])
  }else{
    const pins=anchors.slice()
    const [first,start]=pins[0],[last,end]=pins.at(-1)!
    if(first)pins.unshift([0,Math.min(natural[0],start-first)])
    if(last<n)pins.push([n,Math.max(natural[n],end+n-last)])
    const weights=guide.order.map((_,i)=>Math.max(1,at[i+1]-at[i]))
    source=previewParts({order:guide.order,weights},duration,pins)
    for(let i=1;i<n;i++){
      if(sharedStart(i))source[i-1][0]=source[i][0]=atIndex.get(i)??source[i-1][0]
    }
  }
  // In-film interruptions can fall inside a sustained credit. Stop and
  // resume that same singer. An explicit personal break always wins.
  const silences:[number,number][]=[]
  for(const [left,right] of cue.gaps){
    const i=at.findIndex(ms=>ms>left)
    if(i<=0||gaps.some(([index])=>index===i)||anchors.length===n+1)continue
    const a=source[i-1][0],b=source[i][0]
    const scale=(ms:number)=>a+Math.round((ms-at[i-1])*(b-a)/(at[i]-at[i-1]))
    const l=scale(left),r=scale(right)
    if(l>a&&r>l&&r<=b)silences.push([l,r])
  }
  return {source,live:playRows(source,gaps,silences),linked:true,early,late,offset}
}
