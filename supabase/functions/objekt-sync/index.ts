// THE 24TH ARCHIVE v18.8 · Step 10 · Supabase Edge Function "objekt-sync"
// Read-only ERC-721 observer. No wallet, transaction submission, or user input for RPC destinations.
type Setting = (key: string) => string | undefined
type Runtime = { env: {get: Setting}, serve: (handler:(req: Request)=>Promise<Response>)=>unknown }
const deno = (globalThis as typeof globalThis & {Deno?:Runtime}).Deno
type Json = Record<string,unknown>
type Metric = 'minted'|'sent'|'spun'
type Counts = Record<Metric,number>
type Totals = {n: Counts,m: Record<string,Counts>,s: Record<string,Counts>}
type Edition = {serial?:string,klass?:string,image?:string}
type Entry = [id:string,metric:Metric,token:string,label:string]
type Interval = {start:number,counts:Counts,events:Entry[]}
type Minute = Interval & {eligible:boolean,complete:Interval|null,bytes?:number}
type Card = Edition & {label:string, editionId:string, season:string, members:string[]}
type Metadata = Card | false
type Row = {detail?:(Omit<Card,"label"|"editionId"> & {tokenId:string}),id:string,at:string,metric:Metric,units:1,label:string,editionId:string}
type Checkpoint = {minute?:Minute,first:number,at:number,cursor:number,anchor:string|null,totals:Totals,last:Row[]}
type Event = {tx?:string, ms:number, id:string, anchor:string, index:number, metric:Metric|null, token:string}
type Boundary = {ms:number,value:Totals}
type Problem = 'rpc'|'limit'|'metadata'|'schema'|'history'|'database'|'configuration'|'delayed'
type Db = (name:string,body:Json)=>Promise<unknown>
type Indexed = {n:Counts, m?:Record<string,Counts>,s?:Record<string,Counts>}
type Result = {delta?:Delta,next_doc: Checkpoint|null,additions:Record<string,Metadata>,boundaries:Boundary[],reading:Json|null,problem:Problem|null}

// Address definitions: https://github.com/teamreflex/cosmo-web/blob/main/packages/util/src/index.ts
// A spin is counted per Objekt sent to this address, not per draw or paid trade.
export const contract='0xfff1b07ea8439d571c35dd36e942c66e3f63f56c'
const spin='0xd3d5f29881ad87bb10c1100e2c709c9596de345f'
const zero='0x0000000000000000000000000000000000000000'
const transfer='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const baseRpc='https://base-rpc.publicnode.com'
const source='https://basescan.org/token/'+contract
const metadataBase='https://api.cosmo.fans/bff/v3/objekts/nft-metadata/'
const step=300_000, hour=3_600_000, day=86_400_000
// Post-Denim Base. Verified against safe block number, seconds and millisecond timestamp.
const blockMs=200, originMs=1_783_190_375_600, postMigration=67_373_256
const metrics:Metric[]=['minted','sent','spun']
const names='seoyeon hyerin jiwoo chaeyeon yooyeon soomin nakyoung yubin kaede dahyun kotone yeonji nien sohyun xinyu mayu lynn joobin hayeon shion chaewon sullin seoah jiyeon'.split(' ')
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const isObject=(v:unknown):v is Json=>typeof v==='object'&&v!==null&&!Array.isArray(v)
const integer=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0
const safeText=(v:unknown,limit=160):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=limit&&!/[\x00-\x1f\x7f]/.test(v)
const hex=(n:number)=>'0x'+n.toString(16)
const iso=(v:number)=>new Date(v).toISOString()
const empty=():Counts=>({minted:0,sent:0,spun:0})
const emptyBatch=():Result=>({next_doc:null,additions:{},boundaries:[],reading:null,problem:null})
const counters=():Totals=>({n:empty(),m:{},s:{}})
const isCounts=(x:unknown):x is Counts=>isObject(x)&&metrics.every(k=>integer(x[k]))
class Issue extends Error {
  code:Problem
  constructor(code:Problem){super(code);this.code=code}
}
function ensure(ok:unknown,problem:Problem='schema'): asserts ok {
  if(!ok) throw new Issue(problem)
}
function code(e:unknown,otherwise:Problem):Problem{return e instanceof Issue?e.code:otherwise}
function hexNum(v:unknown) {
  ensure(typeof v==='string'&&/^0x[0-9a-f]+$/i.test(v),'rpc')
  const n=Number(v)
  ensure(integer(n),'rpc')
  return n
}
function addr(v:unknown) {
  ensure(typeof v==='string'&&/^0x0{24}[0-9a-f]{40}$/i.test(v),'rpc')
  return '0x'+v.slice(-40).toLowerCase()
}
function pointTime(block:number){return originMs+block*blockMs}
const blockAt=(ms:number)=>(ms-originMs)/blockMs
const floor5=(ms:number)=>Math.floor(ms/step)*step
const delay=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms))

