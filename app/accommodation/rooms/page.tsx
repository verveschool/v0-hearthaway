import { getAccommodationPartner, getCataloguePartner } from '../partner-directory'
import { cardCover } from '../card-cover'
import { catalogueCities, cataloguePageSize, catalogueRoomPage, catalogueSearchParam, type CatalogueSearchParams } from '../catalogue-server'

import CardGallery from '@/components/accommodation/card-gallery'
import type { Metadata } from 'next'
import { cache } from 'react'
import { catalogueIndexAlternates } from '../canonical'
import Link from 'next/link'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'
import Footer from '@/components/footer'
import {
  getAccommodationProviderName,
} from '@/app/accommodation/listing-data'
import { getCardPriceLabel, getRoomPriceDisplay, photoNotice, PRICE_AVAILABILITY_NOTICE } from '@/app/accommodation/presentation'

const getCities = cache(catalogueCities)
const getRoomPage = cache((provider: string | undefined, city: string, query: string, page: string | undefined, sort: string | undefined) =>
  catalogueRoomPage({ provider, city, query, page, sort }),
)

async function resolveCatalogue(params: CatalogueSearchParams) {
  const parsed = catalogueParameters(params)
  const cities = await getCities(parsed.provider)
  const city = cities.find((item) => item.toLowerCase() === parsed.city.toLowerCase()) ?? parsed.city
  const result = await getRoomPage(parsed.provider, city, parsed.query.toLocaleLowerCase(), parsed.page, parsed.sort)
  return { ...parsed, city, cities, result }
}

type RoomsPageProps = {
  searchParams: Promise<CatalogueSearchParams>
}

function catalogueParameters(params: CatalogueSearchParams) {
  const requestedProvider = catalogueSearchParam(params.provider)
  const partner = requestedProvider && (getAccommodationPartner(requestedProvider) ?? getCataloguePartner(requestedProvider))
  const provider = partner ? partner.catalogueKey ?? partner.slug : undefined
  const scraye = provider === 'scraye'
  const city = catalogueSearchParam(params.city)?.trim().slice(0, 120) ?? ''
  const query = catalogueSearchParam(params.query)?.trim().slice(0, 100) ?? ''
  const page = catalogueSearchParam(params.page)
  const sort = catalogueSearchParam(params.sort)
  return { scraye, provider, city, query, page, sort }
}

export async function generateMetadata({ searchParams }: RoomsPageProps): Promise<Metadata> {
  const { result, provider, city, query, sort } = await resolveCatalogue(await searchParams)
  return {
    title: 'Student Room Types | HearthAway',
    description: 'Browse student room types and see which property each room belongs to.',
    alternates: catalogueIndexAlternates('/accommodation/rooms', result.current, { provider, city, query: query.toLocaleLowerCase(), sort }),
  }
}

