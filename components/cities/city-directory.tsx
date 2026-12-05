'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { CityPlace } from '@/lib/place-data'
import type { CountryPlace } from '@/lib/country-data'
import { ukCityPhotos } from '@/lib/uk-city-photos'

type CountryLink = Pick<CountryPlace, 'name' | 'slug'>

export default function CityDirectory({ cities, countries }: { cities: CityPlace[]; countries: CountryLink[] }) {
  const [query, setQuery] = useState('')
  const groups = useMemo(() => {
    const uniqueCities = new Map<string, CityPlace>()
    const search = query.trim().toLocaleLowerCase()
    for (const city of cities) {
      if (!uniqueCities.has(city.slug)) uniqueCities.set(city.slug, city)
    }
    const result = new Map<string, CityPlace[]>()
    for (const city of uniqueCities.values()) {
      if (search && !`${city.name} ${city.country}`.toLocaleLowerCase().includes(search)) continue
      const group = result.get(city.country) ?? []
      group.push(city)
      result.set(city.country, group)
    }
    return [...result.entries()]
  }, [cities, query])

  return (
    <>
      <div className="mb-10 max-w-xl">
        <label htmlFor="city-search" className="mb-2 block text-sm font-bold text-[#1A1A1A]">Search by city or country</label>
        <input id="city-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try Manchester or Germany" className="min-h-12 w-full rounded-xl border border-[#D8D5CE] bg-white px-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#00319D]" />
      </div>
      {groups.length === 0 ? <p role="status" className="text-[#4C4A45]">No cities match your search. Try a different city or country.</p> : null}
      {groups.map(([country, countryCities]) => {
        const countrySlug = countries.find((place) => place.name === country)?.slug
        return (
          <section key={country} className="mb-16" aria-label={country}>
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-heading text-2xl font-bold text-[#1A1A1A]">{country}</h2>
              {countrySlug ? <Link href={`/${countrySlug}`} className="text-sm font-semibold text-[#00319D] underline decoration-[#FCC20A] underline-offset-4">Explore {country}</Link> : null}
            </div>
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {countryCities.map((city) => {
                const photo = ukCityPhotos[city.slug]
                return (
                  <li key={city.slug} className="overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white">
                    <Link href={`/cities/${city.slug}`} className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00319D]">
                      <div className="relative h-44 overflow-hidden bg-[#E8E6E1]">
                        {city.image ? <Image src={photo?.src ?? city.image} alt="" fill className="object-cover transition-transform duration-300 group-hover:scale-105" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" /> : <div className="flex h-full items-center justify-center bg-[#00319D] px-4 font-heading text-xl font-bold text-white">{city.name}</div>}
                      </div>
                      <div className="p-5">
                        <h3 className="font-heading text-xl font-bold text-[#1A1A1A] group-hover:text-[#00319D]">{city.name}</h3>
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#4C4A45]">{city.description.charAt(0).toUpperCase() + city.description.slice(1)}</p>
                        <span className="mt-4 inline-block text-sm font-semibold text-[#00319D]">Explore {city.name} →</span>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      <details className="mb-10 text-sm text-[#4C4A45]">
        <summary className="cursor-pointer font-semibold text-[#00319D]">UK city photo credits</summary>
        <ul className="mt-3 space-y-2">
          {Object.entries(ukCityPhotos).map(([city, photo]) => (
            <li key={city}>{photo.credit} · <a href={photo.source} target="_blank" rel="noopener noreferrer" className="text-[#00319D] underline">Photo</a> · <a href={photo.license} target="_blank" rel="noopener noreferrer" className="text-[#00319D] underline">Licence</a> · resized and cropped for display</li>
          ))}
        </ul>
      </details>
    </>
  )
}
