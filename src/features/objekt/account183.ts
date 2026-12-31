import {checkProof181,validOwner,type Account181} from '../trade/proof181.ts'
import {known182,history182,holds182,token182,type History182} from '../trade/wallet182.ts'
import {editionKey,validMinuteView} from '../../data/objektMinute.ts'
import {supabaseOrigin} from '../../data/archiveLive.ts'
import {pulseJson} from '../../data/pulseSources.ts'
import type {Objekt} from '../../data/model'

export type Alias183={name:string;address:string}
export const saved183='wav.device.objekt.alias.183'
export const nick183=(s:string)=>s.normalize('NFKC').trim().replace(/^@/,'').toLowerCase()
export const name183=(s:string)=>/^[\p{L}\p{M}\p{N}_.-][\p{L}\p{M}\p{N} _.-]{0,31}$/u.test(nick183(s))&&!/^0x[a-f0-9]{8,}/i.test(nick183(s))
export function profiles183(input:unknown){
 const list:Alias183[]=[]
 if(Array.isArray(input))for(const v of input.slice(0,8)){
  if(v&&typeof v.name==='string'&&v.name.length<=33&&name183(v.name)&&typeof v.address==='string'&&validOwner(v.address)&&!list.some(x=>nick183(x.name)===nick183(v.name))){
   list.push({name:v.name.trim(),address:v.address.toLowerCase()})
  }
 }
 return list
}
export type View183={account:Account181;data?:History182;checked:string[]}
export function tokens183(view:View183){
 const set=new Set(view.checked)
 if(view.data)for(const token of known182(view.data))set.add(token)
 if(set.size>view.account.total)throw Error('Unexpected holdings')
 return Array.from(set)
}
export async function balance183(address:string,signal:AbortSignal):Promise<View183>{
 if(!validOwner(address))throw Error('Address')
 const account=await checkProof181(address,signal)
 if(!('owner' in account))throw Error('Account')
 return {account,checked:[]}
}
export async function scan183(view:View183,signal:AbortSignal){
 if(tokens183(view).length===view.account.total||view.data?.first===67373256)return view
 const data=await history182(view.account,view.data,signal,true)
 const next={...view,data}
 tokens183(next)
 return next
}
export async function token183(view:View183,token:string,signal:AbortSignal){
 if(!token182(token)||!await holds182(view.account,token,signal))return
 const next={...view,checked:[...new Set([...view.checked,token])]}
 tokens183(next)
 return next
}
const key=(s:string)=>editionKey(s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))
export type CardNames183=Map<string,string>
export function names183(data:unknown,ids:string[]){
 const result:CardNames183=new Map()
 const wanted=new Set(ids.filter(token182))
 if(validMinuteView(data)){
  for(const row of [...data.recent,...data.minute?.events||[]]){
   const t=row.detail?.tokenId||row.tokenId
   if(t&&wanted.has(t))result.set(t,editionKey(row.editionId))
  }
  return result
 }
 const input=Array.isArray(data)?data:[data]
 if(input.length>100)return result
 const reject=new Set<string>()
 for(const row of input){
  if(typeof row?.name!=='string'||row.name.length>200||!Array.isArray(row.attributes)||row.attributes.length>100)continue
  const hit=/^([^\n#]+) #([1-9]\d{0,17})$/.exec(row.name)
  if(!hit||!wanted.has(hit[2]))continue
  const artist=row.attributes.filter((a:unknown)=>a&&typeof a==='object'&&'trait_type' in a&&a.trait_type==='Artist')
  if(artist.length!==1||typeof artist[0]?.value!=='string')continue
  const slug=artist[0].value.trim().toLowerCase()==='triples'?key(hit[1]):'other'
  if(!slug||result.has(hit[2])&&result.get(hit[2])!==slug)reject.add(hit[2])
  else result.set(hit[2],slug)
 }
 for(const t of reject)result.delete(t)
 return result
}
// A new feed gives us a new array. Reuse its catalogue while ownership batches arrive.
const editions184=new WeakMap<Objekt[],Map<string,Objekt>>()
export function match183(items:Objekt[],ids:string[],names:CardNames183){
 let index=editions184.get(items)
 if(!index){
  index=new Map<string,Objekt>()
  for(const c of items)if(editionKey(c.id)===key(c.title))index.set(editionKey(c.id),c)
  editions184.set(items,index)
 }
 const rows=new Map<string,{item:Objekt;tokens:string[]}>(),unmatched:string[]=[]
 let other=0
 for(const t of new Set(ids)){
  const slug=names.get(t),card=slug&&index.get(slug)
  if(slug==='other'){other++;continue}
  if(!card){unmatched.push(t);continue}
  const entry=rows.get(card.id)??{item:card,tokens:[]}
  entry.tokens.push(t);rows.set(card.id,entry)
 }
 return {cards:[...rows.values()],other,unmatched}
}

// Query the existing public stream first. The optional label function accepts only opaque public token IDs.
export async function labels183(origin:unknown,ids:string[],signal:AbortSignal){
 const unique=[...new Set(ids.filter(token182))].slice(0,12)
 const output:CardNames183=new Map()
 if(!supabaseOrigin(origin)||!unique.length)return output
 const get=async(path:string,tokens:string[])=>{
  const res=await fetch(new URL('/functions/v1/'+path,origin),{signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'})
  const data=await pulseJson(res,128000)
  for(const [t,n] of names183(data,tokens))output.set(t,n)
 }
 try{await get('objekt-sync?view=recent',unique)}catch{/* a reading may be unavailable */}
 const left=unique.filter(x=>!output.has(x))
 if(left.length&&!signal.aborted)try{await get('objekt-labels?ids='+left.join(','),left)}catch{/* the companion is optional */}
 return output
}
