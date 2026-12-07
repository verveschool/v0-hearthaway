import { leevinPropertyDetails, leevinRoomPhotos } from './leevin-details'
import { withLewishamPropertyDetails, withLewishamRoomDetails } from './lewisham-details'
import { vitaPropertyRate, vitaRoomRate } from './vita-rates'
import { withVitaPropertyPhotos, withVitaRoomPhoto } from './vita-photos'
import { sourceRentDisplay } from './presentation'
import { createClient } from '@supabase/supabase-js'
import type { AccommodationListingRecord, AccommodationRoomListing, AccommodationRoomRecord } from './listing-data'

export function catalogueDatabaseEnabled() {
  return true
}

function catalogueClient() {
  const url = process.env.HEARTHAWAY_CATALOGUE_URL ?? process.env.ACCOMMODATION_SUPABASE_URL
  const key = process.env.HEARTHAWAY_CATALOGUE_PUBLISHABLE_KEY ?? process.env.ACCOMMODATION_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('Catalogue database settings are incomplete')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
}

type Property = { id: string; slug: string; payload: Omit<AccommodationListingRecord, 'roomTypes'> }
type Room = { id: string; slug: string; property_id: string; payload: AccommodationRoomRecord }
const properties = 'ha_catalogue_properties'
const rooms = 'ha_catalogue_rooms'
const propertyColumns = 'id,slug,payload,weekly_gbp'
const roomColumns = 'id,slug,property_id,payload'
export const cataloguePageSize = 12

function hfsPriceIsStale(observedAt?: string) {
  const observed = observedAt ? Date.parse(observedAt) : NaN
  return !Number.isFinite(observed) || Date.now() - observed > 36 * 60 * 60 * 1000 || observed > Date.now() + 5 * 60 * 1000
}

function currentHfsProperty(property: Omit<AccommodationListingRecord, 'roomTypes'>) {
  if (property.provider !== 'homes-for-students' || !hfsPriceIsStale(property.sourceObservedAt)) return property
  return { ...property, propertyPriceFrom: null, propertyPriceLabel: null, propertyPriceConfidence: null }
}

function displayRoom(row: Pick<Room, 'id' | 'slug' | 'payload'>): AccommodationRoomRecord {
  const propertySlug = row.slug.split('--')[0]
  if (propertySlug.startsWith('homes-for-students-') && hfsPriceIsStale(row.payload.sourceObservedAt)) {
    return { ...row.payload, catalogueId: row.id, catalogueSlug: row.slug, priceFrom: null, priceLabel: null,
      sourceRent: undefined, partnerOffers: [], status: 'unknown' }
  }
  const room = { ...withVitaRoomPhoto(propertySlug, leevinRoomPhotos(propertySlug, row.payload)), catalogueId: row.id, catalogueSlug: row.slug }
  const pricedRoom = vitaRoomRate(propertySlug, withLewishamRoomDetails(propertySlug, room))
  if (pricedRoom !== room) return pricedRoom
  const rent = room.partnerOffers?.find(offer => offer.displayRent)?.displayRent ?? room.sourceRent
  if (!rent) return room
  const display = sourceRentDisplay(rent)
  return { ...room, priceFrom: display?.amount ?? null, pricePerNight: rent.period === 'night' ? display?.amount ?? null : null, priceLabel: display?.label ?? null }
}

async function propertyRecords(rows: Property[]) {
  if (!rows.length) return []
  const client = catalogueClient()
  const ids = rows.map(row => row.id)
  const grouped = new Map<string, AccommodationRoomRecord[]>()
  const batchSize = 500
  for (let start = 0; ; start += batchSize) {
    const { data, error } = await client.from(rooms).select(roomColumns).in('property_id', ids)
      .order('property_id').order('ordinal').range(start, start + batchSize - 1).returns<Room[]>()
    if (error) throw error
    for (const room of data ?? []) {
      const group = grouped.get(room.property_id) ?? []
      group.push(displayRoom(room))
      grouped.set(room.property_id, group)
    }
    if (!data || data.length < batchSize) break
  }
  return rows.map(row => ({ ...withLewishamPropertyDetails(vitaPropertyRate(withVitaPropertyPhotos(leevinPropertyDetails(currentHfsProperty(row.payload))))), catalogueId: row.id, roomTypes: grouped.get(row.id) ?? [] }))
}

