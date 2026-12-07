import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { captureSturents, sturentsClient } from '../../../../scripts/partner-import/adapters/sturents-client.mjs'
import { sturentsManifest } from '../../../../scripts/partner-import/adapters/sturents.mjs'
import { auditManifest, canonicalHash } from '../../../../scripts/partner-import/core.mjs'
import { projectHomesForStudents } from '../../../../scripts/partner-import/sturents-hfs-projection.mjs'
import config from '../../../../scripts/partner-import/configs/homes-for-students.json'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const buildings = [
  { landlord: '1JQ8V2EQOR', building_id: '1JQ8V2EQOR', name: 'Atlas House', postcode: 'EX1 2FR', road_name: 'Heavitree Road', property_number: '', slug: 'homes-for-students-atlas-house-exeter' },
  { landlord: 'JLGNNWXGE3', building_id: 'JLGNNWXGE3', name: 'Hollingbury House', postcode: 'BN2 4AA', road_name: 'Hollingdean Road', property_number: '54', slug: 'homes-for-students-hollingbury-house-brighton' },
  { landlord: 'P3GRO9OGZE', building_id: 'P3GRO9OGZE', name: 'St Leonard’s House', postcode: 'LA1 1NN', road_name: 'St. Leonards Gate', property_number: '', slug: 'homes-for-students-st-leonards-house-lancaster' },
]
const slugs = Object.fromEntries(buildings.map(({ landlord, building_id, slug }) => [
  'sturents-building:' + canonicalHash([landlord, building_id]), slug,
]))

function authorized(request) {
  const secret = process.env.CRON_SECRET
  const provided = request.headers.get('authorization')
  if (!secret || !provided) return false
  const expected = Buffer.from('Bearer ' + secret)
  const actual = Buffer.from(provided)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

export async function GET(request) {
  if (!authorized(request)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const url = process.env.ACCOMMODATION_SUPABASE_URL
  const key = process.env.ACCOMMODATION_SUPABASE_SECRET_KEY || process.env.ACCOMMODATION_SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key || !process.env.STURENTS_CHANNEL_ID || !process.env.STURENTS_CHANNEL_KEY) {
    return Response.json({ error: 'Sync settings are incomplete' }, { status: 503 })
  }
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const claim = await db.rpc('ha_begin_hfs_sync')
  if (claim.error) return Response.json({ error: 'Could not claim sync' }, { status: 503 })
  if (!claim.data) return Response.json({ error: 'Sync is in cooldown' }, { status: 429 })
  let phase = 'capture'
  try {
    const sourceClient = sturentsClient({
      channel: process.env.STURENTS_CHANNEL_ID,
      key: process.env.STURENTS_CHANNEL_KEY,
      timeoutMs: 10_000,
      requestGate: {
        async claim(fingerprint) {
          const { data, error } = await db.rpc('ha_claim_sturents_request', { fingerprint })
          if (error) throw new Error('Could not claim StuRents request')
          return data === true
        },
        async defer(fingerprint, retryUntil) {
          const { error } = await db.rpc('ha_defer_sturents_request', { fingerprint, retry_until: retryUntil })
          if (error) throw new Error('Could not persist StuRents backoff')
        },
      },
    })
    let summaryPromise
    const client = { ...sourceClient, summary: () => summaryPromise ??= sourceClient.summary() }
    const accounts = await captureSturents(client, {
      company_id: 'D1JQ84GOR7', landlord_ids: buildings.map(building => building.landlord),
      maximum_count: 10000, maximum_requests: 4,
    })
    const houses = await captureSturents(client, {
      company_id: 'D1JQ8MEQOR', landlord_ids: ['P2G6OJWQ90', '16YJ416Q85'],
      maximum_count: 10000, maximum_requests: 50,
    })
    phase = 'validation'
    const withdrawn = new Set(config.withdrawn_properties.map(item => item.name.toLowerCase()))
    if (accounts.some(account => account.pages.some(page => page.properties.some(property =>
      withdrawn.has(property.address?.property_name?.trim().toLowerCase()))))) throw new Error('Withdrawn property requires review')
    if (houses.some(account => account.pages.some(page => page.properties.some(property =>
      withdrawn.has(property.address?.property_name?.trim().toLowerCase()))))) throw new Error('Withdrawn property requires review')
    const count = accounts.reduce((sum, account) => sum + account.pages.reduce((total, page) => total + page.properties.length, 0), 0)
    const manifest = sturentsManifest(accounts, 'homes-for-students', new Date().toISOString(), count, buildings)
    const audit = auditManifest(manifest, { config, baseline: { properties: [] } })
    if (audit.errors.length || audit.items.some(item => item.status !== 'ready')) throw new Error('Snapshot validation failed')
    const projected = projectHomesForStudents(manifest, slugs)
    phase = 'reconciliation'
    const stagedPages = []
    for (const account of houses) {
      for (const page of account.pages) {
        const staged = await db.rpc('ha_stage_sturents_discovery', { landlord: account.landlord, page })
        if (staged.error || typeof staged.data !== 'string') throw new Error('Could not stage house page')
        stagedPages.push(staged.data)
      }
    }
    const houseResult = await db.rpc('ha_publish_sturents_houses', { snapshot_keys: stagedPages })
    if (houseResult.error) throw new Error('House reconciliation requires review')
    const result = await db.rpc('ha_apply_hfs_sync', { properties: projected, source: accounts })
    if (result.error) throw new Error('Catalogue reconciliation failed')
    return Response.json({ success: true, ...result.data, houses: houseResult.data })
  } catch {
    const failure = await db.rpc('ha_fail_hfs_sync', { started_at: claim.data, phase })
    console.error('Homes for Students sync failed', { phase, startedAt: claim.data, recorded: failure.data === true })
    return Response.json({ error: 'Sync failed; review server logs' }, { status: 503 })
  }
}
