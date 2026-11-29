import 'server-only'
import { scrayePreviewEnabled } from '@/lib/scraye-preview'
import type { AccommodationListingRecord, AccommodationRoomListing, AccommodationRoomRecord, PartnerRent } from '../listing-data'
import { sourceRentDisplay } from '../presentation'
import snapshot from './listings.json'

// Only show photographs reviewed for this pilot. Keep the source galleries intact.
const reviewedCovers: Record<string, string> = {
  '6ad5c31b57e1436a91c5ab56': 'https://assets.scraye.com/photos/original-2048/6ad5c31b57e1436a91c5ab56_2527b41937e5ceb4f6729e3a9628b801d70719c993d8b9f9ebe59d2fd4ef76cb.jpg',
  '6ab69de5c949357d57baca16': 'https://assets.scraye.com/photos/original-2048/6ab69de5c949357d57baca16_bc0985f20a706bb162d75b86cabd30cfecb1b4163151cb8dd2b635db72d2e613.jpg',
  '6af4aec2b9b4244b9278279b': 'https://assets.scraye.com/photos/original-2048/6af4aec2b9b4244b9278279b_7ee430b76f887b67de7f902d35fcdb3bb0f46a42220a4115d92ff4f8689739f4.jpg',
  '6afac01ffe9940ec1ffcf10b': 'https://assets.scraye.com/photos/original-2048/6afac01ffe9940ec1ffcf10b_1e28314a3325e7aa4a9701f41b7080fe1a2ad644bf52a031d3d43bf3ec6f0685.jpg',
  '6afff83e926396f0cfea9030': 'https://assets.scraye.com/photos/original-2048/6afff83e926396f0cfea9030_812592999c3c8166e8431599a2387322c4f329a36679b0fe6246eecac29775e8.jpg',
}

type SourceListing = (typeof snapshot)[number]

const pilotBuildings = [
  {
    name: 'Olympic Way',
    description: 'A furnished studio in Wembley Park, near Wembley Park station.',
    facilities: ['Concierge', 'Coworking space', 'Gym and yoga studio', 'Cinema', 'Games room', 'Covered bike storage'],
    units: ['6ab69de5c949357d57baca16'],
  },
  {
    name: 'Unity Street',
    description: 'A furnished studio in Old Market, Bristol.',
    facilities: ['On-site team', 'Laundry facilities', 'Rooftop terrace', 'Residents’ lounge', 'Coworking space', 'Gym', 'Bike storage'],
    units: ['6ad5c31b57e1436a91c5ab56'],
  },
  {
    name: 'Goldwynn Quay',
    description: 'Furnished co-living studios on Selsdon Way in Canary Wharf.',
    facilities: ['Concierge', 'Gym', 'Lift'],
    units: ['6af4aec2b9b4244b9278279b', '6afac01ffe9940ec1ffcf10b', '6afff83e926396f0cfea9030'],
  },
]

function studioRecord(item: SourceListing): AccommodationRoomRecord {
  const rent: PartnerRent = {
    amountMinor: item.offer.price_minor,
    currency: item.offer.currency,
    period: 'month',
  }
  const cover = reviewedCovers[item.id] ?? null
  const lines = item.description.split('\n')
  const summary = lines.find(line => line.includes(' | ') && line.includes('sq. ft.')) ?? ''
  const floor = summary.match(/\b\d+(?:st|nd|rd|th) floor\b/i)?.[0]
  const area = summary.match(/(\d+) sq\. ft\./i)?.[1]
  const roomDescription = lines.find(line => /^(the (studio flat|studio|flat) is) (currently )?fully furnished/i.test(line))
  const moveIn = item.offer.status === '7 Jan 2027' ? '2027-01-07' : null
  return {
    catalogueSlug: 'scraye-review-' + item.id + '-studio',
    sourceId: item.id,
    name: floor ? 'Studio · ' + floor : 'Studio',
    description: roomDescription ?? null,
    accommodationFormat: 'Entire studio flat',
    image: cover, images: cover ? [cover] : [],
    sourceRent: rent, priceLabel: sourceRentDisplay(rent)?.label ?? null,
    priceFrom: rent.amountMinor / 100, pricePerNight: null, available: null,
    status: item.offer.status, minimumOccupancy: null, maximumOccupancy: null, academicYear: null,
    publishedAreaSqm: area ? Math.round(Number(area) * 0.092903 * 10) / 10 : null,
    furnishings: ['Fully furnished'],
    partnerOffers: [{
      id: item.offer.external_id, rent,
      availability: item.offer.status === 'now' ? 'Available at time of capture' : null,
      conditions: item.charges, startDate: moveIn, endDate: null,
    }],
  }
}

export function pilotProperties(): AccommodationListingRecord[] {
  if (!scrayePreviewEnabled) return []
  return pilotBuildings.flatMap(building => {
    const units = snapshot.filter(item => building.units.includes(item.id))
    const first = units[0]
    if (!first) return []
    const slug = 'scraye-review-' + first.id
    const roomTypes = units.map(studioRecord)
    return [{
      slug, key: slug, sourceId: first.id, provider: 'scraye',
      name: building.name, city: first.city, country: 'UK',
      address: first.address + ', ' + first.postcode, description: building.description,
      buildings: [], coverImage: roomTypes[0]?.image ?? null, gallery: [],
      photoSourceUrl: null, mediaDisclaimer: first.disclaimer,
      amenities: building.facilities, facilities: building.facilities,
      inclusions: [], roomFeatures: [], contractTerms: [],
      depositNote: null, distance: null, universities: [], roomTypes,
    }]
  })
}

export function pilotProperty(slug: string) {
  return pilotProperties().find(property =>
    property.slug === slug || property.roomTypes.some(room => 'scraye-review-' + room.sourceId === slug),
  )
}

export function pilotRooms(): AccommodationRoomListing[] {
  return pilotProperties().flatMap(property => property.roomTypes.flatMap(room =>
    room.catalogueSlug ? [{ property, room, slug: room.catalogueSlug }] : [],
  ))
}
