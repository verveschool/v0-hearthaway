import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { auditManifest } from './core.mjs'
import { captureSturents, discoverSturentsAccounts, sturentsClient } from './adapters/sturents-client.mjs'
import { sturentsChanges, sturentsManifest } from './adapters/sturents.mjs'
import { syncSturents } from './sturents-sync.mjs'
import { planHfsImport } from './sturents-hfs-plan.mjs'

const partner = 'homes-for-students'
const configPath = new URL('./configs/homes-for-students.json', import.meta.url)
const config = JSON.parse(await readFile(configPath, 'utf8'))
const operator = { partner, company_id: 'company', landlord_ids: ['A', 'B'], expected_count: 3 }
const observed = '2026-01-01T00:00:00.000Z'
const summary = ['C', 'A', 'B'].map(landlord => ({ landlord, company: 'company' }))

function listing(id, quantity = 4) {
  return {
    property_id: id, designation: 'pbsa', disabled: false,
    address: { country: 'GB', city: 'York', property_name: 'Example ' + id, road_name: 'Example Road', postcode: 'YO1 1AA' },
    room_type: 'Studio', room_details: [], quantity: 10, quantity_available: quantity,
    media: { photos: [
      { photo: 'https://public.sturents.com/photos/1.jpg', caption: 'Cover' },
      { photo: 'https://public.sturents.com/photos/2.jpg', caption: 'Second' },
    ] },
    contracts: [{
      title: 'Academic year', start_date: '2026-09-01', end_date: '2027-07-01',
      min_contract_days: 180, restricted: false, utilities: { water: true },
      prices: [{ price_per_person_per_week: 180.25, deposit_per_person: 0, fee_per_person: 10 }],
    }],
  }
}

const page = (properties, current = 1, pages = 1) => ({
  version: '2', properties, pagination: { current, pages, ...(current < pages ? { next: current + 1 } : {}) },
})

