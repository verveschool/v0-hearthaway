import { createHmac } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { canonicalHash } from '../core.mjs'

const API = 'https://sturents.com/api/'
const QUIET_MS = 15 * 60_000

export async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

export async function saveJson(path, value) {
  const temporary = path + '.tmp'
  await writeFile(temporary, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 })
  await rename(temporary, path)
}

export function sturentsClient({ directory, channel, key, requestGate, timeoutMs = 30_000, fetcher = fetch, now = Date.now }) {
  if (!channel?.trim() || !key?.trim()) throw new Error('Set STURENTS_CHANNEL_ID and STURENTS_CHANNEL_KEY on the server')
  async function get(endpoint, params = {}) {
    const fingerprint = canonicalHash({ channel, endpoint, params, version: 2 })
    const path = requestGate ? null : join(directory, fingerprint + '.json')
    const cached = path ? await readJson(path) : null
    if (cached?.until > now()) {
      if (cached.data !== undefined) return cached.data
      throw new Error('StuRents request deferred until ' + new Date(cached.until).toISOString())
    }
    const started = now()
    const timestamp = String(Math.floor(started / 1000))
    const until = started + QUIET_MS
    // Persist before fetching so timeouts and process exits also respect the quiet period.
    if (requestGate) {
      if (!await requestGate.claim(fingerprint)) throw new Error('StuRents request is in cooldown')
    } else {
      await saveJson(path, { until })
    }
    const url = new URL(endpoint, API)
    url.search = new URLSearchParams({
      ...params, channel, version: '2', timestamp,
      auth: createHmac('sha256', key).update(timestamp).digest('hex'),
    })
    let response
    try {
      response = await fetcher(url, { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(timeoutMs) })
    } catch {
      throw new Error('StuRents ' + endpoint + ' request failed or timed out')
    }
    if (response.status === 429) {
      const header = response.headers.get('retry-after')?.trim()
      const retry = header && (/^\d+$/.test(header) ? now() + Number(header) * 1000 : Date.parse(header))
      const next = Math.max(now() + QUIET_MS, Number.isFinite(retry) && retry <= 8.64e15 ? retry : 0)
      if (requestGate) await requestGate.defer(fingerprint, new Date(next).toISOString())
      else await saveJson(path, { until: next })
      throw new Error('StuRents rate limited the request until ' + new Date(next).toISOString())
    }
    if (!response.ok) throw new Error('StuRents ' + endpoint + ' returned HTTP ' + response.status)
    let data
    try {
      data = await response.json()
    } catch {
      throw new Error('StuRents ' + endpoint + ' response was not valid JSON')
    }
    if (path) await saveJson(path, { until, data })
    return data
  }

  return {
    summary: () => get('summary'),
    properties: (landlord, page) => get('properties', { landlord, page: String(page) }),
  }
}


// Discovery is scoped to one independently reviewed company. A summary is evidence,
// not permission to publish or to merge its accounts into existing buildings.
export function discoverSturentsAccounts(summary, company, reviewed = []) {
  if (typeof company !== 'string' || !company.trim() || !Array.isArray(reviewed) ||
      reviewed.some(id => typeof id !== 'string' || !id.trim()) || new Set(reviewed).size !== reviewed.length ||
      !Array.isArray(summary) || summary.some(a => typeof a?.landlord !== 'string' || !a.landlord.trim() ||
        typeof a?.company !== 'string' || !a.company.trim())) {
    throw new Error('Invalid StuRents discovery scope or summary')
  }
  const ids = summary.map(a => a.landlord)
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate StuRents account in summary')
  const discovered = summary.filter(a => a.company === company).map(a => a.landlord).sort()
  if (!discovered.length) throw new Error('No accounts found for reviewed StuRents company')
  return { company_id: company, landlord_ids: discovered,
    added: discovered.filter(id => !reviewed.includes(id)),
    missing: reviewed.filter(id => !discovered.includes(id)).sort() }
}

export async function captureSturents(client, operator) {
  const { company_id: company, landlord_ids: landlords, expected_count: expected, maximum_count: maximum,
    maximum_requests: requestLimit } = operator
  const flexible = expected == null && Number.isSafeInteger(maximum) && maximum > 0
  const limit = flexible ? maximum : expected
  if (typeof company !== 'string' || !company.trim() || !Array.isArray(landlords) || !landlords.length ||
      landlords.some(id => typeof id !== 'string' || !id.trim()) || new Set(landlords).size !== landlords.length ||
      (!flexible && (!Number.isSafeInteger(expected) || expected < 1)) ||
      (requestLimit != null && (!Number.isSafeInteger(requestLimit) || requestLimit < landlords.length + 1))) {
    throw new Error('Supply the reviewed StuRents company ID, landlord IDs and capture limits')
  }
  const summary = await client.summary()
  if (!Array.isArray(summary) || summary.some(account => typeof account?.landlord !== 'string')) {
    throw new Error('Invalid StuRents V2 summary')
  }

  const accounts = []
  let requests = 1 // The channel summary is the first request.
  for (const landlord of [...landlords].sort()) {
    const matches = summary.filter(account => account.landlord === landlord)
    if (matches.length !== 1 || matches[0].company !== company) throw new Error('StuRents account membership changed; review the allowlist')
    const pages = []
    const ids = new Set()
    let totalPages
    for (let page = 1; totalPages === undefined || page <= totalPages; page++) {
      if (requestLimit != null && requests >= requestLimit) throw new Error('StuRents request budget exceeded')
      requests++
      const data = await client.properties(landlord, page)
      const pagination = data?.pagination
      totalPages ??= pagination?.pages
      if (!/^2(?:\.0){0,2}$/.test(String(data?.version)) || !Array.isArray(data.properties) || !data.properties.length ||
          !Number.isSafeInteger(totalPages) || totalPages < 1 || totalPages > limit ||
          pagination?.pages !== totalPages || pagination.current !== page ||
          (page < totalPages ? pagination.next !== page + 1 : ![undefined, null, 0].includes(pagination.next))) {
        throw new Error('Incomplete or inconsistent StuRents V2 properties pagination')
      }
      const properties = data.properties.map(property => {
        const value = property?.property_id
        // The V2 schema describes strings, but channel responses also return numeric IDs.
        const id = Number.isSafeInteger(value) && value > 0 ? String(value) : value
        if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw new Error('Missing or repeated StuRents property ID')
        ids.add(id)
        return { ...property, property_id: id }
      })
      pages.push({ version: data.version, pagination, properties })
    }
    accounts.push({ landlord, pages })
  }
  const total = accounts.flatMap(account => account.pages).reduce((sum, page) => sum + page.properties.length, 0)
  if (total < 1 || (flexible ? total > limit : total !== expected)) {
    throw new Error('StuRents property total changed; confirm the new count before importing')
  }
  return accounts
}
