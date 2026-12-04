export const providerPages = [
  { slug: 'iglu', name: 'Iglu', catalogue: 'iglu' },
  { slug: 'leevin-stay', name: 'Leevin Stay', catalogue: 'leevin-stay' },
  { slug: 'neon-wood', name: 'Neon Wood and Tannhaus', catalogue: 'neonwood', filter: 'neon-wood' },
  { slug: 'scraye', name: 'Scraye', catalogue: 'scraye' },
  { slug: 'study-inn', name: 'Study Inn', catalogue: 'study-inn' },
] as const

export function getProviderPage(slug: string) {
  return providerPages.find((provider) => provider.slug === slug)
}
