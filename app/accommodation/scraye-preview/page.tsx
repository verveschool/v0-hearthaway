import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navigation from '@/components/navigation'
import Footer from '@/components/footer'
import PageBanner from '@/components/page-banner'
import { PropertyCard } from '@/components/accommodation/accommodation-listings'
import { pilotProperties } from './records'

export const dynamic = 'force-dynamic'
export const metadata = { robots: { index: false, follow: false } }

export default function ScrayePreviewPage() {
  const properties = pilotProperties()
  if (!properties.length) notFound()
  return <>
    <Navigation />
    <main className="min-h-screen bg-[#F7F6F3]">
      <PageBanner title="Scraye properties" action={{ label: 'Back to properties', href: '/accommodation' }} />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-6 lg:px-8">
        <p className="mb-6">Three properties with five studios captured on 29 November 2026. Prices and availability require confirmation.</p>
        <Link href="/accommodation/rooms?provider=scraye" className="mb-6 inline-block font-bold text-[#00319D] underline">Browse Scraye rooms</Link>
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {properties.map(property => <PropertyCard key={property.key} listing={property} filters={{}} />)}
        </div>
      </div>
    </main>
    <Footer />
  </>
}
