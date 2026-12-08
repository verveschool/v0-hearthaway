import { catalogueProperty, catalogueRoom } from '../catalogue-server'
import { notFound, permanentRedirect } from 'next/navigation'
import { propertyPath, roomPath } from '../canonical'

// Historical catalogue slugs mapped to matching current inventory. Only explicit,
// verified aliases are included; missing or retired properties remain 404s.
const legacyPropertySlugs: Readonly<Record<string, string>> = {
  'iglu-broadway': 'sydney-broadway',
  'iglu-central-park': 'sydney-central-park',
  'iglu-chatswood': 'sydney-chatswood',
  'iglu-flagstaff-gardens': 'melbourne-flagstaff-gardens',
  'iglu-flagstaff-station': 'melbourne-flagstaff-station',
  'iglu-kelvin-grove': 'brisbane-kelvin-grove',
  'iglu-melbourne-central': 'melbourne-melbourne-central',
  'iglu-melbourne-city': 'melbourne-melbourne-city',
  'iglu-redfern': 'sydney-redfern',
  'iglu-south-yarra': 'melbourne-south-yarra',
  'iglu-summer-hill': 'sydney-summer-hill',
  'iglu-waterloo': 'sydney-waterloo',
  'neon-wood-berlin-frankfurter-tor': 'neonwood-berlin-frankfurter-tor',
  'neon-wood-cologne-k115': 'neonwood-cologne-k115',
  'neon-wood-frankfurt-riedberg': 'neonwood-frankfurt-riedberg',
  'neon-wood-tu3': 'neonwood-tu3',
  'vita-student-bruce-street': 'belfast-belfast-bruce-street',
  'vita-student-new-gough-street': 'birmingham-birmingham-gough-street',
  'vita-student-zed-alley': 'bristol-zed-alley',
  'vita-student-copper-towers': 'coventry-coventry-copper-towers',
  'vita-student-warwick-cannon-park': 'coventry-warwick-cannon-park',
  'vita-student-new-waverley': 'edinburgh-edinburgh-new-waverley',
  'vita-student-iona-street': 'edinburgh-edinburgh-iona-street',
  'vita-student-circle-square': 'manchester-vita-student-manchester-circle-square',
  'vita-student-first-street': 'manchester-first-street',
  'vita-student-new-leazes-park': 'newcastle-newcastle-leazes-park',
  'vita-student-telephone-house': 'sheffield-telephone-house',
  'vita-student-pedralbes': 'barcelona-vita-student-pedralbes',
  'vita-student-poblenou': 'barcelona-vita-student-poblenou',
  'vita-student-new-oria': 'madrid-madrid-oria',
}

type LegacyAccommodationPageProps = {
  params: Promise<{ slug: string }>
}

export default async function LegacyAccommodationPage({ params }: LegacyAccommodationPageProps) {
  const { slug } = await params
  const targetSlug = Object.hasOwn(legacyPropertySlugs, slug) ? legacyPropertySlugs[slug] : slug
  const property = await catalogueProperty(targetSlug)
  if (property) permanentRedirect(propertyPath(property.slug))

  const room = await catalogueRoom(slug)
  if (room) permanentRedirect(roomPath(room.slug))
  notFound()
}
