import { createHash } from 'node:crypto'

export function projectHomesForStudents(manifest, slugs) {
  if (manifest?.review_only === true || manifest?.partner !== 'homes-for-students' || manifest.complete !== true || !Array.isArray(manifest.properties)) {
    throw new Error('Expected a complete Homes for Students manifest')
  }
  const observed = manifest.observed_at?.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(observed ?? '')) throw new Error('Missing observation date')
  const keys = new Set()
  return manifest.properties.map(property => {
    const slug = slugs[property.external_id]
    if (!slug || keys.has(property.external_id)) throw new Error('Missing or duplicate reviewed building identity')
    keys.add(property.external_id)
    const rooms = property.rooms.map(room => {
      const id = createHash('sha256').update(room.external_id).digest('hex').slice(0, 20)
      const valid = room.offers.filter(offer => offer.status === 'available' && offer.price_minor > 0 &&
        offer.currency === 'GBP' && offer.period === 'week' && offer.start_date && offer.end_date && offer.end_date >= observed)
        .sort((a, b) => a.price_minor - b.price_minor)
      const rent = valid[0] ? { amountMinor: valid[0].price_minor, currency: 'GBP', period: 'week' } : undefined
      const images = room.images.map(image => image.url)
      return {
        sourceObservedAt: manifest.observed_at, sourceId: room.external_id, catalogueSlug: slug + '--' + id, name: room.name,
        description: room.description, image: images[0] ?? null, images, cardCoverUrl: images[0] ?? null,
        priceFrom: rent ? rent.amountMinor / 100 : null, pricePerNight: null,
        priceLabel: rent ? '£' + rent.amountMinor / 100 + '/week' : null,
        available: null, status: valid.length ? 'available' : 'unknown',
        minimumOccupancy: null, maximumOccupancy: null, academicYear: null, features: [],
        partnerOffers: room.offers.map(offer => ({
          id: offer.external_id,
          rent: offer.price_minor === null ? null : { amountMinor: offer.price_minor, currency: offer.currency, period: offer.period },
          conditions: offer.conditions, startDate: offer.start_date, endDate: offer.end_date, availability: offer.status,
        })),
        ...(rent ? { sourceRent: rent, priceConfidence: 'indicative',
          pricingBasis: 'Last checked ' + observed + '. Confirm current price and availability.' } : {}),
      }
    })
    if (new Set(rooms.map(room => room.catalogueSlug)).size !== rooms.length) throw new Error('Duplicate room identity')
    const prices = rooms.map(room => room.priceFrom).filter(price => price !== null).sort((a, b) => a - b)
    const price = prices[0] ?? null
    const gallery = property.images.map(image => image.url)
    return {
      sourceObservedAt: manifest.observed_at, slug, key: property.external_id, provider: 'homes-for-students', city: property.city, country: 'United Kingdom',
      name: property.name, address: property.address, description: property.description,
      coverImage: gallery[0] ?? null, cardCoverUrl: gallery[0] ?? null, gallery,
      buildings: [{ name: property.name, address: property.address, postcode: property.postcode, unitsAvailable: null }],
      amenities: [], inclusions: [], roomFeatures: [], contractTerms: [], depositNote: null, distance: null,
      universities: [], photoSourceUrl: null, sourceUrl: null, propertyPriceFrom: price,
      propertyPriceLabel: price === null ? null : '£' + price + '/week', rooms,
    }
  })
}
