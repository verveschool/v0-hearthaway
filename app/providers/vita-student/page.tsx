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
  title: 'Vita Student Accommodation | HearthAway',
  description: 'Compare Vita Student properties and room types on HearthAway, with guidance on locations, costs and what to check before booking.',
  alternates: { canonical: '/providers/vita-student' },
}

export default async function VitaStudentPage() {
  const listings = await catalogueProviderProperties('vita-student')
  const byCity = new Map<string, AccommodationListingRecord[]>()
  for (const listing of listings) {
    const group = byCity.get(listing.city) ?? []
    group.push(listing)
    byCity.set(listing.city, group)
  }
  const cities = [...byCity.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))

  return (
    <>
      <Navigation />
      <main className="bg-[#F7F6F3]">
        <PageBanner title="Vita Student accommodation" action={{ label: 'See Vita Student properties', href: '#vita-properties' }} />
        <div className="mx-auto max-w-5xl space-y-10 px-6 py-10 sm:py-14">
          <div className="max-w-3xl space-y-3 text-lg leading-relaxed text-[#4C4A45]">
            <p>Explore Vita Student properties listed on HearthAway and compare rooms by city, campus journey and the facilities that matter to you.</p>
            <p>Look at the room details and the complete tenancy cost together. Facilities, room layouts, contract lengths and availability can differ by property and academic year.</p>
          </div>
          <section aria-labelledby="vita-properties">
            <h2 id="vita-properties" className="scroll-mt-28 font-heading text-2xl font-bold text-[#1A1A1A]">Vita Student properties on HearthAway</h2>
            {cities.length ? <div className="mt-5 space-y-7">
              {cities.map(([city, properties]) => <div key={city}>
                <h3 className="mb-3 font-heading text-xl font-bold text-[#1A1A1A]">{city}</h3>
                <LandingPropertyCards listings={properties} heading="h4" />
              </div>)}
              <p className="text-sm text-[#4C4A45]">{PRICE_AVAILABILITY_NOTICE}</p>
            </div> : <p className="mt-4 rounded-xl border border-[#E8E6E1] bg-white p-5 text-[#4C4A45]">There are currently no Vita Student properties listed on HearthAway.</p>}
          </section>
          <section aria-labelledby="vita-terms" className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8">
            <h2 id="vita-terms" className="font-heading text-2xl font-bold text-[#1A1A1A]">What to check before booking</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-[#4C4A45]">
              <li>Compare the room layout, kitchen and bathroom arrangements, and accessibility features for your preferred room.</li>
              <li>Confirm the academic year, tenancy length, total price, payment dates, deposit and cancellation terms.</li>
              <li>Check which bills, cleaning, meals and facilities are included at the property you choose.</li>
            </ul>
            <Link href="/get-matched#matching-form" className="mt-4 inline-block font-semibold text-[#00319D] underline underline-offset-4">Ask HearthAway about a Vita Student room</Link>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
