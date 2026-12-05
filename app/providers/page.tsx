import type { Metadata } from 'next'
import Link from 'next/link'
import { accommodationPartners } from '@/app/accommodation/partner-directory'
import Footer from '@/components/footer'
import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'

export const metadata: Metadata = {
  title: 'Accommodation providers | HearthAway',
  description: 'Meet the accommodation providers on HearthAway and explore their listed properties by city.',
  alternates: { canonical: '/providers' },
}

export default function ProvidersPage() {
  const providers = [...accommodationPartners].sort((a, b) => a.name.localeCompare(b.name, 'en'))
  return (
    <>
      <Navigation />
      <main className="bg-[#F7F6F3]">
        <PageBanner title="Accommodation providers" />
        <div className="mx-auto max-w-5xl px-6 py-10 sm:py-14">
          <p className="mb-6 max-w-3xl text-lg leading-relaxed text-[#4C4A45]">
            Choose a provider to read about their accommodation and see their properties by city.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((provider) => (
              <li key={provider.slug}>
                <Link href={`/providers/${provider.slug}`} className="flex min-h-14 h-full items-center rounded-xl border border-[#E8E6E1] bg-white px-5 py-3 font-semibold text-[#00319D] hover:underline focus-visible:ring-2">
                  {provider.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </>
  )
}
