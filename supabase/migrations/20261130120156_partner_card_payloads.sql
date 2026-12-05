alter table public.ha_catalogue_properties add column card_payload jsonb;
alter table public.ha_catalogue_rooms add column card_payload jsonb;
create index ha_room_parent_order on public.ha_catalogue_rooms(property_id,sort_order);

-- Only Scraye card projections carry a verified weekly GBP price.
alter table public.ha_catalogue_properties add column weekly_gbp numeric generated always as
  (case when provider='scraye' then (card_payload->>'propertyPriceFrom')::numeric end) stored;
alter table public.ha_catalogue_rooms add column weekly_gbp numeric generated always as
  (case when card_payload->'sourceRent'->>'currency'='GBP' then (card_payload->>'priceFrom')::numeric end) stored;
create index ha_property_weekly_order on public.ha_catalogue_properties(provider,weekly_gbp,sort_order);
create index ha_room_weekly_order on public.ha_catalogue_rooms(weekly_gbp,sort_order);
