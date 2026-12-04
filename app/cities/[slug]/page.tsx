import { catalogueDatabaseEnabled, cataloguePropertyPage } from '@/app/accommodation/catalogue-server'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { findActiveCountryForPlace } from '@/lib/country-data'
import { cities, getCityBySlug, getUniversitiesByCity } from '@/lib/place-data'
import { accommodationListings } from '@/app/accommodation/listing-data'
import { PRICE_AVAILABILITY_NOTICE } from '@/app/accommodation/presentation'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'
import DestinationGuideLink from '@/components/destination-guide-link'
import Footer from '@/components/footer'
import LandingPropertyCards from '@/components/accommodation/landing-property-cards'
import LondonHousingGuide from '@/components/cities/london-housing-guide'
import ManchesterHousingGuide from '@/components/cities/manchester-housing-guide'
import ResearchedHousingGuide from '@/components/cities/researched-housing-guide'
import { researchedCityGuides } from '@/lib/researched-city-guides'

export const dynamic = 'force-dynamic'

export function generateStaticParams() {
  return cities.map((city) => ({ slug: city.slug }))
}

type CityPageProps = {
  params: Promise<{
    slug: string
  }>
}

function toTitleCase(text: string) {
  return text
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word) return word
      return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { slug } = await params
  const city = getCityBySlug(slug)

  if (!city) {
    return {
      title: 'City not found',
    }
  }

  if (city.slug === 'london') {
    return {
      title: 'Student Accommodation in London | HearthAway',
      description: 'Compare London student neighbourhoods by campus, work out rent and travel costs, and browse student properties and rooms.',
      alternates: { canonical: '/cities/london' },
    }
  }

  if (city.slug === 'manchester') {
    return {
      title: 'Student Accommodation in Manchester | HearthAway',
      description: 'Compare Manchester student neighbourhoods, campus journeys and housing costs, and browse properties and rooms.',
      alternates: { canonical: '/cities/manchester' },
    }
  }

  return {
    title: `${city.name} Student Housing | HearthAway`,
    description: `Explore student housing in ${city.name}, ${city.country}. Compare locations and browse available properties.`,
    alternates: { canonical: `/cities/${city.slug}` },
  }
}

