create extension if not exists pg_trgm with schema extensions;

create index if not exists ha_property_search_trgm on public.ha_catalogue_properties
  using gin (search_text extensions.gin_trgm_ops);
create index if not exists ha_room_search_trgm on public.ha_catalogue_rooms
  using gin (search_text extensions.gin_trgm_ops);
create index if not exists ha_property_provider_city_order
  on public.ha_catalogue_properties(provider, city, sort_order);
