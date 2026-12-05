import { createServer } from 'node:http'

const propertySlug = 'london-vita-student-lewisham'
const extraProperties = Array.from({ length: 18 }, (_, index) => `fixture-property-${index}`)
const properties = [propertySlug, ...extraProperties].map((slug, index) => ({
  id: String(index), slug, city: 'London', weekly_gbp: 260, payload: {
    key: slug, slug, city: 'London', country: 'United Kingdom', provider: 'vita-student',
    name: index === 0 ? 'Vita Student Lewisham' : `Fixture Property ${index}`,
    description: 'Student accommodation in London', address: null, gallery: [],
    amenities: [], inclusions: [], roomFeatures: [], contractTerms: [], universities: [], buildings: [],
    depositNote: null, distance: null, photoSourceUrl: null, coverImage: null,
  },
}))
properties.push({
  id: 'alias', slug: 'fixture-property-alias', city: 'London', weekly_gbp: 260,
  payload: { ...properties[0].payload, slug: 'fixture-property-alias', redirectPropertySlug: propertySlug },
})
properties.push({
  id: 'manchester-vita', slug: 'manchester-first-street', city: 'Manchester', weekly_gbp: 280,
  payload: { ...properties[0].payload, key: 'manchester-first-street', slug: 'manchester-first-street', city: 'Manchester', name: 'First Street', provider: 'vita-student' },
})
const stacey = [
  ['stacey-mitte-berlin', 'Berlin', 'STACEY Mitte'],
  ['stacey-moabit-berlin', 'Berlin', 'STACEY Moabit'],
  ['stacey-alster-hamburg', 'Hamburg', 'STACEY Alster'],
  ['stacey-downtown-hamburg', 'Hamburg', 'STACEY Downtown'],
  ['stacey-eimsbuttel-hamburg', 'Hamburg', 'STACEY Eimsbüttel'],
  ['stacey-eppendorf-hamburg', 'Hamburg', 'STACEY Eppendorf'],
  ['stacey-muhlenkamp-hamburg', 'Hamburg', 'STACEY Mühlenkamp'],
  ['stacey-st-pauli-hamburg', 'Hamburg', 'STACEY St. Pauli'],
  ['stacey-vallendar-vallendar', 'Vallendar', 'STACEY Vallendar'],
]
if (!process.env.EMPTY_STACEY) {
  for (const [slug, city, name] of stacey) {
    properties.push({
      id: slug, slug, city, weekly_gbp: null,
      payload: {
        ...properties[0].payload, key: slug, slug, city, country: 'Germany', provider: 'stacey', name,
        propertyPriceLabel: '€800/month', coverImage: '/images/city-hamburg.png',
      },
    })
  }
  properties.push({
    id: 'stacey-alias', slug: 'stacey-alias', city: 'Berlin', weekly_gbp: null,
    payload: { ...properties.at(-1).payload, slug: 'stacey-alias', redirectPropertySlug: 'stacey-mitte-berlin' },
  })
}
for (const [slug, city, name] of [
  ['homes-for-students-atlas-house-exeter', 'Exeter', 'Atlas House'],
  ['homes-for-students-hollingbury-house-brighton', 'Brighton', 'Hollingbury House'],
  ['homes-for-students-st-leonards-house-lancaster', 'Lancaster', 'St Leonard’s House'],
]) {
  properties.push({
    id: slug, slug, city, weekly_gbp: null,
    payload: { ...properties[0].payload, key: slug, slug, city, provider: 'homes-for-students', name },
  })
}
for (const row of properties) row.country = row.payload.country
for (const [provider, city, country] of [['iglu','Sydney','Australia'],['leevin-stay','Dublin','Ireland'],['neonwood','Berlin','Germany'],['scraye','London','United Kingdom'],['study-inn','Birmingham','United Kingdom']]) {
  const slug = `fixture-${provider}`
  properties.push({ id: slug, slug, city, country, weekly_gbp: null, payload: { ...properties[0].payload, key: slug, slug, city, country, provider, name: `Example ${provider}` } })
}
// A second city extends this provider beyond the general catalogue page size.
for (let index = 0; index < 20; index++) {
  const slug = `fixture-leevin-cork-${index}`
  properties.push({
    id: slug, slug, city: 'Cork', country: 'Ireland', weekly_gbp: null,
    payload: { ...properties[0].payload, key: slug, slug, name: `Cork house ${index}`, city: 'Cork', country: 'Ireland', provider: 'leevin-stay' },
  })
}
properties.push({id:'fixture-wrong-country', slug:'fixture-wrong-country', city:'Berlin', country:'United Kingdom', weekly_gbp:null, payload:{...properties[0].payload, slug:'fixture-wrong-country', city:'Berlin', country:'United Kingdom'}})
const rooms = properties.filter((property) => property.id !== 'alias').map((property) => ({
  id: property.id, slug: `${property.slug}--classic`, property_id: property.id, weekly_gbp: 260,
  ha_catalogue_properties: property,
  payload: { name: 'Classic', image: null, images: [], priceFrom: 260, pricePerNight: null, priceLabel: '£260/week', available: null, status: null, minimumOccupancy: null, maximumOccupancy: null, academicYear: null },
}))

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const table = url.pathname.split('/').at(-1)
  if (table !== 'ha_catalogue_rooms' && table !== 'ha_catalogue_properties') {
    res.writeHead(404).end('Unknown fixture table')
    return
  }
  let rows = table === 'ha_catalogue_rooms' ? rooms : properties
  for (const [key, value] of url.searchParams) {
    if (value.startsWith('eq.')) {
      const target = value.slice(3)
      if (key.endsWith('provider')) {
        rows = rows.filter((row) => (row.ha_catalogue_properties ?? row).payload.provider === target)
      } else if (key === 'ha_catalogue_properties.city') {
        rows = rows.filter((row) => row.ha_catalogue_properties?.city === target)
      } else {
        rows = rows.filter((row) => (key in row ? row[key] : row.ha_catalogue_properties?.[key]) === target)
      }
    }
    if (value.startsWith('in.(')) {
      const targets = value.slice(4,-1).split(',')
      rows = rows.filter((row) => targets.includes(row[key]))
    }
    if (key === 'payload->>redirectPropertySlug') rows = rows.filter((row) => !row.payload.redirectPropertySlug)
  }
  const total = rows.length
  const start = Number(url.searchParams.get('offset') ?? 0)
  const limit = Number(url.searchParams.get('limit') ?? rows.length)
  rows = rows.slice(start, start + limit)
  res.setHeader('content-range', rows.length ? `${start}-${start + rows.length - 1}/${total}` : `*/${total}`)
  res.setHeader('content-type', 'application/json')
  const expectObject = (req.headers.accept ?? '').includes('vnd.pgrst.object')
  res.end(JSON.stringify(expectObject ? rows[0] ?? null : rows))
}).listen(Number(process.env.FIXTURE_PORT ?? 3660), '127.0.0.1')
