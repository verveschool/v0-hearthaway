import { mkdir, rmdir } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { canonicalHash } from './core.mjs'
import { main, supabaseSettings } from './cli.mjs'
import { captureSturents, readJson, saveJson, sturentsClient } from './adapters/sturents-client.mjs'
import { sturentsChanges, sturentsManifest } from './adapters/sturents.mjs'

export async function syncSturents({ mode, partner, baseline, config, operatorPath, root, run, env = process.env,
  fetcher = fetch, now = Date.now, importCommand = main }) {
  if (!operatorPath) throw new Error('Supply a private StuRents operator configuration JSON file')
  const stageTarget = mode === 'stage' ? supabaseSettings(env).url : null
  await mkdir(root, { recursive: true, mode: 0o700 })
  const lock = join(root, '.sturents.lock')
  try {
    await mkdir(lock, { mode: 0o700 })
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('A StuRents run is already using this state directory')
    throw error
  }

  try {
    const cache = join(root, 'sturents-cache')
    await mkdir(cache, { recursive: true, mode: 0o700 })
    const client = sturentsClient({
      directory: cache, channel: env.STURENTS_CHANNEL_ID, key: env.STURENTS_CHANNEL_KEY, fetcher, now,
    })
    const operator = await readJson(operatorPath)
    if (operator?.partner !== partner) throw new Error('StuRents operator configuration must match the selected partner')
    const checkpoint = join(root, partner + '-sturents-state.json')
    const previous = await readJson(checkpoint) ?? {}
    const observedAt = new Date(now()).toISOString()
    const accounts = await captureSturents(client, operator)
    await saveJson(join(run, 'sturents-source.json'), accounts)
    const manifest = sturentsManifest(accounts, partner, observedAt, operator.expected_count, operator.buildings)
    const input = join(run, 'manifest.json')
    await saveJson(input, manifest)
    const review = join(run, 'review.json')
    const args = ['--config', config, '--baseline', baseline, '--input', input]
    const reviewCode = await importCommand(['dry-run', ...args, '--out', review])
    const report = await readJson(review)
    const { hashes, added, changed, missing } = sturentsChanges(report, previous.hashes ?? {})
    const stageFingerprint = canonicalHash({
      target: stageTarget,
      config: await readJson(config),
      items: report.items.map(item => [
        item.external_id, item.payload_hash, item.action, item.canonical_property_id, item.canonical_slug,
      ]),
    })
    const reuseStage = mode === 'stage' && previous.stage?.fingerprint === stageFingerprint
    await saveJson(join(run, 'changes.json'), {
      added, changed, missing, stage_reused: reuseStage,
      ...(reuseStage ? { stage_run: previous.stage.run } : {}),
    })
    if (reviewCode !== 0) return reviewCode
    let stage = previous.stage
    if (mode === 'stage' && !reuseStage) {
      // Keep the exact input available for the existing CLI's --resume path.
      const stageCode = await importCommand(['stage', ...args, '--out', join(run, 'stage.json')], env)
      if (stageCode !== 0) return stageCode
      stage = { fingerprint: stageFingerprint, run: basename(run) }
    }
    await saveJson(checkpoint, { hashes, stage, observed_at: observedAt })
    return 0
  } finally {
    await rmdir(lock)
  }
}
