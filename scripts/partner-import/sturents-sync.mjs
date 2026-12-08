import { mkdir, rmdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { canonicalHash } from './core.mjs'
import { main, supabaseSettings } from './cli.mjs'
import { captureSturents, discoverSturentsAccounts, readJson, saveJson, sturentsClient } from './adapters/sturents-client.mjs'
import { sturentsChanges, sturentsManifest } from './adapters/sturents.mjs'

function snapshotReview(accounts, report, withdrawnProperties, previous, observedAt) {
  const normalize = value => String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const withdrawn = []
  const rooms = []
  const offers = {}
  const heldPrices = []
  const date = observedAt.slice(0, 10)

  for (const { landlord, pages } of accounts) {
    for (const { properties } of pages) {
      for (const property of properties) {
        // Match the raw listing before an operator's building mapping can replace its name.
        const match = withdrawnProperties.find(entry => normalize(entry.name) === normalize(property.address?.property_name))
        if (match) withdrawn.push({ ...match, landlord, property_id: property.property_id, feed_city: property.address?.city ?? null })
      }
    }
  }
  for (const { normalized: property } of report.items) {
    const match = withdrawnProperties.find(entry => normalize(entry.name) === normalize(property.name))
    if (match) withdrawn.push({ ...match, external_id: property.external_id, feed_city: property.city })
    for (const room of property.rooms) {
      const roomKey = JSON.stringify([property.external_id, room.external_id])
      rooms.push(roomKey)
      for (const offer of room.offers) {
        const offerKey = JSON.stringify([property.external_id, room.external_id, offer.external_id])
        offers[offerKey] = offer.price_minor
        const reasons = []
        if (offer.price_minor == null || offer.price_minor <= 0) reasons.push('missing_or_zero_price')
        if (!offer.start_date || !offer.end_date) reasons.push('missing_contract_dates')
        if (offer.end_date && offer.end_date < date) reasons.push('expired_contract')
        if (offer.status !== 'available') reasons.push(offer.status)
        if (reasons.length) heldPrices.push({ key: offerKey, reasons })
      }
    }
  }

  const priorOffers = previous?.offers ?? {}
  const currentRooms = new Set(rooms)
  return {
    index: { rooms, offers },
    report: {
      compared_with: previous?.observed_at ?? null,
      account_counts: accounts.map(({ landlord, pages }) => ({
        landlord, source_records: pages.reduce((total, page) => total + page.properties.length, 0),
      })),
      building_count: report.items.length,
      room_count: rooms.length,
      offer_count: Object.keys(offers).length,
      missing_rooms: (previous?.rooms ?? []).filter(key => !currentRooms.has(key)),
      missing_offers: Object.keys(priorOffers).filter(key => !Object.hasOwn(offers, key)),
      changed_prices: Object.keys(offers).filter(key => Object.hasOwn(priorOffers, key) && priorOffers[key] !== offers[key])
        .map(key => ({ key, previous_minor: priorOffers[key], current_minor: offers[key] })),
      held_prices: heldPrices,
      withdrawn,
    },
  }
}

export async function syncSturents({ mode, partner, baseline, config, operatorPath, root, run, env = process.env,
  fetcher = fetch, now = Date.now, importCommand = main }) {
  if (!operatorPath) throw new Error('Supply a private StuRents operator configuration JSON file')
  const stageTarget = mode === 'stage' ? supabaseSettings(env).url : null
  await mkdir(root, { recursive: true, mode: 0o700 })
  const lock = join(root, '.sturents.lock')
  try {
    await mkdir(lock, { mode: 0o700 })
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('A StuRents run is already using this state directory')
    throw error
  }

  try {
    const cache = join(root, 'sturents-cache')
    await mkdir(cache, { recursive: true, mode: 0o700 })
    const client = sturentsClient({
      directory: cache, channel: env.STURENTS_CHANNEL_ID, key: env.STURENTS_CHANNEL_KEY, fetcher, now,
    })
    const operator = await readJson(operatorPath)
    if (operator?.partner !== partner) throw new Error('StuRents operator configuration must match the selected partner')
    let captureOperator = operator
    let discovery = null
    if (operator.discover_landlords === true) {
      if (mode !== 'dry-run') throw new Error('Account discovery is for dry-run review only')
      if (!Number.isSafeInteger(operator.maximum_requests) || operator.maximum_requests < 2 || !Number.isSafeInteger(operator.maximum_count) || operator.maximum_count < 1) {
        throw new Error('Discovery requires reviewed request and property limits')
      }
      const summary = await client.summary()
      discovery = discoverSturentsAccounts(summary, operator.company_id, operator.landlord_ids ?? [])
      await saveJson(join(run, 'discovery.json'), discovery)
      if (discovery.missing.length) throw new Error('Previously reviewed accounts are missing; review discovery.json')
      captureOperator = { ...operator, landlord_ids: discovery.landlord_ids, expected_count: undefined }
    }
    const checkpoint = join(root, partner + '-sturents-state.json')
    const scope = canonicalHash([operator.company_id, [...(captureOperator.landlord_ids ?? [])].sort()])
    const saved = await readJson(checkpoint)
    const previous = saved?.scope === scope ? saved : {}
    const observedAt = new Date(now()).toISOString()
    const accounts = await captureSturents(client, captureOperator)
    await saveJson(join(run, 'sturents-source.json'), accounts)
    const sourceCount = accounts.reduce((sum, account) => sum + account.pages.reduce((n, page) => n + page.properties.length, 0), 0)
    const manifest = sturentsManifest(accounts, partner, observedAt, sourceCount, operator.buildings)
    if (discovery) {
      manifest.review_only = true
      // Unmapped PBSA records are room-type listings, not reviewed building identities.
      const mapped = new Set((operator.buildings ?? []).map(building => building.landlord))
      const held = accounts.flatMap(({ landlord, pages }) => pages.flatMap(({ properties }) =>
        properties.filter(property => property.designation === 'pbsa' && !mapped.has(landlord))
          .map(property => ({ landlord, property_id: property.property_id, address: property.address }))))
      await saveJson(join(run, 'discovery-holds.json'), { unmapped_pbsa: held,
        note: 'Review building grouping, catalogue matches and stable slugs before any staging.' })
    }
    const input = join(run, 'manifest.json')
    await saveJson(input, manifest)
    const review = join(run, 'review.json')
    const args = ['--config', config, '--baseline', baseline, '--input', input]
    const reviewCode = await importCommand(['dry-run', ...args, '--out', review])
    const report = await readJson(review)
    const partnerConfig = await readJson(config)
    const snapshot = snapshotReview(accounts, report, partnerConfig.withdrawn_properties ?? [], previous.snapshot, observedAt)
    await saveJson(join(run, 'snapshot-review.json'), snapshot.report)
    const { hashes, added, changed, missing } = sturentsChanges(report, previous.hashes ?? {})
    const stageFingerprint = canonicalHash({
      target: stageTarget,
      config: partnerConfig,
      items: report.items.map(item => [
        item.external_id, item.payload_hash, item.action, item.canonical_property_id, item.canonical_slug,
      ]),
    })
    const reuseStage = mode === 'stage' && previous.stage?.fingerprint === stageFingerprint
    await saveJson(join(run, 'changes.json'), {
      added, changed, missing, stage_reused: reuseStage,
      ...(reuseStage ? { stage_run: previous.stage.run } : {}),
    })
    if (reviewCode !== 0) return reviewCode
    if (snapshot.report.withdrawn.length) {
      console.error('StuRents snapshot contains withdrawn inventory; review snapshot-review.json')
      return 1
    }
    if (discovery) return 0 // Never stage or advance the accepted comparison checkpoint.
    let stage = previous.stage
    if (mode === 'stage' && !reuseStage) {
      // Keep the exact input available for the existing CLI's --resume path.
      const stageCode = await importCommand(['stage', ...args, '--out', join(run, 'stage.json')], env)
      if (stageCode !== 0) return stageCode
      stage = { fingerprint: stageFingerprint, run: basename(run) }
    }
    await saveJson(checkpoint, {
      hashes, scope, stage, observed_at: observedAt,
      snapshot: { ...snapshot.index, observed_at: observedAt },
    })
    return 0
  } finally {
    await rmdir(lock)
  }
}
