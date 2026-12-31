import {readSocial188,updateSocial188} from './instagram188.ts'
import { collectPulse, readPulse } from './index.ts'
import type { Env } from './index.ts'
import { object, supabaseOrigin } from '../../src/data/archiveLive.ts'
import { pulseLimit } from '../../src/data/archivePulse.ts'
import { pulseJson, mvSelection, archiveMVIds, matchesMV } from '../../src/data/pulseSources.ts'

type Setting = (name: string)=>string|undefined
type DataApi = (route:string,method?:'GET'|'POST'|'PATCH',body?:unknown)=>Promise<Response>
interface Runtime {
  env:{get:Setting}
  serve(handler:(request:Request)=>Promise<Response>):unknown
}
const runtime = (globalThis as typeof globalThis & {Deno?:Runtime}).Deno
const uuidPattern=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const initialIds=archiveMVIds.join(',')

function projectApi(origin:string,setting:Setting,fetcher:typeof fetch):DataApi {
  let key:string|undefined
  try {
    const keys:unknown=JSON.parse(setting('SUPABASE_SECRET_KEYS')||'{}')
    if (object(keys)&&typeof keys.default==='string') key=keys.default
  } catch { /* An older project can expose a legacy service role JWT. */ }
  const secret=key||setting('SUPABASE_SERVICE_ROLE_KEY')
  if (!secret) throw new Error('Missing server credentials')
  return (route,method='GET',body)=>{
    const headers=new Headers({apikey:secret,accept:'application/json','content-type':'application/json'})
    if (!key && secret.startsWith('eyJ')) headers.set('authorization','Bearer '+secret)
    if (method!=='GET') headers.set('prefer','return=representation')
    return fetcher(origin+'/rest/v1/'+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body),
      redirect:'error',signal:AbortSignal.timeout(8_000)})
  }
}

export function databaseStore(api:DataApi):Env['PULSE_STORE'] {
  type Saved = {version:string;payload:unknown}
  let loading:Promise<Map<string,Saved>>|undefined
  async function load() {
    const rows=await pulseJson(await api('archive24_readings?select=id,version,payload&limit=3'),pulseLimit*4)
    if (!Array.isArray(rows)) throw new Error('Missing rows')
    const saved=new Map<string,Saved>()
    for (const row of rows) {
      if (!object(row)||typeof row.id!=='string'||typeof row.version!=='string'||!uuidPattern.test(row.version)
        || row.payload===undefined) throw new Error('Malformed snapshot')
      saved.set(row.id,{version:row.version,payload:row.payload})
    }
    return saved
  }
  return {
    async get(key){
      loading??=load()
      const entry=(await loading).get(key)
      return !entry?null:{httpEtag:'"'+entry.version+'"',size:new TextEncoder().encode(JSON.stringify(entry.payload)).byteLength,
        json:async()=>entry.payload}
    },
    async put(key,bytes,options) {
      const etag=options.onlyIf.get('if-match')
      const prior=etag?.slice(1,-1)
      if (etag ? !prior || !uuidPattern.test(prior) : options.onlyIf.get('if-none-match')!=='*') {
        throw new Error('Write precondition missing')
      }
      const changes={updated_at:new Date().toISOString(),version:crypto.randomUUID(),payload:JSON.parse(bytes) as unknown}
      const result=prior
        ? await api('archive24_readings?select=version&id=eq.'+encodeURIComponent(key)+'&version=eq.'+prior,'PATCH',changes)
        : await api('archive24_readings?select=version','POST',{id:key,...changes})
      loading=undefined
      if (result.status===409) {await result.body?.cancel();return null}
      const saved=await pulseJson(result,2048)
      if (!Array.isArray(saved)) throw new Error('Write not confirmed')
      return saved.length===1&&saved[0]?.version===changes.version?true:null
    },
  }
}