async function json(reader:typeof fetch,url:string,options:RequestInit,limit:number,timeout:number,p:Problem){
  let body:ReadableStreamDefaultReader<Uint8Array>|undefined
  try{
    const r=await reader(url,{...options,redirect:'error',signal:AbortSignal.timeout(timeout)})
    if(!r.ok || !r.body || Number(r.headers.get('content-length'))>limit) {
      await r.body?.cancel().catch(()=>{})
      throw new Issue(r.status===429?'limit':p)
    }
    body=r.body.getReader()
    const decoder=new TextDecoder('utf-8',{fatal:true})
    let size=0,raw=''
    for(;;){
      const part=await body.read()
      if(part.done)break
      size+=part.value.byteLength
      ensure(size<=limit,p)
      raw+=decoder.decode(part.value,{stream:true})
    }
    const value:unknown=JSON.parse(raw+decoder.decode())
    return value
  }catch(e){throw new Issue(code(e,p))}
  finally{if(body){await body.cancel().catch(()=>{});body.releaseLock()}}
}
function database(get:Setting,reader:typeof fetch):Db {
  const origin=get('SUPABASE_URL')?.replace(/\/+$/,'')
  let key:string|undefined
  try{
    const keys:unknown=JSON.parse(get('SUPABASE_SECRET_KEYS')||'{}')
    if(isObject(keys)&&typeof keys.default==='string')key=keys.default
  }catch{key=undefined}
  const secret=key||get('SUPABASE_SERVICE_ROLE_KEY')
  ensure(origin&&/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(origin)&&secret,'configuration')
  const headers=new Headers({apikey:secret,'content-type':'application/json',accept:'application/json'})
  if(secret.startsWith('eyJ'))headers.set('authorization','Bearer '+secret)
  return (name,args)=>json(reader,origin+'/rest/v1/rpc/os10_'+name,
    {method:'POST',headers,body:JSON.stringify(args)},320000,5500,'database')
}
function makeRPC(reader:typeof fetch) {
  return async (method:string,params:unknown[])=>{
    const res=await json(reader,baseRpc,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})},4100000,7500,'rpc')
    ensure(isObject(res)&&res.jsonrpc==='2.0'&&res.id===1,'rpc')
    if(isObject(res.error)&&[429,-32011].includes(Number(res.error.code)))throw new Issue('limit')
    ensure(!res.error&&res.result!=null,'rpc')
    return res.result
  }
}
export function safeEnd(header:unknown,now:number){
  ensure(isObject(header),'rpc')
  const h=hexNum(header.number),ms=pointTime(h)
  ensure(h>=postMigration&&Math.floor(ms/1000)===hexNum(header.timestamp)&&
    (header.timestampMs==null||ms===hexNum(header.timestampMs))&&ms<=now+2000&&ms>=now-6*hour,'rpc')
  return ms+blockMs
}
export function decodeLogs(raw:unknown,start:number,stop:number):Event[]{
  ensure(Array.isArray(raw)&&raw.length>0&&raw.length<5000,'rpc')
  const ids=new Set<string>(), blocks=new Map<number,string>()
  return raw.map((x):Event=>{
    ensure(isObject(x)&&typeof x.address==='string'&&x.address.toLowerCase()===contract&&
      x.removed===false&&Array.isArray(x.topics)&&x.topics.length===4&&x.topics[0]===transfer&&
      typeof x.blockHash==='string'&&/^0x[0-9a-f]{64}$/i.test(x.blockHash)&&
      typeof x.topics[3]==='string'&&/^0x[0-9a-f]{64}$/i.test(x.topics[3]),'rpc')
    const height=hexNum(x.blockNumber),index=hexNum(x.logIndex),ms=pointTime(height)
    ensure(height>=postMigration&&ms>=start&&ms<stop&&(!blocks.has(height)||blocks.get(height)===x.blockHash)&&
      (x.blockTimestampMs==null||hexNum(x.blockTimestampMs)===ms)&&
      (x.blockTimestamp==null||hexNum(x.blockTimestamp)===Math.floor(ms/1000)),'rpc')
    blocks.set(height,x.blockHash)
    const id=height+'-'+index
    ensure(!ids.has(id),'rpc')
    ids.add(id)
    const from=addr(x.topics[1]),to=addr(x.topics[2])
    const metric=to===zero||from===to||from===spin?null:from===zero?'minted':to===spin?'spun':'sent'
    const token=BigInt(x.topics[3]).toString()
    ensure(/^[1-9]\d{0,17}$/.test(token),'rpc')
    const tx=typeof x.transactionHash==='string'&&/^0x[a-f0-9]{64}$/i.test(x.transactionHash)?x.transactionHash.toLowerCase():undefined
    return {ms,index,id,tx,anchor:x.blockHash+':'+index,token,metric}
  }).sort((a,b)=>a.ms-b.ms||a.index-b.index)
}

