import {pulseJson} from '../../data/pulseSources.ts'
const endpoint='https://base-rpc.publicnode.com'
export const gravityAddress='0x06e4f92d6284d12848ff4fa2e9394236bdf2ec12'
export const objektAddress='0xfff1b07ea8439d571c35dd36e942c66e3f63f56c'
export const comoAddress='0x15dce03f0e2e8bdb6f3b0e737cf7c38f7fea7f5b'
export const hex181=(n:number)=>'0x'+n.toString(16)
export const word181=(n:number)=>n.toString(16).padStart(64,'0')
export const time181=(n:number)=>1783190375600+n*200
export function uint181(s:unknown){
 if(typeof s!=='string'||!/^0x[0-9a-f]{1,64}$/i.test(s)||!Number.isSafeInteger(Number(s)))throw Error('Invalid Base quantity')
 return Number(s)
}
type Method='eth_getBlockByNumber'|'eth_call'|'eth_getLogs'|'eth_getTransactionReceipt'
export async function rpc181(method:Method,params:unknown[],signal:AbortSignal,max=180000):Promise<unknown>{
 const res=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal,cache:'no-store',
 headers:{'content-type':'application/json'},body:JSON.stringify({id:1,jsonrpc:'2.0',method,params})})
 const json=await pulseJson(res,max)
 if(!json||typeof json!=='object'||!('jsonrpc' in json)||json.jsonrpc!=='2.0'||!('id' in json)||json.id!==1||'error' in json||!('result' in json))throw Error('Base not available')
 return json.result
}
export async function safe181(signal:AbortSignal,now=Date.now()){
 const h=await rpc181('eth_getBlockByNumber',['safe',false],signal,750000)
 if(!h||typeof h!=='object'||!('number' in h)||!('timestamp' in h))throw Error('No safe head')
 const block=uint181(h.number),at=time181(block)
 if(Math.floor(at/1000)!==uint181(h.timestamp)||('timestampMs' in h&&h.timestampMs!=null&&at!==uint181(h.timestampMs))||at>now+15000||at<now-1800000)throw Error('Stale head')
 return {at,block}
}
export async function read181(to:string,data:string,block:number,signal:AbortSignal){
 const v=await rpc181('eth_call',[{to,data},hex181(block)],signal)
 if(typeof v!=='string'||!/^0x(?:[a-f\d]{64})+$/i.test(v))throw Error('Bad response')
 return v.slice(2)
}
export function unit181(s:string){
 if(s.length!==64)throw Error('Not a word')
 return uint181('0x'+s)
}