export async function catalogueProperty(slug: string) {
  const { data, error } = await catalogueClient().from(properties).select(propertyColumns).eq('slug', slug).maybeSingle<Property>()
  if (error) throw error
  if (data?.payload.redirectPropertySlug) {
    const parent = await catalogueClient().from(properties).select(propertyColumns).eq('slug', data.payload.redirectPropertySlug).maybeSingle<Property>()
    if (parent.error) throw parent.error
    return parent.data ? (await propertyRecords([parent.data]))[0] : undefined
  }
  if (data) return (await propertyRecords([data]))[0]
  const sourceId = slug.match(/^scraye-review-([a-f0-9]{24})$/)?.[1]
  if (!sourceId) return undefined
  const room = await catalogueClient().from(rooms).select('property_id').eq('payload->>sourceId', sourceId).maybeSingle<Pick<Room, 'property_id'>>()
  if (room.error) throw room.error
  if (!room.data) return undefined
  const parent = await catalogueClient().from(properties).select(propertyColumns).eq('id', room.data.property_id).maybeSingle<Property>()
  if (parent.error) throw parent.error
  return parent.data ? (await propertyRecords([parent.data]))[0] : undefined
}

export async function catalogueRoom(slug: string): Promise<AccommodationRoomListing | null> {
  const { data, error } = await catalogueClient().from(rooms).select(roomColumns).eq('slug', slug).maybeSingle<Room>()
  if (error) throw error
  if (!data) return null
  const parent = await catalogueClient().from(properties).select(propertyColumns).eq('id', data.property_id).single<Property>()
  if (parent.error) throw parent.error
  return {
    slug: data.slug,
    property: { ...withLewishamPropertyDetails(vitaPropertyRate(withVitaPropertyPhotos(leevinPropertyDetails(currentHfsProperty(parent.data.payload))))), catalogueId: parent.data.id, roomTypes: [] },
    room: displayRoom(data),
  }
}

function contains(query: string) {
  return '%' + query.trim().slice(0, 100).toLowerCase().replace(/[\\%_*]/g, '\\$&') + '%'
}

type Filters = { provider?: string; city?: string; country?: string; query?: string; page?: string; sort?: string }

export type CatalogueSearchParams = Record<string, string | string[] | undefined>

export function catalogueSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

async function boundedPage(page: string | undefined, countRows: () => PromiseLike<{ count: number | null; error: unknown }>) {
  if (!page || !/^\d+$/.test(page)) return 1
  const requested = Number(page)
  if (requested <= 1) return 1
  const { count, error } = await countRows()
  if (error) throw error
  return Math.min(requested, Math.max(1, Math.ceil((count ?? 0) / cataloguePageSize)))
}

// Sort before pagination so the displayed Vita rates and all other providers share one order.
function compareWeekly(a: number | null, b: number | null, ascending: boolean) {
  if (a === null) return b === null ? 0 : 1
  if (b === null) return -1
  return ascending ? a - b : b - a
}

function propertyWeekly(row: Property & { weekly_gbp: number | null }) {
  if (row.payload.provider === 'homes-for-students') {
    return hfsPriceIsStale(row.payload.sourceObservedAt) ? null : row.payload.propertyPriceFrom ?? null
  }
  if (row.payload.provider !== 'vita-student') return row.weekly_gbp
  const property = vitaPropertyRate(row.payload)
  return property.propertyPriceLabel?.startsWith('£') && property.propertyPriceLabel.includes('/week')
    ? property.propertyPriceFrom ?? null : null
}

