-- THE 24TH ARCHIVE 18.8 | Closed Base minutes and the optional Instagram feed
begin;
create or replace function public.os10_radar188()
returns jsonb language sql stable security definer
set search_path='' set statement_timeout='4s' as $radar$
-- Snapshot of closed minutes only. All reads share the same statement snapshot.
WITH clock AS (
  SELECT (at_ms/60000)*60000 AS edge,
         greatest(since_ms,(at_ms/60000)*60000-604800000) AS oldest
  FROM archive24_private.os8_clock WHERE id
), current_hour AS (
  SELECT f.edition, sum(sent)::bigint AS s, sum(spun)::bigint AS p, sum(minted)::bigint AS m
  FROM archive24_private.os8_flow f CROSS JOIN clock c
  WHERE ms>=greatest(c.edge-3600000,c.oldest) AND ms<c.edge
  GROUP BY f.edition HAVING sum(sent)>=3 OR sum(minted)>0
), activity AS (
  SELECT h.edition AS key,h.s AS sent,h.p AS spun,h.m AS minted,
     coalesce(sum(f.sent) FILTER(WHERE f.ms>=c.edge-86400000),0)::bigint AS prior,
     coalesce(sum(f.minted),0)::bigint AS "priorMints"
  FROM current_hour h CROSS JOIN clock c
  LEFT JOIN archive24_private.os8_flow f ON f.edition=h.edition
      AND f.ms>=c.oldest AND f.ms<c.edge-3600000
  GROUP BY h.edition,h.s,h.p,h.m
), rising AS (
 SELECT * FROM activity WHERE sent>=3 AND sent*23>=2*prior
 ORDER BY sent*23-prior DESC,sent DESC,key LIMIT 10
), new_mints AS (
 SELECT * FROM activity WHERE minted>0 AND "priorMints"=0 ORDER BY minted DESC,key LIMIT 10
), ranked AS (
 SELECT * FROM rising UNION SELECT * FROM new_mints
)
SELECT jsonb_build_object('since',oldest,'through',edge,'rows',
  coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY key) FROM ranked r),'[]'::jsonb))
FROM clock WHERE oldest<edge;
$radar$;
revoke all on function public.os10_radar188() from public, anon, authenticated;
grant execute on function public.os10_radar188() to service_role;
-- One service-only row for the optional public post projection. No Meta keys.
create table if not exists public.archive24_social188 (
  id integer primary key check (id=1),
  resume_ms bigint not null default 0 check(resume_ms>=0),
  payload jsonb check(jsonb_typeof(payload)='object' and octet_length(payload::text)<410000)
);
alter table public.archive24_social188 enable row level security;
revoke all on table public.archive24_social188 from public, anon, authenticated;
grant select,update on table public.archive24_social188 to service_role;
insert into public.archive24_social188(id) values (1) on conflict(id) do nothing;
notify pgrst, 'reload schema';
commit;
