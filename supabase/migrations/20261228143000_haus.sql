-- Optional signed-in HAUS features. No write privileges on the private tables.
begin;
create schema if not exists haus;
revoke all on schema haus from public,anon,authenticated;
create table if not exists haus.daily (
 uid uuid references auth.users(id) on delete cascade, day date, nonce uuid not null default gen_random_uuid(),
 issued timestamptz not null default clock_timestamp(), found text[] not null default '{}',
 primary key(uid,day));
create table if not exists haus.rewards (
 uid uuid references auth.users(id) on delete cascade, day date, id uuid unique default gen_random_uuid(),
 primary key(uid,day));
create table if not exists haus.messages (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 visitor uuid not null references auth.users(id) on delete cascade,
 body text not null check(char_length(btrim(body)) between 1 and 120),
 created timestamptz default now() not null, removed boolean default false not null);
create table if not exists haus.reports (
 message_id uuid references haus.messages(id) on delete cascade,
 reporter uuid references auth.users(id) on delete cascade, primary key(message_id,reporter));
create index if not exists haus_owner_created on haus.messages(owner_id,created desc);
create index if not exists haus_visitor_created on haus.messages(visitor,created desc);
alter table haus.daily enable row level security;
alter table haus.rewards enable row level security;
alter table haus.messages enable row level security;
alter table haus.reports enable row level security;

create or replace function public.haus_hunt(p_spot text default null,p_token uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();
 d date:=(now() at time zone 'Asia/Seoul')::date;
 n integer:=d-date '1970-01-01';
 r haus.daily%rowtype;
 rid uuid;
 allowed text[]:=array['news',case when n%2=0 then 'stick' else 'screen' end,
 (array['albums','desk','tickets'])[1+n%3]];
begin
 if u is null then raise exception 'authentication required';end if;
 insert into haus.daily(uid,day) values (u,d) on conflict do nothing;
 select * into r from haus.daily where uid=u and day=d for update;
 if p_spot is not null then
  if p_token is distinct from r.nonce or not (p_spot=any(allowed)) or p_spot=any(r.found)
     or clock_timestamp()<r.issued+interval '0.4 seconds' then raise exception 'invalid or expired claim';end if;
  update haus.daily set found=array_append(r.found,p_spot),nonce=gen_random_uuid(),issued=clock_timestamp()
    where uid=u and day=d returning * into r;
 end if;
 if cardinality(r.found)=3 then
  insert into haus.rewards(uid,day) values(u,d) on conflict do nothing;
  select id into rid from haus.rewards where uid=u and day=d;
 end if;
 return jsonb_build_object('date',d,'token',r.nonce,'found',r.found,'reward',rid,'user',u);
end $$;
create or replace function public.haus_book(p_action text,p_owner uuid,p_text text default null,p_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 if u is null then raise exception 'authentication required';end if;
 if p_action='write' then
  perform pg_advisory_xact_lock(hashtextextended(u::text,15));
  if exists(select from haus.messages where visitor=u and created>now()-interval '30 seconds')
   or (select count(*) from haus.messages where visitor=u and created>now()-interval '1 hour')>=20
    then raise exception 'rate limit';end if;
  insert into haus.messages(owner_id,visitor,body) values(p_owner,u,btrim(p_text));
 elsif p_action='delete' then
  update haus.messages set removed=true,body='[deleted]' where owner_id=p_owner and id=p_id and u in(owner_id,visitor);
 elsif p_action='report' then
  insert into haus.reports select id,u from haus.messages where id=p_id and owner_id=p_owner and visitor<>u on conflict do nothing;
 elsif p_action<>'list' then raise exception 'invalid action';end if;
 select coalesce(jsonb_agg(x),'[]'::jsonb) into result from (
  select id,created as "createdAt",body as message,u in(owner_id,visitor) as "canDelete",visitor=u as mine
  from haus.messages m where owner_id=p_owner and not removed and not exists(
    select from haus.reports t where t.message_id=m.id and (t.reporter=u or p_owner=u))
  order by created desc limit 40) x;
 return result;
end $$;
revoke all on function public.haus_book(text,uuid,text,uuid),public.haus_hunt(text,uuid) from public,anon;
grant execute on function public.haus_book(text,uuid,text,uuid),public.haus_hunt(text,uuid) to authenticated;
commit;
