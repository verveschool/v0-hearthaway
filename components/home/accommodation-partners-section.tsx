import Image from 'next/image'
import Link from 'next/link'
import { accommodationPartners } from '@/app/accommodation/partner-directory'

export default function AccommodationPartnersSection() {
  return (
    <section className="bg-[#F7F6F3] py-16 sm:py-20 lg:py-24" aria-labelledby="accommodation-partners-heading">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12" data-home-reveal>
          <h2 id="accommodation-partners-heading" className="font-heading text-[#1A1A1A] text-2xl lg:text-3xl font-extrabold tracking-tight text-balance">
            Trusted homes from verified providers
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-6" data-home-reveal>
          {accommodationPartners.map((partner) => partner.logo && (
            <Link
              href={`/providers/${partner.slug}`}
              key={partner.slug}
              aria-label={`About ${partner.name} and their properties`}
              className="group flex aspect-[4/3] items-center justify-center rounded-2xl border border-[#E8E6E1] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.025)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#01329C]/20 hover:shadow-md sm:p-5"
            >
              <Image
                src={`/accommodation-partners/${partner.logo}`}
                alt=""
                width={192}
                height={128}
                className="h-full w-full object-contain"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16.666vw"
                quality={70}
                loading="lazy"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
