import {afterAll,beforeAll,expect,it} from 'vitest'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {archiveEndpoint} from '../../supabase/functions/super-task/index'
import {dailyPlan,dayInSeoul} from '../../supabase/functions/_shared/daily'
import {apply} from '../../supabase/functions/objekt-sync/index'
import {marketSnapshot} from '../../src/features/market/rolling'

const db=new PGlite()
const ddl=(f:string)=>readFileSync(f,'utf8')
const migration=ddl('supabase/migrations/20261213080000_archive_v8.sql')
beforeAll(async()=>{
  await db.exec(ddl('tests/v8/legacy.sql'))
  await db.exec(ddl('supabase/functions/objekt-sync/minute.sql'))
  await db.exec(migration)
  await db.exec(migration)
})
afterAll(async()=>{await db.close()})
async function scalar<T>(expr:string,values:unknown[]=[]){
  const {rows}=await db.query<{value:T}>('select '+expr+' as value',values)
  return rows[0]!.value
}
it('uses a single atomic lease to publish both versions and carries split transactions over to a closed minute',async()=>{
  const first=Math.floor((Date.now()-900000)/300000)*300000
  const doc:Parameters<typeof apply>[0]={first,at:first,cursor:0,anchor:null,totals:{n:{minted:0,spun:0,sent:0},m:{},s:{}},last:[]}
  const edition='divine02-s20-101z'
  const logs=Array.from({length:17},(_,i)=>({ms:first+65000,id:'x-'+i,index:i,metric:(i<10?'sent':i<15?'spun':'minted') as 'sent'|'spun'|'minted',tx:'0x'+'a'.repeat(64),anchor:String(i),token:String(i+1)}))
  const known=new Map(logs.map(e=>[e.token,{editionId:edition,label:'S20 101Z',members:['S20'],season:'Divine02'}]))
  const initial=apply(doc,logs,first+120000,new Map([...known].slice(0,6)),true)
  const lock=async()=>{
    const id=crypto.randomUUID()
    await db.query("update archive24_private.os10 set lease=$1,locked_until=now()+interval '1 minute' where id",[id])
    return id
  }
  const finish=(key:string,out:ReturnType<typeof apply>)=>scalar<boolean>("public.os10_finish8($1,$2::jsonb,'{}',$3::jsonb,null,null,$4::jsonb)",
    [key,JSON.stringify(doc),JSON.stringify(out.boundaries),JSON.stringify(out.delta)])
  const key=await lock()
  expect(await finish(key,initial)).toBe(true)
  expect(await finish(key,initial)).toBe(false)
  expect(await scalar('public.os8_market(null)')).toBeNull()
  const rest=apply(doc,logs,first+120000,known,false)
  const key2=await lock()
  const bad=structuredClone(rest)
  bad.delta.flows[0].sent=-1
  await expect(finish(key2,bad)).rejects.toThrow()
  expect(await scalar('public.os8_market(null)')).toBeNull()
  expect(await finish(key2,rest)).toBe(true)
  const feed=marketSnapshot(await scalar('public.os8_market(null)'))
  const histogram=marketSnapshot(await scalar('public.os8_market($1)',[edition]),edition)
  if(feed.type!=='overview'||histogram.type!=='edition')throw Error()
  expect(feed.alerts.map(a=>a.units).sort((a,b)=>a-b)).toEqual([5,10])
  expect(feed.periods[0].totals.net).toBe(-3)
  expect(histogram.totals).toEqual({minted:2,spun:5,sent:10})
  expect(await scalar("public.os10_recent()->'minute'->'counts'")).toEqual(histogram.totals)
})
it('supports ties, idempotency, one course per device, request limits and private tables',async()=>{
  const submit=(id:string,points:number,level='normal')=>scalar<{total:number;me:{rank:number;percentile:number;score:number};limited?:boolean;conflict?:boolean}>(
    "public.os8_submit((now() at time zone 'Asia/Seoul')::date,$1,$2,'WAV',$3,$4)",[level,id.repeat(64),points,'c'.repeat(64)])
  await submit('a',80);await submit('b',80);await submit('c',100)
  const r=await submit('a',100)
  expect(r.total).toBe(3)
  expect(r.me).toEqual({score:80,rank:2,percentile:66.7})
  expect((await submit('a',100,'advanced')).conflict).toBe(true)
  const limited=await scalar<boolean>("(select bool_or(result ? 'limited') from (select public.os8_submit((now() at time zone 'Asia/Seoul')::date,'normal',repeat('a',64),'WAV',80,repeat('c',64)) as result from generate_series(1,51)) as calls)")
  expect(limited).toBe(true)
  expect(await scalar("has_function_privilege('anon','public.os8_market(text)','execute')")).toBe(false)
  expect(await scalar("has_table_privilege('authenticated','archive24_private.os8_score','select')")).toBe(false)
  expect(await scalar("has_function_privilege('service_role','public.os8_market(text)','execute')")).toBe(true)
})

it('passes the public HTTP contract through real RPCs without returning internal identity or addresses',async()=>{
  const get=(k:string)=>new Map([['SUPABASE_URL','https://abcdefghijklmnopqrst.supabase.co'],['SUPABASE_SERVICE_ROLE_KEY','test'],['WAV_SIGNING_KEY','t'.repeat(64)]]).get(k)
  const reader:typeof fetch=async(url,init)=>{
    const v=JSON.parse(String(init?.body))
    if(String(url).endsWith('/os8_market'))return Response.json(await scalar('public.os8_market($1)',[v.card]))
    if(String(url).endsWith('/os8_submit'))return Response.json(await scalar('public.os8_submit($1,$2,$3,$4,$5,$6)',[v.d,v.mode,v.who,v.alias_name,v.points,v.throttle]))
    if(String(url).endsWith('/os8_board'))return Response.json(await scalar('public.os8_board($1,$2,$3)',[v.d,v.mode,v.who]))
    throw Error('unexpected endpoint')
  }
  const when=Date.now(),day=dayInSeoul(when),level='advanced',device=crypto.randomUUID()
  const query=(q:string,payload?:object)=>archiveEndpoint(new Request('https://example.test/'+q,payload?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}:undefined),get,reader,when)
  const snapshot=await (await query('?view=market')).json()
  expect(marketSnapshot(snapshot).type).toBe('overview')
  const {ticket}=await (await query('',{action:'start',day,device,level})).json()
  const picks=dailyPlan(day,level).map(q=>q.answer)
  const response=await query('',{action:'submit',day,device,level,picks,ticket,nickname:'테스트'})
  expect(response.status).toBe(200)
  const result=await response.json()
  expect(result.me.score).toBe(100)
  const board=await (await query('?view=board&level=advanced')).json()
  expect(board.me).toBeNull()
  expect(board.top[0]).toMatchObject({rank:1,score:100,nickname:'테스트'})
  expect(JSON.stringify(board)).not.toMatch(/player|device|ticket|0x[0-9a-f]{40}|[a-f0-9]{64}/)
})
