import { scrayePreviewEnabled } from '@/lib/scraye-preview'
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
      {(scrayePreviewEnabled) && (
        <div className="bg-[#F7F6F3] px-5 py-4 text-center">
          <Link href="/accommodation/scraye-preview" className="font-semibold text-[#00319D] underline">
            Scraye
          </Link>
        </div>
      )}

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
          className="bg-[#F7F6F3] px-6 py-12 lg:px-8 lg:py-16"
        >
          <div className="mx-auto max-w-7xl">
            <form method="get" className="mb-4 flex items-center gap-3">
              {provider && <input type="hidden" name="provider" value={provider} />}
              {initialCity !== 'all' && <input type="hidden" name="city" value={initialCity} />}
              {initialQuery && <input type="hidden" name="query" value={initialQuery} />}
              <label htmlFor="property-sort">Sort properties</label><select id="property-sort" name="sort" defaultValue={sort ?? ''} className="rounded-lg border p-2"><option value="">Default</option><option value="price-asc">Weekly price: low to high</option><option value="price-desc">Weekly price: high to low</option></select><button className="font-semibold text-[#00319D]">Apply</button>
            </form>
            <AccommodationListings
              key={JSON.stringify([provider, initialCity, initialQuery, filters])}
              cities={cities}
              listings={publicListings}
              serverPage={databasePage ? {
                total: databasePage.total,
                previous: databasePage.current > 1 ? pageUrl(databasePage.current - 1) : undefined,
                next: databasePage.current * cataloguePageSize < databasePage.total ? pageUrl(databasePage.current + 1) : undefined,
              } : undefined}
              initialCity={initialCity}
              initialQuery={initialQuery}
              filters={filters}
              advancedFiltersEnabled={false}
              provider={provider}
            />

            <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#00319D] p-6 text-white sm:flex-row sm:items-center sm:p-8">
              <div>
                <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                  Need help choosing?
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  Our team can help you compare options near your university.
                </p>
              </div>

              <Link
                href="/get-matched"
                className="brand-cta inline-flex min-h-11 shrink-0 items-center gap-2 px-5 py-3 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#00319D]"
              >
                Get matched
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
