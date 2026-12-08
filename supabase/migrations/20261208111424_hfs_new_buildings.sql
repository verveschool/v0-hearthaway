-- Review-only SQL. Apply through a tested migration before any live use.
-- Existing HFS buildings and rooms are intentionally never modified here.
create or replace function public.ha_publish_new_hfs_buildings(properties jsonb, source jsonb, observed_at timestamptz)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  item jsonb; room jsonb; photo jsonb; p_id uuid; r_id uuid; city_id uuid;
  p_order integer; r_order integer; ordinal_no integer; snapshot_key text;
  inserted_properties integer:=0; inserted_rooms integer:=0; skipped integer:=0;
begin
  perform pg_advisory_xact_lock(hashtext('hearthaway catalogue import'));
  if jsonb_typeof(properties) is distinct from 'array' or jsonb_array_length(properties)=0
    or jsonb_typeof(source) is distinct from 'array' or jsonb_array_length(source)=0
    or observed_at is null or observed_at > clock_timestamp() + interval '5 minutes'
    or observed_at < clock_timestamp() - interval '36 hours' then
    raise exception 'Invalid or stale source snapshot';
  end if;
  if exists (select 1 from jsonb_array_elements(properties) p
    group by p->>'key' having count(*)>1 or coalesce(p->>'key','')='')
    or exists (select 1 from jsonb_array_elements(properties) p
    group by p->>'slug' having count(*)>1 or coalesce(p->>'slug','')='') then
    raise exception 'Repeated building identity';
  end if;
  select coalesce(max(sort_order),0) into p_order from public.ha_catalogue_properties;
  select coalesce(max(sort_order),0) into r_order from public.ha_catalogue_rooms;
  snapshot_key:='sturents-hfs-expanded-' || gen_random_uuid()::text;
  insert into catalogue_staging.source_snapshots(source_commit,snapshot)
    values(snapshot_key,jsonb_build_object('observed_at',observed_at,'accounts',source));
  for item in select value from jsonb_array_elements(properties) loop
    if item->>'provider' is distinct from 'homes-for-students' or item->>'country' is distinct from 'United Kingdom'
      or coalesce(item->>'key','') not like 'sturents-building:%'
      or coalesce(item->>'slug','') not like 'homes-for-students-%'
      or coalesce(trim(item->>'name'),'')='' or coalesce(trim(item->>'city'),'')=''
      or (item->>'sourceObservedAt')::timestamptz is distinct from observed_at
      or jsonb_typeof(item->'rooms') is distinct from 'array' or jsonb_array_length(item->'rooms')=0
      or jsonb_typeof(item->'gallery') is distinct from 'array' or jsonb_array_length(item->'gallery')=0 then
      raise exception 'Invalid building projection';
    end if;
    if exists(select 1 from jsonb_array_elements_text(item->'gallery') u where u !~ '^https://public\.sturents\.com/') then
      raise exception 'Invalid image host';
    end if;
    select id into p_id from catalogue.properties where provider='homes-for-students' and source_key=item->>'key';
    if p_id is not null then
      if not exists(select 1 from catalogue.properties where id=p_id and slug=item->>'slug') then
        raise exception 'Existing source identity has a different slug';
      end if;
      skipped:=skipped+1;
      continue;
    end if;
    if exists(select 1 from catalogue.properties where slug=item->>'slug') or exists(
      select 1 from public.ha_catalogue_properties p where lower(trim(p.city))=lower(trim(item->>'city'))
       and (lower(trim(p.payload->>'name'))=lower(trim(item->>'name')) or (
         coalesce(item#>>'{buildings,0,postcode}','')<>'' and
         regexp_replace(lower(coalesce(p.payload#>>'{buildings,0,postcode}','')), '[^a-z0-9]', '', 'g') =
         regexp_replace(lower(item#>>'{buildings,0,postcode}'), '[^a-z0-9]', '', 'g')))) then
      raise exception 'Possible existing building requires review';
    end if;
    if exists(select 1 from jsonb_array_elements(item->'rooms') r
      group by r->>'sourceId' having count(*)>1 or coalesce(r->>'sourceId','')='') then
      raise exception 'Repeated room identity';
    end if;
    if (item->>'propertyPriceFrom')::numeric is distinct from
       (select min((r->>'priceFrom')::numeric) from jsonb_array_elements(item->'rooms') r) then
      raise exception 'Building price does not match its rooms';
    end if;
    insert into catalogue.cities(country,name) values('United Kingdom',item->>'city') on conflict(country,name) do nothing;
    select c.id into city_id from catalogue.cities c where c.country='United Kingdom' and c.name=item->>'city';
    insert into catalogue.properties(slug,provider,city_id,source_key)
      values(item->>'slug','homes-for-students',city_id,item->>'key') returning id into p_id;
    p_order:=p_order+1;
    insert into public.ha_catalogue_properties(id,slug,provider,city,country,sort_order,search_text,payload,card_payload,weekly_gbp)
      values(p_id,item->>'slug','homes-for-students',item->>'city','United Kingdom',p_order,
        lower(concat_ws(' ',item->>'name',item->>'city',item->>'address','Homes for Students')),
        item-'rooms',item-'rooms',(item->>'propertyPriceFrom')::numeric);
    ordinal_no:=0;
    for room in select value from jsonb_array_elements(item->'rooms') loop
      if coalesce(room->>'catalogueSlug','') not like (item->>'slug')||'--%'
        or (room->>'sourceObservedAt')::timestamptz is distinct from observed_at
        or jsonb_typeof(room->'images') is distinct from 'array'
        or exists(select 1 from jsonb_array_elements_text(room->'images') u where u !~ '^https://public\.sturents\.com/')
        or exists(select 1 from catalogue.rooms where slug=room->>'catalogueSlug') then
        raise exception 'Invalid or conflicting room projection';
      end if;
      if room->>'priceFrom' is not null and (
        (room->>'priceFrom')::numeric <= 0 or jsonb_typeof(room->'partnerOffers') is distinct from 'array'
        or not exists(select 1 from jsonb_array_elements(room->'partnerOffers') offer
          where offer->>'availability'='available' and offer->'rent'->>'currency'='GBP'
            and offer->'rent'->>'period'='week'
            and (offer->'rent'->>'amountMinor')::numeric = (room->>'priceFrom')::numeric * 100
            and coalesce(offer->>'startDate','') ~ '^\d{4}-\d{2}-\d{2}$'
            and coalesce(offer->>'endDate','') ~ '^\d{4}-\d{2}-\d{2}$'
            and (offer->>'endDate')::date >= observed_at::date)) then
        raise exception 'Room price lacks an available current offer';
      end if;
      insert into catalogue.rooms(slug,property_id,source_key,identity_basis)
        values(room->>'catalogueSlug',p_id,room->>'sourceId','StuRents landlord and property ID') returning id into r_id;
      ordinal_no:=ordinal_no+1; r_order:=r_order+1;
      insert into public.ha_catalogue_rooms(id,slug,property_id,ordinal,sort_order,search_text,payload,card_payload,weekly_gbp)
        values(r_id,room->>'catalogueSlug',p_id,ordinal_no,r_order,
          lower(concat_ws(' ',room->>'name',item->>'name',item->>'city')),room,room,(room->>'priceFrom')::numeric);
      inserted_rooms:=inserted_rooms+1;
    end loop;
    inserted_properties:=inserted_properties+1;
  end loop;
  return jsonb_build_object('properties',inserted_properties,'rooms',inserted_rooms,'existing_skipped',skipped,'snapshot',snapshot_key);
end $$;
revoke all on function public.ha_publish_new_hfs_buildings(jsonb,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.ha_publish_new_hfs_buildings(jsonb,jsonb,timestamptz) to service_role;
