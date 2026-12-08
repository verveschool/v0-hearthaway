// Run against a locally running HearthAway app with catalogue data:
// node --test scripts/catalogue/canonical.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'

const app = process.env.CATALOGUE_TEST_ORIGIN ?? 'http://localhost:3000'
const production = 'https://www.hearthaway.com'
const propertySlug = 'london-vita-student-lewisham'
const roomSlug = `${propertySlug}--classic`
const propertyPath = `/accommodation/property/${propertySlug}`
const roomPath = `/accommodation/rooms/${roomSlug}`
const missing = 'canonical-regression-nonexistent'

function request(path) {
  return fetch(new URL(path, app), {
    redirect: 'manual',
    headers: { 'user-agent': 'Googlebot' },
    signal: AbortSignal.timeout(60_000),
  })
}

function canonicalLinks(html) {
  return [...html.matchAll(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"/g)]
    .map((match) => match[1].replaceAll('&amp;', '&'))
}

async function assertCanonical(path, expectedPath) {
  const response = await request(path)
  assert.equal(response.status, 200, path)
  assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /noindex/i, path)
  const markup = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
  assert.deepEqual(canonicalLinks(markup).map((url) => new URL(url).href), [new URL(expectedPath, production).href], path)
  assert.doesNotMatch(markup, /<meta\b[^>]*name="(?:robots|googlebot)"[^>]*content="[^"]*\bnoindex\b/i, path)
  return markup
}

test('sitemap, robots discovery and homepage agree on the production host', async () => {
  await assertCanonical('/', '/')
  const robots = await request('/robots.txt')
  assert.equal(robots.status, 200)
  assert((await robots.text()).split('\n').includes(`Sitemap: ${production}/sitemap.xml`))

  const sitemap = await request('/sitemap.xml')
  assert.equal(sitemap.status, 200)
  const entries = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]))
  assert(entries.length > 0)
  assert(entries.every((url) => url.origin === production && !url.search))
  for (const path of ['/accommodation', '/accommodation/rooms', propertyPath, roomPath]) {
    assert(entries.some((url) => url.pathname === path), path)
  }
})

test('property and room details stay separately indexable, including tracking variants', async () => {
  for (const path of [propertyPath, roomPath]) {
    await assertCanonical(path, path)
    await assertCanonical(`${path}?utm_source=canonical-test`, path)
  }
})

test('legacy paths permanently redirect to the matching inventory; unknown slugs return 404', async () => {
  for (const [path, expected] of [
    [`/accommodation/${propertySlug}`, propertyPath],
    ['/accommodation/iglu-broadway', '/accommodation/property/sydney-broadway'],
    ['/accommodation/neon-wood-tu3', '/accommodation/property/neonwood-tu3'],
    ['/accommodation/vita-student-bruce-street', '/accommodation/property/belfast-belfast-bruce-street'],
    [`/accommodation/${roomSlug}`, roomPath],
    ['/accommodation/scraye-preview', '/accommodation?provider=scraye'],
    ['/accommodation?provider=neonhomes&city=Berlin&page=2&sort=price-asc', '/accommodation?provider=neon-wood&city=Berlin&page=2&sort=price-asc'],
  ]) {
    const response = await request(path)
    assert.equal(response.status, 308, path)
    assert.equal(new URL(response.headers.get('location'), app).href, new URL(expected, app).href, path)
  }

  for (const path of [
    `/accommodation/${missing}`,
    `/accommodation/property/${missing}`,
    `/accommodation/rooms/${missing}`,
  ]) {
    const response = await request(path)
    assert.equal(response.status, 404, path)
    assert.deepEqual(canonicalLinks(await response.text()), [], path)
  }
})

test('filtered pages canonicalize equivalent parameters without collapsing result sets', async () => {
  for (const path of ['/accommodation', '/accommodation/rooms']) {
    await assertCanonical(`${path}?city=london&utm_source=campaign`, `${path}?city=London`)
    await assertCanonical(`${path}?city=London&page=002&utm_source=campaign`, `${path}?city=London&page=2`)
    await assertCanonical(`${path}?page=2&sort=price-asc&city=London`, `${path}?city=London&sort=price-asc&page=2`)
    await assertCanonical(`${path}?city=London&page=9999`, `${path}?city=London&page=2`)
    await assertCanonical(`${path}?city=London&page=invalid`, `${path}?city=London`)
  }
  await assertCanonical('/accommodation?provider=vita-student&city=London&page=2', '/accommodation?provider=vita-student&city=London&page=2')
})

test('unfiltered pagination stays crawlable and canonicalizes equivalent page numbers', async () => {
  for (const path of ['/accommodation', '/accommodation/rooms']) {
    const firstPage = await assertCanonical(path, path)
    assert(firstPage.includes(`href="${path}?page=2"`), `Next page link missing for ${path}`)
    await assertCanonical(`${path}?page=2`, `${path}?page=2`)
    await assertCanonical(`${path}?page=002&utm_source=canonical-test`, `${path}?page=2`)
    await assertCanonical(`${path}?page=invalid`, path)
  }
})


test('sign-in stays out of search and enquiry variants use one canonical', async () => {
  for (const path of ['/sign-in', '/sign-in?next=%2Faccommodation%2Frooms%2Ftest']) {
    const response = await request(path)
    assert.equal(response.status, 200, path)
    const markup = (await response.text()).replace(/<script\\b[^>]*>[\\s\\S]*?<\\/script>/g, '')
    assert.match(markup, /<meta\\b[^>]*name="robots"[^>]*content="[^\"]*noindex/i, path)
  }
  for (const path of ['/get-matched', '/get-matched?city=padua', '/get-matched?room=example']) {
    await assertCanonical(path, '/get-matched')
  }
})
