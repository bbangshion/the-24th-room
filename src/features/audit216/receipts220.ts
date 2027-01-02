// All timestamps here are evidence, never the local page-open time.
export type Sample220={fresh:number;expected:number;markers?:number;onTime?:number}
export type Monitor220={schema:1;asOf:string|null;startedAt:string|null;expected:number;observed:number;passed:number;missing:number;window:1344;
 last:{release:string;at:string;ok:boolean;reason:string}|null;sources:Record<string,Sample220>}
export type Release220={schema:1;release:string;builtAt:string;version:'22.0';checks:{path:string;sha256:string}[]}
export type Proof220={schema:1;generated:string;members:number;editions:number;polls:number;
 sample:{size:number;matched:number;confirmed:number;manual:number};queue:{size:number;pending:number;undated:number;unavailable:number};warnings:string[]}
const clock=(t:unknown,now:number)=>typeof t==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(t)&&Date.parse(t)>0&&Date.parse(t)<=now&&new Date(t).toISOString().slice(0,10)===t.slice(0,10)
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
const key=(k:unknown)=>typeof k==='string'&&/^[a-zA-Z0-9_-]{1,72}$/.test(k)
export function release220(x:Release220,now:number){
 if(x?.schema!==1||!key(x.release)||x.version!=='22.0'||!clock(x.builtAt,now)||!Array.isArray(x.checks)||!x.checks.length||
    !x.checks.every(v=>typeof v?.path==='string'&&typeof v?.sha256==='string'&&/^[a-f0-9]{64}$/.test(v.sha256))||
    new Set(x.checks.map(v=>v.path)).size!==x.checks.length)return
 return x
}
export function monitor220(x:Monitor220,now:number){
 if(x?.schema!==1||x.window!==1344||![x.expected,x.observed,x.passed,x.missing].every(count)||x.expected>1344||
  x.expected!==x.observed+x.missing||x.passed>x.observed||!x.sources||typeof x.sources!=='object'||Array.isArray(x.sources)||
  !Object.values(x.sources).every(v=>count(v?.expected)&&count(v?.fresh)&&v.fresh<=v.expected&&v.expected<=1344&&(v.markers===undefined&&v.onTime===undefined||count(v.markers!)&&count(v.onTime!)&&v.onTime!<=v.markers!)))return
 if(x.expected&&(!clock(x.asOf,now)||!clock(x.startedAt,now)||Date.parse(x.startedAt!)>Date.parse(x.asOf!)))return
 if(x.last!==null&&(!clock(x.last?.at,now)||typeof x.last.ok!=='boolean'||x.last.release&&!key(x.last.release)))return
 if(x.observed&&!x.last)return
 return x
}
export function proof220(x:Proof220,now:number){
 const a=x?.sample,q=x?.queue
 if(x?.schema!==1||!clock(x.generated,now)||!count(x.members)||!count(x.editions)||!count(x.polls)||!a||!q||
    ![a.size,a.matched,a.manual,a.confirmed,q.size,q.pending,q.undated,q.unavailable].every(count)||a.manual+a.confirmed!==a.size||
    a.matched>a.size||q.pending>q.size||!Array.isArray(x.warnings))return
 return x
}
export function verdict220(m:Monitor220|undefined,now:number){
 if(!m?.expected||!m.asOf)return 'empty'
 if(now-Date.parse(m.asOf)>30*60_000||!m.last||now-Date.parse(m.last.at)>30*60_000)return 'late'
 if(!m.last.ok)return 'issue'
 if(m.expected<m.window)return 'pending'
 return m.passed>=1338?'met':'below'
}
export async function matches220(release:Release220|undefined,path:string,raw:ArrayBuffer|undefined){
 const record=release?.checks.find(v=>v.path===path)
 if(!record||!raw||!globalThis.crypto?.subtle)return 'unknown'
 try{
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',raw))
  return Array.from(bytes,k=>k.toString(16).padStart(2,'0')).join('')===record.sha256?'ok':'mismatch'
 }catch{return 'unknown'}
}
