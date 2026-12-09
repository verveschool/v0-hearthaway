import test from 'node:test'
import assert from 'node:assert/strict'
import { projectHomesForStudents } from './sturents-hfs-projection.mjs'

const offer = { external_id: 'term', price_minor: 22000, currency: 'GBP', period: 'week', start_date: '2027-09-01', end_date: '2028-08-01', status: 'available', conditions: [] }
const property = { external_id: 'building-1', city: 'Exeter', name: 'Atlas House', address: 'Heavitree Road', postcode: 'EX1 2FR', description: null, images: [{ url: 'https://public.sturents.com/one.jpg' }], rooms: [{ external_id: 'source-room-1', name: 'Studio', description: null, images: [{ url: 'https://public.sturents.com/two.jpg' }], offers: [offer] }] }
const manifest = { partner: 'homes-for-students', complete: true, observed_at: '2026-12-05T10:00:00Z', properties: [property] }
const slugs = { 'building-1': 'homes-for-students-atlas-house-exeter' }

test('stable room identity and source image survive a rate change', () => {
  const first = projectHomesForStudents(manifest, slugs)
  const changed = structuredClone(manifest)
  changed.properties[0].rooms[0].offers[0].price_minor = 23000
  const second = projectHomesForStudents(changed, slugs)
  assert.equal(first[0].rooms[0].catalogueSlug, second[0].rooms[0].catalogueSlug)
  assert.equal(second[0].rooms[0].sourceRent.amountMinor, 23000)
  assert.equal(second[0].rooms[0].images[0], 'https://public.sturents.com/two.jpg')
})

test('expired and unavailable rates are not selected', () => {
  const changed = structuredClone(manifest)
  changed.properties[0].rooms[0].offers = [
    { ...offer, end_date: '2026-11-01' },
    { ...offer, external_id: 'disabled', status: 'unavailable' },
  ]
  const room = projectHomesForStudents(changed, slugs)[0].rooms[0]
  assert.equal(room.priceFrom, null)
  assert.equal(room.sourceRent, undefined)
})

test('unknown buildings and duplicate room identities fail closed', () => {
  assert.throws(() => projectHomesForStudents(manifest, {}), /building identity/)
  const duplicate = structuredClone(manifest)
  duplicate.properties[0].rooms.push(structuredClone(duplicate.properties[0].rooms[0]))
  assert.throws(() => projectHomesForStudents(duplicate, slugs), /Duplicate room identity/)
})


test('discovery snapshots cannot enter the production projection', () => {
  assert.throws(() => projectHomesForStudents({ ...manifest, review_only: true }, slugs), /complete Homes/)
})
