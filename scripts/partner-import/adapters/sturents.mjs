import { canonicalHash } from '../core.mjs'

function money(value) {
  if (value == null) return null
  const minor = Math.round(value * 100)
  if (typeof value !== 'number' || !Number.isSafeInteger(minor) || minor < 0 || minor / 100 !== value) {
    throw new Error('Invalid StuRents GBP amount')
  }
  return minor
}

function inventory(property) {
  if (typeof property.disabled !== 'boolean') throw new Error('StuRents property is missing its disabled flag')
  if (!['pbsa', 'house'].includes(property.designation)) throw new Error('Unsupported StuRents property designation')
  if (property.designation === 'house') return null
  const { quantity, quantity_available: available } = property
  if (!Number.isSafeInteger(quantity) || !Number.isSafeInteger(available) || available < 0 || available > quantity) {
    throw new Error('Invalid StuRents PBSA inventory')
  }
  return available
}

const byId = (a, b) => a.external_id.localeCompare(b.external_id, 'en')

function propertyManifest(landlord, property, observedAt) {
  const available = inventory(property)
  const { address, room_details: roomDetails, contracts, property_id: id } = property
  if (address?.country !== 'GB') throw new Error('StuRents V2 mapping currently supports UK/GBP inventory')
  if (!Array.isArray(roomDetails) || !Array.isArray(contracts) ||
      (property.contracts_disabled != null && !Array.isArray(property.contracts_disabled))) {
    throw new Error('StuRents property is missing rooms or contracts')
  }
  const street = [address.property_number, address.road_name].filter(Boolean).join(' ')
  const name = address.property_name?.trim() || street
  const sourceUrl = new URL('https://sturents.com/api/properties')
  sourceUrl.searchParams.set('version', '2')
  sourceUrl.searchParams.set('landlord', landlord)
  // Private source locator: this fragment identifies the record within the endpoint's paginated results.
  sourceUrl.hash = 'property_id=' + encodeURIComponent(id)

  const type = property.room_type?.trim()
  const units = roomDetails.length ? roomDetails : [{
    room_id: null,
    room_name: available === null ? name : type,
  }]
  const rooms = units.map(room => {
    if (roomDetails.length && (typeof room.room_id !== 'string' || !room.room_id.trim())) {
      throw new Error('StuRents room is missing a stable ID')
    }
    if (!room.room_name?.trim()) throw new Error('StuRents rentable unit is missing its name')
    return {
      external_id: room.room_id == null ? 'listing-unit' : 'room:' + room.room_id,
      name: room.room_name,
      description: [
        room.floor && 'Floor: ' + room.floor,
        room.floor_space > 0 && 'Floor area: ' + room.floor_space + ' m²',
        room.ensuite === true && 'En suite',
        room.disabled_access === true && 'Accessible',
      ].filter(Boolean).join('\n') || null,
      images: [], offers: [],
    }
  })
  for (const [terms, disabled] of [[contracts, false], [property.contracts_disabled ?? [], true]]) {
    for (const contract of terms) {
      if (!Array.isArray(contract.prices) || !contract.prices.length) throw new Error('StuRents contract is missing its prices')
      for (const price of contract.prices) {
        const label = price.room_name?.trim()
        const named = label ? rooms.filter(room => room.name.trim() === label) : []
        const room = named.length === 1 ? named[0] :
          rooms.length === 1 && (!label || (!roomDetails.length && label === type)) ? rooms[0] : null
        if (!room) throw new Error('StuRents contract price could not be matched to exactly one rentable unit')
        const deposit = money(price.deposit_per_person)
        const fee = money(price.fee_per_person)
        const conditions = [
          contract.title,
          contract.min_contract_days > 0 && 'Minimum stay: ' + contract.min_contract_days + ' days',
          deposit !== null && 'Deposit per person (GBP minor units): ' + deposit,
          fee !== null && 'Fee per person (GBP minor units): ' + fee,
          ...Object.entries(contract.utilities ?? {}).filter(([, included]) => included === true)
            .sort(([a], [b]) => a.localeCompare(b, 'en')).map(([utility]) => 'Included: ' + utility),
          ...(contract.restrictions ?? []).map(restriction => restriction.terms).filter(Boolean),
        ].filter(Boolean)
        room.offers.push({
          // V2 does not document a contract ID. Rent, stock and booking URL are mutable.
          external_id: 'term:' + canonicalHash([contract.title?.trim() ?? '', contract.start_date || null,
            contract.end_date || null, contract.min_contract_days ?? null]),
          price_minor: money(price.price_per_person_per_week),
          currency: 'GBP', period: 'week', observed_at: observedAt,
          start_date: contract.start_date || null,
          end_date: contract.end_date || null,
          status: disabled || property.disabled || available === 0 ? 'unavailable' :
            contract.restricted ? 'restricted' : available !== null && !roomDetails.length ? 'available' : 'unknown',
          conditions,
        })
      }
    }
  }

  return {
    external_id: 'sturents:' + canonicalHash([landlord, id]),
    source_url: sourceUrl.href,
    listing_reference: id,
    name, address: [address.property_name, street].filter(Boolean).join(', '),
    postcode: address.postcode, city: address.city, country: address.country,
    description: property.description?.trim() || null,
    property_facts: [
      'Designation: ' + property.designation,
      'Listing disabled: ' + property.disabled,
      type && 'Room type: ' + type,
      available !== null && 'Room type stock: ' + available + ' of ' + property.quantity,
      property.coordinates && 'Coordinates: ' + property.coordinates.lat + ', ' + property.coordinates.lng,
      ...(property.facilities ?? []).slice().sort(),
    ].filter(Boolean).join('\n'),
    images: (property.media?.photos ?? []).map(photo => ({ url: photo.photo, alt: photo.caption?.trim() || null })),
    rooms: rooms.sort(byId).map(room => ({ ...room, offers: room.offers.sort(byId) })),
  }
}

export function sturentsManifest(accounts, partner, observedAt, expectedCount) {
  const properties = accounts.flatMap(({ landlord, pages }) => pages.flatMap(page =>
    page.properties.map(property => propertyManifest(landlord, property, observedAt)))).sort(byId)
  return {
    schema_version: 1, partner, complete: true, expected_count: expectedCount, observed_at: observedAt, properties,
  }
}

export function sturentsChanges(report, previous) {
  const hashes = Object.fromEntries(report.items.map(item => [item.external_id, item.payload_hash]))
  const added = Object.keys(hashes).filter(id => !Object.hasOwn(previous, id))
  const changed = Object.keys(hashes).filter(id => Object.hasOwn(previous, id) && previous[id] !== hashes[id])
  const missing = Object.keys(previous).filter(id => !Object.hasOwn(hashes, id))
  return { hashes, added, changed, missing }
}