export default async function CityPage({ params }: CityPageProps) {
  const { slug } = await params
  const city = getCityBySlug(slug)

  if (!city) {
    notFound()
  }

  const isLondon = city.slug === 'london'
  const isManchester = city.slug === 'manchester'
  const cityUniversities = getUniversitiesByCity(city.name)
    .filter((university) => university.citySlug === city.slug)
  const listings = catalogueDatabaseEnabled()
    ? (await cataloguePropertyPage({ city: city.name, country: city.country })).listings
    : accommodationListings.filter(property => property.city.toLowerCase() === city.name.toLowerCase() && property.country?.toLowerCase() === city.country.toLowerCase()).slice(0, 12)
  const listingCity = listings[0]?.city
  const bannerAction = listings.length > 0
    ? { label: `See ${city.name} properties`, href: '#city-properties' }
    : listingCity
      ? { label: 'Browse local properties', href: `/accommodation?city=${encodeURIComponent(listingCity)}` }
      : cityUniversities.length > 0
        ? { label: 'See local universities', href: '#local-universities' }
        : { label: 'Get housing advice', href: '/get-matched' }

  return (
    <>
      <Navigation />
      <main>
        <PageBanner title={`Student accommodation in ${city.name}`} action={bannerAction} />

        <DestinationGuideLink country={findActiveCountryForPlace(city.countryCode)} />

        <section className="bg-white py-14 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="space-y-5">
              {isLondon ? <LondonHousingGuide /> : isManchester ? <ManchesterHousingGuide /> : researchedCityGuides[city.slug] ? <ResearchedHousingGuide slug={city.slug} city={city.name} /> : (
                <>
                  <section className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8 lg:p-10">
                    <h2 className="font-heading text-2xl font-bold text-[#1A1A1A]">Finding a student home in {city.name}</h2>
                    <p className="mt-3 leading-relaxed text-[#4C4A45]">Start with your teaching location, then compare the full journey from each property at the times you expect to travel.</p>
                  </section>
                  <section className="rounded-2xl border border-[#E8E6E1] bg-[#F7F6F3] p-6 sm:p-8 lg:p-10">
                    <h2 className="font-heading text-2xl font-bold text-[#1A1A1A]">Compare neighbourhoods in {city.name}</h2>
                    <p className="mt-3 leading-relaxed text-[#4C4A45]">Consider the areas below alongside your own campus location. Check the route, travel time and transport costs for each address before choosing.</p>
                    <ul className="mt-5 flex flex-wrap gap-3">{city.bestAreasForStudents.topNeighbourhoods.map((area) => <li key={area} className="rounded-xl border border-[#E8E6E1] bg-white px-4 py-3 font-medium text-[#00319D]">{toTitleCase(area)}</li>)}</ul>
                  </section>
                  <section className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8 lg:p-10">
                    <h2 className="font-heading text-2xl font-bold text-[#1A1A1A]">Compare the full cost of your room</h2>
                    <p className="mt-3 leading-relaxed text-[#4C4A45]">Look beyond the advertised rent: check the length of the agreement, deposit, payment dates, included bills and travel costs. Confirm the final terms for the room and dates you choose.</p>
                  </section>
                </>
              )}

              <section className="rounded-2xl border border-[#E8E6E1] bg-white p-8 lg:p-10">
                <h2 id="local-universities" className="mb-5 scroll-mt-28 font-heading text-2xl font-bold text-[#1A1A1A]">
                  Universities In And Near {city.name}
                </h2>

                {cityUniversities.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {cityUniversities.map((university) => (
                      <Link
                        key={university.slug}
                        href={`/universities/${university.slug}`}
                        className="rounded-2xl border border-[#E8E6E1] bg-[#F7F6F3] p-5 hover:border-[#FCC20A] transition-colors"
                      >
                        <div className="text-xs font-bold tracking-wider uppercase text-[#00319D] bg-[#00319D]/10 px-2.5 py-1 rounded-full inline-block mb-3">
                          {university.country}
                        </div>
                        <h3 className="font-heading font-bold text-[#1A1A1A] text-sm leading-snug mb-1">
                          {university.name}
                        </h3>
                        <p className="text-[#6B6860] text-xs">
                          {university.students} students
                        </p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-[#6B6860] text-base leading-relaxed">
                    No university entries are linked to {city.name} yet.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-[#E8E6E1] bg-white p-8 lg:p-10">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2 id="city-properties" className="mb-2 scroll-mt-28 font-heading text-2xl font-bold text-[#1A1A1A]">Student properties in {city.name}</h2>
                    {listings.length > 0 ? <p className="text-[#6B6860] text-base leading-relaxed">Explore properties and room types in {city.name}.</p> : null}
                  </div>
                  {listings.length > 0 ? <Link href={`/accommodation?city=${encodeURIComponent(city.name)}`} className="shrink-0 text-sm font-bold text-[#00319D] hover:underline">View all in {city.name}</Link> : null}
                </div>
                {listings.length > 0 ? (
                  <div className="mt-6">
                    <LandingPropertyCards listings={listings} />
                    <p className="mt-3 text-sm text-[#4C4A45]">{PRICE_AVAILABILITY_NOTICE}</p>
                    <Link href={`/accommodation/rooms?city=${encodeURIComponent(city.name)}`} className="mt-5 inline-block text-sm font-bold text-[#00319D] underline underline-offset-4">Browse {city.name} room types</Link>
                  </div>
                ) : <div className="mt-5">
                  <p className="text-[#6B6860]">We don’t have public property listings for {city.name} yet.</p>
                  <Link href={`/get-matched?city=${encodeURIComponent(city.slug)}#matching-form`} className="mt-3 inline-flex font-bold text-[#00319D] underline">Ask an advisor about {city.name}</Link>
                </div>}
              </section>

              <section className="rounded-2xl border border-[#E8E6E1] bg-white p-8 lg:p-10">
                <h2 className="font-heading font-bold text-2xl text-[#1A1A1A] mb-4">
                  How HearthAway Helps
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    'Share your university, move-in date, budget, and room preferences.',
                    'Get guidance on locations and housing types that fit your study plans.',
                    'Move forward with verified options when you are ready to choose.',
                  ].map((item, index) => (
                    <div
                      key={`support-step-${index}`}
                      className="rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] p-5"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#FCC20A] text-[#333333] font-extrabold flex items-center justify-center mb-4">
                        {index + 1}
                      </div>
                      <p className="text-[#6B6860] text-sm leading-relaxed">
                        {item}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

          </div>
        </section>

      </main>
      <Footer />
    </>
  )
}