async function directory(t) {
  const root = await mkdtemp(join(tmpdir(), 'ha-sturents-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}

test('V2 signed GETs, allowlisted multi-account pagination and 15-minute persistent cache', async t => {
  const root = await directory(t)
  let time = Date.parse(observed)
  let requests = []
  const options = {
    directory: root, channel: 'fake-channel', key: 'fake-key', now: () => time,
    fetcher: async (url, request) => {
      requests.push(url)
      assert.equal(url.origin, 'https://sturents.com')
      assert.equal(request.method, 'GET')
      assert.equal(request.redirect, 'error')
      assert.equal(url.searchParams.get('version'), '2')
      assert.equal(url.searchParams.get('channel'), 'fake-channel')
      const timestamp = String(time / 1000)
      assert.equal(url.searchParams.get('timestamp'), timestamp)
      assert.equal(url.searchParams.get('auth'), createHmac('sha256', 'fake-key').update(timestamp).digest('hex'))
      const landlord = url.searchParams.get('landlord')
      const index = Number(url.searchParams.get('page'))
      if (url.pathname === '/api/summary') {
        assert.equal(landlord, null)
        return Response.json(summary)
      }
      assert.equal(url.pathname, '/api/properties')
      assert.ok(['A', 'B'].includes(landlord))
      return Response.json(page([listing(landlord + index)], index, landlord === 'A' ? 2 : 1))
    },
  }
  assert.equal((await captureSturents(sturentsClient(options), operator))[0].pages.length, 2)
  assert.equal(requests.length, 4)
  time += 14 * 60_000
  await captureSturents(sturentsClient(options), operator)
  assert.equal(requests.length, 4)
  time += 46 * 60_000
  await captureSturents(sturentsClient(options), operator)
  assert.equal(requests.length, 8)
})

test('429 defers retries across invocations and keeps credentials out of failures', async t => {
  const root = await directory(t)
  let time = Date.parse(observed)
  let requests = 0
  const options = {
    directory: root, channel: 'fake-channel', key: 'fake-key', now: () => time,
    fetcher: async () => {
      requests++
      return new Response('never log this body', { status: 429, headers: { 'Retry-After': '4800' } })
    },
  }
  await assert.rejects(sturentsClient(options).summary(), /rate limited/)
  time += 60 * 60_000
  await assert.rejects(sturentsClient(options).summary(), /deferred/)
  assert.equal(requests, 1)
  time += 20 * 60_000
  await assert.rejects(sturentsClient(options).summary(), /rate limited/)
  assert.equal(requests, 2)
})

test('numeric IDs in actual V2 responses use the same identity as documented string IDs', async () => {
  const client = { summary: async () => summary, properties: async () => page([listing(123)]) }
  const single = { ...operator, landlord_ids: ['A'], expected_count: 1 }
  const capture = await captureSturents(client, single)
  assert.equal(capture[0].pages[0].properties[0].property_id, '123')
  assert.equal(sturentsManifest(capture, partner, observed, 1).properties[0].external_id,
    manifest([['A', listing('123')]]).properties[0].external_id)
  client.properties = async () => page([listing(123), listing('123')])
  await assert.rejects(captureSturents(client, { ...single, expected_count: 2 }), /repeated/)
  client.properties = async () => page([listing(Number.MAX_SAFE_INTEGER + 1)])
  await assert.rejects(captureSturents(client, single), /Missing or repeated/)
})

test('shared request gate preserves Retry-After across client instances', async () => {
  let time = Date.parse(observed)
  const deadlines = new Map()
  const attempts = []
  const options = {
    channel: 'fake-channel', key: 'fake-key', now: () => time,
    requestGate: {
      async claim(fingerprint) {
        assert.match(fingerprint, /^[0-9a-f]{64}$/)
        if (deadlines.get(fingerprint) > time) return false
        deadlines.set(fingerprint, time + 15 * 60_000)
        return true
      },
      async defer(fingerprint, until) { deadlines.set(fingerprint, Date.parse(until)) },
    },
    fetcher: async url => {
      attempts.push(url.pathname)
      if (url.pathname === '/api/summary') return new Response(null, { status: 429, headers: { 'Retry-After': '4800' } })
      return Response.json(page([listing('A1')]))
    },
  }
  await assert.rejects(sturentsClient(options).summary(), /rate limited/)
  time += 60 * 60_000
  await assert.rejects(sturentsClient(options).summary(), /cooldown/)
  await sturentsClient(options).properties('A', 1)
  assert.deepEqual(attempts, ['/api/summary', '/api/properties'])
  time += 20 * 60_000
  await assert.rejects(sturentsClient(options).summary(), /rate limited/)
  assert.equal(attempts.at(-1), '/api/summary')
  assert.equal(attempts.length, 3)
})

test('capture stops before exceeding the request budget, including the summary', async () => {
  const requests = []
  const client = {
    summary: async () => { requests.push('summary'); return summary },
    properties: async (landlord, index) => {
      requests.push(landlord + index)
      return page([listing(landlord + index)], index, landlord === 'A' ? 2 : 1)
    },
  }
  await assert.rejects(captureSturents(client, { ...operator, maximum_requests: 3 }), /budget exceeded/)
  assert.deepEqual(requests, ['summary', 'A1', 'A2'])
})

test('incomplete pages, duplicate IDs and revoked access never produce a complete capture', async () => {
  const single = { ...operator, landlord_ids: ['A'], expected_count: 2 }
  const client = { summary: async () => summary }
  await assert.rejects(captureSturents({ ...client, properties: async () => page([listing('x')]) }, single), /total changed/)
  await assert.rejects(captureSturents({ ...client, properties: async () => page([listing('x'), listing('x')]) }, single), /repeated/)
  await assert.rejects(captureSturents({ ...client, properties: async () => page([listing('x')], 2, 2) }, single), /pagination/)
  await assert.rejects(captureSturents({ ...client, summary: async () => [] }, single), /membership changed/)
})

const manifest = (records, observedAt = observed) => sturentsManifest(
  records.map(([landlord, ...properties]) => ({ landlord, pages: [page(properties)] })),
  partner, observedAt, records.reduce((sum, [, ...properties]) => sum + properties.length, 0))

test('review plan preserves existing slugs, proposes stable new slugs and holds duplicates', () => {
  const first = listing('first')
  const second = listing('second')
  second.address = { ...second.address, postcode: 'YO2 2BB', road_name: 'Second Road', property_name: 'Second Hall' }
  const input = manifest([['A', first], ['B', second]])
  const [one, two] = input.properties
  const baseline = { properties: [{ id: 'existing-id', slug: 'existing-slug', provider: partner,
    source_key: one.external_id, name: one.name, city: one.city, country: one.country,
    address: one.address, postcode: one.postcode }] }
  const plan = planHfsImport(input, config, baseline, observed)
  assert.equal(plan.counts.update, 1)
  assert.equal(plan.counts.create, 1)
  assert.equal(plan.projected.find(p => p.key === one.external_id).slug, 'existing-slug')
  assert.equal(plan.projected.find(p => p.key === two.external_id).slug,
    planHfsImport(input, config, baseline, observed).projected.find(p => p.key === two.external_id).slug)
  const other = { id: 'other', slug: 'existing-other', provider: 'other', name: two.name,
    city: two.city, country: two.country, address: two.address, postcode: two.postcode }
  const conflict = planHfsImport(input, config, { properties: [...baseline.properties, other] }, observed)
  assert.equal(conflict.counts.held, 1)
  assert.equal(conflict.projected.length, 1)
  assert.throws(() => planHfsImport(input, config, {}, observed), /baseline/)
})

test('maps prices, stock, images and explicit room relationships into the importer', () => {
  const stock = listing('Stock', 0)
  stock.contracts[0].prices = [{ price_per_person_per_week: '180.25', deposit_per_person: '0.00', fee_per_person: '10.00' }]
  const named = listing('Named')
  named.room_details = [{ room_id: '1', room_name: 'Room 1', ensuite: true }, { room_id: '2', room_name: 'Room 2' }]
  named.contracts[0].prices[0].room_name = 'Room 2'
  named.contracts_disabled = [{ ...named.contracts[0], title: 'Closed term' }]
  const input = manifest([['A', stock], ['B', named]])
  const report = auditManifest(input, { config, now: observed })
  assert.deepEqual(report.counts, { create: 2, update: 0, unchanged: 0, conflict: 0, error: 0 })
  const item = report.items.find(row => row.normalized.listing_reference === 'Stock')
  const property = item.normalized
  assert.equal(property.rooms[0].offers[0].price_minor, 18025)
  assert.equal(property.rooms[0].offers[0].period, 'week')
  assert.equal(property.rooms[0].offers[0].status, 'unavailable')
  assert.match(property.property_facts, /0 of 10/)
  assert.deepEqual(property.images.map(image => image.alt), ['Cover', 'Second'])
  assert.equal(new URL(property.source_url).searchParams.has('auth'), false)
  const rooms = report.items.find(row => row.normalized.listing_reference === 'Named').normalized.rooms
  assert.equal(rooms[0].offers.length, 0)
  assert.deepEqual(rooms[1].offers.map(offer => offer.status).sort(), ['unavailable', 'unknown'])
  named.contracts[0].prices[0].room_name = 'wrong'
  assert.throws(() => manifest([['B', named]]), /exactly one/)
})

test('keeps conflicting disabled terms separate without treating them as available', () => {
  const item = listing('closed')
  item.contracts_disabled = [
    { ...structuredClone(item.contracts[0]), title: 'Closed year', prices: [{ price_per_person_per_week: 225 }] },
    { ...structuredClone(item.contracts[0]), title: 'Closed year', prices: [{ price_per_person_per_week: 315 }] },
  ]
  const report = auditManifest(manifest([['A', item]]), { config, now: observed })
  const offers = report.items[0].normalized.rooms[0].offers
  assert.equal(report.items[0].status, 'ready')
  assert.equal(new Set(offers.map(offer => offer.external_id)).size, 3)
  assert.deepEqual(offers.filter(offer => offer.status === 'unavailable').map(offer => offer.price_minor).sort(), [22500, 31500])
  item.contracts.push(structuredClone(item.contracts[0]))
  const conflict = auditManifest(manifest([['A', item]]), { config, now: observed })
  assert.notEqual(conflict.items[0].status, 'ready')
})

test('numeric room identifiers retain the same identity as strings', () => {
  const item = listing('with-rooms')
  item.room_details = [{ room_id: 42, room_name: 'Room 42' }]
  item.contracts[0].prices[0].room_name = 'Room 42'
  const numeric = manifest([['A', item]]).properties[0].rooms[0].external_id
  item.room_details[0].room_id = '42'
  assert.equal(manifest([['A', item]]).properties[0].rooms[0].external_id, numeric)
})

test('reviewed PBSA building groups retain room identities and reject address drift', () => {
  const first = listing('type-1')
  const second = listing('type-2')
  first.address = { ...first.address, property_name: 'Example Hall', property_number: '54' }
  second.address = { ...first.address, property_name: '' }
  second.room_type = 'Ensuite'
  second.disabled = true
  const building = { landlord: 'A', building_id: 'example-hall', name: 'Example Hall',
    postcode: 'YO1 1AA', road_name: 'Example Road', property_number: '54' }
  const grouped = records => sturentsManifest([{ landlord: 'A', pages: [page(records)] }], partner, observed, 2, [building])
  const result = grouped([first, second])
  assert.equal(result.expected_count, 1)
  const [property] = result.properties
  assert.equal(property.name, 'Example Hall')
  assert.equal(property.address, '54 Example Road')
  assert.equal(property.rooms.length, 2)
  assert.notEqual(property.rooms[0].external_id, property.rooms[1].external_id)
  assert.deepEqual(result, grouped([second, first]))
  assert.equal(auditManifest(result, { config, now: observed }).counts.create, 1)
  assert.equal(property.rooms.find(room => room.name === 'Ensuite').offers[0].status, 'unavailable')
  second.address.postcode = 'YO2 2BB'
  assert.throws(() => grouped([first, second]), /reviewed building address/)
})

test('reviewed address variants retain one building identity and reject new variants', () => {
  const first = listing('type-1')
  const second = listing('type-2')
  first.address = { ...first.address, property_name: 'Example Hall', property_number: '54' }
  second.address = { ...first.address, road_name: 'Example Lane' }
  const building = { landlord: 'A', building_id: 'example-hall', name: 'Example Hall',
    postcode: 'YO1 1AA', road_name: 'Example Road', property_number: '54',
    address_aliases: [{ postcode: 'YO1 1AA', road_name: 'Example Lane', property_number: '54' }] }
  const group = entries => sturentsManifest([{ landlord: 'A', pages: [page(entries)] }], partner, observed, 2, [building])
  const result = group([first, second])
  assert.equal(result.properties.length, 1)
  assert.equal(result.properties[0].rooms.length, 2)
  assert.deepEqual(result, group([second, first]))
  second.address.road_name = 'Different Street'
  assert.throws(() => group([first, second]), /reviewed building address/)
  building.address_aliases = [{ postcode: 'YO1 1AA', road_name: 'Example Lane' }]
  assert.throws(() => group([first, second]), /address aliases/)
})

test('content diffs preserve identifiers and existing catalogue UUIDs across hourly captures', () => {
  const first = manifest([['A', listing('A')], ['B', listing('B')]])
  const before = auditManifest(first, { config, now: observed })
  const previous = sturentsChanges(before, {}).hashes
  const baseline = { properties: before.items.map(item => ({
    id: 'canonical-' + item.normalized.listing_reference, slug: item.normalized.listing_reference,
    provider: partner, source_key: partner + ':' + item.external_id, payload_hash: item.payload_hash,
  })) }
  const later = '2026-01-01T01:00:00.000Z'
  const next = auditManifest(manifest([['B', listing('B')], ['A', listing('A', 3)]], later),
    { config, baseline, now: later })
  assert.equal(next.counts.unchanged, 1)
  assert.equal(next.counts.update, 1)
  const changed = next.items.find(item => item.action === 'update')
  assert.equal(changed.canonical_property_id, 'canonical-A')
  assert.deepEqual(sturentsChanges(next, previous).changed, [changed.external_id])
  assert.equal(changed.normalized.rooms[0].offers[0].external_id,
    before.items.find(item => item.external_id === changed.external_id).normalized.rooms[0].offers[0].external_id)
  const reduced = auditManifest(manifest([['B', listing('B')]], later), { config, baseline, now: later })
  assert.deepEqual(sturentsChanges(reduced, previous).missing, [changed.external_id])
})

test('scheduled entry produces existing importer review and skips an identical staged portfolio', async t => {
  const root = await directory(t)
  const run = join(root, 'run-1')
  const baseline = join(root, 'baseline.json')
  const operatorPath = join(root, 'operator.json')
  await mkdir(run)
  await writeFile(baseline, '{"properties":[]}')
  await writeFile(operatorPath, JSON.stringify({ ...operator, landlord_ids: ['A'], expected_count: 1 }))
  let stageCalls = 0
  let record = listing('A')
  let time = Date.parse(observed)
  const options = {
    mode: 'stage', partner, baseline, config: configPath.pathname, operatorPath, root, run,
    env: {
      STURENTS_CHANNEL_ID: 'fake-channel', STURENTS_CHANNEL_KEY: 'fake-key',
      HEARTHAWAY_IMPORT_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co',
      HEARTHAWAY_IMPORT_PROJECT_REF: 'abcdefghijklmnopqrst', HEARTHAWAY_IMPORT_SERVER_KEY: 'sb_secret_test_only',
    },
    now: () => time,
    fetcher: async url => Response.json(url.pathname.endsWith('/summary') ? summary : page([record])),
    importCommand: async args => {
      if (args[0] === 'stage') {
        stageCalls++
        return 0
      }
      const { main } = await import('./cli.mjs')
      return main(args)
    },
  }
  assert.equal(await syncSturents(options), 0)
  assert.equal(stageCalls, 1)
  time += 60 * 60_000
  const second = join(root, 'run-2')
  await mkdir(second)
  assert.equal(await syncSturents({ ...options, run: second }), 0)
  assert.equal(stageCalls, 1)
  assert.deepEqual(JSON.parse(await readFile(join(second, 'changes.json'), 'utf8')),
    { added: [], changed: [], missing: [], stage_reused: true, stage_run: 'run-1' })

  const followup = async (name, mode = 'stage') => {
    time += 24 * 60 * 60_000
    const directory = join(root, name)
    await mkdir(directory)
    const status = await syncSturents({ ...options, run: directory, mode })
    const report = JSON.parse(await readFile(join(directory, 'snapshot-review.json'), 'utf8'))
    return { status, report }
  }

  record = listing('A')
  record.contracts[0].prices[0].price_per_person_per_week = 195
  const updated = await followup('price-update', 'dry-run')
  assert.equal(updated.status, 0)
  assert.equal(updated.report.room_count, 1)
  assert.equal(updated.report.offer_count, 1)
  assert.deepEqual(updated.report.changed_prices.map(({ previous_minor, current_minor }) => [previous_minor, current_minor]), [[18025, 19500]])

  record.contracts[0].start_date = '2025-01-01'
  record.contracts[0].end_date = '2025-12-30'
  const expired = await followup('expired-price', 'dry-run')
  assert.equal(expired.status, 0)
  assert.equal(expired.report.missing_offers.length, 1)
  assert.deepEqual(expired.report.held_prices.map(item => item.reasons), [['expired_contract']])

  record.address.property_name = 'Beaverbank Place'
  record.address.city = 'Edinburgh'
  const withdrawn = await followup('withdrawn')
  assert.equal(withdrawn.status, 1)
  assert.equal(stageCalls, 1)
  assert.ok(withdrawn.report.withdrawn.some(item => item.property_id === 'A' && item.city === 'Edinburgh'))
  const state = JSON.parse(await readFile(join(root, partner + '-sturents-state.json'), 'utf8'))
  assert.equal(state.observed_at, withdrawn.report.compared_with)
})

test('flexible snapshot accepts additions but rejects counts beyond the bound', async () => {
  const client = {
    summary: async () => summary,
    properties: async () => page([listing('A'), listing('B')]),
  }
  const flexible = { partner, company_id: 'company', landlord_ids: ['A'], maximum_count: 3 }
  const result = await captureSturents(client, flexible)
  assert.equal(result[0].pages[0].properties.length, 2)
  await assert.rejects(captureSturents(client, { ...flexible, maximum_count: 1 }), /total changed/)
})


test('discovery scopes accounts to the reviewed company and refuses duplicate identities', () => {
  const result = discoverSturentsAccounts([...summary, { landlord: 'X', company: 'other' }], 'company', ['A', 'OLD'])
  assert.deepEqual(result.landlord_ids, ['A', 'B', 'C'])
  assert.deepEqual(result.added, ['B', 'C'])
  assert.deepEqual(result.missing, ['OLD'])
  assert.throws(() => discoverSturentsAccounts([...summary, summary[0]], 'company'), /Duplicate/)
})

test('discovery creates a review-only snapshot and leaves the accepted checkpoint untouched', async t => {
  const root = await directory(t)
  const run = join(root, 'discovery')
  const baseline = join(root, 'baseline.json')
  const operatorPath = join(root, 'operator.json')
  await mkdir(run)
  await writeFile(baseline, JSON.stringify({ properties: [] }))
  await writeFile(operatorPath, JSON.stringify({ partner, company_id: 'company', landlord_ids: ['A'],
    discover_landlords: true, maximum_count: 5, maximum_requests: 4, buildings: [] }))
  const requests = []
  const options = { mode: 'dry-run', partner, baseline, config: configPath.pathname, operatorPath, root, run,
    env: { STURENTS_CHANNEL_ID: 'channel', STURENTS_CHANNEL_KEY: 'key' }, now: () => Date.parse(observed),
    fetcher: async url => {
      requests.push(url.pathname)
      return Response.json(url.pathname.endsWith('/summary') ? summary : page([listing(url.searchParams.get('landlord'))]))
    },
  }
  assert.equal(await syncSturents(options), 0)
  assert.equal(requests.filter(path => path.endsWith('/summary')).length, 1)
  assert.equal(requests.length, 4)
  const manifest = JSON.parse(await readFile(join(run, 'manifest.json'), 'utf8'))
  assert.equal(manifest.review_only, true)
  assert.equal(JSON.parse(await readFile(join(run, 'discovery-holds.json'), 'utf8')).unmapped_pbsa.length, 3)
  const { stageManifest } = await import('./cli.mjs')
  await assert.rejects(stageManifest(manifest, { properties: [] }, config, {}, () => { throw Error('unexpected DB call') }), /cannot be staged/)
  await assert.rejects(readFile(join(root, partner + '-sturents-state.json')), { code: 'ENOENT' })
  await assert.rejects(syncSturents({ ...options, mode: 'stage', env: { ...options.env,
    HEARTHAWAY_IMPORT_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co',
    HEARTHAWAY_IMPORT_PROJECT_REF: 'abcdefghijklmnopqrst', HEARTHAWAY_IMPORT_SERVER_KEY: 'sb_secret_test_only' } }), /dry-run review only/)
})
