-- Backfill the public directory flags from the canonical Scraye classification.
begin;
set local search_path = pg_catalog, pg_temp;
select pg_advisory_xact_lock(hashtext('hearthaway scraye import'));

update public.ha_catalogue_rooms r
set payload = r.payload || jsonb_build_object('inventoryKind', o.kind)
from catalogue.scraye_offers o
join catalogue.rooms cr on cr.id = o.room_id
join catalogue.properties cp on cp.id = cr.property_id and cp.provider = 'scraye'
where r.id = o.room_id and o.kind in ('whole-home', 'room')
  and r.payload->>'inventoryKind' is distinct from o.kind;

update public.ha_catalogue_properties p
set payload = p.payload || jsonb_build_object('inventoryKind', v.kind)
from (
  select r.property_id,
    case when bool_or(o.kind = 'whole-home') then 'whole-home' else 'room' end kind
  from public.ha_catalogue_rooms r
  join catalogue.scraye_offers o on o.room_id = r.id
  where o.kind in ('whole-home', 'room')
  group by r.property_id
) v
where p.id = v.property_id and p.provider = 'scraye'
  and p.payload->>'inventoryKind' is distinct from v.kind;
commit;
