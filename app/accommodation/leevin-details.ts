import type { AccommodationListingRecord, AccommodationRoomRecord } from './listing-data'

type Property = Omit<AccommodationListingRecord, 'roomTypes'>

const thumbnails = new Set(
  ['08-1', '06-1', '02-1', '03-1', '04-1'].map(name =>
    `https://leevinhome.com/wp-content/uploads/2025/11/${name}.webp`
  )
)

// Each replacement is a full-size photo already published for this property.
const covers: Record<string, string> = {
  'leevin-cork-glandore': 'https://cdn.mews.com/media/image/5b5fb9bd-3910-467f-b1a2-b42b00ba9b38?quality=85',
  'leevin-cork-saint-nicholas': 'https://cdn.mews.com/media/image/766a50a8-bbe8-4bff-9664-b4a300ca55dc?quality=85',
  'leevin-limerick-johns': 'https://leevinstay.com/wp-content/uploads/2026/04/Layer-1-3.png',
}

export function leevinPropertyDetails(property: Property): Property {
  if (property.provider !== 'leevin-stay') return property
  const replacement = covers[property.slug]
  const cleanCover = (src: string | null | undefined) =>
    src && thumbnails.has(src) ? replacement ?? null : src

  return {
    ...property,
    address: property.slug === 'leevin-faro-guest-house-faro' && property.address?.includes('confirm postcode')
      ? 'Largo da Estação 5 and Miguel Bombarda 33, Faro'
      : property.address,
    description: property.description?.replace(' Contact HearthAway for the address and current availability.', '') ?? null,
    coverImage: cleanCover(property.coverImage) ?? null,
    cardCoverUrl: cleanCover(property.cardCoverUrl),
    gallery: property.gallery.filter(photo => !thumbnails.has(photo)),
  }
}

export function leevinRoomPhotos(slug: string, room: AccommodationRoomRecord): AccommodationRoomRecord {
  if (!slug.startsWith('leevin-')) return room
  const images = room.images.filter(photo => !thumbnails.has(photo))
  const cleanCover = (src: string | null | undefined) =>
    src && thumbnails.has(src) ? images[0] ?? null : src
  return { ...room, images, image: cleanCover(room.image) ?? null, cardCoverUrl: cleanCover(room.cardCoverUrl) }
}
