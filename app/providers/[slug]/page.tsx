import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { catalogueProviderProperties } from '@/app/accommodation/catalogue-server'
import type { AccommodationListingRecord } from '@/app/accommodation/listing-data'
import { getAccommodationPartner } from '@/app/accommodation/partner-directory'
import { PRICE_AVAILABILITY_NOTICE } from '@/app/accommodation/presentation'
import LandingPropertyCards from '@/components/accommodation/landing-property-cards'
import Footer from '@/components/footer'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'
import { defaultBookingChecks, providerGuides } from '@/lib/provider-pages'

const CLV_SOCIAL_IMAGE = 'https://cdn.campuslivingvillages.com/public/HeroBlock/15410/Images/WSU-1__ScaleMaxWidthWzE5MjBd.png'
const ESAW_SOCIAL_IMAGE = 'https://esaw.london/media/y5vgdlwd/premium-studio-front-view-1.webp'
const HFS_SOCIAL_IMAGE = 'https://public.sturents.com/photos/9245671.jpg'
const LEEVIN_SOCIAL_IMAGE = 'https://media-cdn.holidaycheck.com/image/fetch/w_640%2Ch_480%2Cc_fit%2Cq_auto%2Cf_auto/https%3A%2F%2Fi.travelapi.com%2Flodging%2F101000000%2F100620000%2F100615100%2F100615042%2F176adf9a.jpg'

const PFP_SOCIAL_IMAGE = 'https://pfpstudents.co.uk/media/z40emn2y/virginia-house-external.webp?width=1200&v=1dd1dd9a91a6150&hmac=90b85e4e6a3cb76229c83c7b6e7ea9b6591e8ad99bcbe0c29b86e3783a6f2c4b'

const MISU_SOCIAL_IMAGE = 'https://static.wixstatic.com/media/fda3f7_4ff54b72408246e695da28c4ceff85f1~mv2.jpg/v1/fill/w_956,h_602,q_90,enc_avif,quality_auto/fda3f7_4ff54b72408246e695da28c4ceff85f1~mv2.jpg'

