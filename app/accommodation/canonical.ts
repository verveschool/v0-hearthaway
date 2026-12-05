export function propertyPath(slug: string) {
  return `/accommodation/property/${encodeURIComponent(slug)}`
}

export function roomPath(slug: string) {
  return `/accommodation/rooms/${encodeURIComponent(slug)}`
}

export function catalogueIndexAlternates(
  path: '/accommodation' | '/accommodation/rooms',
  current: number,
  filters: { provider?: string; city?: string; query?: string; sort?: string },
) {
  const params = new URLSearchParams()
  if (filters.provider) params.set('provider', filters.provider)
  if (filters.city) params.set('city', filters.city)
  if (filters.query) params.set('query', filters.query)
  if (filters.sort === 'price-asc' || filters.sort === 'price-desc') params.set('sort', filters.sort)
  if (current > 1) params.set('page', String(current))
  const suffix = params.toString()
  return { canonical: suffix ? `${path}?${suffix}` : path }
}
