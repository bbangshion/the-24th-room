-- Integration fixture for the existing v7.5 lease and checkpoint RPC.
-- No network or cron extensions are needed to exercise its transaction.
create role anon; create role authenticated; create role service_role;
create schema archive24_private;
create table public.archive24_readings(id text primary key,version uuid,updated_at timestamptz,payload jsonb);
create table if not exists archive24_private.os10 (
  id boolean primary key default true check(id),
  ticket uuid, expires timestamptz, lease uuid, locked_until timestamptz,
  document jsonb,
  last_try timestamptz, last_success timestamptz, issue text,
  failures integer not null default 0, retry_after timestamptz
);
-- The legacy public cache expires after 72 hours. Keep one validated private recovery copy.
alter table archive24_private.os10 add column if not exists last_reading jsonb;
insert into archive24_private.os10(id) values(true) on conflict do nothing;
create table if not exists archive24_private.os10_history (
  ms bigint primary key check(ms%300000=0),
  counters jsonb not null check(jsonb_typeof(counters)='object')
);
create table if not exists archive24_private.os10_tokens (
  token bigint primary key check(token>0),
  entry jsonb not null, created timestamptz not null default now()
);
create index if not exists os10_cache_age on archive24_private.os10_tokens(created);
revoke all on archive24_private.os10,archive24_private.os10_tokens,archive24_private.os10_history
 from public,anon,authenticated;
alter table archive24_private.os10 enable row level security;
alter table archive24_private.os10_tokens enable row level security;
alter table archive24_private.os10_history enable row level security;

create or replace function public.os10_start(k uuid)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare v uuid:=gen_random_uuid(); doc jsonb;
begin
  update archive24_private.os10
  set ticket=null,expires=null,lease=v,locked_until=now()+interval '75 seconds'
  where id and ticket=k and expires>clock_timestamp() and coalesce(locked_until,'-infinity')<now()
  returning document into doc;
  if not found then return null; end if;
  return jsonb_build_object('lease',v,'doc',doc);
end
$fn$;

create or replace function public.os10_cache(ids bigint[])
returns jsonb language sql stable security definer set search_path='' as $fn$
  select coalesce(jsonb_object_agg(token::text,entry),'{}'::jsonb)
  from archive24_private.os10_tokens where token=any(ids[1:900])
    and created>now()-interval '6 hours'
$fn$;

-- Prefix differences only need hourly and daily boundary values.
create or replace function public.os10_history(stop_ms bigint)
returns jsonb language sql stable security definer set search_path='' as $fn$
  with edges as (
    select stop_ms-3600000::bigint*i as edge from generate_series(1,24) i
    union select stop_ms-86400000::bigint*i from generate_series(1,30) i
    union select stop_ms-5184000000::bigint
  )
  select coalesce(jsonb_object_agg(h.ms::text,
    case when stop_ms-h.ms in (86400000,604800000,2592000000) then h.counters
    else jsonb_build_object('n',h.counters->'n') end),'{}'::jsonb)
  from edges e join archive24_private.os10_history h on h.ms=e.edge
$fn$;

