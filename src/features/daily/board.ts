import { asset } from '../../data/DataSyncService'
import { object } from '../../data/archiveLive'
import { v8Request } from '../../data/v8Api'
import type { Attempt } from './session'
import type { Level } from '../../../supabase/functions/_shared/daily'

interface Rank {score:number;rank:number}
export type Board={total:number;me:null|(Rank&{percentile:number});top:(Rank&{nickname:string|null})[]}
const num=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=0
export function board(raw:unknown,day:string,level:Level):Board{
  if(!object(raw)||raw.day!==day||raw.level!==level||!num(raw.total)||!Array.isArray(raw.top)||
    raw.top.length!==Math.min(10,raw.total))throw Error('Invalid board')
  const {total,me}=raw
  const rank=(r:unknown)=>object(r)&&num(r.rank)&&r.rank>0&&r.rank<=total&&num(r.score)&&r.score<=100&&r.score%20===0
  if(!raw.top.every((r:unknown)=>object(r)&&rank(r)&&(r.nickname===null||typeof r.nickname==='string'&&r.nickname.length<=32))||
    me!==null&&(!object(me)||!rank(me)||typeof me.percentile!=='number'||!(me.percentile>=0&&me.percentile<=100)))throw Error('Invalid result')
  return raw as unknown as Board
}
export async function ranking(day:string,level:Level,signal:AbortSignal) {
  return board(await v8Request(asset('./'),'?view=board&level='+level,signal),day,level)
}
export async function ticket({day,device,level}:Attempt,signal:AbortSignal) {
  const raw=await v8Request(asset('./'),'',signal,{action:'start',device,day,level})
  if(!object(raw)||raw.day!==day||raw.level!==level||typeof raw.ticket!=='string'||!/^[a-f0-9]{64}$/.test(raw.ticket))throw Error('Invalid ticket')
  return raw.ticket
}
export async function publish(row:Attempt,nickname:string,signal:AbortSignal) {
  const {day,level,device,picks}=row
  const proof=row.ticket??await ticket(row,signal)
  const data=board(await v8Request(asset('./'),'',signal,{action:'submit',device,day,level,picks,ticket:proof,nickname}),day,level)
  if(!data.me)throw Error('Missing rank')
  return data
}

