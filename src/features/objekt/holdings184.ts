import {editionKey} from '../../data/objektMinute.ts'
import {supabaseOrigin} from '../../data/archiveLive.ts'
import {pulseJson} from '../../data/pulseSources.ts'
import {hex181,objektAddress} from '../live/base181.ts'
import {validOwner,type Account181} from '../trade/proof181.ts'
import {token182} from '../trade/wallet182.ts'

export type Copy184={id:string;slug?:string;serial?:number;received?:number;transferable?:boolean;mint?:number}
type Cursor={id:string;receivedAt:string}
type Page={copies:Copy184[];next?:Cursor}
export const public184='https://objekt.top/api/v1/objekts/owned-by/'
export const maxFile184=16*1024*1024
const validToken=(id:unknown):id is string=>typeof id==='string'&&token182(id)
const dict=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o)
const titleKey=(s:string)=>editionKey(s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))
const batchSize=20

// An API response or a file supplies candidates, never proof of possession.
export function page184(data:unknown,owner:string,fromFile=false):Page{
  if(!validOwner(owner)||!dict(data)||(!fromFile||data.address!=null)&&data.address!==owner||
    !Array.isArray(data.objekts)||data.objekts.length>12000)throw Error('Invalid wallet page')
  const copies:Copy184[]=[]
  let next:Cursor|undefined
  if(data.nextCursor!=null){
    const c=data.nextCursor
    if(!dict(c)||!validToken(c.id)||typeof c.receivedAt!=='string'||c.receivedAt.length>40||
      !/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d(?::?\d\d)?)$/.test(c.receivedAt))throw Error('Invalid cursor')
    next={id:c.id,receivedAt:c.receivedAt}
  }
  for(const row of data.objekts){
    if(!dict(row)||!validToken(row.id)||row.tokenId!=null&&String(row.tokenId)!==row.id)continue
    const item:Copy184={id:row.id}
    const artist=typeof row.artist==='string'?row.artist.trim().toLowerCase():''
    const slug=typeof row.slug==='string'&&/^[a-z0-9-]{1,144}$/.test(row.slug)?editionKey(row.slug):''
    if(artist==='triples'&&slug&&typeof row.collectionId==='string'&&row.collectionId.length<=180&&titleKey(row.collectionId)===slug){
      item.slug=slug
      if(typeof row.serial==='number'&&Number.isSafeInteger(row.serial)&&row.serial>0)item.serial=row.serial
    }else if(artist&&artist!=='triples')item.slug='other'
    if(typeof row.receivedAt==='string'&&row.receivedAt.length<=40&&Number.isFinite(Date.parse(row.receivedAt)))item.received=Date.parse(row.receivedAt)
    if(!fromFile&&typeof row.transferable==='boolean')item.transferable=row.transferable
    if(!fromFile&&typeof row.mintedAt==='string'&&row.mintedAt.length<=40&&Number.isFinite(Date.parse(row.mintedAt)))item.mint=Date.parse(row.mintedAt)
    copies.push(item)
  }
  return {copies,next}
}
export function unique184(input:Copy184[]){
  const rows=new Map<string,Copy184>()
  for(const x of input){
    if(!validToken(x.id))throw Error('Invalid token')
    const old=rows.get(x.id)
    if(!old)rows.set(x.id,x)
    else if(old.slug!==x.slug||old.serial!==x.serial)rows.set(x.id,{id:x.id})
    else if(old.transferable!==x.transferable)rows.set(x.id,{...old,transferable:false})
  }
  return [...rows.values()]
}

export async function request185(origin:unknown,body:object,signal:AbortSignal,max=100000){
  if(!supabaseOrigin(origin)||signal.aborted)throw Error('service')
  const response=await fetch(new URL('/functions/v1/objekt-wallet',origin),{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),
    signal,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'
  })
  if(response.status===429){await response.body?.cancel();throw Error('slow')}
  const data=await pulseJson(response,max)
  if(!dict(data)||signal.aborted)throw Error('service')
  return data
}
export async function candidates184(origin:unknown,owner:string,signal:AbortSignal,at?:string){
  if(!validOwner(owner)||!supabaseOrigin(origin))throw Error('Wallet service unavailable')
  const seen=new Set<string>(),rows:Copy184[]=[]
  let cursor:Cursor|undefined
  do{
    const response=await request185(origin,{address:owner,cursor,at},signal,5200000)
    if(response.at!==at)throw Error('time')
    const page=page184(response,owner)
    if(at&&Array.isArray(response.objekts)&&(page.copies.length!==response.objekts.length||
      page.copies.some(r=>r.received!=null&&r.received>Date.parse(at))))throw Error('history')
    rows.push(...page.copies)
    cursor=page.next
    if(rows.length>25000||cursor&&(seen.has(cursor.id)||seen.size>=20))throw Error('Incomplete wallet list')
    if(cursor)seen.add(cursor.id)
  }while(cursor)
  return unique184(rows)
}

// Match JSON-RPC ids, not array positions. An omitted or conflicting result
// is never counted. A valid result for a different owner is a transfer out.
export function verified184(account:Account181,rows:Copy184[],data:unknown){
  if(!validOwner(account.owner)||!Array.isArray(data)||data.length>batchSize||rows.length>batchSize)throw Error('Invalid batch')
  const seen=new Set<number>(),confirmed=new Set<number>()
  let missed=0
  for(const rpc of data){
    if(!dict(rpc)||rpc.jsonrpc!=='2.0'||typeof rpc.id!=='number'||!Number.isInteger(rpc.id)||
       rpc.id<1||rpc.id>rows.length||seen.has(rpc.id))throw Error('Invalid RPC id')
    seen.add(rpc.id)
    if('error'in rpc||typeof rpc.result!=='string'||!/^0x0{24}[a-f0-9]{40}$/i.test(rpc.result)){missed++;continue}
    if('0x'+rpc.result.slice(-40).toLowerCase()===account.owner.toLowerCase())confirmed.add(rpc.id)
  }
  return {held:rows.filter((_,i)=>confirmed.has(i+1)),missed:missed+rows.length-seen.size}
}
export async function confirm184(account:Account181,input:Copy184[],signal:AbortSignal,
  update:(confirmed:Copy184[],done:number,total:number)=>void){
  if(!validOwner(account.owner)||!Number.isSafeInteger(account.block)||account.block<62393121)throw Error('Invalid account')
  const rows=unique184(input)
  const confirmed:Copy184[]=[]
  let missed=0
  for(let i=0;i<rows.length&&confirmed.length<account.total;i+=batchSize){
    if(signal.aborted)throw Error('Cancelled')
    const part=rows.slice(i,i+batchSize)
    const body=part.map((row,j)=>({id:j+1,jsonrpc:'2.0',method:'eth_call',
      params:[{to:objektAddress,data:'0x6352211e'+BigInt(row.id).toString(16).padStart(64,'0')},hex181(account.block)]}))
    const response=await fetch('https://base-rpc.publicnode.com',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify(body),signal,referrerPolicy:'no-referrer',redirect:'error',credentials:'omit',cache:'no-store'})
    const batch=verified184(account,part,await pulseJson(response,80000))
    if(signal.aborted)throw Error('Cancelled')
    if(confirmed.length+batch.held.length>account.total)throw Error('Excess holdings')
    confirmed.push(...batch.held);missed+=batch.missed
    update(confirmed.slice(),i+part.length,rows.length)
  }
  return {confirmed,missed}
}
