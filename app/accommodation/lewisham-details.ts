import type { AccommodationListingRecord, AccommodationRoomRecord } from './listing-data'

const lewishamSlug = 'london-vita-student-lewisham'
const photoNotice = 'Room photos illustrate Vita Student room styles. The layout, fixtures and fittings may differ from the room booked.'

export function withLewishamRoomDetails(propertySlug: string, room: AccommodationRoomRecord): AccommodationRoomRecord {
  if (propertySlug !== lewishamSlug) return room

  const category = room.name.toLowerCase().trim()
  if (category !== 'classic' && category !== 'cluster') return room

  const shared = category === 'cluster'
  return {
    ...room,
    description: shared
      ? 'A private bedroom in a shared apartment with a communal kitchen and social space for up to five residents.'
      : 'A studio with a full kitchen, ensuite bathroom, study space and storage.',
    features: [
      'Ensuite bathroom with shower, sink, mirror and toilet',
      'Bed',
      'Desk and chair',
      'Underbed storage',
      'Smart TV',
      'Opening window',
      'Mirror',
      'Wardrobe',
      'Pinboard',
      'Bin',
      shared ? 'Shared full kitchen and social space' : 'Full kitchen',
    ],
    imageDisclaimer: photoNotice,
    sourceUrl: 'https://www.vitastudent.com/en/cities/london/lewisham-exchange/',
  }
}

export function withLewishamPropertyDetails<T extends Omit<AccommodationListingRecord, 'roomTypes'>>(property: T): T {
  if (property.slug !== lewishamSlug || property.provider !== 'vita-student') return property

  return {
    ...property,
    description: 'Student accommodation in south-east London with views of The Shard and River Thames. Lewisham railway and bus station is a two-minute walk away.',
    amenities: [
      'Hub and shared spaces',
      'Bookable study room',
      'Private dining room',
      '24/7 gym and fitness studio',
      'Dance studio',
      'Laundry room',
      'Gaming stations',
      'Pool table',
      'Mahjong tables',
      '24/7 CCTV and secure access',
      'Onsite team',
    ],
    inclusions: [
      'Bi-weekly housekeeping',
      'Unlimited ground coffee and tea',
      'Weekday breakfast',
      'Exclusive weekly events',
      'Private digital healthcare',
      'Parcel collection',
      'Complimentary laundry',
    ],
    transportConnections: ['Lewisham railway and bus station, 2-minute walk'],
    imageDisclaimer: photoNotice,
  }
}
