import { createHash } from 'node:crypto'
import { auditManifest } from './core.mjs'
import { projectHomesForStudents } from './sturents-hfs-projection.mjs'

// A dry-run plan only. The existing daily publisher is limited to its pilot and
// must not be pointed at this result until a reviewed publisher exists.
export function planHfsImport(manifest, config, baseline, now = new Date()) {
  if (!Array.isArray(baseline?.properties)) throw new Error('A current catalogue baseline is required')
  const audit = auditManifest(manifest, { config, baseline, now })
  const usedSlugs = new Set(baseline.properties.map(p => p.slug).filter(Boolean))
  const slugs = {}
  const held = []
  for (const item of audit.items) {
    if (item.status !== 'ready') {
      held.push({ source_id: item.external_id, reasons: item.errors })
      continue
    }
    if (item.canonical_slug) {
      slugs[item.external_id] = item.canonical_slug
      continue
    }
    const name = [item.normalized.name, item.normalized.city].join(' ')
      .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '')
    const suffix = createHash('sha256').update(item.external_id).digest('hex').slice(0, 12)
    const slug = `homes-for-students-${name || 'property'}-${suffix}`
    if (usedSlugs.has(slug)) {
      held.push({ source_id: item.external_id, reasons: ['Proposed slug already exists'] })
      continue
    }
    usedSlugs.add(slug)
    slugs[item.external_id] = slug
  }
  const eligible = audit.items.filter(item => Object.hasOwn(slugs, item.external_id))
  const candidate = { ...manifest, review_only: false, properties: eligible.map(item => item.normalized) }
  candidate.expected_count = candidate.properties.length
  const projected = projectHomesForStudents(candidate, slugs)
  return { audit, held, projected, counts: { create: eligible.filter(item => item.action === 'create').length,
    update: eligible.filter(item => item.action === 'update').length,
    unchanged: eligible.filter(item => item.action === 'unchanged').length, held: held.length } }
}
