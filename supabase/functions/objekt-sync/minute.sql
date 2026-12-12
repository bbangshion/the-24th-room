-- THE 24TH ARCHIVE v7.5 | Existing Step 10 installation
-- Read only the verified recent events. Keep the same schedule, locks and history.
begin;
create or replace function public.os10_recent()
returns jsonb language sql stable security definer set search_path='' as $fn$
  select jsonb_build_object(
    'at', document->'at',
    'cursor', document->'cursor',
    'recent', coalesce(document->'last', '[]'::jsonb),
    'minute', document->'minute'->'complete',
    'details', coalesce((
      select jsonb_object_agg(t.token::text, t.entry)
      from jsonb_array_elements(document->'minute'->'complete'->'events') as e(card)
      join archive24_private.os10_tokens t on t.token=(e.card->>2)::bigint
      where jsonb_typeof(t.entry)='object'
    ), '{}'::jsonb),
    'retrying', issue is not null
  )
  from archive24_private.os10 where id
$fn$;
revoke all on function public.os10_recent() from public, anon, authenticated;
grant execute on function public.os10_recent() to service_role;
notify pgrst, 'reload schema';
commit;
