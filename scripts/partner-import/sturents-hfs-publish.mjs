import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { canonicalHash } from './core.mjs'
import { supabaseSettings } from './cli.mjs'

// Server-only, explicit execution for a reviewed package; never prints input or secrets.
export async function publishHfsPackage(pkg, expectedHash, env = process.env, fetcher = fetch, now = Date.now()) {
  if (!pkg || !Array.isArray(pkg.properties) || !pkg.properties.length || !Array.isArray(pkg.source) || !pkg.source.length)
    throw new Error('Expected a complete reviewed HFS package')
  const actualHash = canonicalHash(pkg)
  if (!expectedHash || expectedHash !== actualHash) throw new Error('Package does not match the reviewed hash')
  const observed = Date.parse(pkg.observed_at)
  if (!Number.isFinite(observed) || observed > now + 300000 || observed < now - 36 * 3600000)
    throw new Error('Source snapshot is stale or has an invalid observation time')
  const settings = supabaseSettings(env)
  let response
  try {
    response = await fetcher(settings.url + '/rest/v1/rpc/ha_publish_new_hfs_buildings', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(120000),
      headers: { apikey: settings.key, ...(settings.key.startsWith('eyJ') ? { Authorization: `Bearer ${settings.key}` } : {}),
        'Content-Type': 'application/json' },
      body: JSON.stringify({ properties: pkg.properties, source: pkg.source, observed_at: pkg.observed_at }),
    })
  } catch { throw new Error('Publisher request failed; inspect server logs before retrying') }
  if (!response.ok) throw new Error(`Publisher rejected the request (${response.status}); inspect server logs`)
  try { return await response.json() } catch { throw new Error('Publisher returned an invalid response') }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, action, hash] = process.argv.slice(2)
  if (!input || !['review', 'apply'].includes(action))
    throw new Error('Usage: node sturents-hfs-publish.mjs PRIVATE_PACKAGE review | apply REVIEWED_HASH')
  const pkg = JSON.parse(await readFile(input, 'utf8'))
  if (action === 'review') {
    if (!Array.isArray(pkg.properties) || !Array.isArray(pkg.source)) throw new Error('Invalid HFS package')
    console.log(JSON.stringify({ hash: canonicalHash(pkg), properties: pkg.properties.length, source_accounts: pkg.source.length,
      rooms: pkg.properties.reduce((n, p) => n + (p.rooms?.length ?? 0), 0), observed_at: pkg.observed_at }))
  } else {
    console.log(JSON.stringify(await publishHfsPackage(pkg, hash)))
  }
}