create or replace function public.os10_finish(
  lock_id uuid, next_doc jsonb, additions jsonb, boundaries jsonb, reading jsonb, problem text
) returns boolean language plpgsql security definer set search_path='' as $fn$
declare d jsonb; tries int; elapsed_ms bigint; anchor_ms bigint; issue_code text;
begin
  select document,failures into d,tries from archive24_private.os10
  where id and lease=lock_id and locked_until>clock_timestamp() for update;
  if not found then return false; end if;
  if problem is not null and problem not in ('rpc','limit','metadata','schema','history','database','configuration','delayed') then
    raise exception 'Unknown status';
  end if;
  issue_code:=problem;
  if next_doc is not null then
    if coalesce(jsonb_typeof(next_doc),'')<>'object' or
       not (next_doc ?& array['first','at','totals','last','anchor','cursor']) or
       pg_column_size(next_doc)>48000 or (next_doc->>'first')::bigint%300000<>0 or
       (next_doc->>'at')::bigint < (next_doc->>'first')::bigint or
       (next_doc->>'at')::bigint > extract(epoch from clock_timestamp())*1000+1000
    then raise exception 'Bad checkpoint'; end if;
    if d is not null and (next_doc->>'first'<>d->>'first' or
       ((next_doc->>'at')::bigint,(next_doc->>'cursor')::integer)<((d->>'at')::bigint,(d->>'cursor')::integer))
    then raise exception 'Would move backwards'; end if;
    if jsonb_typeof(boundaries)<>'array' or jsonb_array_length(boundaries)>3 or
       jsonb_typeof(additions)<>'object' or pg_column_size(additions)>280000
    then raise exception 'Bad batch'; end if;
    insert into archive24_private.os10_tokens(token,entry)
      select key::bigint,value from jsonb_each(additions)
      on conflict(token) do update set entry=excluded.entry,created=now();
    delete from archive24_private.os10_tokens where token in
      (select token from archive24_private.os10_tokens where created<now()-interval '6 hours' order by created limit 1200);
    insert into archive24_private.os10_history(ms,counters)
       select (point->>'ms')::bigint,point->'value' from jsonb_array_elements(boundaries) point;
    delete from archive24_private.os10_history where ms<(next_doc->>'at')::bigint-5184300000;
    if reading is not null then
      elapsed_ms:=(next_doc->>'at')::bigint-(next_doc->>'first')::bigint;
      anchor_ms:=floor(extract(epoch from (reading->>'through')::timestamptz)*1000)::bigint;
      if elapsed_ms<86400000 or reading->>'chain' is distinct from 'base' or
        reading->>'schema' is distinct from '1' or coalesce(jsonb_array_length(reading->'windows'),0)=0 or
        anchor_ms is null or anchor_ms<>(next_doc->>'at')::bigint/300000*300000 or
        not exists(select from archive24_private.os10_history where ms=anchor_ms) or
        octet_length(reading::text)>65000 then raise exception 'Bad reading'; end if;
      insert into public.archive24_readings as old(id,version,updated_at,payload)
        values ('archive-os/pulse/v1/objekt.json',gen_random_uuid(),now(),reading)
        on conflict(id) do update set version=excluded.version, updated_at=now(),payload=excluded.payload
          where coalesce((old.payload->>'through')::timestamptz,'-infinity')<(excluded.payload->>'through')::timestamptz;
      if found then
        update archive24_private.os10 set last_reading=reading where id;
      end if;
    end if;
  end if;
  tries:=case when issue_code is null or issue_code='delayed' then 0 else least(tries+1,10) end;
  update archive24_private.os10 set document=coalesce(next_doc,document),
     lease=null, locked_until=null, issue=issue_code, failures=tries,
     last_success=case when next_doc is null then last_success else now() end,
     retry_after=case when tries=0 then null else now()+make_interval(secs=>least(600,15*(1<<tries))) end
  where id;
  return true;
end
$fn$;

create or replace function public.os10_status()
returns jsonb language sql stable security definer set search_path='' as $fn$
 select jsonb_build_object(
    'since', (document->>'first')::bigint, 'until', (document->>'at')::bigint,
    'inBlock', (document->>'cursor')::integer,'counts',document->'totals'->'n',
    'lastAttempt',last_try,'lastProgress',last_success,'issue',issue,'nextRetry',retry_after,
    'publishedThrough',(select payload->>'through' from public.archive24_readings
      where id='archive-os/pulse/v1/objekt.json' and payload->>'chain'='base')
 ) from archive24_private.os10 where id
$fn$;

revoke all on function public.os10_start(uuid), public.os10_cache(bigint[]),
 public.os10_history(bigint), public.os10_finish(uuid,jsonb,jsonb,jsonb,jsonb,text), public.os10_status()
 from public,anon,authenticated;
grant execute on function public.os10_start(uuid), public.os10_cache(bigint[]),
 public.os10_history(bigint), public.os10_finish(uuid,jsonb,jsonb,jsonb,jsonb,text), public.os10_status()
 to service_role;
