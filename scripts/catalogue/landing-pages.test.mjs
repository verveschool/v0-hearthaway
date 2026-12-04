// Run against a local HearthAway server with London and STACEY listings:
// node --test scripts/catalogue/landing-pages.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'

const app = process.env.CATALOGUE_TEST_ORIGIN ?? 'http://localhost:3000'
const site = 'https://www.hearthaway.com'

async function page(path) {
  const response = await fetch(new URL(path, app), {
    headers: { 'user-agent': 'Googlebot' },
    signal: AbortSignal.timeout(60_000),
  })
  assert.equal(response.status, 200, path)
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
}

function linkedPaths(html, prefix) {
  const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((match) => match[1])
  return [...new Set(hrefs.filter((href) => href.startsWith(prefix)))]
}

function assertCanonical(html, path) {
  const matches = [...html.matchAll(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"/g)]
  assert.deepEqual(matches.map((match) => match[1]), [site + path])
  assert.doesNotMatch(html, /<meta\b[^>]*name="robots"[^>]*content="[^"]*\bnoindex\b/i)
}

test('London has its own canonical, campus guidance and crawlable property and room links', async () => {
  const london = await page('/cities/london')
  assertCanonical(london, '/cities/london')
  assert.match(london, /<h1[^>]*>Student accommodation in London<\/h1>/)
  assert.match(london, /Where to live near your London campus/)
  assert.match(london, /Compare rent and travel together/)
  assert.doesNotMatch(london, /href="\/universities\/western-ontario"/)
  assert(linkedPaths(london, '/accommodation/property/').length > 0)
  assert(linkedPaths(london, '/accommodation/rooms/').length > 0)
})

test('STACEY exposes the public provider catalogue and supplies canonical discovery links', async () => {
  const [stacey, catalogue, sitemap] = await Promise.all([
    page('/providers/stacey'),
    page('/accommodation?provider=stacey'),
    page('/sitemap.xml'),
  ])
  assertCanonical(stacey, '/providers/stacey')
  assert.match(stacey, /<h1[^>]*>STACEY coliving in Germany<\/h1>/)
  assert.match(stacey, /What to check before booking/)
  assert.match(catalogue, /href="\/providers\/stacey"/)

  const catalogueProperties = new Set(linkedPaths(catalogue, '/accommodation/property/'))
  const visited = new Set()
  let next = catalogue.match(/href="([^"]+)"[^>]*>Next<\/a>/)?.[1]
  while (next) {
    const path = next.replaceAll('&amp;', '&')
    assert(!visited.has(path), `Catalogue pagination repeats ${path}`)
    visited.add(path)
    const nextPage = await page(path)
    for (const property of linkedPaths(nextPage, '/accommodation/property/')) catalogueProperties.add(property)
    next = nextPage.match(/href="([^"]+)"[^>]*>Next<\/a>/)?.[1]
  }

  assert(catalogueProperties.size > 0)
  assert.deepEqual(new Set(linkedPaths(stacey, '/accommodation/property/')), catalogueProperties)
  assert(linkedPaths(stacey, '/accommodation/rooms/').length > 0)
  for (const path of ['/cities/london', '/providers/stacey']) assert(sitemap.includes(`<loc>${site}${path}</loc>`))
})

test('Manchester provides a self-canonical guide and links to live property and room pages', async () => {
  const manchester = await page('/cities/manchester')
  assertCanonical(manchester, '/cities/manchester')
  assert.match(manchester, /Where to live near your Manchester campus/)
  assert(linkedPaths(manchester, '/accommodation/property/').length > 0)
  assert(linkedPaths(manchester, '/accommodation/rooms/').length > 0)
})

test('Vita Student page exposes the provider catalogue and appears in the sitemap', async () => {
  const [vita, catalogue, sitemap] = await Promise.all([
    page('/providers/vita-student'),
    page('/accommodation?provider=vita-student'),
    page('/sitemap.xml'),
  ])
  assertCanonical(vita, '/providers/vita-student')
  const expected = new Set(linkedPaths(catalogue, '/accommodation/property/'))
  const visited = new Set()
  let next = catalogue.match(/href="([^"]+)"[^>]*>Next<\/a>/)?.[1]
  while (next) {
    const path = next.replaceAll('&amp;', '&')
    assert(!visited.has(path), `Catalogue pagination repeats ${path}`)
    visited.add(path)
    const nextPage = await page(path)
    for (const property of linkedPaths(nextPage, '/accommodation/property/')) expected.add(property)
    next = nextPage.match(/href="([^"]+)"[^>]*>Next<\/a>/)?.[1]
  }
  assert(expected.size > 0)
  assert.deepEqual(new Set(linkedPaths(vita, '/accommodation/property/')), expected)
  assert(sitemap.includes(`<loc>${site}/providers/vita-student</loc>`))
})

test('city directory has one card for each Madrid and Barcelona and omits Indian cities', async () => {
  const directory = await page('/cities')
  for (const path of ['/cities/madrid', '/cities/barcelona']) {
    assert.equal([...directory.matchAll(new RegExp(`href="${path}"`, 'g'))].length, 1, path)
  }
  assert.doesNotMatch(directory, /href="\/cities\/(?:delhi|new-delhi|noida|chandigarh)"/i)
})
