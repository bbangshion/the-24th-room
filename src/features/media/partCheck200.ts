import {guide201,duration201} from './sync201.ts'
import {bits,voices,limit,validCut,type Cut} from './mvParts197.ts'
import {fullLength} from './partClock199.ts'

type Edition={id:string;members:string[]}
type Span=[start:number,end:number,voices:number[]]
export type Sheet200={
  version:1
  id:string
  duration:number
  checked:{singers:true;times:true;breaks:true}
  spans:Span[]
}
export type Review200={sheet:Sheet200;cuts:Cut[]}
export type Stage200='reviewed'|'preview'|'pending'
const known=(n:number)=>Number.isInteger(n)&&n>=0&&n<=24
const all=(ids:number[])=>ids.filter(n=>n!==0)
export function partsRoster(f:Edition){
  // Some videos tag guest appearances. Use the credited voices in this
  // specific edition when an edition-specific order is available.
  const order=guide201(f.id)?.order
  const cast=f.members.filter(x=>/^S(0[1-9]|1\d|2[0-4])$/.test(x)).map(x=>Number(x.slice(1)))
  const ids=order?all(order.flat()):cast
  return [...new Set(ids)].sort((a,b)=>a-b)
}
export function stage200(id:string,record?:Review200):Stage200{
  return record?.sheet.id===id?'reviewed':guide201(id)?'preview':'pending'
}
// Only records explicitly reviewed against the full official edit and added
// to the repository are candidates. Never auto-promote a cue, local storage,
// a shared URL or a guide weighted by relative lengths.
export function check200(f:Edition,input:unknown,reference=0):Review200|undefined{
  if(!input||typeof input!=='object'||!/^[-\w]{11}$/.test(f.id))return
  const x=input as Partial<Sheet200>
  if(x.version!==1||x.id!==f.id||!fullLength(x.duration)||!x.checked||
     x.checked.breaks!==true||x.checked.times!==true||x.checked.singers!==true||
     !Array.isArray(x.spans)||!x.spans.length||x.spans.length>=limit)return
  const runtime=duration201(f.id)
  if(runtime&&Math.abs(runtime-x.duration)>1100)return
  if(reference&&(!fullLength(reference)||Math.abs(reference-x.duration)>1100))return
  const guide=guide201(f.id)
  if(guide&&guide.order.length!==x.spans.length)return
  const cast=partsRoster(f)
  if(!cast.length||cast.some(n=>!f.members.includes('S'+String(n).padStart(2,'0'))))return
  const expected=bits(cast),cuts:Cut[]=[],spans:Span[]=[]
  let last=0,observed=0,part=0
  for(const r of x.spans){
    if(!Array.isArray(r)||r.length!==3)return
    const [start,end,ids]=r
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<last||end<=start||end>x.duration||
       !Array.isArray(ids)||!ids.length||ids.length>25||!ids.every(known)||new Set(ids).size!==ids.length)return
    const mask=bits(ids)
    if(mask&~(expected|1))return
    if(last<start&&part)cuts.push([last,0,part])
    cuts.push([start,mask,++part])
    spans.push([start,end,voices(mask)])
    observed|=mask
    last=end
  }
  if((observed&~1)!==expected||cuts.length>=limit)return
  cuts.push([last,0,part])
  return {sheet:{version:1,id:f.id,duration:x.duration,checked:{singers:true,times:true,breaks:true},spans},cuts}
}
// Convert an entirely measured edit to closed intervals. The caller must also
// collect the human review of the singers, boundaries and silent intervals.
export function reviewDraft(f:Edition,rows:Cut[],duration:number,marked:number){
  const guide=guide201(f.id)
  if(guide&&marked!==guide.order.length+1)return
  if(rows.length<2||rows.at(-1)?.[1]!==0||!rows[0][1]||rows.length>limit)return
  const spans:Span[]=[]
  for(let i=0;i<rows.length;i++){
    const [at,mask,step]=rows[i]
    if(!validCut(at,mask,step)||at<=(rows[i-1]?.[0]??-1)||(!mask&&!rows[i-1]?.[1]))return
    if(mask)spans.push([at,rows[i+1][0],voices(mask)])
  }
  return check200(f,{version:1,id:f.id,duration,checked:{singers:true,times:true,breaks:true},spans})?.sheet
}
