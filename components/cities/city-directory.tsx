'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { CityPlace } from '@/lib/place-data'

export default function CityDirectory({ cities }: { cities: CityPlace[] }) {
  const [query, setQuery] = useState('')
  const matches = [...new Map(cities.map(city => [city.slug, city])).values()]
    .filter(city => city.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
  return <>
    <label className="block max-w-xl font-semibold">Search cities
      <input type="search" value={query} onChange={event => setQuery(event.target.value)}
        className="mt-2 block min-h-12 w-full rounded-xl border px-4 focus-visible:ring-2" />
    </label>
    <ul className="my-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {matches.map(city => <li key={city.slug}>
        <Link href={`/cities/${city.slug}`} className="block h-full rounded-xl border p-4 hover:bg-[#F7F6F3] focus-visible:ring-2">
          <span className="block font-bold">{city.name}</span>
          <span className="block text-sm text-[#4C4A45]">{city.country}</span>
        </Link>
      </li>)}
    </ul>
    {!matches.length && <p role="status">No cities match your search.</p>}
  </>
}
