import { randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { captureSturents, sturentsClient } from '../../../../scripts/partner-import/adapters/sturents-client.mjs'
import { sturentsManifest } from '../../../../scripts/partner-import/adapters/sturents.mjs'
import { auditManifest } from '../../../../scripts/partner-import/core.mjs'
import { projectHomesForStudents } from '../../../../scripts/partner-import/sturents-hfs-projection.mjs'
import config from '../../../../scripts/partner-import/configs/homes-for-students.json'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const buildings = [
  { landlord: '1JQ8V2EQOR', building_id: '1JQ8V2EQOR', name: 'Atlas House', postcode: 'EX1 2FR', road_name: 'Heavitree Road', property_number: '' },
  { landlord: 'JLGNNWXGE3', building_id: 'JLGNNWXGE3', name: 'Hollingbury House', postcode: 'BN2 4AA', road_name: 'Hollingdean Road', property_number: '54' },
  { landlord: 'P3GRO9OGZE', building_id: 'P3GRO9OGZE', name: 'St Leonard’s House', postcode: 'LA1 1NN', road_name: 'St. Leonards Gate', property_number: '' },
]
const names = {
  'Atlas House': 'homes-for-students-atlas-house-exeter',
  'Hollingbury House': 'homes-for-students-hollingbury-house-brighton',
  'St Leonard’s House': 'homes-for-students-st-leonards-house-lancaster',
}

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
  const claim = await db.rpc('ha_claim_hfs_sync')
  if (claim.error) return Response.json({ error: 'Could not claim sync' }, { status: 503 })
  if (!claim.data) return Response.json({ error: 'Sync is in cooldown' }, { status: 429 })
  try {
    const directory = '/tmp/hfs-' + randomUUID()
    await mkdir(directory, { recursive: true, mode: 0o700 })
    const client = sturentsClient({ directory, channel: process.env.STURENTS_CHANNEL_ID, key: process.env.STURENTS_CHANNEL_KEY })
    const accounts = await captureSturents(client, {
      company_id: 'D1JQ84GOR7', landlord_ids: buildings.map(building => building.landlord), maximum_count: 10000,
    })
    const withdrawn = new Set(config.withdrawn_properties.map(item => item.name.toLowerCase()))
    if (accounts.some(account => account.pages.some(page => page.properties.some(property =>
      withdrawn.has(property.address?.property_name?.trim().toLowerCase()))))) throw new Error('Withdrawn property requires review')
    const count = accounts.reduce((sum, account) => sum + account.pages.reduce((total, page) => total + page.properties.length, 0), 0)
    const manifest = sturentsManifest(accounts, 'homes-for-students', new Date().toISOString(), count, buildings)
    const audit = auditManifest(manifest, { config, baseline: { properties: [] } })
    if (audit.errors.length || audit.items.some(item => item.status !== 'ready')) throw new Error('Snapshot validation failed')
    const slugs = Object.fromEntries(manifest.properties.map(property => [property.external_id, names[property.name]]))
    const projected = projectHomesForStudents(manifest, slugs)
    const result = await db.rpc('ha_apply_hfs_sync', { properties: projected, source: accounts })
    if (result.error) throw new Error('Catalogue reconciliation failed')
    return Response.json({ success: true, ...result.data })
  } catch (error) {
    console.error('Homes for Students sync failed:', error instanceof Error ? error.message : 'Unknown error')
    return Response.json({ error: 'Sync failed; review server logs' }, { status: 503 })
  }
}
