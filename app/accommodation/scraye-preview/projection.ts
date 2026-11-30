import type { AccommodationListingRecord, AccommodationRoomRecord, PartnerRent } from '../listing-data'
import { sourceRentDisplay } from '../presentation'
import snapshot from './listings.json'
import captured from './captured.json'

// Preferred hero photographs from the pilot review. Gallery order follows the source.
const reviewedCovers: Record<string, string> = {
  '6ad5c31b57e1436a91c5ab56': 'https://assets.scraye.com/photos/original-2048/6ad5c31b57e1436a91c5ab56_2527b41937e5ceb4f6729e3a9628b801d70719c993d8b9f9ebe59d2fd4ef76cb.jpg',
  '6ab69de5c949357d57baca16': 'https://assets.scraye.com/photos/original-2048/6ab69de5c949357d57baca16_bc0985f20a706bb162d75b86cabd30cfecb1b4163151cb8dd2b635db72d2e613.jpg',
  '6af4aec2b9b4244b9278279b': 'https://assets.scraye.com/photos/original-2048/6af4aec2b9b4244b9278279b_7ee430b76f887b67de7f902d35fcdb3bb0f46a42220a4115d92ff4f8689739f4.jpg',
  '6afac01ffe9940ec1ffcf10b': 'https://assets.scraye.com/photos/original-2048/6afac01ffe9940ec1ffcf10b_1e28314a3325e7aa4a9701f41b7080fe1a2ad644bf52a031d3d43bf3ec6f0685.jpg',
  '6afff83e926396f0cfea9030': 'https://assets.scraye.com/photos/original-2048/6afff83e926396f0cfea9030_812592999c3c8166e8431599a2387322c4f329a36679b0fe6246eecac29775e8.jpg',
}

type SourceListing = (typeof snapshot)[number]

type PilotBuilding = Pick<AccommodationListingRecord,
  'name' | 'description' | 'facilities' | 'inclusions' | 'policies' | 'transportConnections' | 'landmarks'
> & { units: string[] }

const pilotBuildings: PilotBuilding[] = [
  {
    name: 'Olympic Way',
    description: 'A furnished studio on Olympic Way in Wembley Park, close to the Underground, shops and restaurants.',
    facilities: ['Concierge', 'Coworking space', 'Gym and yoga studio', 'Cinema', 'Games room', 'Residents’ lounge', 'Covered bike storage', 'Playground', 'Lift'],
    inclusions: [],
    policies: ['Pets allowed', 'Scraye lists a deposit-free option. Ask an advisor to confirm the terms.'],
    transportConnections: ['Wembley Park Underground station', 'Local bus routes'],
    landmarks: ['London Designer Outlet', 'BOXPARK Wembley'],
    units: ['6ab69de5c949357d57baca16'],
  },
  {
    name: 'Unity Street',
    description: 'A furnished studio in Old Market, Bristol, near Temple Meads and local shops and restaurants.',
    facilities: ['Laundry facilities', 'Rooftop terrace', 'Residents’ lounges', 'Coworking space', 'Gym', 'Private dining space', 'Secure bike storage', 'Lift'],
    inclusions: ['The required bills and amenities package covers utilities, Wi-Fi, shared facilities, laundry, the 24/7 on-site team and parcel collection.'],
    transportConnections: ['Bristol Temple Meads railway station', 'Local bus routes'],
    units: ['6ad5c31b57e1436a91c5ab56'],
  },
  {
    name: 'Goldwynn Quay',
    description: 'Furnished co-living studios on Selsdon Way in Canary Wharf, with a rooftop terrace and a waterfront residents’ garden.',
    facilities: ['Concierge', 'Gym', 'Lift', 'Coworking space', 'Residents’ lounge', 'Rooftop terrace', 'Waterfront garden', 'Parcel storage'],
    inclusions: ['Utilities and Wi-Fi included in the advertised rent'],
    policies: ['Pet-friendly building', 'Scraye lists a zero-deposit option. Ask an advisor to confirm the terms.'],
    transportConnections: ['Crossharbour DLR (2-minute walk, per Scraye)', 'Jubilee and Elizabeth lines at Canary Wharf'],
    landmarks: ['Canary Wharf Shopping Centre', 'Jubilee Park', 'Thames Path', 'South Dock Marina'],
    units: ['6af4aec2b9b4244b9278279b', '6afac01ffe9940ec1ffcf10b', '6afff83e926396f0cfea9030'],
  },
]

