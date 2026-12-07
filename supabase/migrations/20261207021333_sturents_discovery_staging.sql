create or replace function public.ha_stage_sturents_discovery(landlord text, page jsonb)
returns text language plpgsql security definer set search_path=pg_catalog as $$
declare snapshot_key text;
begin
  if landlord not in ('P2G6OJWQ90','16YJ416Q85') or jsonb_typeof(page) <> 'object'
    or jsonb_typeof(page->'properties') <> 'array' or jsonb_array_length(page->'properties') not between 1 and 50
    or coalesce(page->'pagination'->>'current','') !~ '^[0-9]+$'
    or coalesce(page->'pagination'->>'pages','') !~ '^[0-9]+$' then
    raise exception 'Invalid discovery page';
  end if;
  snapshot_key := 'sturents-discovery-' || gen_random_uuid()::text;
  insert into catalogue_staging.source_snapshots(source_commit,snapshot)
    values(snapshot_key,jsonb_build_object('landlord',landlord,'captured_at',clock_timestamp(),'page',page));
  return snapshot_key;
end $$;
revoke all on function public.ha_stage_sturents_discovery(text,jsonb) from public,anon,authenticated;
grant execute on function public.ha_stage_sturents_discovery(text,jsonb) to service_role;