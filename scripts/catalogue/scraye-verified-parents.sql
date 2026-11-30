begin;
-- Publish reviewed, inferred and singleton property parents and link existing units atomically.
-- `scraye_offers` here is a reconciliation input, not a public catalogue model.
select pg_advisory_xact_lock(hashtext('hearthaway scraye import'));
create temp table parent_candidates on commit drop as
select b.id evidence_id,b.source_key,b.name,b.city,b.address,
 case b.source_key
  when 'olympic-way-pilot' then 'scraye-review-6ab69de5c949357d57baca16'
  when 'unity-street-pilot' then 'scraye-review-6ad5c31b57e1436a91c5ab56'
  when 'goldwynn-quay' then 'scraye-review-6af4aec2b9b4244b9278279b'
  else case when b.source_key like 'singleton-%' then 'scraye-review-'||substring(b.source_key from 11) else 'scraye-building-'||b.source_key end end slug
from catalogue.scraye_buildings b;
do $$ begin if (select count(*) from parent_candidates)<>366 or (select count(*) from catalogue.scraye_offers where building_id is not null)<>870 then raise exception 'Expected 366 property parents and 870 units'; end if; end $$;
insert into catalogue.properties(slug,provider,city_id,source_key)
select c.slug,'scraye',city.id,'building:'||c.source_key
from parent_candidates c join catalogue.cities city on city.country='United Kingdom' and city.name=c.city
where c.source_key not in ('olympic-way-pilot','unity-street-pilot','goldwynn-quay') and c.source_key not like 'singleton-%'
on conflict(slug) do nothing;
create temp table verified_parent_map on commit drop as
select c.*,p.id property_id from parent_candidates c join catalogue.properties p on p.slug=c.slug and p.provider='scraye';
do $$ begin if (select count(*) from verified_parent_map)<>366 then raise exception 'Verified property identity mismatch'; end if; end $$;
insert into public.ha_catalogue_properties(id,slug,provider,city,country,sort_order,search_text,payload,card_payload)
select p.property_id,p.slug,'scraye',p.city,'United Kingdom',2000000+row_number() over(order by p.source_key)::int,
 lower(concat_ws(' ',p.name,p.city,p.address)),jsonb_build_object(
 'provider','scraye','key',p.slug,'slug',p.slug,'city',p.city,'country','United Kingdom','name',p.name,'address',p.address,
 'description',null,'coverImage',photo.cover,'cardCoverUrl',photo.cover,'gallery',coalesce(photo.gallery,'[]'::jsonb),'galleryLabels',coalesce(photo.labels,'{}'::jsonb),'imageDisclaimer',photo.disclaimer,'buildings','[]'::jsonb,'amenities','[]'::jsonb,
 'inclusions','[]'::jsonb,'roomFeatures','[]'::jsonb,'contractTerms','[]'::jsonb,'depositNote',null,'distance',null,'universities','[]'::jsonb),
 jsonb_build_object('propertyPriceFrom',(select min(r.weekly_gbp) from catalogue.scraye_offers o join public.ha_catalogue_rooms r on r.id=o.room_id where o.building_id=p.evidence_id))
from verified_parent_map p
left join lateral (select coalesce(nullif(old.payload->'gallery'->0,'null'::jsonb),nullif(r.payload->'image','null'::jsonb)) cover,old.payload->'gallery' gallery,old.payload->'galleryLabels' labels,coalesce(old.payload->'imageDisclaimer',r.payload->'imageDisclaimer') disclaimer
 from catalogue.scraye_offers o join public.ha_catalogue_rooms r on r.id=o.room_id join public.ha_catalogue_properties old on old.id=r.property_id
 where o.building_id=p.evidence_id and coalesce(nullif(old.payload->'gallery'->0,'null'::jsonb),nullif(r.payload->'image','null'::jsonb)) is not null
 order by (coalesce(old.payload->>'imageDisclaimer',r.payload->>'imageDisclaimer') is not null),r.sort_order limit 1) photo on true
