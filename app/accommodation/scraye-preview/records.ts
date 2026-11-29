import { scrayePreviewEnabled } from '@/lib/scraye-preview'
import 'server-only'
import type { AccommodationListingRecord, AccommodationRoomRecord, PartnerRent } from '../listing-data'
import { sourceRentDisplay } from '../presentation'
import snapshot from './listings.json'

// Only show photographs reviewed for this pilot. Keep the source galleries intact.
const reviewedCovers: Record<string, string> = {
  '6ab69de5c949357d57baca16': 'https://assets.scraye.com/photos/original-2048/6ab69de5c949357d57baca16_bc0985f20a706bb162d75b86cabd30cfecb1b4163151cb8dd2b635db72d2e613.jpg',
  '6af4aec2b9b4244b9278279b': 'https://assets.scraye.com/photos/original-2048/6af4aec2b9b4244b9278279b_7ee430b76f887b67de7f902d35fcdb3bb0f46a42220a4115d92ff4f8689739f4.jpg',
  '6afac01ffe9940ec1ffcf10b': 'https://assets.scraye.com/photos/original-2048/6afac01ffe9940ec1ffcf10b_1e28314a3325e7aa4a9701f41b7080fe1a2ad644bf52a031d3d43bf3ec6f0685.jpg',
  '6afff83e926396f0cfea9030': 'https://assets.scraye.com/photos/original-2048/6afff83e926396f0cfea9030_812592999c3c8166e8431599a2387322c4f329a36679b0fe6246eecac29775e8.jpg',
}

export function pilotEnabled() {
  return scrayePreviewEnabled
}

export function pilotProperties(): AccommodationListingRecord[] {
  if (!pilotEnabled()) return []
  return snapshot.map(item => {
    const slug = 'scraye-review-' + item.id
    const rent: PartnerRent = { amountMinor: item.offer.price_minor, currency: item.offer.currency, period: 'month' }
    const cover = reviewedCovers[item.id] ?? null
    const room: AccommodationRoomRecord = {
      catalogueSlug: slug + '-studio', sourceId: item.id, name: 'Studio',
      description: item.description, image: cover, images: cover ? [cover] : [],
      sourceRent: rent, priceLabel: sourceRentDisplay(rent)?.label ?? null,
      priceFrom: rent.amountMinor / 100, pricePerNight: null, available: null,
      status: item.offer.status, minimumOccupancy: null, maximumOccupancy: null, academicYear: null,
      partnerOffers: [{ id: item.offer.external_id, rent, availability: item.offer.status,
        conditions: item.charges, startDate: null, endDate: null }],
    }
    return {
      slug, key: slug, sourceId: item.id, provider: 'scraye',
      name: item.address + ' · ' + item.reference.replace('#', ''), city: item.city, country: 'UK',
      address: item.address + ', ' + item.postcode, description: item.description,
      buildings: [], coverImage: cover, gallery: [], photoSourceUrl: null, mediaDisclaimer: item.disclaimer,
      amenities: [], inclusions: [], roomFeatures: [], contractTerms: item.charges,
      depositNote: null, distance: null, universities: [], roomTypes: [room],
    }
  })
}

export function pilotRoom(slug: string) {
  for (const property of pilotProperties()) {
    const room = property.roomTypes.find(candidate => candidate.catalogueSlug === slug)
    if (room) return { property, room, slug }
  }
  return null
}
