import { catalogueCities, cataloguePageSize, cataloguePropertyPage, catalogueSearchParam, type CatalogueSearchParams } from './catalogue-server'

import type { Metadata } from 'next'
import { cache } from 'react'
import { catalogueIndexAlternates } from './canonical'
import { permanentRedirect } from 'next/navigation'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'
import Footer from '@/components/footer'
import AccommodationListings from '@/components/accommodation/accommodation-listings'
import type { PropertyFilters } from './property-filters'

const unfilteredPropertyPage = cache((page: string | undefined) => cataloguePropertyPage({ page }))

type AccommodationPageProps = {
  searchParams: Promise<CatalogueSearchParams>
}

function catalogueParameters(params: CatalogueSearchParams) {
  const provider = catalogueSearchParam(params.provider)
  const city = catalogueSearchParam(params.city)?.trim().slice(0, 120)
  const query = catalogueSearchParam(params.query)?.trim().slice(0, 100)
  const page = catalogueSearchParam(params.page)
  const sort = catalogueSearchParam(params.sort)
  const legacyProvider = provider === 'neonhomes' || provider === 'neon-homes' || provider === 'neonwood' || provider === 'tannhaus'
  const databaseProvider = provider === 'neon-wood'
    ? 'neonwood'
    : ['stacey', 'vita-student', 'iglu', 'study-inn', 'scraye'].find((value) => value === provider)
  const filtered = Boolean(legacyProvider || databaseProvider || (city && city !== 'all') || query || sort === 'price-asc' || sort === 'price-desc')
  return { provider, city, query, page, sort, databaseProvider, filtered, legacyProvider }
}

export async function generateMetadata({ searchParams }: AccommodationPageProps): Promise<Metadata> {
  const { page, filtered } = catalogueParameters(await searchParams)
  return {
    title: 'Student Properties | HearthAway',
    description: 'Explore student properties by city, compare their details, and browse student room types.',
    alternates: await catalogueIndexAlternates('/accommodation', page, filtered, unfilteredPropertyPage),
  }
}

export default async function AccommodationPage({ searchParams }: AccommodationPageProps) {
  const { provider, city, query, page, sort, databaseProvider, filtered, legacyProvider } = catalogueParameters(await searchParams)
  const filters: PropertyFilters = {}

  if (legacyProvider) {
    const params = new URLSearchParams({ provider: 'neon-wood' })
    if (city) params.set('city', city)
    if (query) params.set('query', query)
    if (page) params.set('page', page)
    if (sort) params.set('sort', sort)
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value))
    permanentRedirect(`/accommodation?${params.toString()}`)
  }

  const cities = await catalogueCities(provider === 'neon-wood' ? 'neonwood' : provider)
  const initialCity = cities.find((item) => item.toLowerCase() === city?.toLowerCase()) ?? (city || 'all')
  const initialQuery = query ?? ''
  const databasePage = filtered
    ? await cataloguePropertyPage({ provider: databaseProvider, city: initialCity === 'all' ? undefined : initialCity, query: initialQuery, page, sort })
    : await unfilteredPropertyPage(page)
  const pageUrl = (target: number) => {
    const pagination = new URLSearchParams()
    if (target > 1) pagination.set('page', String(target))
    if (provider) pagination.set('provider', provider)
    if (initialCity !== 'all') pagination.set('city', initialCity)
    if (initialQuery) pagination.set('query', initialQuery)
    if (sort) pagination.set('sort', sort)
    for (const [key, value] of Object.entries(filters)) if (value) pagination.set(key, String(value))
    const suffix = pagination.toString()
    return suffix ? `/accommodation?${suffix}` : '/accommodation'
  }
  const publicListings = databasePage.listings

  return (
    <>
      <Navigation />
      <main>
        <PageBanner
          title="Find your student home"
          action={{
            label: 'Browse room types',
            href: initialCity === 'all' ? '/accommodation/rooms' : `/accommodation/rooms?city=${encodeURIComponent(initialCity)}`,
          }}
        />

        <section
          aria-label="Property listings"
          className="bg-[#F7F6F3] px-5 py-8 sm:px-8 sm:py-12"
        >
          <div className="mx-auto max-w-7xl">
            <AccommodationListings
              key={JSON.stringify([provider, initialCity, initialQuery, sort, filters])}
              cities={cities}
              listings={publicListings}
              serverPage={databasePage ? {
                total: databasePage.total,
                previous: databasePage.current > 1 ? pageUrl(databasePage.current - 1) : undefined,
                next: databasePage.current * cataloguePageSize < databasePage.total ? pageUrl(databasePage.current + 1) : undefined,
              } : undefined}
              initialCity={initialCity}
              initialQuery={initialQuery}
              initialSort={sort}
              filters={filters}
              advancedFiltersEnabled={false}
              provider={provider}
            />
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}