function roomWeekly(row: Pick<Room, 'slug' | 'payload'> & { weekly_gbp: number | null; ha_catalogue_properties: Pick<Property, 'payload'> }) {
  if (row.ha_catalogue_properties.payload.provider === 'homes-for-students' && hfsPriceIsStale(row.payload.sourceObservedAt)) return null
  if (row.ha_catalogue_properties.payload.provider !== 'vita-student') return row.weekly_gbp
  const room = vitaRoomRate(row.slug.split('--')[0], row.payload)
  return room.priceLabel?.startsWith('£') && room.priceLabel.includes('/week') ? room.priceFrom : null
}

function publicProperties(client: ReturnType<typeof catalogueClient>, count?: 'exact', head = false) {
  return client.from(properties).select(propertyColumns, { count, head }).is('payload->>redirectPropertySlug', null)
}

export async function catalogueProviderProperties(provider: string) {
  const client = catalogueClient()
  const listings: AccommodationListingRecord[] = []
  const batchSize = 100

  for (let start = 0; ; start += batchSize) {
    const { data, error } = await publicProperties(client).eq('provider', provider)
      .order('sort_order').order('id').range(start, start + batchSize - 1).returns<Property[]>()
    if (error) throw error
    listings.push(...await propertyRecords(data ?? []))
    if (!data || data.length < batchSize) return listings
  }
}

export async function cataloguePropertyPage({ provider, city, country, query, page, sort }: Filters) {
  const client = catalogueClient()
  const filtered = (head = false) => {
    let request = publicProperties(client, 'exact', head)
      .or('payload->>inventoryKind.is.null,payload->>inventoryKind.eq.whole-home')
    if (provider) request = request.eq('provider', provider)
    if (city) request = request.eq('city', city)
    if (country) request = request.eq('country', country)
    if (query) request = request.like('search_text', contains(query))
    return request
  }
  const current = await boundedPage(page, () => filtered(true))
  const start = (current - 1) * cataloguePageSize
  if (sort === 'price-asc' || sort === 'price-desc') {
    const all: (Property & { weekly_gbp: number | null })[] = []
    let total = 0
    for (let offset = 0; ; offset += 500) {
      const { data, error, count } = await filtered().order('sort_order').order('id')
        .range(offset, offset + 499).returns<(Property & { weekly_gbp: number | null })[]>()
      if (error) throw error
      total = count ?? 0
      all.push(...(data ?? []))
      if (!data || data.length < 500) break
    }
    all.sort((a, b) => compareWeekly(
      propertyWeekly(a), propertyWeekly(b), sort === 'price-asc',
    ))
    return { current, total, listings: await propertyRecords(all.slice(start, start + cataloguePageSize)) }
  }
  const { data, error, count } = await filtered().order('sort_order')
    .range(start, start + cataloguePageSize - 1).returns<Property[]>()
  if (error) throw error
  return { current, total: count ?? 0, listings: await propertyRecords(data ?? []) }
}