export default async function RoomsPage({ searchParams }: RoomsPageProps) {
  const { scraye, provider, city: selectedCity, query, page, sort, cities: accommodationCities, result } = await resolveCatalogue(await searchParams)
  const rooms = result.listings

  const pageCount = Math.max(1, Math.ceil((result?.total ?? rooms.length) / cataloguePageSize))
  const requestedPage = Number(page)
  const currentPage = result?.current ?? (Number.isSafeInteger(requestedPage) ? Math.min(pageCount, Math.max(1, requestedPage)) : 1)
  const pageUrl = (target: number) => {
    const params = new URLSearchParams()
    if (provider) params.set('provider', provider)
    if (selectedCity) params.set('city', selectedCity)
    if (query) params.set('query', query)
    if (sort) params.set('sort', sort)
    if (target > 1) params.set('page', String(target))
    const suffix = params.toString()
    return `/accommodation/rooms${suffix ? `?${suffix}` : ''}`
  }

  return (
    <>
      <Navigation />

      <main className="min-h-screen bg-[#F7F6F3] pb-16">
        <PageBanner
          title={scraye ? 'Scraye rooms' : 'Find your kind of room'}
          action={{
            label: 'Browse properties',
            href: scraye ? '/accommodation/scraye-preview' : `/accommodation${new URLSearchParams({ ...(provider ? { provider } : {}), ...(selectedCity ? { city: selectedCity } : {}) }).toString() ? `?${new URLSearchParams({ ...(provider ? { provider } : {}), ...(selectedCity ? { city: selectedCity } : {}) })}` : ''}`,
          }}
        />

        {/* Room inventory and search */}
        <section
          aria-label="Room inventory"
          className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12"
        >
          <form
            method="get"
            className="grid gap-3 rounded-2xl border border-[#E8E6E1] bg-white p-4 sm:grid-cols-[minmax(0,1fr)_220px_auto] sm:items-end sm:p-5"
          >
            {provider && <input type="hidden" name="provider" value={provider} />}
            <label className="flex flex-col gap-2 text-sm font-semibold text-[#333333]">
              <span>Search rooms</span>
              <input
                name="query"
                defaultValue={query}
                placeholder="Room, property, city or provider"
                className="min-h-11 rounded-xl border border-[#D8D5CE] px-3 text-base font-normal outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-[#333333]">
              <span>City</span>
              <select
                name="city"
                defaultValue={selectedCity}
                className="min-h-11 rounded-xl border border-[#D8D5CE] bg-white px-3 text-base font-normal outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]"
              >
                <option value="">All cities</option>
                {selectedCity && !accommodationCities.includes(selectedCity) ? <option value={selectedCity}>{selectedCity}</option> : null}
                {accommodationCities.map((availableCity) => (
                  <option key={availableCity} value={availableCity}>
                    {availableCity}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2 text-sm font-semibold text-[#333333]">Sort by
              <select name="sort" defaultValue={sort ?? ''} className="min-h-11 rounded-xl border border-[#D8D5CE] bg-white px-3"><option value="">Default</option><option value="price-asc">Weekly price: low to high</option><option value="price-desc">Weekly price: high to low</option></select>
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="min-h-11 flex-1 rounded-xl bg-[#00319D] px-5 py-2 text-sm font-bold text-white hover:bg-[#00277D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]"
              >
                Search
              </button>

              <Link
                href={scraye ? '/accommodation/rooms?provider=scraye' : '/accommodation/rooms'}
                className="inline-flex min-h-11 items-center rounded-xl border border-[#D8D5CE] px-4 py-2 text-sm font-semibold text-[#00319D] hover:bg-[#F7F6F3]"
              >
                Clear
              </Link>
            </div>
          </form>

          <p className="mt-6 text-sm text-[#6B6860]">
            {result?.total ?? rooms.length} room {(result?.total ?? rooms.length) === 1 ? 'type' : 'types'}
          </p>

          <p className="mt-2 text-xs text-[#6B6860]">{PRICE_AVAILABILITY_NOTICE}</p>

          {rooms.length ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {(result ? rooms : rooms.slice((currentPage - 1) * cataloguePageSize, currentPage * cataloguePageSize)).map(({ slug, property, room }) => {
                const notice = photoNotice(room.imageDisclaimer)
                return (
                  <article
                    key={slug}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white transition-shadow hover:shadow-md"
                  >
                      {cardCover(slug, room.cardCoverUrl) ? (
                        <div className="aspect-[4/3] overflow-hidden">
                          <CardGallery cover={cardCover(slug, room.cardCoverUrl)!} gallery={room.images}
                            notice={notice} name={`${room.name} at ${property.name}`} labels={room.imageLabels}
                            listing={{ kind: room.inventoryKind === 'whole-home' ? 'home' : 'room',
                              propertyName: property.name, roomName: room.name,
                              location: property.city,
                              priceLabel: getRoomPriceDisplay(room) || undefined,
                              href: `/accommodation/rooms/${slug}`,
                              linkLabel: room.inventoryKind === 'whole-home' ? 'View home details' : 'View room details' }}
                            sizes="(min-width: 1280px) 392px, (min-width: 640px) 50vw, 100vw" />
                        </div>
                      ) : (
                        <div
                          aria-hidden="true"
                          className="aspect-[4/3] bg-[#F1F0EC]"
                        />
                      )}
                    <Link
                      href={`/accommodation/rooms/${slug}`}
                      className="group block flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00319D]"
                    >
                      {notice ? <p className="bg-[#FFF9E8] px-4 py-2 text-xs leading-relaxed text-[#6B4B00]">{notice}</p> : null}

                      <div className="p-5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="rounded-full bg-[#F7F6F3] px-3 py-1 text-[11px] font-bold tracking-wide text-[#00319D]">
                            {getAccommodationProviderName(property.provider)}
                          </span>

                          <span className="text-xs text-[#6B6860]">
                            {property.city}
                          </span>
                        </div>

                        <h2 className="mt-4 font-heading text-xl font-extrabold text-[#1A1A1A] group-hover:text-[#00319D]">
                          {room.name}
                        </h2>

                        <p className="mt-1 text-sm text-[#6B6860]">
                          {property.name}
                        </p>

                        <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#E8E6E1] pt-4">
                          <div>
                            <p className="text-[11px] font-bold tracking-wide text-[#6B6860]">
                              Price
                            </p>
                            <p className="mt-1 text-sm font-bold text-[#00319D]">
                              {getCardPriceLabel(getRoomPriceDisplay(room)) || "Ask for a quote"}
                            </p>
                          </div>

                        </div>
                      </div>
                    </Link>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-[#E8E6E1] bg-white p-8 text-center">
              <h2 className="font-heading text-xl font-extrabold text-[#1A1A1A]">
                No rooms match those filters
              </h2>
              <p className="mt-2 text-sm text-[#6B6860]">
                Try another city or search term.
              </p>
            </div>
          )}
          {pageCount > 1 ? <nav aria-label="Room pages" className="mt-7 flex items-center justify-center gap-4">
            {currentPage > 1 ? <Link href={pageUrl(currentPage - 1)} className="secondary-cta px-4 py-2">Previous</Link> : null}
            <span className="text-sm text-[#6B6860]">Page {currentPage} of {pageCount}</span>
            {currentPage < pageCount ? <Link href={pageUrl(currentPage + 1)} className="secondary-cta px-4 py-2">Next</Link> : null}
          </nav> : null}
        </section>
      </main>

      <Footer />
    </>
  )
}

