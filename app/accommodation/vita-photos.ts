import photos from './vita-photo-sources.json'
import type { AccommodationListingRecord, AccommodationRoomRecord } from './listing-data'

type Property = Omit<AccommodationListingRecord, 'roomTypes'>
type VitaPhotos = { gallery: string[]; rooms: Record<string, string>; roomGalleries?: Record<string, string[]>; superseded?: string[] }
const byProperty: Record<string, VitaPhotos> = photos

export function withVitaRoomPhoto(propertySlug: string, room: AccommodationRoomRecord): AccommodationRoomRecord {
  const category = room.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
  const source = byProperty[propertySlug]
  const gallery = source?.roomGalleries?.[category]
  if (gallery) return { ...room, image: gallery[0] ?? null, images: gallery, cardCoverUrl: gallery[0] ?? null }
  const image = source?.rooms[category]
  if (!image) return room
  const retained = room.images.filter(url => !source.superseded?.includes(url))
  return { ...room, image, images: [...new Set([image, ...retained])] }
}

export function withVitaPropertyPhotos<T extends Property>(property: T): T {
  const source = byProperty[property.slug]
  if (property.provider !== 'vita-student' || !source) return property
  const retained = property.gallery.filter(url => !source.superseded?.includes(url))
  return { ...property, coverImage: source.gallery[0], gallery: [...new Set([...source.gallery, ...retained])] }
}
