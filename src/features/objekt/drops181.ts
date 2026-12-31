import type {Objekt} from '../../data/model'
import type {WavState} from '../../app/wavState'

export type Mint181=Record<string,number[]>
export const award181=(type:string)=>type==='Premier'?2:type==='Special'?1:0
export function dates181(input:unknown):Mint181{
 if(!input||typeof input!=='object'||Array.isArray(input))return {}
 return Object.fromEntries(Object.entries(input).filter(([key,values])=>/^[a-z0-9:_-]{3,144}$/i.test(key)&&Array.isArray(values)&&values.length<=999&&
  values.every(n=>Number.isInteger(n)&&n>=0&&n<=31)))
}
// UTC midnight = 09:00 KST. The calendar is a local estimate, never a wallet credit.
export function estimate181(list:readonly Pick<Objekt,'klass'|'id'>[],w:Pick<WavState,'owned'|'copies'>,dates:Mint181,year:number,month:number){
 const end=new Date(Date.UTC(year,month,0)).getUTCDate()
 const days=Array.from({length:end},(_,i)=>({day:i+1,amount:0,carried:0}))
 let total=0,eligible=0,filled=0
 for(const item of list){
  const unit=award181(item.klass)
  if(!unit||!w.owned[item.id])continue
  const n=w.copies?.[item.id]||1
  eligible+=n
  for(const d of (dates[item.id]||[]).slice(0,n)){
   if(!Number.isInteger(d)||d<1||d>31)continue
   const slot=days[Math.min(d,end)-1]
   slot.amount+=unit;filled++;total+=unit
   if(d>end)slot.carried+=unit
  }
 }
 return {total,eligible,filled,days:days.filter(d=>d.amount>0)}
}
