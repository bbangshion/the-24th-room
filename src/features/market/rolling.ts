import { object } from '../../data/archiveLive'

export const HOUR=3600000, WEEK=168*HOUR
export const windows=[1,24,168] as const
export type Hours=typeof windows[number]
export type Counts={sent:number;spun:number;minted:number}
type Point={n:Counts;m:Record<string,Counts>;s:Record<string,Counts>}
type Range={since:number;through:number}
type Alert={ms:number;tx:string;metric:'sent'|'spun';units:number;edition:string}
export type Market=Range & {type:'overview'; queue?:QueueSnapshot; periods:ReturnType<typeof velocity>[]; alerts:Alert[]}
export type Proof={ms:number;index:number;metric:keyof Counts;token:string;tx:string}
export type Ledger=Counts & Range & {first:number|null;last:number|null;active:number;proof:Proof[]}
export type Edition=Range & {book?:Ledger;type:'edition';edition:string;bins:Counts[];liquidity:number;scarcity:number;totals:Counts}
export type MarketQuery={kind:'market';edition?:string}
export type Snapshot=Market|Edition
const natural=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0
const empty=():Counts=>({sent:0,spun:0,minted:0})
const valid=(c:unknown):c is Counts=>object(c)&&natural(c.minted)&&natural(c.sent)&&natural(c.spun)
// An older server or invalid optional archive must not disable the live trace.
export function parseBook(raw:unknown,edge:number):Ledger|undefined {
  if(!object(raw))return
  const {first,last,active,since,through,minted,spun,sent,proof}=raw
  if(!natural(since)||!natural(through)||since<=0||through>edge||since>=through||since%60000||through%60000||
     !natural(active)||active>(through-since)/60000||!natural(minted)||!natural(spun)||!natural(sent)||
     !Number.isSafeInteger(minted+spun+sent)||active>minted+spun+sent||!Array.isArray(proof)||proof.length>8)return
  if(active){
    if(!natural(first)||!natural(last)||first%60000||last%60000||first<since||last<first||last>=through||
       active>(last-first)/60000+1||(active===1)!==(first===last))return
  }else if(first!==null||last!==null||minted+spun+sent>0||proof.length)return
  const logs:Proof[]=[]
  for(const row of proof){
    if(!Array.isArray(row)||row.length!==5)continue
    const [ms,index,metric,token,tx]=row
    if(first===null||last===null||!natural(ms)||ms<Math.max(first,through-WEEK)||ms>=last+60000||!natural(index)||
      !['minted','sent','spun'].includes(metric)||typeof token!=='string'||!/^[1-9][0-9]{0,17}$/.test(token)||
      typeof tx!=='string'||!/^0x[a-f0-9]{64}$/.test(tx)||logs.some(v=>v.ms===ms&&v.index===index))continue
    logs.push({ms,index,metric,token,tx})
  }
  return {since,through,first,last,minted,spun,sent,active,proof:logs}
}
function series(data:unknown,pattern:RegExp):data is Record<string,Counts>{
  return object(data)&&Object.keys(data).length<=64&&Object.entries(data).every(([id,c])=>pattern.test(id)&&valid(c))
}
const point=(p:unknown):p is Point=>object(p)&&valid(p.n)&&series(p.m,/^S(0[1-9]|1\d|2[0-4])$/)&&series(p.s,/^[a-z0-9]{1,24}$/i)
const editionKey=(key:unknown):key is string=>typeof key==='string'&&/^[a-z0-9-]{1,144}$/.test(key)
function requireData(ok:unknown):asserts ok { if(!ok)throw Error('Unverified market interval') }
function diff(a:Counts,b:Counts) {
  const c={minted:b.minted-a.minted,spun:b.spun-a.spun,sent:b.sent-a.sent}
  requireData(valid(c))
  return {...c,net:c.minted-c.spun,volume:c.minted+c.spun+c.sent}
}
export function velocity(a:Point,b:Point,hours:Hours,observedMs:number) {
  requireData(point(a)&&point(b)&&observedMs>0&&observedMs<=hours*HOUR)
  const totals=diff(a.n,b.n)
  function list(start:Point['m'],end:Point['m']) {
    requireData(Object.keys(start).every(k=>Object.hasOwn(end,k)))
    return Object.entries(end).map(([id,now])=>{
      const counts=diff(Object.hasOwn(start,id)?start[id]:empty(),now)
      requireData(counts.sent<=totals.sent&&counts.spun<=totals.spun&&counts.minted<=totals.minted)
      return {id,...counts}
    }).filter(row=>row.volume>0).sort((x,y)=>y.net-x.net||y.volume-x.volume||x.id.localeCompare(y.id))
  }
  return {hours,observedMs,complete:observedMs===hours*HOUR,totals,
    perHour:totals.volume*HOUR/observedMs, members:list(a.m,b.m), seasons:list(a.s,b.s)}
}
function isAlert(x:unknown):x is Alert{
  return object(x)&&typeof x.tx==='string'&&/^0x[a-f0-9]{64}$/.test(x.tx)&&natural(x.ms)&&natural(x.units)&&
    (x.metric==='spun'&&x.units>=5||x.metric==='sent'&&x.units>=10)&&editionKey(x.edition)
}
export function marketSnapshot(raw:unknown,edition?:string,now=Date.now()):Snapshot {
  requireData(object(raw)&&raw.schema===8&&natural(raw.through)&&natural(raw.since))
  const {since,through}=raw
  requireData(since>0&&since<through&&through-since<=WEEK&&through<=now+60000&&through%60000===0&&since%60000===0)
  if(edition!==undefined){
    requireData(editionKey(edition)&&raw.edition===edition&&Array.isArray(raw.bins)&&raw.bins.length<=168)
    const bins=Array.from({length:Math.ceil((through-since)/HOUR)},empty)
    const seen=new Set<number>(),totals=empty()
    for(const row of raw.bins){
      requireData(Array.isArray(row)&&row.length===4&&row.every(natural))
      const [slot,sent,spun,minted]=row
      requireData(slot<168&&slot>=168-bins.length&&!seen.has(slot))
      seen.add(slot)
      bins[slot+bins.length-168]={sent,spun,minted}
      totals.sent+=sent;totals.spun+=spun;totals.minted+=minted
    }
    requireData(valid(totals))
    // Descriptive activity only. A half-saturation rate of 10 events per observed week.
    const scale=10*(through-since)/WEEK
    return {type:'edition',edition,since,through,bins,totals,book:parseBook(raw.book,through),
      liquidity:Math.round(100*totals.sent/(totals.sent+scale)),scarcity:Math.round(100*scale/(totals.minted+scale))}
  }
  const {points,alerts}=raw
  requireData(object(points)&&Array.isArray(alerts)&&alerts.length<=16&&alerts.every(isAlert))
  const seen=new Set<string>()
  for(const a of alerts){
    requireData(a.ms>=Math.max(since,through-24*HOUR)&&a.ms<through&&!seen.has(a.tx+a.metric))
    seen.add(a.tx+a.metric)
  }
  const last=points[through]
  requireData(point(last))
  const periods=windows.map(hours=>{
    const start=Math.max(through-hours*HOUR,since)
    const first=points[start]
    requireData(point(first))
    return velocity(first,last,hours,through-start)
  })
  for(let i=1;i<periods.length;i++)diff(periods[i-1].totals,periods[i].totals)
  return {type:'overview',through,since,periods,alerts,queue:parseQueue(raw.baseQueue,through,now)}
}

