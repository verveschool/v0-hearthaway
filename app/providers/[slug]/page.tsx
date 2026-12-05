import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cataloguePropertyPage } from '@/app/accommodation/catalogue-server'
import { PRICE_AVAILABILITY_NOTICE } from '@/app/accommodation/presentation'
import LandingPropertyCards from '@/components/accommodation/landing-property-cards'
import Footer from '@/components/footer'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'
import { getProviderPage, providerPages } from '@/lib/provider-pages'

const LEEVIN_SOCIAL_IMAGE = 'https://media-cdn.holidaycheck.com/image/fetch/w_640%2Ch_480%2Cc_fit%2Cq_auto%2Cf_auto/https%3A%2F%2Fi.travelapi.com%2Flodging%2F101000000%2F100620000%2F100615100%2F100615042%2F176adf9a.jpg'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }> }
export function generateStaticParams() { return providerPages.map(({ slug }) => ({ slug })) }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const provider = getProviderPage((await params).slug)
  if (!provider) return { title: 'Provider not found' }

  const title = `${provider.name} accommodation | HearthAway`
  const description = `Explore ${provider.name} properties and room types listed on HearthAway and compare costs, locations and tenancy terms.`

  return {
    title,
    description,
    alternates: { canonical: `/providers/${provider.slug}` },
    ...(provider.slug === 'leevin-stay'
      ? {
          openGraph: {
            title: 'Leevin Stay accommodation',
            description: 'Explore Leevin Stay properties on HearthAway.',
            url: 'https://www.hearthaway.com/providers/leevin-stay',
            siteName: 'HearthAway',
            type: 'website',
            images: [{
              url: LEEVIN_SOCIAL_IMAGE,
              width: 640,
              height: 480,
              alt: 'Leevin Stay rooftop terrace with the original Leevin Terrace mural',
            }],
          },
          twitter: {
            card: 'summary_large_image',
            title: 'Leevin Stay accommodation',
            description: 'Explore Leevin Stay properties on HearthAway.',
            images: [LEEVIN_SOCIAL_IMAGE],
          },
        }
      : {}),
  }
}
export default async function ProviderPage({ params }: Props) {
  const provider = getProviderPage((await params).slug)
  if (!provider) notFound()
  const result = await cataloguePropertyPage({ provider: provider.catalogue })
  const filter = 'filter' in provider ? provider.filter : provider.catalogue
  const catalogueUrl = `/accommodation?provider=${encodeURIComponent(filter)}`
  return <>
    <Navigation />
    <main className="bg-[#F7F6F3]">
      <PageBanner title={`${provider.name} accommodation`} action={{ label: 'See properties', href: '#provider-properties' }} />
      <div className="mx-auto max-w-5xl space-y-10 px-6 py-10 sm:py-14">
        <div className="max-w-3xl space-y-3 text-lg leading-relaxed text-[#4C4A45]">
          <p>Explore {provider.name} properties listed on HearthAway and compare rooms by location, campus journey and the facilities that matter to you.</p>
          <p>Look at the room details and complete tenancy cost together. Room layouts, facilities, contract lengths and availability can differ by property.</p>
        </div>
        <section aria-labelledby="provider-properties">
          <h2 id="provider-properties" className="scroll-mt-28 font-heading text-2xl font-bold text-[#1A1A1A]">{provider.name} properties on HearthAway</h2>
          {result.listings.length ? <div className="mt-5 space-y-4">
            <LandingPropertyCards listings={result.listings} />
            <p className="text-sm text-[#4C4A45]">{PRICE_AVAILABILITY_NOTICE}</p>
            <Link href={`/accommodation/rooms?provider=${encodeURIComponent(provider.catalogue)}`} className="block font-semibold text-[#00319D] underline underline-offset-4">Browse all {provider.name} rooms</Link>
            {result.total > result.listings.length && <Link href={catalogueUrl} className="inline-block font-semibold text-[#00319D] underline underline-offset-4">Browse all {provider.name} properties</Link>}
          </div> : <p className="mt-4 rounded-xl border border-[#E8E6E1] bg-white p-5 text-[#4C4A45]">There are currently no {provider.name} properties listed on HearthAway.</p>}
        </section>
        <section aria-labelledby="provider-terms" className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8">
          <h2 id="provider-terms" className="font-heading text-2xl font-bold text-[#1A1A1A]">What to check before booking</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-[#4C4A45]">
            <li>Compare the room layout, kitchen and bathroom arrangements, and accessibility features.</li>
            <li>Confirm the tenancy length, total price, payment dates, deposit and cancellation terms.</li>
            <li>Check which bills and facilities are included at the property you choose.</li>
          </ul>
          <Link href="/get-matched#matching-form" className="mt-4 inline-block font-semibold text-[#00319D] underline underline-offset-4">Ask HearthAway about a room</Link>
        </section>
      </div>
    </main>
    <Footer />
  </>
}
