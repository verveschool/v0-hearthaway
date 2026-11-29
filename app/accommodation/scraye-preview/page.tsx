import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navigation from '@/components/navigation'
import Footer from '@/components/footer'
import CatalogueImage from '@/components/accommodation/catalogue-image'
import listings from './listings.json'

export const dynamic = 'force-dynamic'

export default function ScrayePreviewPage() {
  if (process.env.VERCEL_ENV !== 'preview' && process.env.NODE_ENV !== 'development') notFound()

  return (
    <>
      <Navigation />
      <main className="min-h-screen bg-[#F7F6F3]">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <Link href="/accommodation" className="text-sm font-semibold text-[#00319D] underline">Back to properties</Link>
          <h1 className="mt-5 font-heading text-3xl font-extrabold text-[#1A1A1A] sm:text-4xl">Scraye property preview</h1>
          <p className="mt-3 max-w-3xl text-[#4C4A45]">Five listings captured from Scraye. Prices and availability are snapshots and require confirmation. Three Selsdon Way listings have separate source IDs and are awaiting unit review.</p>
          <div className="mt-8 space-y-10">
            {listings.map(listing => (
              <article key={listing.id} id={listing.id} className="overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white">
                <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_1fr]">
                  <div>
                    {listing.images[0] ? <CatalogueImage src={listing.images[0].url} alt={listing.disclaimer ?? listing.images[0].alt ?? listing.name} className="aspect-[4/3] w-full rounded-xl bg-[#F1F0EC] object-cover" loading="lazy" /> : null}
                    {listing.disclaimer ? <p className="mt-2 text-sm text-[#4C4A45]">{listing.disclaimer}</p> : null}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#6B6860]">{listing.city} · Scraye reference {listing.reference}</p>
                    <h2 className="mt-2 font-heading text-2xl font-extrabold">{listing.name}</h2>
                    <p className="mt-3 text-xl font-bold text-[#00319D]">{new Intl.NumberFormat('en-GB', { style: 'currency', currency: listing.offer.currency, maximumFractionDigits: 2 }).format(listing.offer.price_minor / 100)} / month</p>
                    <p className="mt-2 text-sm text-[#4C4A45]">Available {listing.offer.status} · captured 29 November 2026</p>
                    <p className="mt-4 text-sm text-[#4C4A45]">{listing.address}, {listing.postcode}</p>
                    {listing.charges.length ? <div className="mt-4 text-sm"><h3 className="font-bold">Additional charges</h3><ul className="mt-1 list-disc pl-5">{listing.charges.map(charge => <li key={charge}>{charge}</li>)}</ul></div> : null}
                    <details className="mt-5 text-sm text-[#4C4A45]"><summary className="cursor-pointer font-bold">Property details</summary><p className="mt-3 whitespace-pre-line">{listing.description}</p></details>
                  </div>
                </div>
                <details className="border-t border-[#E8E6E1] px-5 py-4 sm:px-7">
                  <summary className="cursor-pointer font-semibold text-[#00319D]">View all {listing.images.length} photos</summary>
                  {listing.disclaimer ? <p className="mt-3 text-sm text-[#4C4A45]">{listing.disclaimer}</p> : null}
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {listing.images.map((image, index) => <CatalogueImage key={index} src={image.url} alt={listing.disclaimer ?? image.alt ?? listing.name} className="aspect-[4/3] w-full rounded-lg bg-[#F1F0EC] object-cover" loading="lazy" />)}
                  </div>
                </details>
              </article>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
