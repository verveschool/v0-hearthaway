'use client'

import { accommodationPartners, getAccommodationPartner } from '@/app/accommodation/partner-directory'
import { getCardPriceLabel, photoNotice, PRICE_AVAILABILITY_NOTICE } from '@/app/accommodation/presentation'
import { cardCover } from '@/app/accommodation/card-cover'
import CardGallery from './card-gallery'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Building2, MapPin } from 'lucide-react'
import type { AccommodationListingRecord } from '@/app/accommodation/listing-data'
import { filterProperties, weeklyCurrencies, type PropertyFilters } from '@/app/accommodation/property-filters'

type AccommodationListingsProps = {
  cities: string[]
  listings: AccommodationListingRecord[]
  initialCity?: string
  initialQuery?: string
  initialSort?: string
  filters: PropertyFilters
  advancedFiltersEnabled: boolean
  provider?: string
  serverPage?: { total: number; next?: string; previous?: string }
}

export function PropertyCard({ listing, filters, compact = false }: {
  listing: AccommodationListingRecord
  filters: PropertyFilters
  compact?: boolean
}) {
  const previewImage = cardCover(listing.slug, listing.cardCoverUrl)
  const notice = photoNotice(listing.imageDisclaimer)
  const currencySymbol = filters.currency && weeklyCurrencies[filters.currency]
  const comparableOnly = currencySymbol && (filters.maxWeekly !== undefined || filters.sort)
  const candidates = listing.roomTypes
    .filter((room) => room.priceFrom !== null && (!comparableOnly || (
      room.priceLabel?.startsWith(currencySymbol) && room.priceLabel.includes('/week')
    )))
  const sourceUnits = new Set(candidates.map(room =>
    room.sourceRent ? `${room.sourceRent.currency}/${room.sourceRent.period}` : 'legacy'))
  const mixedUnits = sourceUnits.size > 1
  const startingRoom = mixedUnits ? undefined : candidates.sort((first, second) => (first.priceFrom ?? 0) - (second.priceFrom ?? 0))[0]
  const startingLabel = listing.provider === 'vita-student' && !filters.roomType
    ? listing.propertyPriceLabel
    : startingRoom?.priceLabel || (filters.roomType ? '' : listing.propertyPriceLabel)
  const buildingNames = [...new Set(listing.buildings.flatMap((building) => building.name ? [building.name] : []))]

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F1F0EC]">
        {previewImage ? (
          <CardGallery cover={previewImage} name={listing.name}
            gallery={[...listing.gallery, ...listing.roomTypes.flatMap(room => room.images)]}
            notice={notice}
            labels={Object.assign({}, ...listing.roomTypes.map(room => Object.fromEntries(room.images.map(src => [src, room.imageLabels?.[src] ?? room.name]))), listing.galleryLabels)}
            notices={Object.assign({}, ...listing.roomTypes.map(room => Object.fromEntries(room.images.map(src => [src, photoNotice(room.imageDisclaimer) ?? notice]))))}
            photoListings={Object.assign({}, ...listing.roomTypes.map(room => Object.fromEntries(room.images.map(src => [src, {
              kind: (room.inventoryKind === 'whole-home' ? 'home' : 'room') as 'home' | 'room',
              propertyName: listing.name, roomName: room.name, location: listing.city,
              priceLabel: getCardPriceLabel(room.priceLabel) || undefined,
              href: room.catalogueSlug ? `/accommodation/rooms/${room.catalogueSlug}` : `/accommodation/property/${listing.slug}`,
              linkLabel: room.catalogueSlug ? (room.inventoryKind === 'whole-home' ? 'View home details' : 'View room details') : 'View property',
            }]))))}
            listing={{ kind: 'property', propertyName: listing.name, location: [listing.city, listing.country].filter(Boolean).join(', '),
              priceLabel: mixedUnits ? undefined : startingLabel ? `From ${getCardPriceLabel(startingLabel)}` : undefined,
              href: `/accommodation/property/${listing.slug}`, linkLabel: 'View property' }}
            sizes="(min-width: 1280px) 410px, (min-width: 640px) 50vw, 100vw"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-[#6B6860]">
            <Building2 aria-hidden="true" className="size-10" />
            <span className="text-sm font-semibold">Property photos coming soon</span>
          </div>
        )}
        <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#00319D] shadow-sm">
          {listing.city}
        </span>
        {listing.imageDisclaimer ? <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#6B4B00] shadow-sm">Illustrative photos</span> : null}
      </div>
    <Link
      href={`/accommodation/property/${listing.slug}`}
      aria-label={`View ${listing.name} student property in ${listing.city}`}
      className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00319D] focus-visible:ring-offset-2"
    >
      {notice ? <p className="bg-[#FFF9E8] px-4 py-2 text-xs leading-relaxed text-[#6B4B00]">{notice}</p> : null}

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div>
          <h2 className="font-heading text-xl font-extrabold leading-snug text-[#1A1A1A] group-hover:text-[#00319D] sm:text-2xl">
            {listing.name}
          </h2>
            <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-[#6B6860]">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#00319D]" />
              <span>{listing.address || [listing.city, listing.country].filter(Boolean).join(', ')}</span>
            </p>
          {buildingNames.length ? <p className="mt-2 text-sm font-medium leading-relaxed text-[#6B6860]">{buildingNames.join(' · ')}</p> : null}
          {listing.description ? <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#4C4A45]">{listing.description}</p> : null}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#E8E6E1] pt-4">
          <div className="text-sm font-semibold text-[#1A1A1A]">
            <p className="text-[#00319D]">{mixedUnits ? 'See room prices' : startingLabel ? `From ${getCardPriceLabel(startingLabel)}` : 'Ask for a quote'}</p>
          </div>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#00319D]">
            {!compact && 'View property'} <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
    </article>
  )
}

export default function AccommodationListings({
  cities,
  listings,
  initialCity = 'all',
  initialQuery = '',
  initialSort,
  serverPage,
  filters,
  advancedFiltersEnabled,
  provider,
}: AccommodationListingsProps) {
  const [pageSize, setPageSize] = useState(12)
  const sentinel = useRef<HTMLDivElement>(null)
  const [selectedCity, setSelectedCity] = useState(initialCity)
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase()
  const selectedPartner = provider && getAccommodationPartner(provider)
  const visibleListings = serverPage ? listings : filterProperties(listings.filter((listing) => {
    const matchesCity = selectedCity === 'all' || listing.city.toLocaleLowerCase() === selectedCity.toLocaleLowerCase()
    if (!matchesCity || !normalizedQuery) return matchesCity

    const searchableDetails = [
      listing.name,
      listing.city,
      listing.country,
      listing.address ?? '',
      listing.description ?? '',
      ...listing.universities,
      ...listing.buildings.map((building) => building.name ?? ''),
      ...listing.roomTypes.map((room) => room.name),
    ].join(' ').toLocaleLowerCase()

    return searchableDetails.includes(normalizedQuery)
  }), filters)

  const hasMore = !serverPage && pageSize < visibleListings.length
  useEffect(() => {
    const element = sentinel.current
    if (!element || !hasMore) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setPageSize((size) => size + 12)
    }, { rootMargin: '300px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasMore])

  const clearUrl = '/accommodation'

  return (
    <div>
      {selectedPartner && (
        <Link href={`/providers/${selectedPartner.slug}`} className="mb-4 inline-block font-semibold text-[#00319D] underline underline-offset-4">
          About {selectedPartner.name} and their properties
        </Link>
      )}
      <form method="get" className="grid gap-3 rounded-2xl border border-[#E8E6E1] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 sm:items-end sm:p-5">
        <label className="flex flex-col gap-2 text-sm font-semibold text-[#333333]">
          Provider
          <select name="provider" defaultValue={provider ?? ''} className="min-h-11 rounded-xl border border-[#D8D5CE] bg-white px-3 text-base font-normal focus-visible:ring-2 focus-visible:ring-[#00319D]">
            <option value="">All providers</option>
            {accommodationPartners.map(option =>
              <option key={option.slug} value={option.slug}>{option.name}</option>
            )}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-[#333333]">
          <span>Search properties</span>
          <input
            type="search"
            name="query"
            value={searchQuery}
            onChange={(event) => { setSearchQuery(event.currentTarget.value); setPageSize(12) }}
            placeholder="Property, city or university"
            className="min-h-11 rounded-xl border border-[#D8D5CE] px-3 text-base font-normal outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-[#333333]">
          <span>City</span>
          <select
            aria-label="Filter properties by city"
            name="city"
            value={selectedCity}
            onChange={(event) => { setSelectedCity(event.currentTarget.value); setPageSize(12) }}
            className="min-h-11 rounded-xl border border-[#D8D5CE] bg-white px-3 text-base font-normal outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]"
          >
            <option value="all">All cities</option>
            {selectedCity !== 'all' && !cities.includes(selectedCity) ? <option value={selectedCity}>{selectedCity}</option> : null}
            {cities.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-[#333333]">
          Sort by
          <select name="sort" defaultValue={initialSort ?? filters.sort ?? ''} aria-describedby={advancedFiltersEnabled ? 'price-filter-note' : undefined} className="min-h-11 rounded-xl border border-[#D8D5CE] bg-white px-3 text-base font-normal outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]">
            <option value="">Default</option>
            <option value="price-asc">Weekly price: low to high</option>
            <option value="price-desc">Weekly price: high to low</option>
          </select>
        </label>
        {advancedFiltersEnabled ? <>
        <div className="grid gap-4 sm:col-span-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="flex flex-col gap-2 text-sm font-bold">
            Room type
            <input name="roomType" defaultValue={filters.roomType} maxLength={80} placeholder="e.g. Studio" className="min-h-12 rounded-xl border border-[#D8D5CE] bg-white px-4 font-normal" />
          </label>
          <label className="flex flex-col gap-2 text-sm font-bold">
            Price currency
            <select name="currency" defaultValue={filters.currency ?? ''} className="min-h-12 rounded-xl border border-[#D8D5CE] bg-white px-4">
              <option value="">Choose currency</option>
              <option value="GBP">GBP (£)</option>
              <option value="EUR">EUR (€)</option>
              <option value="AUD">AUD (A$)</option>
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm font-bold">
            Maximum weekly rent
            <input name="maxWeekly" type="number" min={1} max={9999999} step={1} defaultValue={filters.maxWeekly} aria-describedby="price-filter-note" className="min-h-12 rounded-xl border border-[#D8D5CE] bg-white px-4" />
          </label>
        </div>
        <p id="price-filter-note" className="text-sm text-[#6B6860] sm:col-span-3">
          Choose a currency to filter or sort by weekly rent. Ask an advisor to check move-in dates and tenancy lengths.
        </p>
        </> : null}
        <div className="flex gap-2">
          <button type="submit" className="min-h-11 flex-1 rounded-xl bg-[#00319D] px-5 py-2 text-sm font-bold text-white hover:bg-[#00277D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]">Search</button>
          <Link href={clearUrl} className="inline-flex min-h-11 items-center rounded-xl border border-[#D8D5CE] px-4 py-2 text-sm font-semibold text-[#00319D] hover:bg-[#F7F6F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]">Clear</Link>
        </div>
      </form>

      <p className="mt-6 text-sm text-[#6B6860]" aria-live="polite">
        {serverPage?.total ?? visibleListings.length} {(serverPage?.total ?? visibleListings.length) === 1 ? 'property' : 'properties'}
      </p>

      <p className="mt-2 text-xs text-[#6B6860]">{PRICE_AVAILABILITY_NOTICE}</p>

      {visibleListings.length > 0 ? (
        <div>
          <div className="mt-5 grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibleListings.slice(0, pageSize).map((listing) => <PropertyCard key={listing.key} listing={listing} filters={filters} />)}
          </div>
          {hasMore ? <div ref={sentinel} className="mt-6 text-center"><button type="button" onClick={() => setPageSize((size) => size + 12)} className="secondary-cta">Load more properties</button></div> : null}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-[#E8E6E1] bg-white p-8 text-center">
          <p className="text-sm text-[#6B6860]">
            {initialCity !== 'all' ? `No properties match these filters in ${initialCity}.` : 'No properties match these filters.'}
          </p>
          <Link
            href="/get-matched"
            className="mt-4 rounded-lg px-3 py-2 text-sm font-bold text-[#00319D] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]"
          >
            Ask an advisor for help
          </Link>
        </div>
      )}
      {serverPage && (serverPage.previous || serverPage.next) ? <nav aria-label="Property pages" className="mt-6 flex justify-center gap-4">
        {serverPage.previous ? <Link className="secondary-cta px-4 py-2" href={serverPage.previous}>Previous</Link> : null}
        {serverPage.next ? <Link className="secondary-cta px-4 py-2" href={serverPage.next}>Next</Link> : null}
      </nav> : null}
    </div>
  )
}


