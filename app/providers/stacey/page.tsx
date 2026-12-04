import type { Metadata } from 'next'
import Link from 'next/link'
import { catalogueProviderProperties } from '@/app/accommodation/catalogue-server'
import type { AccommodationListingRecord } from '@/app/accommodation/listing-data'
import { PRICE_AVAILABILITY_NOTICE } from '@/app/accommodation/presentation'
import LandingPropertyCards from '@/components/accommodation/landing-property-cards'
import Footer from '@/components/footer'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'STACEY Coliving in Germany | HearthAway',
  description: 'Browse STACEY properties and furnished room types listed on HearthAway. Compare locations, rental terms and what to check before booking.',
  alternates: { canonical: '/providers/stacey' },
}

export default async function StaceyPage() {
  const listings = await catalogueProviderProperties('stacey')
  const byCity = new Map<string, AccommodationListingRecord[]>()
  for (const listing of listings) {
    const cityListings = byCity.get(listing.city) ?? []
    cityListings.push(listing)
    byCity.set(listing.city, cityListings)
  }
  const cityGroups = [...byCity.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))

  return (
    <>
      <Navigation />
      <main className="bg-[#F7F6F3]">
        <PageBanner
          title="STACEY coliving in Germany"
          action={{ label: 'See STACEY properties', href: '#stacey-properties' }}
        />

        <div className="mx-auto max-w-5xl space-y-10 px-6 py-10 sm:py-14">
          <div>
            <p className="max-w-3xl text-lg leading-relaxed text-[#4C4A45]">
              STACEY offers furnished private rooms and suites in shared homes. Its coliving locations include Hamburg, Berlin and Vallendar. Browse the properties listed on HearthAway below and check the terms for your room and stay with the provider.
            </p>
            <p className="mt-3 max-w-3xl leading-relaxed text-[#4C4A45]">
              In Berlin, start by comparing Mitte and Moabit against your campus commute. In Hamburg, check whether a short-stay location or a longer rental suits your term dates. In Vallendar, compare the address with your teaching buildings at WHU.
            </p>
            <a href="https://stacey.de/coliving" className="mt-3 inline-block text-sm font-semibold text-[#00319D] underline underline-offset-4">STACEY’s coliving guide</a>
          </div>

          <section aria-labelledby="stacey-properties">
            <h2 id="stacey-properties" className="scroll-mt-28 font-heading text-2xl font-bold text-[#1A1A1A]">STACEY properties on HearthAway</h2>
            {cityGroups.length ? (
              <div className="mt-5 space-y-7">
                {cityGroups.map(([city, cityListings]) => (
                  <div key={city}>
                    <h3 className="mb-3 font-heading text-xl font-bold text-[#1A1A1A]">{city}</h3>
                    <LandingPropertyCards listings={cityListings} heading="h4" />
                  </div>
                ))}
                <p className="text-sm text-[#4C4A45]">{PRICE_AVAILABILITY_NOTICE}</p>
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-[#E8E6E1] bg-white p-5 text-[#4C4A45]">There are currently no STACEY properties listed on HearthAway.</p>
            )}
          </section>

          <section aria-labelledby="stacey-terms" className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8">
            <h2 id="stacey-terms" className="font-heading text-2xl font-bold text-[#1A1A1A]">What to check before booking</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-[#4C4A45]">
              <li>Check whether the room has a private or shared bathroom and which kitchen and common areas you can use.</li>
              <li>Confirm the minimum stay, move-in date, deposit, bills and cleaning included in your quote. The terms can differ between short and long stays.</li>
              <li>Ask whether you can register your address (Anmeldung) for the specific room and agreement if you need to register in Germany.</li>
            </ul>
            <Link href="/get-matched#matching-form" className="mt-4 inline-block font-semibold text-[#00319D] underline underline-offset-4">Ask HearthAway about your stay</Link>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