function editionKey(label:string){
  return label.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
}
function memberIds(name:string){
  const clean=name.normalize('NFKC').trim().toLowerCase().replace(/[. _-]/g,'')
  const result:string[]=[]
  for(const part of clean.split('x').length>1 && clean.startsWith('s') && /^s\d+(xs\d+)+$/.test(clean)?clean.split('x'):[clean]){
    const i=/^s\d{1,2}$/.test(part)?Number(part.slice(1)):names.indexOf(part)+1
    if(i>=1&&i<=24)result.push('S'+String(i).padStart(2,'0'))
  }
  return result
}
function edition(source:Json):Edition {
  const clean:Edition={}
  if(safeText(source.serial,20)&&/^[a-z0-9-]+$/i.test(source.serial))clean.serial=source.serial
  if(safeText(source.klass,40)&&/^[a-z0-9 -]+$/i.test(source.klass))clean.klass=source.klass
  if(safeText(source.image,240)&&(
    /^https:\/\/(?:resources|a6056a84169c4302bbb29edd133b91f1)\.cosmo\.fans\/images\/collection-front-image\/(?:[0-9]+\/)?[A-Za-z0-9_-]+\.(webp|jpg|jpeg|png|avif)$/.test(source.image)||
    /^https:\/\/imagedelivery\.net\/qQuMkbHJ-0s6rwu8vup_5w\/[a-zA-Z0-9_-]+\/(?:original|[1-4]x)$/.test(source.image)
  ))clean.image=source.image
  return clean
}
function validCard(c:unknown):c is Metadata {
  return c===false||isObject(c)&&safeText(c.label)&&safeText(c.editionId,144)&&/^[a-z0-9-]+$/.test(c.editionId)&&
    safeText(c.season,24)&&/^[A-Za-z0-9]+$/.test(c.season)&&!Object.hasOwn(Object.prototype,c.season)&&
    Array.isArray(c.members)&&c.members.length<=24&&c.members.every(m=>typeof m==='string'&&/^S(0[1-9]|1\d|2[0-4])$/.test(m))
}
export function parseCard(data:unknown,token:string):Metadata{
  ensure(isObject(data)&&Array.isArray(data.attributes)&&data.attributes.length<=100&&safeText(data.name,220),'metadata')
  const traits=data.attributes.filter(isObject)
  const read=(key:string)=>traits.filter(t=>t.trait_type===key).map(t=>t.value).filter((t):t is string=>safeText(t))
  const artists=read('Artist')
  ensure(artists.length>0,'metadata')
  const serial=/ #([0-9]+)$/.exec(data.name)
  if(serial)ensure(serial[1]===token,'metadata')
  if(!artists.some(a=>a.trim().toLowerCase()==='triples'))return false
  const label=data.name.replace(/ #\d+$/,'').trim()
  const season=read('Season')[0]
  const members=[...new Set(read('Member').flatMap(memberIds))].sort()
  const editionId=editionKey(label)
  const card={label,season,members,editionId,...edition({serial:read('Collection')[0],klass:read('Class')[0],image:data.image})}
  ensure(validCard(card),'metadata')
  return card
}

function compare(a:Counts,b:Counts):Counts {
  ensure(isCounts(a)&&isCounts(b)&&metrics.every(k=>a[k]>=b[k]),'history')
  return {minted:a.minted-b.minted,sent:a.sent-b.sent,spun:a.spun-b.spun}
}
function breakdown(end:Record<string,Counts>,begin:Record<string,Counts>){
  ensure(Object.keys(begin).every(key=>Object.hasOwn(end,key)),'history')
  return Object.keys(end).sort().map(key=>({key,counts:compare(end[key]!,begin[key]??empty())}))
    .filter(row=>metrics.some(m=>row.counts[m]>0))
}
export function makeFeed(stop:number,first:number,end:Totals,recent:Row[],history:Record<string,Indexed>){
  const windows:Json[]=[]
  const at=(ms:number)=>{
    if(ms===stop)return end
    const v=history[ms]
    ensure(v&&isCounts(v.n),'history')
    return v
  }
  for(const [period,width,count] of [['24h',hour,24],['7d',day,7],['30d',day,30]] as const){
    const start=stop-width*count
    if(first>start)continue
    const initial=at(start)
    ensure(initial.m&&initial.s,'history')
    const totals=compare(end.n,initial.n)
    const previous=first>start-width*count?null:compare(initial.n,at(start-width*count).n)
    const buckets=Array.from({length:count},(_,i)=>compare(at(start+width*(i+1)).n,at(start+width*i).n))
    const members=breakdown(end.m,initial.m).map(({key:id,counts})=>({id,counts}))
    const seasons=breakdown(end.s,initial.s).map(({key:name,counts})=>({name,counts}))
    ensure(members.length<=24&&seasons.length<=24&&metrics.every(m=>buckets.reduce((s,b)=>s+b[m],0)===totals[m]),'history')
    windows.push({period,totals,previous,buckets,members,seasons})
  }
  if(!windows.length)return null
  const out={schema:1,chain:'base',source,through:iso(stop),windows,recent:recent.map(({id,at,metric,units,label,editionId})=>({id,at,metric,units,label,editionId}))}
  ensure(new TextEncoder().encode(JSON.stringify(out)).length<45000)
  return out
}
// Only completed, fully covered UTC minutes are eligible. An older cursor can
// start mid-minute on upgrade. Never infer counts for that first partial minute.
function advanceMinute(doc:Checkpoint,at:number){
  const floor=(ms:number)=>Math.floor(ms/60000)*60000
  const current=doc.minute??{start:floor(doc.at),eligible:doc.at%60000===0&&doc.cursor===0,counts:empty(),events:[],complete:null}
  const next=floor(at)
  ensure(next>=current.start,'history')
  if(next===current.start){doc.minute=current;return}
  const complete=next-current.start>60000?{start:next-60000,counts:empty(),events:[]}:
    current.eligible?{start:current.start,counts:current.counts,events:current.events}:null
  doc.minute={start:next,eligible:true,counts:empty(),events:[],complete}
}
const encoder=new TextEncoder()
function cost(row:Entry){return encoder.encode(JSON.stringify(row)).length+48}
function addOne(doc:Checkpoint,e:Event,card:Metadata) {
  const metric=e.metric
  if(card===false||!metric)return
  doc.totals.n[metric]++
  if(doc.minute){
    const m=doc.minute
    m.counts[metric]++
    // Keep exact totals, bound samples independently of token volume and database row size.
    const entry:Entry=[e.id,metric,e.token,card.label]
    m.bytes=(m.bytes??m.events.reduce((sum,row)=>sum+cost(row),0))+cost(entry)
    m.events.unshift(entry)
    if(m.counts[metric]>32){
      let used=0
      const drop=m.events.findIndex(item=>item[1]===metric&&++used>32)
      if(drop>=0)m.bytes-=cost(m.events.splice(drop,1)[0]!)
    }
    // Even unusually long multilingual labels must fit in the existing 48 KB checkpoint.
    while(m.bytes>12500&&m.events.length)m.bytes-=cost(m.events.pop()!)
  }
  for(const id of card.members)(doc.totals.m[id]??=empty())[metric]++
  ;(doc.totals.s[card.season]??=empty())[metric]++
  const row:Row={id:e.id,at:iso(e.ms),metric,units:1,label:card.label,editionId:card.editionId,
    detail:{tokenId:e.token,season:card.season,members:card.members,...edition(card)}}
  let used=1
  doc.last=[row,...doc.last.filter(r=>r.metric!==metric||++used<=4)]
}
function validCheckpoint(v:unknown):v is Checkpoint{
  return isObject(v)&&integer(v.at)&&integer(v.first)&&v.at>=v.first&&v.first%step===0&&integer(blockAt(v.at))&&
    blockAt(v.at)>=postMigration&&integer(v.cursor)&&((v.cursor===0&&v.anchor===null)||
    (v.cursor>0&&safeText(v.anchor,100)))&&isObject(v.totals)&&isCounts(v.totals.n)&&isObject(v.totals.m)&&
    isObject(v.totals.s)&&Array.isArray(v.last)&&v.last.length<=12
}

// A newly minted card may precede its metadata. Retry the same token within
// the current lease. Never step past it or treat a failed lookup as zero.
export async function fetchCard188(token:string,reader:typeof fetch,until:number,wait=delay){
  ensure(/^[1-9][0-9]{0,18}$/.test(token),'metadata')
  let transient=false
  const network:typeof fetch=async(url,options)=>{
    transient=true
    const r=await reader(url,options)
    transient=r.status===404||r.status===408||r.status>=500
    return r
  }
  for(let attempt=0;;attempt++){
    try{
      const value=await json(network,metadataBase+token,{headers:{accept:'application/json'}},
        48000,Math.max(500,Math.min(8500,until-Date.now()-1500)),'metadata')
      return parseCard(value,token)
    }catch(e){
      const pause=attempt===0?650:1700
      if(!transient||attempt>=2||code(e,'metadata')==='limit'||Date.now()+pause+3500>=until)throw e
      await wait(pause)
    }
  }
}

async function getEntries(rows:Event[],db:Db,reader:typeof fetch,until:number,pace:number){
  const ids=[...new Set(rows.filter(r=>r.metric).map(r=>r.token))]
  const cached:unknown=ids.length?await db('cache',{ids}):{}
  ensure(isObject(cached),'database')
  const known=new Map<string,Metadata>()
  for(const [id,meta] of Object.entries(cached)){
    ensure(validCard(meta),'database')
    known.set(id,meta)
  }
  const additions:Record<string,Metadata>={}
  const pending=ids.filter(id=>!known.has(id)).slice(0,320)
  let error:Problem|null=null,next=0,after=0
  async function lane(){
    while(!error&&next<pending.length){
      const when=Math.max(Date.now(),after)
      // Leave enough budget for one slow canonical metadata response.
      // A timeout must not advance the verified cursor past an unknown token.
      if(when>=until-13000)return
      after=when+pace
      const token=pending[next++]!
      if(when>Date.now())await delay(when-Date.now())
      if(error||Date.now()>=until-12500)return
      try{
        const parsed=await fetchCard188(token,reader,until)
        additions[token]=parsed
        known.set(token,parsed)
      }catch(e){error=code(e,'metadata');return}
    }
  }
  await Promise.all(Array.from({length:Math.min(6,pending.length)},lane))
  return {known,additions,error}
}

// Persist only the verified prefix. Within a large block, resume at the next log, checking the
// last consumed event against the block hash and log index to prevent double counting.
type Slice = { ms:number, edition:string, sent:number, spun:number, minted:number }
type BatchTx = { ms:number, tx:string, metric:'sent'|'spun', units:number, edition:string }
type Delta = { prefixes:Boundary[], flows:Slice[], trades:BatchTx[], start:number, cursor:number }
export function rollup(start:number,cursor:number) {
  const delta:Delta={start,cursor,prefixes:[],flows:[],trades:[]}
  const flows=new Map<string,Slice>(), trades=new Map<string,BatchTx>()
  let next=(Math.floor(start/60000)+1)*60000
  function close(ms:number,totals:Totals) {
    for(;next<=ms;next+=60000)delta.prefixes.push({ms:next,value:structuredClone(totals)})
  }
  function take(e:Event,c:Metadata) {
    if(!c||!e.metric)return
    const ms=Math.floor(e.ms/60000)*60000
    const edition=c.editionId==='atom01-kr-e-000z'?'atom01-kre-000z':c.editionId
    const key=ms+'/'+edition
    let row=flows.get(key)
    if(!row){row={ms,edition,...empty()};flows.set(key,row);delta.flows.push(row)}
    row[e.metric]++
    // Transfers are grouped by their real transaction hash across partial-block retries.
    if(e.metric==='minted'||!e.tx)return
    const id=e.tx+'/'+e.metric
    let group=trades.get(id)
    if(!group){
      group={ms:e.ms,tx:e.tx,metric:e.metric,units:0,edition}
      trades.set(id,group)
      delta.trades.push(group)
    }
    group.units++
  }
  return {delta,close,take}
}
export function apply(doc:Checkpoint,rows:Event[],stop:number,known:Map<string,Metadata>,initial:boolean) {
  const boundaries:Boundary[]=[]
  let lastAtBoundary:Row[]=[]
  function mark(ms:number){
    boundaries.push({ms,value:structuredClone(doc.totals)})
    lastAtBoundary=doc.last.filter(r=>Date.parse(r.at)<ms&&Date.parse(r.at)>=ms-30*day)
  }
  if(initial)mark(doc.first)
  const market=rollup(doc.at,doc.cursor)
  const skip=doc.cursor
  if(skip>0)ensure(rows[skip-1]?.ms===doc.at&&rows[skip-1]?.anchor===doc.anchor,'history')
  let count=skip
  while(count<rows.length&&count-skip<900) {
    const e=rows[count]!
    const card=e.metric===null?false:known.get(e.token)
    if(card===undefined)break
    for(let t=floor5(doc.at)+step;t<=e.ms;t+=step)mark(t)
    market.close(e.ms,doc.totals)
    market.take(e,card)
    advanceMinute(doc,e.ms)
    doc.at=e.ms
    addOne(doc,e,card)
    count++
  }
  const end=rows[count]?.ms??stop
  for(let t=floor5(doc.at)+step;t<=end;t+=step)mark(t)
  market.close(end,doc.totals)
  advanceMinute(doc,end)
  doc.at=end
  doc.cursor=0
  doc.anchor=null
  if(count&&rows[count-1]!.ms===end){
    let i=count-1
    while(i>=0&&rows[i]!.ms===end)i--
    doc.cursor=count-i-1
    doc.anchor=rows[count-1]!.anchor
  }
  return {delta:market.delta,boundaries,lastAtBoundary,all:count===rows.length,done:count-skip}
}

async function batch(before:unknown,db:Db,reader:typeof fetch,until:number){
  const rpc=makeRPC(reader)
  ensure(hexNum(await rpc('eth_chainId',[]))===8453,'rpc')
  const head=safeEnd(await rpc('eth_getBlockByNumber',['safe',false]),Date.now())
  const first=floor5(head-60000)
  const initial=before==null
  ensure(initial||validCheckpoint(before),'database')
  const doc:Checkpoint=validCheckpoint(before)?structuredClone(before):
    {first,at:first,cursor:0,anchor:null,last:[],totals:counters()}
  const begin=doc.at
  if(head-begin<15000)return {...emptyBatch(),problem:'delayed' as const}
  // A quiet interval can be retried against up to 1,990 consecutive safe blocks.
  let stop=Math.min(begin+1990*blockMs,head)
  let rows:Event[]=[]
  for(let attempt=0;attempt<3;attempt++) {
    try{
      const raw=await rpc('eth_getLogs',[{address:contract,topics:[transfer],
        fromBlock:hex(blockAt(begin)),toBlock:hex(blockAt(stop)-1)}])
      // An empty response is never evidence of zero activity. Wait for a nonempty overlapping read.
      if(Array.isArray(raw)&&raw.length===0)throw new Issue('delayed')
      rows=decodeLogs(raw,begin,stop)
      break
    }catch(e){
      if(code(e,'rpc')!=='rpc'||attempt===2||Date.now()>until-9000)throw e
      stop=begin+Math.max(1,Math.floor((stop-begin)/(2*blockMs)))*blockMs
    }
  }
  ensure(rows.length,'rpc')
  if(doc.cursor>0)ensure(rows[doc.cursor-1]?.ms===begin&&rows[doc.cursor-1]?.anchor===doc.anchor,'history')
  const page=rows.slice(doc.cursor,doc.cursor+900)
  // A missing transfer hash cannot safely be attributed to a sweep. Retry this range.
  ensure(page.every(r=>r.metric!=='sent'&&r.metric!=='spun'||r.tx!==undefined),'rpc')
  const sample=page.find(r=>r.metric)
  if(initial&&sample){
    const result=await rpc('eth_call',[{to:contract,data:'0xc87b56dd'+BigInt(sample.token).toString(16).padStart(64,'0')},'latest'])
    const uri=metadataBase+sample.token
    const uriHex=[...new TextEncoder().encode(uri)].map(x=>x.toString(16).padStart(2,'0')).join('')
    ensure(typeof result==='string'&&result.slice(2,66)===hex(32).slice(2).padStart(64,'0')&&
      hexNum('0x'+result.slice(66,130))===uri.length&&result.slice(130,130+uriHex.length)===uriHex,'configuration')
  }
  const {known,additions,error}=await getEntries(page,db,reader,until,135)
  const out=apply(doc,rows,stop,known,initial)
  if(!out.done&&doc.at===begin&&(!initial||doc.cursor===0))throw new Issue(error??'delayed')
  const point=out.boundaries.at(-1)
  let reading:Json|null=null
  // apply() closes only complete boundaries before the first unverified token.
  // A later failed lookup must not withhold the already verified window.
  if(point&&point.ms-doc.first>=day&&Date.now()-point.ms<6*hour) {
    const history=await db('history',{stop_ms:point.ms})
    ensure(isObject(history),'history')
    reading=makeFeed(point.ms,doc.first,point.value,out.lastAtBoundary,history as Record<string,Indexed>)
  }
  // A progressing backlog retries on the next normal tick. Persistent stalls
  // and rate limiting still use the database backoff.
  const problem:Problem|null=error==='metadata'&&doc.at>begin?'delayed':error??(head-doc.at>2*step?'delayed':null)
  return {next_doc:doc,additions,boundaries:out.boundaries,reading,problem,delta:out.delta}
}

async function run(k:string,db:Db,reader:typeof fetch,deadline:number,configured:boolean) {
  const lock=await db('start',{k})
  if(!isObject(lock)||typeof lock.lease!=='string'||!uuid.test(lock.lease))return 403
  let result:Result
  try{
    ensure(configured,'configuration')
    result=await batch(lock.doc,db,reader,deadline)
  }
  catch(e){result={...emptyBatch(),problem:code(e,'schema')}}
  const {delta,...legacy}=result
  const ok=delta
    ? await db('finish8',{lock_id:lock.lease,...legacy,delta})
    : await db('finish',{lock_id:lock.lease,...legacy})
  if(ok!==true)return 409
  if(result.problem&&result.problem!=='delayed'){
    console.warn('Objekt sync retained the last published reading',result.problem)
    return 503
  }
  return 204
}

function publishedStatus(s:unknown,chain:string|undefined,conflict:boolean){
  ensure(isObject(s),'database')
  const first=integer(s.since)?s.since:null
  const latest=integer(s.until)?s.until:null
  const minutes=latest!==null&&first!==null?Math.floor((latest-first)/60000):0
  const behind=latest===null?null:Math.floor(Math.max(0,Date.now()-latest)/60000)
  const published=typeof s.publishedThrough==='string'?Date.parse(s.publishedThrough):NaN
  const health=conflict?'another_provider_configured':chain!=='base'?'set_ARCHIVE_OBJEKT_CHAIN_to_base':
    s.issue&&s.issue!=='delayed'?'retrying':latest===null?'waiting':behind!==null&&behind>=20?'delayed':
    first===null||!Number.isFinite(published)||published<first+day?'warming_up':
    Date.now()-published>=20*60000?'delayed':'live'
  return {status:health, chain:'base',source, since:first===null?null:iso(first),
    observedThrough:latest===null?null:iso(latest), partialBlock:s.inBlock!==0&&s.inBlock!==null,
    minutesObserved:minutes, minutesBehind:behind, cumulativeSinceStart:s.counts,
    first24hBoundary:first===null?null:iso(first+day),publishedThrough:s.publishedThrough,
    lastAttempt:s.lastAttempt,lastProgress:s.lastProgress,issue:s.issue,nextRetry:s.nextRetry}
}

function recentView(v:unknown) {
  ensure(isObject(v)&&Array.isArray(v.recent)&&v.recent.length<=12,'database')
  if(v.at===null)return {schema:1,chain:'base',status:'waiting',recent:[]}
  const at=v.at
  ensure(integer(at)&&integer(v.cursor)&&typeof v.retrying==='boolean','database')
  const recent=v.recent.map(row=>{
    ensure(isObject(row)&&safeText(row.id,40)&&/^\d+-\d+$/.test(row.id)&&safeText(row.at,28)&&
      Date.parse(row.at)<=at&&row.units===1&&metrics.some(m=>m===row.metric)&&safeText(row.label)&&
      safeText(row.editionId,144)&&/^[a-z0-9-]+$/.test(row.editionId),'schema')
    const {id,label,editionId,metric,at:time,detail}=row
    const item={id,label,editionId,metric,at:time,units:1}
    // Preserve pre-upgrade rows until the next activity in their category.
    if(detail==null)return item
    ensure(isObject(detail)&&safeText(detail.tokenId,18)&&/^[1-9]\d*$/.test(detail.tokenId)&&
      validCard({...detail,label,editionId}),'schema')
    return {...item,detail:{tokenId:detail.tokenId,season:detail.season,members:detail.members,...edition(detail)}}
  })
  let minute=null
  if(v.minute!=null){
    const m=v.minute
    ensure(isObject(m)&&integer(m.start)&&m.start===Math.floor(at/60000)*60000-60000&&isCounts(m.counts),'schema')
    const {sent,spun,minted}=m.counts
    const start=m.start
    const raw=m.events??[]
    ensure(Array.isArray(raw)&&raw.length<=96)
    const events=raw.map((entry:unknown)=>{
      ensure(Array.isArray(entry)&&entry.length===4)
      const [id,metric,tokenId,label]=entry
      ensure(safeText(id,40)&&/^\d+-\d+$/.test(id)&&metrics.includes(metric)&&
        safeText(tokenId,18)&&/^[1-9]\d*$/.test(tokenId)&&safeText(label))
      const ms=pointTime(Number(id.split('-')[0]))
      ensure(ms>=start&&ms<start+60000)
      const item={id,metric,tokenId,label,editionId:editionKey(label),units:1,at:iso(ms)}
      const card=isObject(v.details)?v.details[tokenId]:undefined
      if(!validCard(card)||!card||card.label!==label||card.editionId!==item.editionId)return item
      return {...item,detail:{tokenId,season:card.season,members:card.members,...edition(card)}}
    })
    minute={start:iso(start),counts:{sent,spun,minted},events}
  }
  return {schema:1,chain:'base',through:iso(at),cursor:v.cursor,retrying:v.retrying,recent,minute}
}

export function publicRadar188(x:unknown) {
  ensure(isObject(x)&&integer(x.since)&&integer(x.through)&&x.through>x.since&&x.through%60000===0&&
    x.through-x.since<=7*day&&x.through<=Date.now()+60000&&Array.isArray(x.rows)&&x.rows.length<=24,'database')
  const ids=new Set<string>()
  const rows=x.rows.map(r=>{
    ensure(isObject(r)&&typeof r.key==='string'&&/^[a-z0-9-]{1,144}$/.test(r.key)&&!ids.has(r.key)&&
      integer(r.sent)&&integer(r.prior)&&integer(r.minted)&&integer(r.priorMints)&&integer(r.spun),'database')
    ids.add(r.key)
    return {key:r.key,sent:r.sent,prior:r.prior,minted:r.minted,priorMints:r.priorMints,spun:r.spun}
  })
  return {since:x.since,through:x.through,rows}
}

export async function handle(req:Request,get:Setting,reader:typeof fetch=fetch){
  const started=Date.now()
  const headers={'access-control-allow-origin':'*','cache-control':'no-store','x-content-type-options':'nosniff'}
  const fail=(status:number)=>new Response(null,{status,headers})
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'access-control-allow-methods':'GET, OPTIONS'}})
  if(req.method!=='GET'&&req.method!=='POST')return fail(405)
  const k=req.headers.get('x-objekt-tick')??''
  if(req.method==='POST'&&!uuid.test(k))return fail(403)
  try{
    const db=database(get,reader)
    const chain=get('ARCHIVE_OBJEKT_CHAIN')
    const conflict=Boolean(get('ARCHIVE_OBJEKT_ACTIVITY_URL')?.trim())
    if(req.method==='GET'){
      if(new URL(req.url).searchParams.get('view')==='radar'){
        ensure(chain==='base'&&!conflict,'configuration')
        const raw=await db('radar188',{})
        const radar=publicRadar188(raw)
        return Response.json(radar,{headers:{...headers,'cache-control':'public, max-age=10'}})
      }
      if(new URL(req.url).searchParams.get('view')==='recent'){
        ensure(chain==='base'&&!conflict,'configuration')
        const snapshot=recentView(await db('recent',{}))
        return Response.json(snapshot,{headers:{...headers,'cache-control':'public, max-age=10'}})
      }
      const status=publishedStatus(await db('status',{}),chain,conflict)
      return Response.json(status,{headers:{...headers,'cache-control':'public, max-age=20'}})
    }
    return fail(await run(k,db,reader,started+43000,chain==='base'&&!conflict))
  }catch(e){
    return Response.json({status:'unavailable',issue:code(e,'database')},{headers,status:503})
  }
}
if(deno)deno.serve(req=>handle(req,name=>deno.env.get(name)))
