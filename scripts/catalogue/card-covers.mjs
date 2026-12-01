import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { downloadImage } from '../partner-import/media.mjs'

const require = createRequire(import.meta.url)
const sharp = createRequire(require.resolve('next/package.json'))('sharp')

// This inventory is the bounded, bundled legacy catalogue. Database imports assign covers before promotion.
export async function prepareCardCovers(root) {
  const cards = JSON.parse(execFileSync(process.execPath, ['scripts/catalogue/inventory.cjs', '--card-candidates', ...(process.env.npm_lifecycle_event === 'dev' ? ['--preview'] : [])], { cwd: root, maxBuffer: 16 * 1024 * 1024 }))
  const urls = [...new Set(cards.flatMap(card => card.images).filter(Boolean))]
  const cachePath = path.join(root, '.next/cache/legacy-image-fingerprints.json')
  const cache = await readFile(cachePath, 'utf8').then(JSON.parse).catch(() => ({}))
  const checkedIn = JSON.parse(await readFile(path.join(root, 'app/accommodation/legacy-card-covers.json'), 'utf8'))
  const previous = new Map(Object.values(checkedIn).filter(Boolean).map(cover => [cover.url, cover.fingerprint]))
  const fingerprints = new Map()
  let cursor = 0
  async function worker() {
    while (cursor < urls.length) {
      const url = urls[cursor++]
      try {
        let bytes
        if (url.startsWith('/')) {
          bytes = await readFile(path.join(root, 'public', decodeURIComponent(url)))
        } else {
          if (cache[url]) { fingerprints.set(url, cache[url]); continue }
          const thumbnail = new URL(url)
          if (thumbnail.hostname === 'cdn.brandfolder.io') thumbnail.searchParams.set('width', '384')
          if (thumbnail.hostname === 'www.vitastudent.com') thumbnail.searchParams.set('w', '384')
          bytes = (await downloadImage(thumbnail.href, { allowedHosts: ['cdn.brandfolder.io', 'assets.scraye.com', 'www.vitastudent.com'], timeoutMs: 5000 })).bytes
        }
        const pixels = await sharp(bytes).rotate().resize(96, 96, { fit: 'contain' }).removeAlpha().toColourspace('srgb').raw().toBuffer()
        const hash = createHash('sha256').update(pixels).digest('hex')
        fingerprints.set(url, hash)
        if (!url.startsWith('/')) cache[url] = hash
      } catch (error) {
        const temporary = error.retryable || ['DNS_FAILED', 'NETWORK_FAILED'].includes(error.code)
        if (temporary && previous.has(url)) fingerprints.set(url, previous.get(url))
        console.warn('Cover candidate unavailable:', url, error.code ?? error.name)
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker))
  const occupied = new Map()
  const covers = Object.fromEntries(cards.map(card => [card.slug, null]))
  const candidates = new Map(cards.map(card => [card.slug, [...new Set(card.images)].filter(url => fingerprints.has(url))]))
  function assign(slug, visited) {
    for (const url of candidates.get(slug)) {
      const fingerprint = fingerprints.get(url)
      if (visited.has(fingerprint)) continue
      visited.add(fingerprint)
      const owner = occupied.get(fingerprint)
      if (owner && !assign(owner, visited)) continue
      occupied.set(fingerprint, slug)
      covers[slug] = url
      return true
    }
    return false
  }
  cards.sort((a, b) => candidates.get(a.slug).length - candidates.get(b.slug).length || a.slug.localeCompare(b.slug))
  for (const card of cards) assign(card.slug, new Set())
  await mkdir(path.dirname(cachePath), { recursive: true })
  await writeFile(cachePath, JSON.stringify(cache))
  await writeFile(path.join(root, 'app/accommodation/legacy-card-covers.json'), JSON.stringify(Object.fromEntries(Object.entries(covers).map(([slug, url]) => [slug, url ? { url, fingerprint: fingerprints.get(url) } : null]))) + '\n')
  console.log('Assigned', occupied.size, 'distinct photo covers across', cards.length, 'legacy cards')
}
