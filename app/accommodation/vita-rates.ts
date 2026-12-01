import snapshot from './vita-rates-2027.json'
import type { AccommodationListingRecord, AccommodationRoomRecord } from './listing-data'

type Rate = { source: string; currency: string; period: string; fromAmount: number | null; rooms: Record<string, number | null> }
// Vita's public 2027/28 availability and development prices, checked 1 December 2026.
const rates: Record<string, Rate> = snapshot
function label(rate: Rate, amount: number | null) {
  if (amount == null) return ''
  const price = new Intl.NumberFormat('en-GB', { style: 'currency', currency: rate.currency, minimumFractionDigits: 0 }).format(amount)
  return `${price}/${rate.period}`
}

export function vitaRoomRate(slug: string, room: AccommodationRoomRecord): AccommodationRoomRecord {
  const rate = rates[slug]
  if (!rate) return room
  const amount = rate.rooms[room.name] ?? null
  if (amount === null && slug === 'london-vita-student-lewisham' && room.priceConfidence === 'indicative' && room.priceFrom != null) return room
  return { ...room, priceFrom: amount, priceLabel: label(rate, amount), pricePerNight: null, nightlyPriceLabel: null,
    academicYear: '2027/28', priceSourceUrl: rate.source, priceConfidence: amount === null ? null : 'published',
    pricingBasis: 'Vita Student 2027/28 published rates', sourceRent: undefined }
}

export function vitaPropertyRate<T extends Omit<AccommodationListingRecord, 'roomTypes'>>(property: T): T {
  const rate = rates[property.slug]
  if (!rate || property.provider !== 'vita-student') return property
  return { ...property, propertyPriceFrom: rate.fromAmount, propertyPriceLabel: label(rate, rate.fromAmount),
    propertyPriceConfidence: rate.fromAmount === null ? null : 'published', propertyPriceSourceUrl: rate.source,
    propertyPricingBasis: 'Vita Student 2027/28 published starting rent' }
}
