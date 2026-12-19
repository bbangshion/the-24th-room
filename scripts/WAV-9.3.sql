-- Additive migration after 20261219090000_wav_os.sql
begin;
create table if not exists public.wav93_post (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users(id) on delete cascade,
 room text not null check(room ~ '^S(0[1-9]|1[0-9]|2[0-4])$'),
 body text not null check(length(btrim(body)) between 1 and 280 and body !~ '[[:cntrl:]]'),
 posted timestamptz not null default now()
);
create index if not exists wav93_room_time on public.wav93_post(room,posted desc);
create index if not exists wav93_author on public.wav93_post(owner,posted desc);
create table if not exists public.wav93_heart(
 post uuid not null references public.wav93_post(id) on delete cascade,
 owner uuid not null references auth.users(id) on delete cascade,
 primary key(post,owner)
);
alter table public.wav93_post enable row level security;
alter table public.wav93_heart enable row level security;
revoke all on public.wav93_post,public.wav93_heart from public,anon,authenticated;
-- No direct table access. Never expose the UID.
create or replace function public.wav93_write(channel text, message text) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); result uuid;
begin
 if uid is null then raise exception 'login'; end if;
 perform pg_advisory_xact_lock(hashtext(uid::text));
 if exists(select 1 from public.wav93_post where owner=uid and posted>now()-interval '20 seconds')
 or (select count(*) from public.wav93_post where owner=uid and posted>now()-interval '1 day')>=40
 then raise exception 'slow down';end if;
 insert into public.wav93_post(owner,room,body) values(uid,channel,btrim(message)) returning id into result;
 return result;
end $$;
create or replace function public.wav93_action(target uuid,op text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'login';end if;
 if op='remove' then delete from public.wav93_post where id=target and owner=uid;
 elsif op='like' then
 insert into public.wav93_heart(post,owner) select id,uid from public.wav93_post where id=target and owner<>uid on conflict do nothing;
 elsif op='unlike' then delete from public.wav93_heart where post=target and owner=uid;
 else raise exception 'unknown operation';end if;
end $$;
create or replace function public.wav93_board(channel text, popular boolean default false)
returns table(id uuid,room text,body text,posted timestamptz,mine boolean,liked boolean,hearts bigint)
language sql stable security definer set search_path='' as $$
 select p.id,p.room,p.body,p.posted,p.owner=auth.uid(),coalesce(bool_or(h.owner=auth.uid()),false),count(h.owner)
 from public.wav93_post p left join public.wav93_heart h on h.post=p.id
 where auth.uid() is not null and p.room=channel and (not popular or p.posted>now()-interval '7 days')
 group by p.id order by case when popular then count(h.owner) else 0 end desc,p.posted desc,p.id limit 40
$$;
revoke all on function public.wav93_board(text,boolean),public.wav93_write(text,text),public.wav93_action(uuid,text) from public,anon,authenticated;
grant execute on function public.wav93_board(text,boolean),public.wav93_write(text,text),public.wav93_action(uuid,text) to authenticated;
commit;
