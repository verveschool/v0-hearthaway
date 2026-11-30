import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navigation from '@/components/navigation'
import Footer from '@/components/footer'
import PageBanner from '@/components/page-banner'
import { PropertyCard } from '@/components/accommodation/accommodation-listings'
import { pilotProperties } from './records'

export const dynamic = 'force-dynamic'
export const metadata = { robots: { index: false, follow: false } }

export default async function ScrayePreviewPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const properties = pilotProperties()
  if (!properties.length) notFound()
  const requested = Number((await searchParams).page ?? '1')
  const pageCount = Math.max(1, Math.ceil(properties.length / 12))
  const page = Number.isSafeInteger(requested) ? Math.max(1, Math.min(pageCount, requested)) : 1
  const visible = properties.slice((page - 1) * 12, page * 12)
  return <>
    <Navigation />
    <main className="min-h-screen bg-[#F7F6F3]">
      <PageBanner title="Scraye" action={{ label: 'Back to properties', href: '/accommodation' }} />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-6 lg:px-8">
        <Link href="/accommodation/rooms?provider=scraye" className="mb-6 inline-block font-bold text-[#00319D] underline">Browse Scraye rooms</Link>
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map(property => <PropertyCard key={property.key} listing={property} filters={{}} compact />)}
        </div>
        <div className="mt-8 flex items-center justify-between">
          {page > 1 ? <Link href={`?page=${page - 1}`} className="font-semibold text-[#00319D]">Previous</Link> : <span />}
          <span className="text-sm text-[#6B6860]">Page {page} of {pageCount}</span>
          {page < pageCount ? <Link href={`?page=${page + 1}`} className="font-semibold text-[#00319D]">Next</Link> : <span />}
        </div>
      </div>
    </main>
    <Footer />
  </>
}
