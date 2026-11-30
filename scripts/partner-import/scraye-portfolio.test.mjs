import test from 'node:test'
import assert from 'node:assert/strict'
import { acceptPage, mapScrayeGallery } from './scraye-portfolio.mjs'

test('moving totals and repeated identities never advance the cursor', () => {
  const url = 'https://agents.scraye.com/listings/abc'
  const seen = new Map()
  acceptPage({start: 1, end: 1, total: 2, urls: [url]}, 2, seen)
  assert.throws(() => acceptPage({start: 2, end: 2, total: 3, urls: [url]}, 2, seen), /count/)
  assert.throws(() => acceptPage({start: 2, end: 2, total: 2, urls: [url+'?ref=another']}, 2, seen), /Duplicate/)
  assert.equal(seen.size, 1)
})

test('full-gallery capture retains unit, building and floor-plan ownership and preserves the evidence', () => {
  const images = ['Building', 'Bedroom', 'Floor Plan'].map((alt, i) => ({ url: String(i), alt }))
  const record = { external_id: 'unit', images, rooms: [{ external_id: 'unit', images: [] }] }
  const mapped = mapScrayeGallery(record)
  assert.deepEqual(mapped.images, images.slice(0, 1))
  assert.deepEqual(mapped.rooms[0].images, images.slice(1))
  assert.deepEqual(mapScrayeGallery({ ...record, media_disclaimer: 'Another flat' }).rooms[0].images, [])
  assert.equal(record.images.length, 3)
  assert.deepEqual(record.rooms[0].images, [])
})
