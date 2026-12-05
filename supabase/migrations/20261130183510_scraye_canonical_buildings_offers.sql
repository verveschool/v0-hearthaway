-- Private canonical building and offer records. Unresolved building IDs remain null.
create table if not exists catalogue.scraye_buildings (
 id uuid primary key default gen_random_uuid(),
 source_key text not null unique,
 name text not null,
 city text not null,
 address text,
 evidence text not null,
 evidence_url text
);
create table if not exists catalogue.scraye_offers (
 room_id uuid primary key references catalogue.rooms(id),
 source_id text not null unique,
 kind text not null check (kind in ('whole-home','room')),
 source_url text,
 building_id uuid references catalogue.scraye_buildings(id),
 building_evidence text,
 check ((building_id is null) = (building_evidence is null))
);
alter table catalogue.scraye_buildings enable row level security;
alter table catalogue.scraye_offers enable row level security;
revoke all on catalogue.scraye_buildings, catalogue.scraye_offers from public, anon, authenticated;
