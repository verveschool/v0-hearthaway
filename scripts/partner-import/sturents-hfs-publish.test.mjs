import test from 'node:test'
import assert from 'node:assert/strict'
import { canonicalHash } from './core.mjs'
import { publishHfsPackage } from './sturents-hfs-publish.mjs'

const env = { HEARTHAWAY_IMPORT_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co',
  HEARTHAWAY_IMPORT_PROJECT_REF: 'abcdefghijklmnopqrst', HEARTHAWAY_IMPORT_SERVER_KEY: 'sb_secret_test_only' }
const now = Date.parse('2026-12-08T12:00:00Z')
const pkg = { properties: [{ key: 'one' }], source: [{ landlord: 'one' }], observed_at: '2026-12-08T11:00:00Z' }

test('publisher sends only the exact reviewed package to the validated project', async () => {
  let calls = 0
  const result = await publishHfsPackage(pkg, canonicalHash(pkg), env, async (url, options) => {
    calls++
    assert.equal(url, 'https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/ha_publish_new_hfs_buildings')
    assert.equal(options.redirect, 'error')
    assert.deepEqual(JSON.parse(options.body), pkg)
    return Response.json({ properties: 1, rooms: 2 })
  }, now)
  assert.deepEqual(result, { properties: 1, rooms: 2 })
  assert.equal(calls, 1)
})

test('publisher refuses altered or stale packages before making a request', async () => {
  const noRequest = () => { throw new Error('unexpected request') }
  await assert.rejects(publishHfsPackage(pkg, 'wrong', env, noRequest, now), /reviewed hash/)
  const old = { ...pkg, observed_at: '2026-01-01T00:00:00Z' }
  await assert.rejects(publishHfsPackage(old, canonicalHash(old), env, noRequest, now), /stale/)
  await assert.rejects(publishHfsPackage(pkg, canonicalHash(pkg), { ...env, HEARTHAWAY_IMPORT_PROJECT_REF: 'wrong' }, noRequest, now), /match/)
})
