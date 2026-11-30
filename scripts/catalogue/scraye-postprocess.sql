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
