create or replace function public.ha_publish_sturents_houses(snapshot_keys text[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
 a record; item jsonb; unit jsonb; photo jsonb; p_id uuid; r_id uuid; v_city_id uuid;
 src_key text; room_key text; p_slug text; r_slug text; addr text; title text; v_city text;
 gallery jsonb; amenities jsonb; room_data jsonb; prop_data jsonb;
 observed timestamptz; min_price numeric; room_price numeric; room_count integer;
 next_prop integer; next_room integer; ord integer; media_ord integer;
 enabled_count integer:=0; rooms_count integer:=0; disabled_count integer:=0;
begin
 perform pg_advisory_xact_lock(hashtext('hearthaway catalogue import'));
 if snapshot_keys is null or cardinality(snapshot_keys)<2
   or cardinality(snapshot_keys)<>(select count(distinct k) from unnest(snapshot_keys) k)
   or cardinality(snapshot_keys)<>(select count(*) from catalogue_staging.source_snapshots where source_commit=any(snapshot_keys)) then
   raise exception 'Incomplete or repeated snapshot keys';
 end if;
 if (select count(distinct snapshot->>'landlord') from catalogue_staging.source_snapshots where source_commit=any(snapshot_keys))<>2
   or exists(select 1 from catalogue_staging.source_snapshots where source_commit=any(snapshot_keys) and
      (snapshot->>'landlord' not in ('P2G6OJWQ90','16YJ416Q85') or created_at < clock_timestamp()-interval '2 hours')) then
   raise exception 'Invalid or stale account snapshots';
 end if;
 if exists (
   select 1 from catalogue_staging.source_snapshots where source_commit=any(snapshot_keys)
   group by snapshot->>'landlord'
   having count(*)<>max((snapshot->'page'->'pagination'->>'pages')::int)
      or count(distinct (snapshot->'page'->'pagination'->>'current')::int)<>count(*)
      or min((snapshot->'page'->'pagination'->>'current')::int)<>1
      or max((snapshot->'page'->'pagination'->>'current')::int)<>count(*)
      or count(distinct snapshot->'page'->'pagination'->>'pages')<>1
 ) then raise exception 'Incomplete pagination'; end if;
 if exists (
   select 1 from catalogue_staging.source_snapshots s cross join lateral jsonb_array_elements(s.snapshot->'page'->'properties') p
   where s.source_commit=any(snapshot_keys)
   group by s.snapshot->>'landlord',p->>'property_id' having count(*)<>1 or coalesce(p->>'property_id','')=''
 ) then raise exception 'Duplicate or missing source property ID'; end if;
 if exists (
   select 1 from catalogue.properties old
   where old.provider='homes-for-students' and old.source_key like 'sturents-house:%'
     and not exists (
       select 1 from catalogue_staging.source_snapshots s
       cross join lateral jsonb_array_elements(s.snapshot->'page'->'properties') p
       where s.source_commit=any(snapshot_keys)
         and old.source_key='sturents-house:'||(s.snapshot->>'landlord')||':'||(p->>'property_id')
     )
 ) then raise exception 'Previously imported property missing; review required'; end if;
 select coalesce(max(sort_order),0) into next_prop from public.ha_catalogue_properties;
 select coalesce(max(sort_order),0) into next_room from public.ha_catalogue_rooms;
 for a in select s.source_commit,s.created_at,s.snapshot->>'landlord' landlord,p value
   from catalogue_staging.source_snapshots s cross join lateral jsonb_array_elements(s.snapshot->'page'->'properties') p
   where s.source_commit=any(snapshot_keys) order by s.snapshot->>'landlord',p->>'property_id'
 loop
   item:=a.value; observed:=a.created_at;
   if item->>'designation'<>'house' or item->'address'->>'country'<>'GB'
     or jsonb_typeof(item->'disabled')<>'boolean' or jsonb_typeof(item->'room_details')<>'array'
     or jsonb_typeof(item->'contracts')<>'array' then raise exception 'Unsupported source listing'; end if;
   src_key:='sturents-house:'||a.landlord||':'||(item->>'property_id');
   select id,slug into p_id,p_slug from catalogue.properties where provider='homes-for-students' and source_key=src_key;
   if (item->>'disabled')::boolean then
     disabled_count:=disabled_count+1;
     if p_id is not null and exists(select 1 from public.ha_catalogue_properties where id=p_id) then
       raise exception 'Previously published property is now disabled; review required';
     end if;
     continue;
   end if;
   v_city:=nullif(trim(item->'address'->>'city'),'');
   addr:=trim(concat_ws(' ',nullif(item->'address'->>'property_number',''),nullif(item->'address'->>'road_name','')));
   title:=coalesce(nullif(trim(item->'address'->>'property_name'),''),nullif(addr,''));
   if v_city is null or title is null or coalesce(item->'address'->>'postcode','')='' or jsonb_array_length(item->'room_details')=0 then raise exception 'Missing property details'; end if;
   if p_id is not null and exists (
     select 1 from catalogue.rooms old where old.property_id=p_id and old.source_key like 'sturents-house:%'
       and not exists(select 1 from jsonb_array_elements(item->'room_details') x where old.source_key=src_key||':room:'||(x->>'room_id'))
   ) then raise exception 'Previously imported room missing; review required'; end if;
   if exists(select 1 from jsonb_array_elements(item->'media'->'photos') x where coalesce(x->>'photo','') !~ '^https://public\.sturents\.com/') then raise exception 'Invalid property image'; end if;
   if exists(select 1 from jsonb_array_elements(item->'room_details') x group by x->>'room_id' having count(*)>1 or coalesce(x->>'room_id','')='') then raise exception 'Invalid room identity'; end if;
   if exists(select 1 from jsonb_array_elements(item->'room_details') x group by x->>'room_name' having count(*)>1 or coalesce(x->>'room_name','')='') then raise exception 'Ambiguous room names'; end if;
   insert into catalogue.cities(country,name) values('United Kingdom',v_city) on conflict(country,name) do nothing;
   select id into v_city_id from catalogue.cities where country='United Kingdom' and name=v_city;
   if p_id is null then
     p_slug:='homes-for-students-house-'||lower(a.landlord)||'-'||(item->>'property_id');
     insert into catalogue.properties(slug,provider,city_id,source_key)
       values(p_slug,'homes-for-students',v_city_id,src_key) returning id into p_id;
   else
     update catalogue.properties set city_id=v_city_id where id=p_id;
   end if;
   select coalesce(jsonb_agg(x->>'photo'),'[]'::jsonb) into gallery from jsonb_array_elements(item->'media'->'photos') x;
   select coalesce(jsonb_agg(x),'[]'::jsonb) into amenities from jsonb_array_elements(coalesce(item->'facilities','[]'::jsonb)) x where jsonb_typeof(x)='string';
   min_price:=null;
   for unit in select value from jsonb_array_elements(item->'room_details') loop
     room_key:=src_key||':room:'||(unit->>'room_id');
     select id,slug into r_id,r_slug from catalogue.rooms where property_id=p_id and source_key=room_key;
     if r_id is null then
       r_slug:=p_slug||'--'||lower(unit->>'room_id');
       insert into catalogue.rooms(slug,property_id,source_key,identity_basis) values(r_slug,p_id,room_key,'StuRents account, listing and room ID') returning id into r_id;
     end if;
     select min((price->>'price_per_person_per_week')::numeric) into room_price
       from jsonb_array_elements(item->'contracts') contract
       cross join lateral jsonb_array_elements(coalesce(contract->'prices','[]'::jsonb)) price
       where price->>'room_name'=unit->>'room_name'
         and coalesce(contract->>'disabled','false')='false'
         and coalesce(contract->>'restricted','false')='false'
         and coalesce(contract->>'start_date','')<>'' and contract->>'start_date'<=to_char(observed,'YYYY-MM-DD') and coalesce(contract->>'end_date','')>=to_char(observed,'YYYY-MM-DD')
         and coalesce(contract->'room_summary'->>'room_count','0') ~ '^[0-9]+$'
         and (contract->'room_summary'->>'room_count')::integer>0
         and coalesce(price->>'price_per_person_per_week','') ~ '^[0-9]+(\.[0-9]+)?$'
         and (price->>'price_per_person_per_week')::numeric>0;
     if room_price is not null then min_price:=least(coalesce(min_price,room_price),room_price); end if;
     room_data:=jsonb_build_object('sourceObservedAt',observed,'sourceId',room_key,'catalogueSlug',r_slug,
       'name','Room '||(unit->>'room_name'),'description',null,'image',null,'images','[]'::jsonb,'cardCoverUrl',null,
       'priceFrom',room_price,'pricePerNight',null,'priceLabel',case when room_price is null then null else '£'||room_price||'/week' end,
       'available',null,'status','unknown','minimumOccupancy',null,'maximumOccupancy',null,'academicYear',null,
       'features',case when unit->>'ensuite'='true' then jsonb_build_array('En suite') else '[]'::jsonb end,
       'partnerOffers','[]'::jsonb) ||
       case when room_price is null then '{}'::jsonb else jsonb_build_object('sourceRent',jsonb_build_object('amountMinor',round(room_price*100),'currency','GBP','period','week'),'priceConfidence','indicative','pricingBasis','Source price; confirm room availability and current terms.') end;
     select coalesce(max(ordinal),0) into ord from public.ha_catalogue_rooms where property_id=p_id;
     if exists(select 1 from public.ha_catalogue_properties where id=p_id) then
       if exists(select 1 from public.ha_catalogue_rooms where id=r_id) then
         update public.ha_catalogue_rooms set payload=room_data,card_payload=room_data where id=r_id;
       else
         next_room:=next_room+1; ord:=ord+1;
         insert into public.ha_catalogue_rooms(id,slug,property_id,ordinal,sort_order,search_text,payload,card_payload)
           values(r_id,r_slug,p_id,ord,next_room,lower(concat_ws(' ',title,v_city,unit->>'room_name')),room_data,room_data);
       end if;
     else
       -- A parent projection is inserted below; rooms are inserted in a second pass.
       null;
     end if;
     rooms_count:=rooms_count+1;
   end loop;
   prop_data:=jsonb_build_object('sourceObservedAt',observed,'slug',p_slug,'key',src_key,'provider','homes-for-students',
      'city',v_city,'country','United Kingdom','name',title,'address',addr,'description',item->>'description',
      'coverImage',gallery->>0,'cardCoverUrl',gallery->>0,'gallery',gallery,
      'buildings',jsonb_build_array(jsonb_build_object('name',title,'address',addr,'postcode',item->'address'->>'postcode','unitsAvailable',null)),
      'amenities',amenities,'inclusions','[]'::jsonb,'roomFeatures','[]'::jsonb,'contractTerms','[]'::jsonb,'depositNote',null,
      'distance',null,'universities','[]'::jsonb,'photoSourceUrl',null,'sourceUrl',null,'propertyPriceFrom',min_price,
      'propertyPriceLabel',case when min_price is null then null else '£'||min_price||'/week' end);
   if exists(select 1 from public.ha_catalogue_properties where id=p_id) then
     update public.ha_catalogue_properties set payload=prop_data,card_payload=prop_data,city=v_city where id=p_id;
   else
     next_prop:=next_prop+1;
     insert into public.ha_catalogue_properties(id,slug,provider,city,country,sort_order,search_text,payload,card_payload)
       values(p_id,p_slug,'homes-for-students',v_city,'United Kingdom',next_prop,lower(concat_ws(' ',title,v_city,addr)),prop_data,prop_data);
     -- Re-enter rooms once the parent exists.
     for unit in select value from jsonb_array_elements(item->'room_details') loop
       room_key:=src_key||':room:'||(unit->>'room_id');
       select id,slug into r_id,r_slug from catalogue.rooms where property_id=p_id and source_key=room_key;
       select min((price->>'price_per_person_per_week')::numeric) into room_price
         from jsonb_array_elements(item->'contracts') contract cross join lateral jsonb_array_elements(coalesce(contract->'prices','[]'::jsonb)) price
         where price->>'room_name'=unit->>'room_name' and coalesce(contract->>'disabled','false')='false' and coalesce(contract->>'restricted','false')='false'
           and coalesce(contract->>'start_date','')<>'' and contract->>'start_date'<=to_char(observed,'YYYY-MM-DD') and coalesce(contract->>'end_date','')>=to_char(observed,'YYYY-MM-DD') and coalesce(contract->'room_summary'->>'room_count','0') ~ '^[0-9]+$'
           and (contract->'room_summary'->>'room_count')::integer>0 and coalesce(price->>'price_per_person_per_week','') ~ '^[0-9]+(\.[0-9]+)?$' and (price->>'price_per_person_per_week')::numeric>0;
       room_data:=jsonb_build_object('sourceObservedAt',observed,'sourceId',room_key,'catalogueSlug',r_slug,'name','Room '||(unit->>'room_name'),
          'description',null,'image',null,'images','[]'::jsonb,'cardCoverUrl',null,'priceFrom',room_price,'pricePerNight',null,
          'priceLabel',case when room_price is null then null else '£'||room_price||'/week' end,'available',null,'status','unknown',
          'minimumOccupancy',null,'maximumOccupancy',null,'academicYear',null,
          'features',case when unit->>'ensuite'='true' then jsonb_build_array('En suite') else '[]'::jsonb end,'partnerOffers','[]'::jsonb) ||
          case when room_price is null then '{}'::jsonb else jsonb_build_object('sourceRent',jsonb_build_object('amountMinor',round(room_price*100),'currency','GBP','period','week'),'priceConfidence','indicative','pricingBasis','Source price; confirm room availability and current terms.') end;
       select coalesce(max(ordinal),0)+1 into ord from public.ha_catalogue_rooms where property_id=p_id;
       next_room:=next_room+1;
       insert into public.ha_catalogue_rooms(id,slug,property_id,ordinal,sort_order,search_text,payload,card_payload)
         values(r_id,r_slug,p_id,ord,next_room,lower(concat_ws(' ',title,v_city,unit->>'room_name')),room_data,room_data);
     end loop;
   end if;
   select coalesce(max(ordinal),0) into media_ord from catalogue.media where source_commit=a.source_commit;
   for photo in select value from jsonb_array_elements(item->'media'->'photos') loop
     if not exists(select 1 from catalogue.media where property_id=p_id and room_id is null and url=photo->>'photo') then
       media_ord:=media_ord+1;
       insert into catalogue.media(property_id,room_id,source_commit,ordinal,role,url,label,provenance)
         values(p_id,null,a.source_commit,media_ord,'gallery',photo->>'photo',title,jsonb_build_object('source','StuRents V2'));
     end if;
   end loop;
   enabled_count:=enabled_count+1;
 end loop;
 return jsonb_build_object('enabled_properties',enabled_count,'rooms',rooms_count,'disabled',disabled_count);
end $$;
revoke all on function public.ha_publish_sturents_houses(text[]) from public,anon,authenticated;
grant execute on function public.ha_publish_sturents_houses(text[]) to service_role;
