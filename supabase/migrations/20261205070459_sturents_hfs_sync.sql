create table if not exists catalogue_staging.sturents_hfs_sync_state (
  id boolean primary key default true check (id),
  last_started timestamptz,
  last_success timestamptz,
  last_error text
);
alter table catalogue_staging.sturents_hfs_sync_state enable row level security;
revoke all on catalogue_staging.sturents_hfs_sync_state from public, anon, authenticated;

create or replace function public.ha_claim_hfs_sync()
returns boolean language plpgsql security definer set search_path = pg_catalog as $$
declare claimed boolean;
begin
  insert into catalogue_staging.sturents_hfs_sync_state(id) values(true) on conflict do nothing;
  update catalogue_staging.sturents_hfs_sync_state
    set last_started=clock_timestamp(),last_error=null
    where id and (last_started is null or last_started < clock_timestamp() - interval '15 minutes')
    returning true into claimed;
  return coalesce(claimed,false);
end $$;
revoke all on function public.ha_claim_hfs_sync() from public,anon,authenticated;
grant execute on function public.ha_claim_hfs_sync() to service_role;

create or replace function public.ha_apply_hfs_sync(properties jsonb, source jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare item jsonb; room jsonb; p_id uuid; r_id uuid; seq integer; next_property integer; next_room integer; snapshot_key text; pcount integer := 0; rcount integer := 0; media_seq integer := 0; photo text;
begin
  perform pg_advisory_xact_lock(hashtext('hearthaway catalogue import'));
  if jsonb_typeof(properties) <> 'array' or jsonb_array_length(properties) <> 3
     or jsonb_typeof(source) <> 'array' or jsonb_array_length(source) <> 3 then
    raise exception 'Incomplete Homes for Students snapshot';
  end if;
  if (select count(distinct x->>'key') from jsonb_array_elements(properties) x) <> 3 then
    raise exception 'Duplicate building identity';
  end if;
  if exists (select 1 from catalogue.properties p where p.provider='homes-for-students'
    and not exists(select 1 from jsonb_array_elements(properties) x where x->>'key'=p.source_key and x->>'slug'=p.slug)) then
    raise exception 'Missing building requires review';
  end if;
  if exists (select 1 from catalogue.rooms r join catalogue.properties p on p.id=r.property_id
    where p.provider='homes-for-students' and not exists (
      select 1 from jsonb_array_elements(properties) x cross join lateral jsonb_array_elements(x->'rooms') y
      where x->>'key'=p.source_key and y->>'sourceId'=r.source_key and y->>'catalogueSlug'=r.slug)) then
    raise exception 'Missing room requires review';
  end if;
  select coalesce(max(sort_order),0) into next_property from public.ha_catalogue_properties;
  select coalesce(max(sort_order),0) into next_room from public.ha_catalogue_rooms;
  snapshot_key := 'sturents-hfs-' || gen_random_uuid()::text;
  insert into catalogue_staging.source_snapshots(source_commit,snapshot)
    values(snapshot_key,jsonb_build_object('observed_at',clock_timestamp(),'accounts',source));
  for item in select value from jsonb_array_elements(properties) loop
    if item->>'provider' <> 'homes-for-students' or item->>'country' <> 'United Kingdom'
      or not (item->>'slug' like 'homes-for-students-%') or jsonb_typeof(item->'rooms') <> 'array'
      or jsonb_array_length(item->'rooms')=0 then raise exception 'Invalid building'; end if;
    if exists(select 1 from jsonb_array_elements_text(coalesce(item->'gallery','[]'::jsonb)) u where u !~ '^https://public\.sturents\.com/') then raise exception 'Unapproved building image host';end if;
    select id into p_id from catalogue.properties where provider='homes-for-students' and source_key=item->>'key' and slug=item->>'slug';
    if p_id is null then raise exception 'Unknown building requires review'; end if;
    if (select count(distinct y->>'sourceId') from jsonb_array_elements(item->'rooms') y) <> jsonb_array_length(item->'rooms') then raise exception 'Duplicate room identity'; end if;
    update public.ha_catalogue_properties set payload=item-'rooms',card_payload=item-'rooms',
      search_text=lower(concat_ws(' ',item->>'name',item->>'city',item->>'address','Homes for Students'))
      where id=p_id and provider='homes-for-students';
    if not found then raise exception 'Missing building projection';end if;
    pcount:=pcount+1;
    for photo in select value from jsonb_array_elements_text(coalesce(item->'gallery','[]'::jsonb)) loop
      media_seq:=media_seq+1;
      insert into catalogue.media(property_id,room_id,source_commit,ordinal,role,url,label,provenance)
        values(p_id,null,snapshot_key,media_seq,'gallery',photo,item->>'name',jsonb_build_object('source','StuRents V2'));
    end loop;
    select coalesce(max(ordinal),0) into seq from public.ha_catalogue_rooms where property_id=p_id;
    for room in select value from jsonb_array_elements(item->'rooms') loop
      if not (room->>'catalogueSlug' like (item->>'slug')||'--%') or coalesce(room->>'sourceId','')='' then raise exception 'Invalid room';end if;
      if exists(select 1 from jsonb_array_elements_text(coalesce(room->'images','[]'::jsonb)) u where u !~ '^https://public\.sturents\.com/') then raise exception 'Unapproved image host';end if;
      select id into r_id from catalogue.rooms where property_id=p_id and source_key=room->>'sourceId' and slug=room->>'catalogueSlug';
      if r_id is null then
        if exists(select 1 from catalogue.rooms where slug=room->>'catalogueSlug' or (property_id=p_id and source_key=room->>'sourceId')) then raise exception 'Room identity collision';end if;
        insert into catalogue.rooms(slug,property_id,source_key,identity_basis)
          values(room->>'catalogueSlug',p_id,room->>'sourceId','StuRents landlord and property ID') returning id into r_id;
        seq:=seq+1; next_room:=next_room+1;
        insert into public.ha_catalogue_rooms(id,slug,property_id,ordinal,sort_order,search_text,payload,card_payload)
          values(r_id,room->>'catalogueSlug',p_id,seq,next_room,lower(concat_ws(' ',room->>'name',item->>'name',item->>'city','Homes for Students')),room,room);
      else
        update public.ha_catalogue_rooms set payload=room,card_payload=room,
          search_text=lower(concat_ws(' ',room->>'name',item->>'name',item->>'city','Homes for Students')) where id=r_id and property_id=p_id;
        if not found then raise exception 'Missing room projection';end if;
      end if;
      for photo in select value from jsonb_array_elements_text(coalesce(room->'images','[]'::jsonb)) loop
        media_seq:=media_seq+1;
        insert into catalogue.media(property_id,room_id,source_commit,ordinal,role,url,label,provenance)
          values(p_id,r_id,snapshot_key,media_seq,'room-gallery',photo,room->>'name',jsonb_build_object('source','StuRents V2'));
      end loop;
      rcount:=rcount+1;
    end loop;
  end loop;
  update catalogue_staging.sturents_hfs_sync_state set last_success=clock_timestamp(),last_error=null where id;
  return jsonb_build_object('properties',pcount,'rooms',rcount,'snapshot',snapshot_key);
end $$;
revoke all on function public.ha_apply_hfs_sync(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.ha_apply_hfs_sync(jsonb,jsonb) to service_role;