where p.source_key not in ('olympic-way-pilot','unity-street-pilot','goldwynn-quay') and p.source_key not like 'singleton-%'
on conflict(id) do nothing;
create temp table verified_unit_map on commit drop as
select o.room_id,p.property_id,p.slug,row_number() over(partition by p.property_id order by r.sort_order)::int ordinal
from catalogue.scraye_offers o join verified_parent_map p on p.evidence_id=o.building_id
join public.ha_catalogue_rooms r on r.id=o.room_id;
-- Preserve every prior synthetic parent URL as an alias of the reviewed property.
update public.ha_catalogue_properties old set payload=old.payload || jsonb_build_object('redirectPropertySlug',m.slug)
from verified_unit_map m join public.ha_catalogue_rooms r on r.id=m.room_id
where old.id=r.property_id and old.id<>m.property_id;
-- Temporarily move ordinals to a disjoint range before assigning final ordinals.
update public.ha_catalogue_rooms r set ordinal=10000000+r.sort_order from verified_unit_map m where r.id=m.room_id;
update catalogue.rooms r set property_id=m.property_id from verified_unit_map m where r.id=m.room_id;
update public.ha_catalogue_rooms r set property_id=m.property_id,ordinal=m.ordinal from verified_unit_map m where r.id=m.room_id;
update public.ha_catalogue_properties p set card_payload=coalesce(p.card_payload,'{}'::jsonb) || jsonb_build_object('propertyPriceFrom',v.weekly)
from (select property_id,min(weekly_gbp) weekly from public.ha_catalogue_rooms where property_id in (select property_id from verified_parent_map) group by property_id) v where p.id=v.property_id;
do $$ begin
 if (select count(*) from verified_unit_map)<>870
 or exists(select from verified_unit_map m join catalogue.rooms r on r.id=m.room_id join public.ha_catalogue_rooms h on h.id=r.id where r.property_id<>m.property_id or h.property_id<>m.property_id)
 then raise exception 'Verified property-unit reconciliation failed'; end if;
end $$;
-- The source text also identifies other-unit or master photographs beyond the illustrative flag.
create temp table if not exists scraye_photo_notices on commit drop as
select r.value->>'sourceId' source_id,r.value->'sourceCapture' capture
from catalogue_staging.source_snapshots s
cross join lateral jsonb_array_elements(s.snapshot->'properties') p
cross join lateral jsonb_array_elements(p.value->'roomTypes') r
where s.source_commit like 'scraye-full-v1:%'
 and (coalesce(r.value->'sourceCapture'->>'description','') ~* '(photos used are of a different flat|photos used are the master images)' or r.value->'sourceCapture'->>'disclaimer' is not null);
update public.ha_catalogue_rooms r set payload=r.payload || jsonb_build_object('imageDisclaimer',
 'Illustrative photographs: these images show a similar property and may not depict the exact unit advertised.')
from scraye_photo_notices n join catalogue.rooms cr on cr.source_key=n.source_id
join catalogue.properties cp on cp.id=cr.property_id and cp.provider='scraye' where r.id=cr.id;
-- The Unity Street pilot withheld all its photos; the provider labels them illustrative.
update public.ha_catalogue_rooms r set payload=r.payload || jsonb_build_object(
 'image',photos.images->0,'images',photos.images,'imageLabels',photos.labels,'cardCoverUrl',photos.images->0)
from scraye_photo_notices n
cross join lateral (select coalesce(jsonb_agg(x.value->'url' order by x.ordinality),'[]'::jsonb) images,
 coalesce(jsonb_object_agg(x.value->>'url',x.value->>'alt'),'{}'::jsonb) labels
 from jsonb_array_elements(n.capture->'images') with ordinality x where x.value->>'alt' not in ('Building','Floor Plan')) photos
where r.payload->>'sourceId'=n.source_id and n.capture->>'disclaimer' is not null
 and exists(select from public.ha_catalogue_properties p where p.id=r.property_id and p.provider='scraye');
update public.ha_catalogue_properties p set payload=p.payload || jsonb_build_object('imageDisclaimer',
 'Illustrative photographs: these images show a similar property and may not depict the exact unit advertised.')
from scraye_photo_notices n where p.provider='scraye' and p.payload->>'sourceId'=n.source_id;
commit;
