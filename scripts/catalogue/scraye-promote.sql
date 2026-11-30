-- Publish the staged Scraye projection atomically. `ha.scraye_batch` selects
-- either a pilot or full, prevalidated set of private snapshot chunks.
begin;
set local search_path = pg_catalog, pg_temp;
select pg_advisory_xact_lock(hashtext('hearthaway scraye import'));
create temp table scraye_props on commit drop as
select p.value d, (p.value->>'_position')::int pos
from catalogue_staging.source_snapshots s
cross join lateral jsonb_array_elements(s.snapshot->'properties') p
where s.source_commit like current_setting('ha.scraye_batch') || ':%';
create temp table scraye_rooms on commit drop as
select p.d->>'slug' parent, r.value d, r.ordinality::int ordinal,
  row_number() over(order by p.pos,r.ordinality)::int pos
from scraye_props p cross join lateral jsonb_array_elements(p.d->'roomTypes') with ordinality r;
do $$ begin
 if (select count(*) from scraye_props) <> current_setting('ha.scraye_properties')::int
 or (select count(*) from scraye_rooms) <> current_setting('ha.scraye_rooms')::int
 or exists(select from scraye_props group by d->>'slug' having count(*)>1)
 or exists(select from scraye_rooms group by d->>'sourceId' having count(*)>1)
 or exists(select from scraye_rooms where d->>'sourceId' is null or d->>'catalogueSlug' is null or d->'sourceRent' is null)
 then raise exception 'Scraye batch failed reconciliation'; end if;
 if exists(select from scraye_props i join catalogue.properties p on p.slug=i.d->>'slug'
  where p.provider <> 'scraye' or p.source_key <> i.d->>'sourceId')
 or exists(select from scraye_rooms i join catalogue.rooms r on r.slug=i.d->>'catalogueSlug'
  join catalogue.properties p on p.id=r.property_id where p.slug<>i.parent or r.source_key<>i.d->>'sourceId')
 then raise exception 'Existing identity conflicts with Scraye source'; end if;
end $$;
insert into catalogue.providers(slug) values ('scraye') on conflict do nothing;
insert into catalogue.cities(country,name)
select distinct 'United Kingdom',d->>'city' from scraye_props on conflict(country,name) do nothing;
insert into catalogue.properties(slug,provider,city_id,source_key,source_url)
select i.d->>'slug','scraye',c.id,i.d->>'sourceId',i.d->>'sourceUrl'
from scraye_props i join catalogue.cities c on c.country='United Kingdom' and c.name=i.d->>'city'
on conflict(slug) do nothing;
insert into catalogue.rooms(slug,property_id,source_key,identity_basis)
select i.d->>'catalogueSlug',p.id,i.d->>'sourceId','provider-room-id'
from scraye_rooms i join catalogue.properties p on p.slug=i.parent
on conflict(slug) do nothing;
insert into public.ha_catalogue_properties(id,slug,provider,city,country,sort_order,search_text,payload,card_payload)
select p.id,p.slug,'scraye',i.d->>'city',i.d->>'country',1000000+i.pos,
 lower(concat_ws(' ',i.d->>'name',i.d->>'city',i.d->>'country',i.d->>'address',i.d->>'description')),
 (i.d - 'roomTypes' - '_position') || case when coalesce((i.d->'roomTypes'->0->'sourceCapture'->>'illustrative')::boolean,false) then jsonb_build_object('coverImage',null,'gallery','[]'::jsonb,'galleryLabels','{}'::jsonb,'cardCoverUrl',null) else jsonb_build_object('cardCoverUrl',i.d->'coverImage') end,
 jsonb_build_object('propertyPriceFrom',(select min((r.d->>'priceFrom')::numeric) from scraye_rooms r where r.parent=p.slug))
from scraye_props i join catalogue.properties p on p.slug=i.d->>'slug'
on conflict(id) do update set payload=excluded.payload,search_text=excluded.search_text,card_payload=excluded.card_payload;
insert into public.ha_catalogue_rooms(id,slug,property_id,ordinal,sort_order,search_text,payload,card_payload)
select r.id,r.slug,r.property_id,i.ordinal,1000000+i.pos,
 lower(concat_ws(' ',i.d->>'name',p.payload->>'name',p.city,p.country,'scraye')),
 (i.d - 'sourceCapture') || jsonb_build_object('cardCoverUrl',i.d->'image'),jsonb_build_object('sourceRent',i.d->'sourceRent','priceFrom',i.d->'priceFrom')
