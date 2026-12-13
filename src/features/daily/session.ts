import { dayInSeoul, isLevel, validPick } from '../../../supabase/functions/_shared/daily'
import type { Level, Round } from '../../../supabase/functions/_shared/daily'

export type Attempt={day:string;level:Level;picks:number[][];device:string;ticket?:string;submitted?:true}
export const slot='the-24th-archive.daily.1'
let memory:Attempt|undefined
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
export function validAttempt(data:unknown,day:string):data is Attempt{
  if(typeof data!=='object'||!data)return false
  const row=data as Record<string,unknown>
  return row.day===day&&isLevel(row.level)&&typeof row.device==='string'&&v4.test(row.device)&&
    (row.ticket===undefined||typeof row.ticket==='string'&&/^[a-f0-9]{64}$/.test(row.ticket))&&
    Array.isArray(row.picks)&&row.picks.length<=5&&
    row.picks.every((p:unknown)=>Array.isArray(p)&&p.length>=1&&p.length<=4&&p.every(Number.isInteger))&&
    (row.submitted===undefined||row.submitted===true&&row.picks.length===5)
}
export function currentAttempt(day:string):Attempt|undefined{
  try{
    const raw=localStorage.getItem(slot)
    if(raw&&raw.length<=2048){
      const obj:unknown=JSON.parse(raw)
      if(validAttempt(obj,day)&&(!memory||memory.day!==day||obj.picks.length>=memory.picks.length))return obj
    }
  }catch{ /* The session remains available in this tab. */ }
  return memory?.day===day?memory:undefined
}
type Action={kind:'start';level:Level}|{kind:'pick';device:string;position:number;pick:number[];round:Round}|
  {kind:'ticket';device:string;ticket:string}|{kind:'submitted';device:string}
// A page may reload after a tap while another tab still owns the Web Lock.
// Journal just that pick, then re-check its round and position under the same lock.
const pending=slot+'.pending'
export function pendingAnswer(row:Attempt,plan:Round[]):Action|undefined{
  try{
    const raw=sessionStorage.getItem(pending)
    if(!raw||raw.length>320)return
    const v:unknown=JSON.parse(raw)
    if(!v||typeof v!=='object'||!('day' in v)||v.day!==row.day||
      !('device' in v)||v.device!==row.device||!('position' in v)||v.position!==row.picks.length||
      !('pick' in v))return
    const round=plan[row.picks.length]
    if(round&&validPick(round,v.pick))return {kind:'pick',device:row.device,position:row.picks.length,round,pick:v.pick}
  }catch{ /* Session storage is optional. */ }
}
export async function updateAttempt(day:string,action:Action) {
  const journal=action.kind==='pick'&&validPick(action.round,action.pick)
    ?JSON.stringify({day,device:action.device,position:action.position,pick:action.pick}):null
  if(journal)try{sessionStorage.setItem(pending,journal)}catch{ /* localStorage remains authoritative. */ }
  const change=()=>{
    const row=currentAttempt(day)
    if(day!==dayInSeoul())return row
    let next:Attempt
    if(action.kind==='start'){
      if(row)return row
      next={day,level:action.level,device:crypto.randomUUID(),picks:[]}
    }else{
      if(!row||row.device!==action.device)return row
      if(action.kind==='ticket')next={...row,ticket:action.ticket}
      else if(action.kind==='submitted')next={...row,submitted:true}
      else{
        if(row.picks.length!==action.position||!validPick(action.round,action.pick))return row
        next={...row,picks:[...row.picks,action.pick]}
      }
    }
    if(!validAttempt(next,day))throw Error('Invalid progress')
    memory=next
    try{localStorage.setItem(slot,JSON.stringify(next))}catch{ /* One-tab play still works. */ }
    window.dispatchEvent(new Event(slot))
    return next
  }
  const committed=navigator.locks?await navigator.locks.request(slot,change):change()
  if(journal)try{
    if(sessionStorage.getItem(pending)===journal)sessionStorage.removeItem(pending)
  }catch{ /* A stale position cannot be replayed. */ }
  return committed
}

