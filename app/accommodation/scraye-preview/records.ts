import 'server-only'
import { scrayePreviewEnabled } from '@/lib/scraye-preview'
import type { AccommodationRoomListing } from '../listing-data'
import { buildPilotProperties, capturedProperties } from './projection'

export function pilotProperties() {
  return scrayePreviewEnabled ? [...buildPilotProperties(), ...capturedProperties()] : []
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
