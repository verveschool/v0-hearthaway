create table catalogue_staging.sturents_request_cooldowns (
  fingerprint text primary key check (fingerprint ~ '^[0-9a-f]{64}$'),
  next_allowed_at timestamptz not null
);
alter table catalogue_staging.sturents_request_cooldowns enable row level security;
revoke all on catalogue_staging.sturents_request_cooldowns from public, anon, authenticated;

create function public.ha_claim_sturents_request(fingerprint text)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
declare claimed boolean;
begin
  insert into catalogue_staging.sturents_request_cooldowns as cooldown (fingerprint, next_allowed_at)
    values ($1, clock_timestamp() + interval '15 minutes')
    on conflict on constraint sturents_request_cooldowns_pkey do update
      set next_allowed_at = clock_timestamp() + interval '15 minutes'
      where cooldown.next_allowed_at <= clock_timestamp()
    returning true into claimed;
  return coalesce(claimed, false);
end $$;

create function public.ha_defer_sturents_request(fingerprint text, retry_until timestamptz)
returns void language sql security definer set search_path = pg_catalog as $$
  update catalogue_staging.sturents_request_cooldowns as cooldown
    set next_allowed_at = greatest(cooldown.next_allowed_at, $2, clock_timestamp() + interval '15 minutes')
    where cooldown.fingerprint = $1;
$$;

create function public.ha_begin_hfs_sync()
returns timestamptz language plpgsql security definer set search_path = pg_catalog as $$
begin
  if not public.ha_claim_hfs_sync() then return null; end if;
  return (select last_started from catalogue_staging.sturents_hfs_sync_state where id);
end $$;

create function public.ha_fail_hfs_sync(started_at timestamptz, phase text)
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
begin
  if $2 is null or $2 not in ('capture', 'validation', 'reconciliation') then
    raise exception 'Invalid HFS sync failure phase';
  end if;
  update catalogue_staging.sturents_hfs_sync_state
    set last_error = $2
    where id and last_started = $1 and (last_success is null or last_success < $1);
  return found;
end $$;

revoke all on function public.ha_claim_sturents_request(text),
  public.ha_defer_sturents_request(text, timestamptz), public.ha_begin_hfs_sync(),
  public.ha_fail_hfs_sync(timestamptz, text) from public, anon, authenticated;
grant execute on function public.ha_claim_sturents_request(text),
  public.ha_defer_sturents_request(text, timestamptz), public.ha_begin_hfs_sync(),
  public.ha_fail_hfs_sync(timestamptz, text) to service_role;
