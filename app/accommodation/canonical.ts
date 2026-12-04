export function propertyPath(slug: string) {
  return `/accommodation/property/${encodeURIComponent(slug)}`
}

export function roomPath(slug: string) {
  return `/accommodation/rooms/${encodeURIComponent(slug)}`
}

export async function catalogueIndexAlternates(
  path: '/accommodation' | '/accommodation/rooms',
  page: string | undefined,
  filtered: boolean,
  getPage: (page: string) => Promise<{ current: number }>,
) {
  // Filter and sort results consolidate to the index. Unfiltered pagination
  // keeps its own URLs so links to later properties and rooms stay discoverable.
  const current = !filtered && page && /^\d+$/.test(page) && Number(page) > 1
    ? (await getPage(page)).current
    : 1

  return { canonical: current > 1 ? `${path}?page=${current}` : path }
}
