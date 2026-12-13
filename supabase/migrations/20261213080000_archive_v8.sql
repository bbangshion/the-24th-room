-- Apply after Step 10 + minute.sql, before replacing objekt-sync. Re-runnable.
begin;
do $check$
begin
  if to_regprocedure('public.os10_finish(uuid,jsonb,jsonb,jsonb,jsonb,text)') is null
    or to_regprocedure('public.os10_recent()') is null then raise exception 'Install Step 10 and minute.sql first'; end if;
end
$check$;

create table if not exists archive24_private.os8_clock (
  id boolean primary key check(id), since_ms bigint not null, at_ms bigint not null, pos int not null
);
create table if not exists archive24_private.os8_prefix (
  ms bigint primary key check(ms%60000=0), counters jsonb not null
);
create table if not exists archive24_private.os8_flow (
  edition varchar(144) not null check(edition ~ '^[a-z0-9-]+$'),
  ms bigint not null check(ms%60000=0), sent integer not null check(sent>=0),
  spun integer not null check(spun>=0), minted integer not null check(minted>=0),
  primary key(edition,ms)
);
create index if not exists os8_flow_ms on archive24_private.os8_flow(ms);
create table if not exists archive24_private.os8_alert (
  tx text not null check(tx ~ '^0x[a-f0-9]{64}$'), metric text not null check(metric in ('sent','spun')),
  ms bigint not null, units int not null check(units>0), edition varchar(144) not null check(edition ~ '^[a-z0-9-]+$'),
  primary key(tx,metric)
);
create index if not exists os8_alert_ms on archive24_private.os8_alert(ms);
create table if not exists archive24_private.os8_score (
  day date not null, player text not null check(player ~ '^[a-f0-9]{64}$'),
  level text not null check(level in ('normal','advanced')), nickname varchar(16),
  score smallint not null check(score between 0 and 100 and score%20=0),
  received timestamptz not null default clock_timestamp(), primary key(day,player)
);
create index if not exists os8_top on archive24_private.os8_score(day,level,score desc,received);
create table if not exists archive24_private.os8_limit (
  slot bigint not null, bucket text not null, hits integer not null, primary key(slot,bucket)
);
do $priv$
declare n text;
begin
  foreach n in array array['os8_clock','os8_prefix','os8_flow','os8_alert','os8_score','os8_limit'] loop
    execute format('alter table archive24_private.%I enable row level security',n);
    execute format('revoke all on archive24_private.%I from public, anon, authenticated',n);
  end loop;
end
$priv$;

