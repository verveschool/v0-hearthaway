import { readFile, writeFile } from 'node:fs/promises'
import { planHfsImport } from './sturents-hfs-plan.mjs'

const [manifestPath, configPath, baselinePath, outputPath] = process.argv.slice(2)
if (!manifestPath || !configPath || !baselinePath || !outputPath) {
  throw new Error('Usage: node sturents-hfs-plan-cli.mjs MANIFEST CONFIG BASELINE PRIVATE_OUTPUT')
}
const [manifest, config, baseline] = await Promise.all([manifestPath, configPath, baselinePath]
  .map(async path => JSON.parse(await readFile(path, 'utf8'))))
const result = planHfsImport(manifest, config, baseline)
await writeFile(outputPath, JSON.stringify(result, null, 2) + '\n', { mode: 0o600, flag: 'wx' })
console.log(JSON.stringify({ counts: result.counts, manifest_errors: result.audit.errors.length,
  output: outputPath, database_writes: 0 }))
if (result.audit.errors.length || result.held.length) process.exitCode = 1
