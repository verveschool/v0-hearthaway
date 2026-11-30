/* eslint-disable @typescript-eslint/no-require-imports -- Node CLI. */
/* Export the reviewed projection for an auditable database import. */
const fs = require('node:fs')
const ts = require('typescript')
require.extensions['.ts'] = function (module, filename) {
  const source = fs.readFileSync(filename, 'utf8')
  module._compile(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText, filename)
}
const { buildPilotProperties, capturedProperties } = require('../../app/accommodation/scraye-preview/projection.ts')
const properties = [...buildPilotProperties(), ...capturedProperties()]
const sources = [...require('../../app/accommodation/scraye-preview/listings.json'), ...require('../../app/accommodation/scraye-preview/captured.json')]
const sourceById = new Map(sources.map(source => [source.id, source]))
const rooms = properties.flatMap(p => p.roomTypes)
const ids = rooms.map(r => r.sourceId)
if (properties.length !== 868 || rooms.length !== 870 || new Set(ids).size !== 870) throw new Error('Unexpected Scraye inventory')
for (const p of properties) for (const r of p.roomTypes) {
  if (!r.sourceRent || !r.partnerOffers?.[0]?.displayRent || !r.catalogueSlug) throw new Error(`Missing rent or identity for ${r.sourceId}`)
  r.sourceCapture = sourceById.get(r.sourceId)
  if (!r.sourceCapture) throw new Error(`Missing captured source for ${r.sourceId}`)
}
if (process.argv[2] === '--stage-sql') {
  const index = Number(process.argv[3])
  if (!Number.isInteger(index) || index < 0 || index >= Math.ceil(properties.length / 50)) throw new Error('Invalid chunk index')
  const snapshot = { properties: properties.slice(index * 50, (index + 1) * 50).map((property, i) => ({ ...property, _position: index * 50 + i + 1 })) }
  const literal = JSON.stringify(snapshot).replaceAll("'", "''")
  const key = `scraye-full-v1:${index}`
  process.stdout.write(`begin; insert into catalogue_staging.source_snapshots(source_commit,snapshot) values ('${key}','${literal}'::jsonb) on conflict(source_commit) do nothing; do $$ begin if not exists(select from catalogue_staging.source_snapshots where source_commit='${key}' and snapshot='${literal}'::jsonb) then raise exception 'Staged Scraye source differs'; end if; end $$; commit;`)
} else {
  process.stdout.write(JSON.stringify(properties))
}
