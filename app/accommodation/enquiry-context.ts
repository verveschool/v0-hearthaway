import { catalogueProperty, catalogueRoom } from './catalogue-server'

export async function getEnquiryContext(propertySlug?: string, roomSlug?: string) {
  const entry = roomSlug && roomSlug.length <= 250
    ? await catalogueRoom(roomSlug)
    : undefined
  const property = roomSlug ? entry?.property : propertySlug && propertySlug.length <= 250
    ? await catalogueProperty(propertySlug)
    : undefined
  if (!property) return undefined
  return {
    propertySlug: property.slug,
    propertyName: property.name,
    city: property.city,
    country: property.country,
    roomSlug: entry?.slug,
    roomName: entry?.room.name,
  }
}

export type EnquiryContext = NonNullable<Awaited<ReturnType<typeof getEnquiryContext>>>
