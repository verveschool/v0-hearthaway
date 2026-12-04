import assert from 'node:assert/strict'

const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:3672'
async function page(path) {
  const response = await fetch(`${origin}${path}`)
  return { response, html: await response.text() }
}
for (const [slug, provider] of [['iglu', 'iglu'], ['leevin-stay', 'leevin-stay'], ['neon-wood', 'neonwood'], ['scraye', 'scraye'], ['study-inn', 'study-inn']]) {
  const { response, html } = await page(`/providers/${slug}`)
  assert.equal(response.status, 200, slug)
  assert.match(html, new RegExp(`fixture-${provider}`), `${slug} shows its own property`)
  assert.ok(html.includes(`https://www.hearthaway.com/providers/${slug}`), `${slug} canonical`)
  assert.ok(!html.includes('fixture-iglu') || provider === 'iglu', `${slug} excludes Iglu`)
}
assert.equal((await page('/providers/unknown-provider')).response.status, 404)
const berlin = await page('/cities/berlin')
assert.equal(berlin.response.status, 200)
assert.ok(berlin.html.includes('fixture-neonwood'))
assert.ok(berlin.html.includes('https://www.hearthaway.com/cities/berlin'))
assert.ok(!berlin.html.includes('Compare neighbourhoods in Berlin'), 'Unverified neighbourhoods must not be promoted')
assert.ok(!berlin.html.includes('fixture-wrong-country'), 'Berlin excludes a same-name listing in a different country')
assert.equal((await page('/cities/london-ontario')).response.status, 404)
for (const slug of ['birmingham', 'leeds', 'liverpool', 'sydney', 'melbourne', 'brisbane']) {
  const result = await page(`/cities/${slug}`)
  assert.equal(result.response.status, 200, slug)
  assert.ok(result.html.includes('Where to live near your'), `${slug} researched guide`)
  assert.match(result.html, /target="_blank" rel="noopener noreferrer"/, `${slug} external source opens in a new tab`)
  assert.doesNotMatch(result.html, /href="https:\/\/(?:accommodation\.leeds\.ac\.uk|www\.birmingham\.ac\.uk\/study\/accommodation|www\.sydney\.edu\.au\/study\/accommodation|study\.unimelb\.edu\.au\/accommodation|www\.ljmu\.ac\.uk\/discover\/your-student-experience\/accommodation|www\.liverpool\.ac\.uk\/student-life\/life-on-campus\/accommodation)/i, `${slug} must not link to accommodation booking pages`)
}
const directory = await page('/cities')
assert.doesNotMatch(directory.html, /href="\/cities\/(?:delhi|new-delhi|noida|gurgaon|chandigarh)(?:["/?#])/i, 'North Indian cities remain excluded')
const sitemap = await page('/sitemap.xml')
for (const slug of ['iglu', 'leevin-stay', 'neon-wood', 'scraye', 'study-inn']) assert.ok(sitemap.html.includes(`/providers/${slug}`))
console.log('City and provider page checks passed')