type VerifiedRange=Counts & {hours:number; pending:number}
export type QueueSnapshot={
  through:number; at:number; asOf:number; pending:number; events:number; known:number
  ranges:(VerifiedRange|null)[]; cards?:'access'|'limit'
}
// Ignore unsupported/invalid queue data without losing the original verified snapshot.
function parseQueue(x:unknown,edge:number,now:number):QueueSnapshot|undefined{
  if(!object(x)||x.version!==6||!natural(x.at)||!natural(x.through)||!natural(x.asOf)||
     Math.floor(x.at/60000)*60000!==edge||x.through<x.at||x.through>x.asOf+5000||x.asOf>now+60000||
     now-x.asOf>600000||!natural(x.events)||!natural(x.pending)||!natural(x.known)||
     x.events<x.pending+x.known||!Array.isArray(x.ranges)||![0,3].includes(x.ranges.length))return
  const {through,at,asOf,pending,events,known}=x
  const ranges:(VerifiedRange|null)[]=[]
  for(const [i,item] of x.ranges.entries()){
    if(item===null){ranges.push(null);continue}
    if(!object(item)||item.hours!==windows[i]||!natural(item.pending)||item.pending>pending)return
    const wait=item.pending
    if(!valid(item))return
    ranges.push({hours:windows[i],pending:wait,sent:item.sent,spun:item.spun,minted:item.minted})
  }
  return {through,at,asOf,pending,events,known,ranges,cards:x.cards==='access'||x.cards==='limit'?x.cards:undefined}
}