from scraye_rooms i join catalogue.rooms r on r.slug=i.d->>'catalogueSlug'
join public.ha_catalogue_properties p on p.id=r.property_id
on conflict(id) do update set payload=excluded.payload,search_text=excluded.search_text,card_payload=excluded.card_payload;
-- Source-title classification and PR #130 photo disclosure, applied after every import.
create temp table scraye_corrections on commit drop as
select r.value->>'sourceId' source_id,r.value->'sourceCapture' capture,
 case when r.value->'sourceCapture'->>'name' ilike 'room in flat%' then 'room' else 'whole-home' end kind
from catalogue_staging.source_snapshots s
cross join lateral jsonb_array_elements(s.snapshot->'properties') p
cross join lateral jsonb_array_elements(p.value->'roomTypes') r
where s.source_commit like 'scraye-full-v1:%';
do $$ begin
 if (select count(*) from scraye_corrections) <> 870
 or (select count(*) from scraye_corrections where kind='room') <> 159
 or exists(select from scraye_corrections where capture->>'name' !~* '^(room in flat|studio flat|[1-6]-bedroom flat)')
 or exists(select from scraye_corrections group by source_id having count(*) <> 1)
 then raise exception 'Scraye classification reconciliation failed'; end if;
end $$;
update public.ha_catalogue_rooms r set payload = r.payload || jsonb_build_object('inventoryKind',c.kind)
from scraye_corrections c join catalogue.rooms cr on cr.source_key=c.source_id
join catalogue.properties cp on cp.id=cr.property_id and cp.provider='scraye'
where r.id=cr.id;
update public.ha_catalogue_properties p set payload=p.payload || jsonb_build_object('inventoryKind',v.kind)
from (select r.property_id, case when bool_or(c.kind='whole-home') then 'whole-home' else 'room' end kind
 from public.ha_catalogue_rooms r join public.ha_catalogue_properties p on p.id=r.property_id and p.provider='scraye'
 join scraye_corrections c on c.source_id=r.payload->>'sourceId' group by r.property_id) v
where p.id=v.property_id;
-- The captured source identifies these images as illustrative; retain them with disclosure.
update public.ha_catalogue_rooms r set payload=r.payload || jsonb_build_object(
 'image',photos.images->0,'images',photos.images,'imageLabels',photos.labels,
 'cardCoverUrl',photos.images->0,
 'imageDisclaimer','Illustrative photographs: these images show a similar property and may not depict the exact unit advertised.')
from scraye_corrections c
cross join lateral (select coalesce(jsonb_agg(x.value->'url' order by x.ordinality),'[]'::jsonb) images,
 coalesce(jsonb_object_agg(x.value->>'url',x.value->>'alt'),'{}'::jsonb) labels
 from jsonb_array_elements(c.capture->'images') with ordinality x
 where x.value->>'alt' not in ('Building','Floor Plan')) photos
where r.payload->>'sourceId'=c.source_id and c.capture->>'illustrative'='true'
 and exists(select from public.ha_catalogue_properties owner where owner.id=r.property_id and owner.provider='scraye');
update public.ha_catalogue_properties p set payload=p.payload || jsonb_build_object(
 'coverImage',coalesce(photos.buildings->0,photos.rooms->0),'gallery',photos.buildings,'galleryLabels',photos.labels,
 'cardCoverUrl',coalesce(photos.buildings->0,photos.rooms->0),
 'imageDisclaimer','Illustrative photographs: these images show a similar property and may not depict the exact unit advertised.')
from scraye_corrections c
cross join lateral (select
 coalesce(jsonb_agg(x.value->'url' order by x.ordinality) filter(where x.value->>'alt'='Building'),'[]'::jsonb) buildings,
 coalesce(jsonb_agg(x.value->'url' order by x.ordinality) filter(where x.value->>'alt' not in ('Building','Floor Plan')),'[]'::jsonb) rooms,
 coalesce(jsonb_object_agg(x.value->>'url',x.value->>'alt') filter(where x.value->>'alt'='Building'),'{}'::jsonb) labels
 from jsonb_array_elements(c.capture->'images') with ordinality x) photos
where p.provider='scraye' and p.payload->>'sourceId'=c.source_id and c.capture->>'illustrative'='true';
commit;