type StudioDetails = Pick<AccommodationRoomRecord,
  'description' | 'features' | 'kitchenFeatures' | 'bathroomFeatures' | 'appliances' | 'storage'
> & {
  conditions?: string[]
}

const goldwynnStudio = {
  kitchenFeatures: ['Fitted kitchen with an induction hob and oven'],
  bathroomFeatures: ['Walk-in shower'],
  appliances: ['Washer-dryer'],
  storage: ['Built-in storage'],
}

const studioDetails: Record<string, StudioDetails> = {
  '6ab69de5c949357d57baca16': {
    description: 'Second-floor studio with large windows, high ceilings and an open-plan kitchen.',
    features: ['Open-plan kitchen', 'Washing machine'],
    kitchenFeatures: ['Open-plan kitchen with integrated appliances'],
    appliances: ['Washing machine', 'Freezer'],
    conditions: ['Utilities and council tax are extra.'],
  },
  '6ad5c31b57e1436a91c5ab56': {
    description: 'Furnished studio with large windows, built-in storage and space for dining.',
    features: ['Built-in storage', 'Open-plan kitchen'],
    kitchenFeatures: ['Open-plan kitchen with hob and oven'],
    appliances: ['Fridge-freezer', 'Microwave', 'Dishwasher'],
    storage: ['Built-in storage'],
    conditions: ['Required bills and amenities package of £150 per month, in addition to rent. Council tax and TV licence are separate.', 'A surcharge applies for dual occupancy.'],
  },
  '6af4aec2b9b4244b9278279b': {
    ...goldwynnStudio,
    description: 'First-floor studio with a fold-away bed and a street-facing Juliet balcony.',
    features: ['Juliet balcony', 'Washer-dryer'],
  },
  '6afac01ffe9940ec1ffcf10b': {
    ...goldwynnStudio,
    description: 'Third-floor studio with a fold-away bed and a private, street-facing balcony.',
    features: ['Private balcony', 'Washer-dryer'],
  },
  '6afff83e926396f0cfea9030': {
    ...goldwynnStudio,
    description: 'Eighth-floor studio with a fold-away bed and a street-facing Juliet balcony.',
    features: ['Juliet balcony', 'Washer-dryer'],
  },
}

function studioRecord(item: SourceListing): AccommodationRoomRecord {
  const rent: PartnerRent = {
    amountMinor: item.offer.price_minor,
    currency: item.offer.currency,
    period: 'month',
  }
  const weeklyPounds = Math.round((rent.amountMinor / 100) * 12 / 52 / 10) * 10
  const weeklyRent: PartnerRent = { ...rent, amountMinor: weeklyPounds * 100, period: 'week' }
  const actual = item.disclaimer ? [] : item.images
  const photos = actual.filter(photo => !['Building', 'Floor Plan'].includes(photo.alt))
  const images = [...new Set(photos.map(photo => photo.url))]
  const preferred = reviewedCovers[item.id]
  const cover = images.includes(preferred) ? preferred : images[0] ?? null
  const lines = item.description.split('\n')
  const summary = lines.find(line => line.includes(' | ') && line.includes('sq. ft.')) ?? ''
  const floor = summary.match(/\b\d+(?:st|nd|rd|th) floor\b/i)?.[0]
  const area = summary.match(/(\d+) sq\. ft\./i)?.[1]
  const { conditions = [], ...details } = studioDetails[item.id] ?? {}
  const moveIn = item.offer.status === '7 Jan 2027' ? '2027-01-07' : null
  return {
    ...details,
    catalogueSlug: 'scraye-review-' + item.id + '-studio',
    sourceId: item.id,
    name: floor ? 'Studio · ' + floor : 'Studio',
    accommodationFormat: 'Entire studio flat',
    image: cover, images,
    imageLabels: Object.fromEntries(photos.map(photo => [photo.url, photo.alt])),
    floorplans: actual.filter(photo => photo.alt === 'Floor Plan').map(photo => ({ image: photo.url, label: 'Studio floor plan' })),
    sourceRent: rent, priceLabel: sourceRentDisplay(weeklyRent)?.label ?? null,
    priceFrom: weeklyPounds, pricePerNight: null, available: null,
    status: item.offer.status, minimumOccupancy: null, maximumOccupancy: null, academicYear: null,
    publishedAreaSqm: area ? Math.round(Number(area) * 0.092903 * 10) / 10 : null,
    furnishings: ['Fully furnished'],
    partnerOffers: [{
      id: item.offer.external_id, rent, displayRent: weeklyRent,
      availability: item.offer.status === 'now' ? 'Available at time of capture' : null,
      conditions: [...conditions, ...item.charges], startDate: moveIn, endDate: null,
    }],
  }
}

