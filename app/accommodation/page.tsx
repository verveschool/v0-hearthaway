import { catalogueCities, cataloguePageSize, cataloguePropertyPage, catalogueSearchParam, type CatalogueSearchParams } from './catalogue-server'

import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { permanentRedirect } from 'next/navigation'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'
import Footer from '@/components/footer'
import AccommodationListings from '@/components/accommodation/accommodation-listings'
import type { PropertyFilters } from './property-filters'

export const metadata: Metadata = {
  title: 'Student Properties | HearthAway',
  description:
    'Explore student properties by city, compare their details, and browse student room types.',
}

type AccommodationPageProps = {
  searchParams: Promise<CatalogueSearchParams>
}

export default async function AccommodationPage({
  searchParams,
}: AccommodationPageProps) {
  const params = await searchParams
  const provider = catalogueSearchParam(params.provider)
  const city = catalogueSearchParam(params.city)
  const query = catalogueSearchParam(params.query)?.trim().slice(0, 100)
  const page = catalogueSearchParam(params.page)
  const sort = catalogueSearchParam(params.sort)
  const filters: PropertyFilters = {}

  if (provider === 'neonhomes' || provider === 'neon-homes' || provider === 'neonwood' || provider === 'tannhaus') {
    const params = new URLSearchParams({ provider: 'neon-wood' })
    if (city) params.set('city', city)
    if (query) params.set('query', query)
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value))
    permanentRedirect(`/accommodation?${params.toString()}`)
  }

  const cities = await catalogueCities(provider === 'neon-wood' ? 'neonwood' : provider)
  const requestedCity = city?.trim().slice(0, 120)
  const initialCity = cities.find((item) => item.toLowerCase() === requestedCity?.toLowerCase()) ?? (requestedCity || 'all')
  const initialQuery = query ?? ''
  const databasePage = await cataloguePropertyPage({
    provider: provider === 'neon-wood' ? 'neonwood' : ['stacey','vita-student','iglu','study-inn','scraye'].find(value => value === provider),
    city: initialCity === 'all' ? undefined : initialCity, query: initialQuery, page, sort,
  })
  const pageUrl = (target: number) => {
    const pagination = new URLSearchParams({ page: String(target) })
    if (provider) pagination.set('provider', provider)
    if (initialCity !== 'all') pagination.set('city', initialCity)
    if (initialQuery) pagination.set('query', initialQuery)
    if (sort) pagination.set('sort', sort)
    for (const [key, value] of Object.entries(filters)) if (value) pagination.set(key, String(value))
    return `/accommodation?${pagination}`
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

