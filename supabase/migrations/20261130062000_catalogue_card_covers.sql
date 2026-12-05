-- Private worker assignments. Pixel hashes are computed once during image ingestion.
create table catalogue.card_covers (
  property_id uuid not null references catalogue.properties(id) on delete cascade,
  room_id uuid,
  source_commit text not null,
  ordinal integer not null,
  pixel_sha256 text primary key check (pixel_sha256 ~ '^[0-9a-f]{64}$'),
  foreign key (property_id, room_id) references catalogue.rooms(property_id, id) on delete cascade,
  foreign key (source_commit, ordinal) references catalogue.media(source_commit, ordinal)
);
create unique index card_cover_per_property on catalogue.card_covers(property_id) where room_id is null;
create unique index card_cover_per_room on catalogue.card_covers(room_id) where room_id is not null;
alter table catalogue.card_covers enable row level security;
revoke all on catalogue.card_covers from public, anon, authenticated;

-- Only workers with catalogue write access can assign verified photos.
-- A false return lets the worker try its next candidate after a collision.
create function catalogue.assign_card_cover(
  owner_property uuid, owner_room uuid, media_commit text, media_ordinal integer, fingerprint text
) returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  photograph catalogue.media%rowtype;
begin
  select * into strict photograph from catalogue.media
    where source_commit = media_commit and ordinal = media_ordinal and property_id = owner_property
      and (owner_room is null or room_id is null or room_id = owner_room)
      and (owner_room is null or room_id=owner_room or not exists (
        select from catalogue.media sibling where sibling.property_id=owner_property
          and sibling.source_commit=media_commit and sibling.url=catalogue.media.url and sibling.room_id is not null
      ))
      and role in ('cover','gallery','room-cover','room-gallery');
  insert into catalogue.card_covers values (owner_property, owner_room, media_commit, media_ordinal, fingerprint)
    on conflict do nothing;
  if not found and not exists (
    select from catalogue.card_covers where pixel_sha256 = fingerprint and property_id = owner_property
      and room_id is not distinct from owner_room and source_commit = media_commit and ordinal = media_ordinal
  ) then return false; end if;
  if owner_room is null then
    update public.ha_catalogue_properties set payload = jsonb_set(payload, '{cardCoverUrl}', to_jsonb(photograph.url))
      where id = owner_property;
  else
    update public.ha_catalogue_rooms set payload = jsonb_set(payload, '{cardCoverUrl}', to_jsonb(photograph.url))
      where id = owner_room and property_id = owner_property;
  end if;
  if not found then raise exception 'Cover owner has no published projection'; end if;
  return true;
end $$;
revoke all on function catalogue.assign_card_cover(uuid,uuid,text,integer,text) from public, anon, authenticated;