-- Reuse the original lease and consistency checks. Both writes commit or both roll back.
create or replace function public.os10_finish8(lock_id uuid,next_doc jsonb,additions jsonb,
  boundaries jsonb,reading jsonb,problem text,delta jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  start_ms bigint:=(delta->>'start')::bigint;
  stop_ms bigint:=(next_doc->>'at')::bigint;
  cutoff bigint:=stop_ms/60000*60000;
  past archive24_private.os8_clock%rowtype;
  origin_ms bigint;
  saved jsonb;
begin
  select document into saved from archive24_private.os10 where id and lease=lock_id for update;
  if not found then return false; end if;
  if start_ms is null or stop_ms is null or start_ms>stop_ms or stop_ms-start_ms>400000
     or coalesce((saved->>'at')::bigint,(next_doc->>'first')::bigint)<>start_ms
     or (delta->>'cursor')::int is distinct from coalesce((saved->>'cursor')::int,0)
     or not (delta ?& array['prefixes','flows','trades'])
     or jsonb_array_length(delta->'prefixes')<>stop_ms/60000-start_ms/60000
     or jsonb_array_length(delta->'flows')>900 or jsonb_array_length(delta->'trades')>900
     or pg_column_size(delta)>550000 then raise exception 'Bad telemetry envelope'; end if;
  if not public.os10_finish(lock_id,next_doc,additions,boundaries,reading,problem) then return false; end if;
  select * into past from archive24_private.os8_clock where id;
  -- A legacy collector may have run during rollback. Never bridge a coverage gap.
  origin_ms:=case when past.at_ms=start_ms and past.pos=(delta->>'cursor')::int
    then past.since_ms else (start_ms/60000+1)*60000 end;
  insert into archive24_private.os8_clock values(true,origin_ms,stop_ms,(next_doc->>'cursor')::int)
    on conflict(id) do update set since_ms=excluded.since_ms,at_ms=excluded.at_ms,pos=excluded.pos;
  insert into archive24_private.os8_prefix
    select ms,value from jsonb_to_recordset(delta->'prefixes') as p(ms bigint,value jsonb)
    where ms>start_ms and ms<=stop_ms and value ?& array['n','m','s'];
  if (select count(*) from archive24_private.os8_prefix where ms>start_ms and ms<=stop_ms)
      <>stop_ms/60000-start_ms/60000 then raise exception 'Non-contiguous minutes'; end if;

  insert into archive24_private.os8_flow as f
    select edition,ms,sent,spun,minted from jsonb_to_recordset(delta->'flows')
      as r(edition text,ms bigint,sent int,spun int,minted int)
    where ms>=origin_ms and ms<=cutoff
    on conflict(edition,ms) do update set
      sent=f.sent+excluded.sent,spun=f.spun+excluded.spun,minted=f.minted+excluded.minted;
  insert into archive24_private.os8_alert as t
    select tx,metric,ms,units,edition from jsonb_to_recordset(delta->'trades')
      as r(tx text,metric text,ms bigint,units int,edition text)
    where ms>=origin_ms and ms<=stop_ms
    on conflict(tx,metric) do update set units=t.units+excluded.units;

  delete from archive24_private.os8_alert where ms<cutoff-86400000
    or (ms>=start_ms/60000*60000 and ms<cutoff and units<case metric when 'sent' then 10 else 5 end);
  delete from archive24_private.os8_flow where ms<cutoff-604800000;
  delete from archive24_private.os8_prefix where ms<cutoff-604800000;
  return true;
end $$;

create or replace function public.os8_market(card text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  edge bigint;
  oldest bigint;
begin
  if card is not null and card !~ '^[a-z0-9-]{1,144}$' then raise exception 'Invalid edition'; end if;
  select at_ms/60000*60000, since_ms into edge,oldest from archive24_private.os8_clock where id;
  if edge is null or edge<=oldest then return null; end if;
  oldest:=greatest(oldest,edge-604800000);
  if card is not null then
    return jsonb_build_object('schema',8,'edition',card,'since',oldest,'through',edge,'bins',
      (select coalesce(jsonb_agg(jsonb_build_array(b,s,p,m) order by b),'[]'::jsonb) from (
        select ((ms-(edge-604800000))/3600000)::int b,sum(sent) s,sum(spun) p,sum(minted) m
        from archive24_private.os8_flow where edition=card and ms>=oldest and ms<edge group by 1) as counts));
  end if;
  return jsonb_build_object('schema',8,'since',oldest,'through',edge,
    'points',(select jsonb_object_agg(ms::text,counters) from archive24_private.os8_prefix
      where ms>=oldest and ms in (edge,edge-3600000,edge-86400000,edge-604800000,oldest)),
    'alerts',(select coalesce(jsonb_agg(to_jsonb(a) order by ms desc,tx),'[]'::jsonb) from
      (select ms,metric,units,tx,edition from archive24_private.os8_alert
       where ms>=greatest(edge-86400000,oldest) and ms<edge
       and units>=case metric when 'sent' then 10 else 5 end order by ms desc,tx limit 16) a));
end $$;

create or replace function public.os8_board(d date,mode text,who text)
returns jsonb language sql stable security definer set search_path='' as $$
  with ranked as (
    select player,nickname,score,received,rank() over(order by score desc) as pos,
      round(100*cume_dist() over(order by score asc)::numeric,1) as percentile
    from archive24_private.os8_score where day=d and level=mode
  )
  select jsonb_build_object('day',d,'level',mode,'total',(select count(*) from ranked),
    'me',(select jsonb_build_object('rank',pos,'percentile',percentile,'score',score) from ranked where player=who),
    'top',coalesce((select jsonb_agg(to_jsonb(t) order by t.rank,t.seq) from (
      select pos as rank,nickname,score,row_number() over(order by pos,received,player) as seq
      from ranked order by pos,received,player limit 10) t),'[]'::jsonb))
$$;

create or replace function public.os8_submit(d date,mode text,who text,alias_name text,points int,throttle text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  window_id bigint:=floor(extract(epoch from clock_timestamp())/60);
  attempts integer;
  chosen text;
begin
  if d is distinct from (clock_timestamp() at time zone 'Asia/Seoul')::date
    or alias_name is not null and (char_length(alias_name) not between 1 and 16 or alias_name ~ '[[:cntrl:]]')
    or throttle !~ '^[a-f0-9]{64}$' then raise exception 'Invalid round'; end if;
  insert into archive24_private.os8_limit as l values(window_id,throttle,1)
    on conflict(slot,bucket) do update set hits=l.hits+1 returning hits into attempts;
  if attempts>24 then return jsonb_build_object('limited',true); end if;
  delete from archive24_private.os8_limit where slot<window_id-2;
  delete from archive24_private.os8_score where day<d-6;
  insert into archive24_private.os8_score(day,level,player,nickname,score)
    values(d,mode,who,alias_name,points) on conflict(day,player) do nothing;
  select level into chosen from archive24_private.os8_score where day=d and player=who;
  if chosen<>mode then return jsonb_build_object('conflict',true); end if;
  return public.os8_board(d,mode,who);
end $$;

revoke all on function public.os10_finish8(uuid,jsonb,jsonb,jsonb,jsonb,text,jsonb),
  public.os8_market(text),public.os8_board(date,text,text),public.os8_submit(date,text,text,text,int,text)
  from public,anon,authenticated;
grant execute on function public.os10_finish8(uuid,jsonb,jsonb,jsonb,jsonb,text,jsonb),
  public.os8_market(text),public.os8_board(date,text,text),public.os8_submit(date,text,text,text,int,text)
  to service_role;
notify pgrst,'reload schema';
commit;