export async function catalogueRoomPage({ provider, city, query, page, sort }: Filters) {
  const client = catalogueClient()
  const filtered = (head = false) => {
    let request = client.from(rooms)
      .select('id,slug,payload,weekly_gbp,ha_catalogue_properties!inner(id,payload,city)', { count: 'exact', head })
      .or('payload->>inventoryKind.is.null,payload->>inventoryKind.eq.room')
    if (provider) request = request.eq('ha_catalogue_properties.provider', provider)
    if (city) request = request.eq('ha_catalogue_properties.city', city)
    if (query) request = request.like('search_text', contains(query))
    return request
  }
  const current = await boundedPage(page, () => filtered(true))
  const start = (current - 1) * cataloguePageSize
  type RoomRow = Pick<Room, 'id' | 'slug' | 'payload'> & {
    weekly_gbp: number | null
    ha_catalogue_properties: Pick<Property, 'id' | 'payload'>
  }
  let rows: RoomRow[] = []
  let total = 0
  if (sort === 'price-asc' || sort === 'price-desc') {
    for (let offset = 0; ; offset += 500) {
      const { data, error, count } = await filtered().order('sort_order').order('id')
        .range(offset, offset + 499).returns<RoomRow[]>()
      if (error) throw error
      total = count ?? 0
      rows.push(...(data ?? []))
      if (!data || data.length < 500) break
    }
    rows.sort((a, b) => compareWeekly(roomWeekly(a), roomWeekly(b), sort === 'price-asc'))
    rows = rows.slice(start, start + cataloguePageSize)
  } else {
    const { data, error, count } = await filtered().order('sort_order')
      .range(start, start + cataloguePageSize - 1).returns<RoomRow[]>()
    if (error) throw error
    rows = data ?? []
    total = count ?? 0
  }
  const listings: AccommodationRoomListing[] = rows.map(row => ({
    slug: row.slug, room: displayRoom(row),
    property: { ...withLewishamPropertyDetails(vitaPropertyRate(withVitaPropertyPhotos(leevinPropertyDetails(currentHfsProperty(row.ha_catalogue_properties.payload))))), catalogueId: row.ha_catalogue_properties.id, roomTypes: [] },
  }))
  return { current, total, listings }
}

export async function catalogueCities(provider?: string) {
  const client = catalogueClient()
  const result = new Set<string>()
  for (let start = 0; ; start += 500) {
    let request = client.from(properties).select('city').is('payload->>redirectPropertySlug', null).order('id').range(start, start + 499)
    if (provider) request = request.eq('provider', provider)
    const { data, error } = await request
    if (error) throw error
    for (const row of data ?? []) result.add(row.city)
    if (!data || data.length < 500) break
  }
  return [...result].sort()
}

export async function cataloguePublishedSlugs() {
  const client = catalogueClient()
  const propertySlugs: string[] = []
  const roomSlugs: string[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from(properties).select('slug')
      .is('payload->>redirectPropertySlug', null).order('id').range(offset, offset + 499)
    if (error) throw error
    propertySlugs.push(...(data ?? []).map(row => row.slug))
    if (!data || data.length < 500) break
  }
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from(rooms).select('slug')
      .order('id').range(offset, offset + 499)
    if (error) throw error
    roomSlugs.push(...(data ?? []).map(row => row.slug))
    if (!data || data.length < 500) break
  }
  return { propertySlugs, roomSlugs }
}

export async function catalogueRecommendationRooms() {
  const client = catalogueClient()
  const result: Array<{ slug: string; name: string; city: string }> = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from(rooms)
      .select('slug,payload,ha_catalogue_properties!inner(city)')
      .order('id').range(offset, offset + 499)
      .returns<Array<{ slug: string; payload: Pick<AccommodationRoomRecord, 'name'>; ha_catalogue_properties: { city: string } }>>()
    if (error) throw error
    result.push(...(data ?? []).map(row => ({ slug: row.slug, name: row.payload.name, city: row.ha_catalogue_properties.city })))
    if (!data || data.length < 500) return result
  }
}

export async function listedProviderInventory() {
  const client = catalogueClient()
  const counts = new Map<string, { count: number; countries: Set<string> }>()
  for (let start = 0; ; start += 500) {
    const { data, error } = await client.from(properties).select('provider,country')
      .is('payload->>redirectPropertySlug', null).order('id').range(start, start + 499)
    if (error) throw error
    for (const row of data) {
      const entry = counts.get(row.provider) ?? { count: 0, countries: new Set<string>() }
      entry.count++
      if (row.country) entry.countries.add(row.country)
      counts.set(row.provider, entry)
    }
    if (data.length < 500) break
  }
  return Object.fromEntries([...counts].map(([key, entry]) => [key, { count: entry.count, countries: [...entry.countries].sort() }]))
}