export function buildPilotProperties(): AccommodationListingRecord[] {
  return pilotBuildings.flatMap(({ units: unitIds, ...building }) => {
    const units = snapshot.filter(item => unitIds.includes(item.id))
    const first = units[0]
    if (!first) return []
    const slug = 'scraye-review-' + first.id
    const roomTypes = units.map(studioRecord)
    const exteriors = units.flatMap(unit => unit.images.filter(photo => photo.alt === 'Building'))
    const gallery = [...new Set(exteriors.map(photo => photo.url))]
    return [{
      ...building,
      slug, key: slug, sourceId: first.id, provider: 'scraye',
      city: first.city, country: 'United Kingdom',
      address: first.address + ', ' + first.postcode,
      buildings: [], coverImage: gallery[0] ?? null, gallery,
      galleryLabels: Object.fromEntries(gallery.map(url => [url, building.name])),
      photoSourceUrl: null,
      amenities: building.facilities ?? [], roomFeatures: [], contractTerms: [],
      depositNote: null, distance: null, universities: [], roomTypes,
    }]
  })
}


export function capturedProperties(): AccommodationListingRecord[] {
  return captured.map(item => {
    const slug = 'scraye-review-' + item.id
    const buildingPhotos = item.images.filter(photo => photo.alt === 'Building')
    const roomPhotos = item.images.filter(photo => photo.alt !== 'Building' && photo.alt !== 'Floor Plan')
    const floorplans = item.illustrative ? [] : item.images.filter(photo => photo.alt === 'Floor Plan')
    const gallery = [...new Set(buildingPhotos.map(photo => photo.url))]
    const images = [...new Set(roomPhotos.map(photo => photo.url))]
    const weekly = Math.round(item.monthly * 12 / 52 / 10) * 10
    const rent: PartnerRent = { amountMinor: Math.round(item.monthly * 100), currency: 'GBP', period: 'month' }
    const displayRent: PartnerRent = { amountMinor: weekly * 100, currency: 'GBP', period: 'week' }
    const name = item.name.split(' on ')[0]
    const room: AccommodationRoomRecord = {
      catalogueSlug: slug + '-unit',
      sourceId: item.id,
      sourceRent: rent,
      partnerOffers: [{ id: item.id, rent, displayRent, conditions: [], startDate: null, endDate: null, availability: null }],
      name,
      image: images[0] ?? null,
      images,
      imageLabels: Object.fromEntries(roomPhotos.map(photo => [photo.url, photo.alt])),
      imageDisclaimer: item.illustrative ? 'Illustrative photographs: these images show a similar property and may not depict the exact unit advertised.' : null,
      floorplans: floorplans.map(photo => ({ image: photo.url, label: 'Floor plan' })),
      priceFrom: weekly,
      pricePerNight: null,
      priceLabel: '£' + weekly.toLocaleString('en-GB') + '/week',
      available: null,
      status: null,
      minimumOccupancy: null,
      maximumOccupancy: null,
      academicYear: null,
    }
    return {
      provider: 'scraye', sourceId: item.id, slug, key: slug,
      city: item.city, country: 'United Kingdom', name: item.name,
      address: item.address, description: item.description, buildings: [],
      coverImage: gallery[0] ?? images[0] ?? null, gallery,
      imageDisclaimer: item.illustrative ? 'Illustrative photographs: these images show a similar property and may not depict the exact unit advertised.' : null,
      galleryLabels: Object.fromEntries(buildingPhotos.map(photo => [photo.url, photo.alt])),
      photoSourceUrl: null, amenities: [], inclusions: [], roomFeatures: [], contractTerms: [],
      depositNote: null, distance: null, universities: [], roomTypes: [room],
    }
  })
}
