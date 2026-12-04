import type { MetadataRoute } from 'next'
import { countries } from '@/lib/country-data'
import { cities, universities } from '@/lib/place-data'
import { getMovingAbroadHref, movingAbroadArticles } from '@/lib/moving-abroad-data'
import { accommodationListings, accommodationRoomListings } from '@/app/accommodation/listing-data'

import { siteOrigin } from '@/lib/site-origin'
import { propertyPath, roomPath } from '@/app/accommodation/canonical'

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    '',
    '/universities',
    '/cities',
    '/about',
    '/how-it-works',
    '/moving-abroad',
    '/get-matched',
    '/accommodation',
    '/accommodation/rooms',
    '/partners',
    '/providers/stacey',
    '/careers',
    '/contact',
    '/privacy',
    '/terms',
    '/cookies',
  ]

  const countryRoutes = countries.map((country) => `/${country.slug}`)
  const resourceDates = new Map(movingAbroadArticles.map((article) => [getMovingAbroadHref(article.slug), article.reviewedOn]))
  const cityRoutes = cities.map((city) => `/cities/${city.slug}`)
  const universityRoutes = universities.map((university) => `/universities/${university.slug}`)
  const accommodationRoutes = [
    ...accommodationListings.map((property) => propertyPath(property.slug)),
    ...accommodationRoomListings.map((room) => roomPath(room.slug)),
  ]

  const allRoutes = Array.from(new Set([
    ...staticRoutes,
    ...countryRoutes,
    ...resourceDates.keys(),
    ...cityRoutes,
    ...universityRoutes,
    ...accommodationRoutes,
  ]))

  return allRoutes.map((route) => ({
    url: `${siteOrigin}${route}`,
    lastModified: resourceDates.has(route) ? resourceDates.get(route) : new Date(),
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route.startsWith('/accommodation') ? 0.9 : route.startsWith('/universities') || route.startsWith('/cities') ? 0.8 : 0.7,
  }))
}
