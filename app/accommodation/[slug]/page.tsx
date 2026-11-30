import { catalogueProperty, catalogueRoom } from '../catalogue-server'
import { notFound, redirect } from 'next/navigation'

type LegacyAccommodationPageProps = {
  params: Promise<{ slug: string }>
}

export default async function LegacyAccommodationPage({ params }: LegacyAccommodationPageProps) {
  const { slug } = await params
  if (await catalogueProperty(slug)) {
    redirect(`/accommodation/property/${slug}`)
  }
  if (await catalogueRoom(slug)) {
    redirect(`/accommodation/rooms/${slug}`)
  }
  notFound()
}
