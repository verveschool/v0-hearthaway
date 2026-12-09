// Run in an isolated test environment with @electric-sql/pglite installed.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema catalogue; create schema catalogue_staging;
    create table catalogue.providers(slug text primary key);
    insert into catalogue.providers values('homes-for-students');
    create table catalogue.cities(id uuid primary key default gen_random_uuid(), country text not null, name text not null, unique(country,name));
    create table catalogue.properties(id uuid primary key default gen_random_uuid(), slug text unique, provider text references catalogue.providers(slug), city_id uuid references catalogue.cities(id), source_key text, unique(provider,source_key));
    create table catalogue.rooms(id uuid primary key default gen_random_uuid(), slug text unique, property_id uuid references catalogue.properties(id), source_key text, identity_basis text);
    create table public.ha_catalogue_properties(id uuid primary key references catalogue.properties(id), slug text unique, provider text, city text, country text, sort_order int unique, search_text text, payload jsonb, card_payload jsonb, weekly_gbp numeric generated always as (case when provider = 'scraye' then (card_payload->>'propertyPriceFrom')::numeric else null end) stored);
    create table public.ha_catalogue_rooms(id uuid primary key references catalogue.rooms(id), slug text unique, property_id uuid references public.ha_catalogue_properties(id), ordinal int, sort_order int unique, search_text text, payload jsonb, card_payload jsonb, weekly_gbp numeric generated always as (case when card_payload->'sourceRent'->>'currency'='GBP' then (card_payload->>'priceFrom')::numeric else null end) stored, unique(property_id,ordinal));
    create table catalogue_staging.source_snapshots(source_commit text primary key, snapshot jsonb);
  `)
  await db.exec(await readFile(new URL('./sturents-hfs-new-publisher.sql', import.meta.url), 'utf8'))
  const observed = new Date().toISOString()
  const room = { catalogueSlug: 'homes-for-students-example--abc', sourceId: 'room-one', name: 'Studio',
    sourceObservedAt: observed, images: ['https://public.sturents.com/room.jpg'], priceFrom: 150,
    partnerOffers: [{ availability: 'available', startDate: '2026-09-01', endDate: '2028-09-01',
      rent: { amountMinor: 15000, currency: 'GBP', period: 'week' } }] }
  const property = { key: 'sturents-building:one', slug: 'homes-for-students-example', provider: 'homes-for-students',
    country: 'United Kingdom', city: 'York', name: 'Example Hall', address: 'Test Road', sourceObservedAt: observed,
    buildings: [{ postcode: 'YO1 1AA' }], gallery: ['https://public.sturents.com/example.jpg'], propertyPriceFrom: 150, rooms: [room] }
  const call = async (properties, date = observed) => (await db.query(
    'select public.ha_publish_new_hfs_buildings($1::jsonb,$2::jsonb,$3::timestamptz) as result',
    [JSON.stringify(properties), JSON.stringify([{ id: 'sample' }]), date])).rows[0].result
  const first = await call([property])
  assert.equal(first.properties, 1)
  assert.equal(first.rooms, 1)
  assert.equal((await call([property])).existing_skipped, 1)
  const badHost = { ...property, key: 'sturents-building:two', slug: 'homes-for-students-two', name: 'Another', gallery: ['https://invalid.example/x'] }
  await assert.rejects(call([badHost]))
  await assert.rejects(call([{ ...property, key: 'sturents-building:two', slug: 'homes-for-students-two' }]))
  await assert.rejects(call([{ ...property, key: 'sturents-building:two', slug: 'homes-for-students-two', name: 'Different' }]))
  await assert.rejects(call([property, property]))
  await assert.rejects(call([property], '2020-01-01T00:00:00Z'))
  const unavailable = structuredClone(property)
  unavailable.key = 'sturents-building:three'; unavailable.slug = 'homes-for-students-three'; unavailable.name = 'Third'
  unavailable.buildings[0].postcode = 'YO2 2BB'
  unavailable.rooms[0].catalogueSlug = 'homes-for-students-three--abc'
  unavailable.rooms[0].partnerOffers[0].availability = 'unavailable'
  await assert.rejects(call([unavailable]))
  assert.equal((await db.query('select count(*)::int n from catalogue.properties')).rows[0].n, 1)
  console.log('HFS publisher checks passed')
} finally {
  await db.close()
}