const LIVE_COMFY_SOCIAL_IMAGE = 'https://www.hearthaway.com/live-comfy-docklands.jpg?v=2'
const KSK_SOCIAL_IMAGE = 'https://www.birmingham.ac.uk/media-library/dubai/accommodation/ksk-pool.x01d43660.jpg?f=webp&fit=crop&height=692&q=80&width=1152'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const partner = getAccommodationPartner((await params).slug)
  if (!partner) notFound()
  const title = providerGuides[partner.slug]?.pageTitle ?? `${partner.name} accommodation`
  return {
    title: `${title} | HearthAway`,
    description: partner.about,
    alternates: { canonical: `/providers/${partner.slug}` },
    ...(partner.slug === 'campus-living-villages'
      ? {
          openGraph: {
            title: `${title} | HearthAway`,
            description: partner.about,
            url: 'https://www.hearthaway.com/providers/campus-living-villages',
            siteName: 'HearthAway',
            type: 'website',
            images: [{ url: CLV_SOCIAL_IMAGE, width: 1920, height: 1080, alt: 'Exterior of Western Sydney University Village Parramatta' }],
          },
          twitter: {
            card: 'summary_large_image',
            title: `${title} | HearthAway`,
            description: partner.about,
            images: [CLV_SOCIAL_IMAGE],
          },
        }
      : {}),
    ...(partner.slug === 'esaw'
      ? {
          openGraph: {
            title: 'ESAW accommodation | HearthAway',
            description: partner.about,
            url: 'https://www.hearthaway.com/providers/esaw',
            siteName: 'HearthAway',
            type: 'website',
            images: [{ url: ESAW_SOCIAL_IMAGE, alt: 'An ESAW studio in Dubai' }],
          },
          twitter: {
            card: 'summary_large_image',
            title: 'ESAW accommodation | HearthAway',
            description: partner.about,
            images: [ESAW_SOCIAL_IMAGE],
          },
        }
      : {}),
    ...(partner.slug === 'homes-for-students'
      ? {
          openGraph: {
            title: 'Homes for Students accommodation | HearthAway',
            description: partner.about,
            url: 'https://www.hearthaway.com/providers/homes-for-students',
            siteName: 'HearthAway',
            type: 'website',
            images: [{ url: HFS_SOCIAL_IMAGE, width: 1920, height: 1280, alt: 'A student room at Atlas House, Exeter' }],
          },
          twitter: {
            card: 'summary_large_image',
            title: 'Homes for Students accommodation | HearthAway',
            description: partner.about,
            images: [HFS_SOCIAL_IMAGE],
          },
        }
      : {}),
    ...(partner.slug === 'live-comfy'
      ? {
          openGraph: {
            title: `${title} | HearthAway`,
            description: partner.about,
            url: 'https://www.hearthaway.com/providers/live-comfy',
            siteName: 'HearthAway',
            type: 'website',
            images: [{ url: LIVE_COMFY_SOCIAL_IMAGE, type: 'image/jpeg', width: 1200, height: 630, alt: 'Waterfront view from a Live Comfy apartment in Docklands, Melbourne' }],
          },
          twitter: {
            card: 'summary_large_image',
            title: `${title} | HearthAway`,
            description: partner.about,
            images: [LIVE_COMFY_SOCIAL_IMAGE],
          },
        }
      : {}),
    ...(partner.slug === 'ksk-homes'
      ? {
          openGraph: {
            title: `${title} | HearthAway`,
            description: partner.about,
            url: 'https://www.hearthaway.com/providers/ksk-homes',
            siteName: 'HearthAway',
            type: 'website',
            images: [{ url: KSK_SOCIAL_IMAGE, width: 1152, height: 692, alt: 'KSK Homes student residence and outdoor pool in Dubai' }],
          },
          twitter: {
            card: 'summary_large_image',
            title: `${title} | HearthAway`,
            description: partner.about,
            images: [KSK_SOCIAL_IMAGE],
          },
        }
      : {}),
    ...(partner.slug === 'misu-housing'
      ? {
          openGraph: {
            title: `${title} | HearthAway`,
            description: partner.about,
            url: 'https://www.hearthaway.com/providers/misu-housing',
            siteName: 'HearthAway',
            type: 'website',
            images: [{ url: MISU_SOCIAL_IMAGE, width: 956, height: 602, alt: 'Kitchen in a Misu Housing flat in Wembley Park' }],
          },
          twitter: {
            card: 'summary_large_image',
            title: `${title} | HearthAway`,
            description: partner.about,
            images: [MISU_SOCIAL_IMAGE],
          },
        }
      : {}),
    ...(partner.slug === 'pfp-students'
      ? {
          openGraph: {
            title: `${title} | HearthAway`,
            description: partner.about,
            url: 'https://www.hearthaway.com/providers/pfp-students',
            siteName: 'HearthAway',
            type: 'website',
            images: [{ url: PFP_SOCIAL_IMAGE, width: 1200, height: 865, alt: 'Virginia House exterior in Egham' }],
          },
          twitter: {
            card: 'summary_large_image',
            title: `${title} | HearthAway`,
            description: partner.about,
            images: [PFP_SOCIAL_IMAGE],
          },
        }
      : {}),
    ...(partner.slug === 'leevin-stay'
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
  const partner = getAccommodationPartner((await params).slug)
  if (!partner) notFound()

  const guide = providerGuides[partner.slug]
  const propertiesId = `${guide?.anchor ?? 'provider'}-properties`
  const termsId = `${guide?.anchor ?? 'provider'}-terms`
  const catalogueKey = partner.catalogueKey ?? partner.slug
  const listings = await catalogueProviderProperties(catalogueKey)
  const byCity = new Map<string, AccommodationListingRecord[]>()
  for (const listing of listings) {
    const city = listing.city.trim() || 'City to confirm'
    const group = byCity.get(city) ?? []
    group.push(listing)
    byCity.set(city, group)
  }
  const cities = [...byCity.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))

  return (
    <>
      <Navigation />
      <main className="bg-[#F7F6F3]">
        <PageBanner
          title={guide?.heading ?? `${partner.name} accommodation`}
          action={{ label: `See ${partner.name} properties`, href: `#${propertiesId}` }}
        />
        <div className="mx-auto max-w-5xl space-y-10 px-6 py-10 sm:py-14">
          <div>
            <p className="max-w-3xl text-lg leading-relaxed text-[#4C4A45]">{guide?.introduction[0] ?? partner.about}</p>
            {guide?.introduction && (
              <p className="mt-3 max-w-3xl leading-relaxed text-[#4C4A45]">{guide.introduction[1]}</p>
            )}
          </div>
          <section aria-labelledby={propertiesId}>
            <h2 id={propertiesId} className="scroll-mt-28 font-heading text-2xl font-bold text-[#1A1A1A]">
              {partner.name} properties on HearthAway
            </h2>
            {cities.length ? (
              <div className="mt-5 space-y-7">
                {cities.map(([city, properties]) => (
                  <div key={city}>
                    <h3 className="mb-3 font-heading text-xl font-bold text-[#1A1A1A]">{city}</h3>
                    <LandingPropertyCards listings={properties} heading="h4" />
                  </div>
                ))}
                <p className="text-sm text-[#4C4A45]">{PRICE_AVAILABILITY_NOTICE}</p>
                <Link href={`/accommodation/rooms?provider=${catalogueKey}`} className="inline-block font-semibold text-[#00319D] underline underline-offset-4">
                  Browse all {partner.name} rooms
                </Link>
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-[#E8E6E1] bg-white p-5 text-[#4C4A45]">
                There are currently no {partner.name} properties listed on HearthAway.
              </p>
            )}
          </section>
          <section aria-labelledby={termsId} className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8">
            <h2 id={termsId} className="font-heading text-2xl font-bold text-[#1A1A1A]">What to check before booking</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-[#4C4A45]">
              {(guide?.checks ?? defaultBookingChecks).map((check) => <li key={check}>{check}</li>)}
            </ul>
            <Link href="/get-matched#matching-form" className="mt-4 inline-block font-semibold text-[#00319D] underline underline-offset-4">
              {guide?.enquiry ?? 'Ask HearthAway about a room'}
            </Link>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
