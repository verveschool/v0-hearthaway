import legacyCovers from './legacy-card-covers.json'

const covers: Record<string, {url: string; fingerprint: string} | null> = legacyCovers

export function cardCover(slug: string, assigned?: string | null) {
  return assigned === undefined ? covers[slug]?.url ?? null : assigned
}
