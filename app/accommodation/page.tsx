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

const getCities = cache(catalogueCities)
const getPropertyPage = cache((provider: string | undefined, city: string | undefined, query: string | undefined, page: string | undefined, sort: string | undefined) =>
  cataloguePropertyPage({ provider, city, query, page, sort }),
)

async function resolveCatalogue(params: CatalogueSearchParams) {
  const parsed = catalogueParameters(params)
  const cities = await getCities(parsed.provider === 'neon-wood' ? 'neonwood' : parsed.provider)
  const city = cities.find((item) => item.toLowerCase() === parsed.city?.toLowerCase()) ?? (parsed.city || 'all')
  const result = await getPropertyPage(parsed.databaseProvider, city === 'all' ? undefined : city, parsed.query, parsed.page, parsed.sort)
  return { ...parsed, cities, city, result }
}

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
    : ['stacey', 'vita-student', 'iglu', 'study-inn', 'scraye', 'leevin-stay', 'homes-for-students'].find((value) => value === provider)
  return { provider, city, query, page, sort, databaseProvider, legacyProvider }
}

export async function generateMetadata({ searchParams }: AccommodationPageProps): Promise<Metadata> {
  const { result, databaseProvider, city, query, sort } = await resolveCatalogue(await searchParams)
  return {
    title: 'Student Properties | HearthAway',
    description: 'Explore student properties by city, compare their details, and browse student room types.',
    alternates: catalogueIndexAlternates('/accommodation', result.current, { provider: databaseProvider === 'neonwood' ? 'neon-wood' : databaseProvider, city: city === 'all' ? undefined : city, query, sort }),
  }
}

export default async function AccommodationPage({ searchParams }: AccommodationPageProps) {
  const params = await searchParams
  const { provider, city, query, page, sort, legacyProvider } = catalogueParameters(params)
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

  const { cities, city: initialCity, result: databasePage } = await resolveCatalogue(params)
  const initialQuery = query ?? ''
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
  const roomParams = new URLSearchParams()
  if (provider) roomParams.set('provider', provider)
  if (initialCity !== 'all') roomParams.set('city', initialCity)
  const roomQuery = roomParams.toString()
  const publicListings = databasePage.listings

  return (
    <>
      <Navigation />
      <main>
        <PageBanner
          title="Find your student home"
          action={{
            label: 'Browse room types',
            href: `/accommodation/rooms${roomQuery ? `?${roomQuery}` : ''}`,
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

