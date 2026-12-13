import { dailyPlan, dayInSeoul, grade, isLevel } from '../_shared/daily.ts'

type Env = (key:string)=>string|undefined
type Runtime = {env:{get:Env},serve:(fn:(req:Request)=>Promise<Response>)=>unknown}
type Json = Record<string,unknown>
const deno=(globalThis as typeof globalThis & {Deno?:Runtime}).Deno
const record=(x:unknown):x is Json=>!!x&&typeof x==='object'&&!Array.isArray(x)
const encoder=new TextEncoder()
const bytes=(s:string)=>encoder.encode(s)
const hex=(bin:ArrayBuffer)=>Array.from(new Uint8Array(bin),x=>x.toString(16).padStart(2,'0')).join('')
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'content-type',
  'access-control-allow-methods':'GET, POST, OPTIONS','x-content-type-options':'nosniff','cache-control':'no-store'}
function respond(body:unknown,status=200,ttl=0) {
  return Response.json(body,{status,headers:ttl?{...cors,'cache-control':'public, max-age='+ttl}:cors})
}
async function read(stream:ReadableStream<Uint8Array>|null,max:number) {
  if(!stream)throw Error('Empty body')
  const reader=stream.getReader(), parts:string[]=[], decoder=new TextDecoder('utf-8',{fatal:true})
  let size=0
  try{
    for(;;){
      const r=await reader.read()
      if(r.done)break
      if((size+=r.value.byteLength)>max)throw Error('Payload size')
      parts.push(decoder.decode(r.value,{stream:true}))
    }
    parts.push(decoder.decode())
    return JSON.parse(parts.join('')) as unknown
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
async function rpc(get:Env,reader:typeof fetch,method:'market'|'board'|'submit',data:Json) {
  const origin=get('SUPABASE_URL')?.replace(/\/+$/,'')
  const keys:unknown=JSON.parse(get('SUPABASE_SECRET_KEYS')||'{}')
  const secret=record(keys)&&typeof keys.default==='string'?keys.default:get('SUPABASE_SERVICE_ROLE_KEY')
  if(!origin||!/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(origin)||!secret)throw Error('Storage unavailable')
  const headers=new Headers({apikey:secret,'content-type':'application/json'})
  if(secret.startsWith('eyJ')) headers.set('authorization','Bearer '+secret)
  const r=await reader(origin+'/rest/v1/rpc/os8_'+method,{method:'POST',headers,body:JSON.stringify(data),
    redirect:'error',signal:AbortSignal.timeout(5500)})
  if(!r.ok){await r.body?.cancel();throw Error('Read unavailable')}
  return read(r.body,method==='market'?128000:8000)
}

// Anonymous, signed daily entry. Only an HMAC pseudonym is stored for this KST day.
// Recompute every result here. No client score, leaderboard position or elapsed time is accepted.
export async function archiveEndpoint(req:Request,get:Env,reader:typeof fetch=fetch,now=Date.now()) {
  const fail=(status:number)=>respond({error:status===429?'limited':status===503?'unavailable':'invalid'},status)
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
  try{
    const q=new URL(req.url).searchParams
    const day=dayInSeoul(now)
    if(req.method==='GET'){
      if(q.get('view')==='market'){
        const card=q.get('edition')
        if(card!==null&&!/^[a-z0-9-]{1,144}$/.test(card))return fail(400)
        const data=await rpc(get,reader,'market',{card})
        return record(data)&&data.schema===8 ? respond(data,200,20):fail(503)
      }
      const level=q.get('level')
      if(q.get('view')!=='board'||!isLevel(level))return fail(400)
      const board=await rpc(get,reader,'board',{d:day,mode:level,who:null})
      return record(board)?respond(board,200,20):fail(503)
    }
    if(req.method!=='POST')return fail(405)
    if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')??'')||Number(req.headers.get('content-length'))>2048)return fail(400)
    const body=await read(req.body,2048).catch(()=>null)
    if(!record(body)||body.day!==day||!isLevel(body.level)||typeof body.device!=='string'||
      !/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(body.device))return fail(400)
    const signing=get('WAV_SIGNING_KEY')
    if(!signing||signing.length<32)return fail(503)
    const key=await crypto.subtle.importKey('raw',bytes(signing),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
    const mac=async(s:string)=>hex(await crypto.subtle.sign('HMAC',key,bytes(s)))
    const mode=body.level,who=await mac('player|'+day+'|'+body.device)
    const payload='daily-v1|'+day+'|'+mode+'|'+who
    if(body.action==='start')return respond({day,level:mode,ticket:await mac(payload)})
    if(body.action!=='submit'||Object.keys(body).some(k=>!['action','day','level','device','ticket','picks','nickname'].includes(k)))return fail(400)
    if(typeof body.ticket!=='string'||!/^[0-9a-f]{64}$/.test(body.ticket)||
      !await crypto.subtle.verify('HMAC',key,Uint8Array.from(body.ticket.match(/../g)!,s=>parseInt(s,16)),bytes(payload)))return fail(403)
    if(typeof body.nickname!=='string')return fail(400)
    const nickname=body.nickname.normalize('NFKC').trim()
    if(!/^[\p{L}\p{N}_ -]{0,16}$/u.test(nickname))return fail(400)
    let points:number
    try{points=grade(dailyPlan(day,mode),body.picks).score}catch{return fail(400)}
    const remote=req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'shared'
    const throttle=await mac('submit|'+Math.floor(now/60000)+'|'+remote.slice(0,64))
    const result=await rpc(get,reader,'submit',{d:day,mode,who,alias_name:nickname||null,points,throttle})
    if(!record(result))return fail(503)
    if(result.limited)return fail(429)
    if(result.conflict||!record(result.me)||result.me.score!==points)return fail(409)
    return respond(result)
  }catch{return fail(503)}
}
if(deno)deno.serve(req=>archiveEndpoint(req,name=>deno.env.get(name)))