export function setupSql(origin:string):string {
  if (!supabaseOrigin(origin)) throw new Error('Invalid project URL')
  return `-- THE 24TH ARCHIVE v7.3.1 · Run in this project's SQL Editor as postgres.
begin;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create schema if not exists archive24_private;
revoke all on schema archive24_private from public, anon, authenticated;
create table if not exists archive24_private.tickets (
  id uuid primary key,
  deadline timestamptz not null
);
revoke all on table archive24_private.tickets from public, anon, authenticated;

create table if not exists public.archive24_readings (
  id text primary key check (id in ('archive-os/pulse/v1/videos.json',
    'archive-os/pulse/v1/charts.json','archive-os/pulse/v1/objekt.json')),
  version uuid not null,
  updated_at timestamptz not null default now(),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=150000)
);
alter table public.archive24_readings enable row level security;
revoke all on table public.archive24_readings from public, anon, authenticated;
grant select, insert, update on table public.archive24_readings to service_role;

create or replace function public.archive24_claim(ticket uuid)
returns boolean language plpgsql security definer set search_path = '' as $claim$
begin
  delete from archive24_private.tickets where id=$1 and deadline>clock_timestamp();
  return found;
end;
$claim$;
revoke all on function public.archive24_claim(uuid) from public, anon, authenticated;
grant execute on function public.archive24_claim(uuid) to service_role;

create or replace function archive24_private.tick()
returns bigint language plpgsql security definer set search_path = '' as $tick$
declare
  code uuid := gen_random_uuid();
  request_number bigint;
begin
  delete from archive24_private.tickets where deadline<=now();
  delete from public.archive24_readings where updated_at < now()-interval '72 hours';
  insert into archive24_private.tickets(id, deadline) values(code,now()+interval '50 seconds');
  select net.http_post(
    url := '${origin}/functions/v1/archive-pulse',
    headers := jsonb_build_object('Content-Type','application/json','x-archive-cron',code::text),
    body := '{}'::jsonb,
    timeout_milliseconds := 45000
  ) into request_number;
  return request_number;
end;
$tick$;
revoke all on function archive24_private.tick() from public, anon, authenticated;
select cron.schedule('archive24-refresh','* * * * *','select archive24_private.tick()');
notify pgrst, 'reload schema';
commit;
`
}

export async function handleArchive(request:Request,setting:Setting,fetcher:typeof fetch=fetch,now=new Date()) {
  const origin=setting('SUPABASE_URL')?.replace(/\/+$/,'')
  const headers=new Headers({'access-control-allow-origin':'*','cache-control':'no-store','x-content-type-options':'nosniff'})
  const error=(status:number)=>new Response(null,{status,headers})
  if (!supabaseOrigin(origin)) return error(503)
  const path=new URL(request.url).pathname.replace(/\/+$/,'')
  if (request.method==='OPTIONS') {
    headers.set('access-control-allow-methods','GET, HEAD, OPTIONS')
    return error(204)
  }
  if (path.endsWith('/setup.sql') && request.method==='GET') {
    headers.set('content-type','text/plain; charset=utf-8')
    return new Response(setupSql(origin),{headers})
  }
  if (!['GET','HEAD','POST'].includes(request.method)) return error(405)
  if (request.method==='HEAD') return error(200)
  const ticket=request.headers.get('x-archive-cron')||''
  if (request.method==='POST' && !uuidPattern.test(ticket)) return error(403)
  try {
    const api=projectApi(origin,setting,fetcher)
    const env:Env={PULSE_STORE:databaseStore(api),YOUTUBE_KEY:setting('ARCHIVE_YOUTUBE_API_KEY'),
      VIDEO_IDS:setting('ARCHIVE_YOUTUBE_VIDEO_IDS')?.trim()||initialIds,
      OBJEKT_ACTIVITY_URL:setting('ARCHIVE_OBJEKT_ACTIVITY_URL'),OBJEKT_CHAIN:setting('ARCHIVE_OBJEKT_CHAIN'),
      OBJEKT_ACTIVITY_TOKEN:setting('ARCHIVE_OBJEKT_ACTIVITY_TOKEN')}
    if (request.method==='POST') {
      const accepted=await pulseJson(await api('rpc/archive24_claim','POST',{ticket}),512)
      if (accepted!==true) return error(403)
      await Promise.all([
        collectPulse(env,now,fetcher),
        updateSocial188(api,setting,now,fetcher).catch(()=>console.warn('Instagram retained its previous snapshot')),
      ])
      return error(204)
    }
    if(new URL(request.url).searchParams.get('view')==='instagram'){
      const feed=await readSocial188(api,setting,now)
      return feed?Response.json(feed,{headers}):error(204)
    }
    const snapshot=await readPulse(env,+now)
    const ids=env.VIDEO_IDS?.trim()
    let includeVideos=false
    try {
      const selection=mvSelection(ids)
      const catalogue=archiveMVIds.every(id=>selection.includes(id))
      includeVideos=Boolean(env.YOUTUBE_KEY && snapshot.videos && (catalogue
        ? snapshot.videos.value.every(row=>matchesMV(row.id,row.title))
        : snapshot.videos.value.map(row=>row.id).join(',')===selection.join(',')))
    }
    catch { includeVideos=false }
    const json=JSON.stringify({...snapshot,videos:includeVideos?snapshot.videos:null})
    if (new TextEncoder().encode(json).byteLength>pulseLimit) return error(503)
    headers.set('cache-control','no-store')
    headers.set('content-type','application/json; charset=utf-8')
    return new Response(json,{headers})
  } catch {return error(503)}
}

if (runtime) runtime.serve(request=>handleArchive(request,name=>runtime.env.get(name)))
