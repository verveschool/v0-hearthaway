import Link from 'next/link'
import { cardCover } from '@/app/accommodation/card-cover'
import { propertyPath, roomPath } from '@/app/accommodation/canonical'
import type { AccommodationListingRecord } from '@/app/accommodation/listing-data'
import { getCardPriceLabel, getRoomPriceDisplay, photoNotice } from '@/app/accommodation/presentation'
import CatalogueImage from './catalogue-image'

export default function LandingPropertyCards({ listings, heading: Heading = 'h3' }: {
  listings: AccommodationListingRecord[]
  heading?: 'h3' | 'h4'
}) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2">
      {listings.map((property) => {
        const cover = cardCover(property.slug, property.cardCoverUrl) ?? property.coverImage
        const notice = photoNotice(property.imageDisclaimer)
        const rooms = property.roomTypes.filter((room) => room.catalogueSlug).slice(0, 2)
        const price = getCardPriceLabel(property.propertyPriceLabel)

        return (
          <li key={property.slug} className="overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white">
            {cover ? <CatalogueImage card src={cover} alt="" loading="lazy" sizes="(min-width: 1024px) 455px, (min-width: 640px) 46vw, 90vw" className="aspect-[2/1] w-full object-cover" /> : null}
            {cover && notice ? <p className="bg-[#FFF9E8] px-5 py-2 text-xs text-[#6B4B00]">{notice}</p> : null}
            <div className="p-5">
              <Heading className="font-heading text-lg font-bold text-[#1A1A1A]">
                <Link href={propertyPath(property.slug)} className="text-[#00319D] underline underline-offset-4">{property.name}</Link>
              </Heading>
              <p className="mt-1 text-sm text-[#4C4A45]">{property.address || [property.city, property.country].filter(Boolean).join(', ')}</p>
              {price ? <p className="mt-2 text-sm font-semibold text-[#1A1A1A]">From {price}</p> : null}
              {rooms.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label={`Rooms at ${property.name}`}>
                  {rooms.map((room) => {
                    if (!room.catalogueSlug) return null
                    const roomPrice = getRoomPriceDisplay(room)
                    return (
                      <li key={room.catalogueSlug}>
                        <Link href={roomPath(room.catalogueSlug)} className="inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg bg-[#F7F6F3] px-3 py-2 text-sm">
                          <span className="font-semibold text-[#00319D] underline underline-offset-4">{room.name}</span>
                          {roomPrice ? <span className="text-[#4C4A45]">{roomPrice}</span> : null}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
