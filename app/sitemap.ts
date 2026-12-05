import type { MetadataRoute } from 'next'
import { countries } from '@/lib/country-data'
import { cities, universities } from '@/lib/place-data'
import { providerPages } from '@/lib/provider-pages'
import { getMovingAbroadHref, movingAbroadArticles } from '@/lib/moving-abroad-data'
import { cataloguePublishedSlugs } from '@/app/accommodation/catalogue-server'

import { siteOrigin } from '@/lib/site-origin'
import { propertyPath, roomPath } from '@/app/accommodation/canonical'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { propertySlugs, roomSlugs } = await cataloguePublishedSlugs()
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
    '/providers/vita-student',
    ...providerPages.map(({ slug }) => `/providers/${slug}`),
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
    ...propertySlugs.map((slug) => propertyPath(slug)),
    ...roomSlugs.map((slug) => roomPath(slug)),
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
