import { catalogueProperty, catalogueRoom } from '../catalogue-server'
import { notFound, permanentRedirect } from 'next/navigation'
import { propertyPath, roomPath } from '../canonical'

type LegacyAccommodationPageProps = {
  params: Promise<{ slug: string }>
}

export default async function LegacyAccommodationPage({ params }: LegacyAccommodationPageProps) {
  const { slug } = await params
  const property = await catalogueProperty(slug)
  if (property) permanentRedirect(propertyPath(property.slug))

  const room = await catalogueRoom(slug)
  if (room) permanentRedirect(roomPath(room.slug))
  notFound()
}
