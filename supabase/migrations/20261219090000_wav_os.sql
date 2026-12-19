-- THE 24TH PLATFORM · WAV OS v9.0. Run once in the intended Supabase project.
begin;
create table if not exists public.wav9_cloud(
 owner uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1 check(revision>0),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=3000000),
 touched timestamptz not null default now());
create table if not exists public.wav9_vote(
 owner uuid not null references auth.users(id) on delete cascade,
 day date not null, member text not null check(member ~ '^S(0[1-9]|1[0-9]|2[0-4])$'),
 primary key(owner,day));
create table if not exists public.wav9_trade(
 owner uuid primary key references auth.users(id) on delete cascade,
 handle text not null check(handle ~ '^[A-Za-z0-9_.-]{2,32}$'),
 give text[] not null, want text[] not null,
 touched timestamptz not null default now(),
 check(cardinality(give) between 1 and 24 and cardinality(want) between 1 and 24
 and array_ndims(give)=1 and array_ndims(want)=1 and not (give && want)
 and array_position(give,null) is null and array_position(want,null) is null
 and array_to_string(give,',') ~ '^[A-Za-z0-9:_-]{3,145}(,[A-Za-z0-9:_-]{3,145})*$'
 and array_to_string(want,',') ~ '^[A-Za-z0-9:_-]{3,145}(,[A-Za-z0-9:_-]{3,145})*$'));
alter table public.wav9_cloud enable row level security;
alter table public.wav9_trade enable row level security;
alter table public.wav9_vote enable row level security;
revoke all on public.wav9_cloud,public.wav9_trade,public.wav9_vote from public,anon,authenticated;
grant select,delete on public.wav9_cloud,public.wav9_trade,public.wav9_vote to authenticated;
drop policy if exists owner_only on public.wav9_cloud;
create policy owner_only on public.wav9_cloud for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
drop policy if exists owner_only on public.wav9_vote;
create policy owner_only on public.wav9_vote for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
drop policy if exists owner_only on public.wav9_trade;
create policy owner_only on public.wav9_trade for all to authenticated using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
create or replace function public.wav9_save(snapshot jsonb, expected integer) returns integer
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if auth.uid() is null then raise exception 'Login required'; end if;
 if expected=0 then
  insert into public.wav9_cloud(owner,payload) values(auth.uid(),snapshot)
  on conflict do nothing returning revision into n;
 else
  update public.wav9_cloud set payload=snapshot,touched=now(),revision=revision+1
   where owner=auth.uid() and revision=expected returning revision into n;
 end if;
 if n is null then raise exception 'Version conflict'; end if;
 return n;
end $$;
create or replace function public.wav9_poll(choice text default null) returns table(day date,member text,total bigint,mine boolean)
language plpgsql security definer set search_path='' as $$
declare today date:=(now() at time zone 'Asia/Seoul')::date;
begin
 if choice is not null then
  if auth.uid() is null then raise exception 'Login required'; end if;
  insert into public.wav9_vote(owner,day,member)values(auth.uid(),today,choice)
  on conflict on constraint wav9_vote_pkey do update set member=excluded.member;
 end if;
 return query select v.day,v.member,count(*),coalesce(bool_or(v.owner=auth.uid()),false)
 from public.wav9_vote v where v.day=today group by v.day,v.member order by count(*) desc,v.member;
end $$;
create or replace function public.wav9_offer(nick text,offered text[],wanted text[]) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Login required'; end if;
 insert into public.wav9_trade(owner,handle,give,want) values(auth.uid(),nick,offered,wanted)
 on conflict(owner) do update set handle=excluded.handle,give=excluded.give,want=excluded.want,touched=now();
end $$;
create index if not exists wav9_trade_give on public.wav9_trade using gin(give);
create index if not exists wav9_vote_day on public.wav9_vote(day);
create or replace function public.wav9_matches() returns table(nick text,send text[],receive text[])
language sql stable security definer set search_path='' as $$
 select b.handle,array(select unnest(a.give) intersect select unnest(b.want)),
 array(select unnest(a.want) intersect select unnest(b.give))
 from public.wav9_trade a join public.wav9_trade b on b.owner<>a.owner and a.give && b.want and b.give && a.want
 where a.owner=auth.uid() and least(a.touched,b.touched)>now()-interval '7 days'
 order by b.touched desc limit 40
$$;
revoke all on function public.wav9_save(jsonb,integer),public.wav9_poll(text),public.wav9_offer(text,text[],text[]),public.wav9_matches() from public,anon,authenticated;
grant execute on function public.wav9_save(jsonb,integer),public.wav9_offer(text,text[],text[]),public.wav9_matches() to authenticated;
grant execute on function public.wav9_poll(text) to anon,authenticated;
commit;
