// Millisecond boundaries relative to ONE edition of ONE film. A zero mask stops
// the previous part. The lowest bit is a separate group credit, S01..S24 use 1..24.
export type Cut=[ms:number,mask:number,step:number]
export const cap=3600000
export const limit=512
export const bits=(ids:number[])=>ids.reduce((v,n)=>v|(1<<n),0)
export const voices=(mask:number)=>Array.from({length:25},(_,n)=>n).filter(n=>mask&(1<<n))
export function validCut(ms:number,mask:number,step:number){
  return Number.isSafeInteger(ms)&&ms>=0&&ms<cap&&Number.isSafeInteger(mask)&&mask>=0&&mask<2**25&&
    Number.isSafeInteger(step)&&step>=0&&step<=limit
}
export function mark(rows:Cut[],cut:Cut){
  if(!validCut(...cut))return rows
  const out:Cut[]=[]
  for(const row of [...rows.filter(r=>r[0]!==cut[0]),cut].sort((a,b)=>a[0]-b[0])){
    if((out.at(-1)?.[1]??0)!==row[1])out.push(row)
  }
  return out.length>limit?rows:out
}
// Recompute from elapsed media time. Seeking and repeating cannot add extra seconds.
export function distribution(rows:Cut[],now:number){
  const total=Array<number>(25).fill(0)
  let mask=0,step=0,sum=0
  for(let i=0;i<rows.length&&rows[i][0]<=now;i++){
    const [start,flags,index]=rows[i]
    mask=flags;step=index
    const span=Math.min(now,rows[i+1]?.[0]??now)-start
    for(let v=flags;v;v&=v-1){
      const singer=31-Math.clz32(v&-v)
      total[singer]+=span
      if(singer)sum+=span
    }
  }
  return {mask,step,total,sum}
}
// Share only an ID, time boundaries and anonymous member numbers in the hash.
export function packParts(id:string,rows:Cut[]){
  return id+'~'+rows.map(r=>r.map(v=>v.toString(36)).join('_')).join('-')
}
export function unpackParts(id:string,raw:unknown):Cut[]|null{
  if(typeof raw!=='string'||raw.length>9600||!raw.startsWith(id+'~'))return null
  const parts=raw.slice(id.length+1).split('-')
  if(parts.length>limit)return null
  const out:Cut[]=[]
  for(const token of parts){
    if(!/^[a-z0-9]{1,5}_[a-z0-9]{1,5}_[a-z0-9]{1,2}$/.test(token))return null
    const [ms,mask,step]=token.split('_').map(x=>parseInt(x,36))
    if(!validCut(ms,mask,step)||ms<=(out.at(-1)?.[0]??-1)||mask===(out.at(-1)?.[1]??0))return null
    out.push([ms,mask,step])
  }
  return out
}
type Label={video:string;kind:string;text:string;ms?:number;endMs?:number}
// Only bounded captions with explicit speaker labels are evidence. Missing ends,
// chapter names, song titles and other editions are intentionally ignored.
export function labelledParts(id:string,cues:Label[],names:Map<string,number>):Cut[]{
  const events:[number,number,number][]=[]
  for(const c of cues){
    if(!c||c.video!==id||c.kind!=='sub'||typeof c.text!=='string')continue
    const {ms,endMs}=c
    if(ms===undefined||endMs===undefined||!validCut(ms,1,0)||!validCut(endMs,1,0)||ms>=endMs)continue
    const match=c.text.trim().match(/^(?:\[([^\]]{1,96})\]|【([^】]{1,96})】|([^:\n]{1,64})[:：])/u)
    if(!match)continue
    const ids=(match[1]||match[2]||match[3]).split(/[,/+&、]/).map(x=>names.get(x.trim().toLowerCase()))
    if(ids.some(x=>x===undefined))continue
    for(const n of new Set(ids as number[]))events.push([ms,n,1],[endMs,n,-1])
    if(events.length>12000)return []
  }
  events.sort((a,b)=>a[0]-b[0])
  const counts=Array<number>(25).fill(0),out:Cut[]=[]
  let flags=0
  for(let i=0;i<events.length;i++){
    const [at,n,delta]=events[i]
    counts[n]+=delta
    if(counts[n])flags|=1<<n
    else flags&=~(1<<n)
    if(events[i+1]?.[0]!==at&&(out.at(-1)?.[1]??0)!==flags)out.push([at,flags,0])
    if(out.length>limit)return []
  }
  return out
}
// Counts of named runs are not durations. A duet credits each named member once.
export function creditCounts(order:number[][]){
  const count=Array<number>(25).fill(0)
  for(const group of order)for(const id of new Set(group))count[id]++
  return count
}
// An unfinished tap is a draft, not evidence for the rest of the music video.
// Always close at the last observed timestamp before storage, sharing or exit.
export function closeDraft(rows:Cut[],end:number):Cut[]{
  const last=rows.at(-1)
  if(!last?.[1])return rows
  if(end>last[0]&&rows.length<limit)return [...rows,[Math.min(cap-1,end),0,last[2]]]
  const rest=rows.slice(0,-1)
  return rest.at(-1)?.[1]?[...rest,[last[0],0,rest.at(-1)![2]]]:rest
}
