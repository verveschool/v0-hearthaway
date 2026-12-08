# Homes for Students first live StuRents review

## Production daily refresh

Vercel calls `/api/cron/homes-for-students` once a day at 06:00 UTC. On Hobby it can run during the following 59 minutes. Apply the sync readiness migration before releasing code that calls its RPCs. Production requires `CRON_SECRET`, `STURENTS_CHANNEL_ID`, `STURENTS_CHANNEL_KEY`, `ACCOMMODATION_SUPABASE_URL`, and either `ACCOMMODATION_SUPABASE_SECRET_KEY` or `ACCOMMODATION_SUPABASE_SERVICE_ROLE_KEY`.

The production pilot is limited to Atlas House, Hollingbury House and St Leonard’s House. Its budget is four upstream requests per run, matching the observed summary plus one properties page for each of the three reviewed landlord accounts. Additional pagination exceeds that budget and holds publication. Check the signed licence for request and volume limits, fees, and catalogue and image republication rights. Reconcile those rights with the provider config before widening the pilot.

Review newly distributed accounts with Homes for Students. Preview the exact scope against the current canonical catalogue from a protected capture. Verify addresses, stable building and room IDs, slugs, rights, and withdrawal exclusions. Stage and approve new buildings before making them eligible for refresh, and update the route allowlist, SQL snapshot contract and request budget together. Keep other callers using this channel on the same request gate, or leave those callers off while the production cron owns polling. The standalone review script still uses its filesystem cache.

Match the Vercel invocation to `last_started`, `last_success`, the returned snapshot ID and the property and room counts. Use the following read-only query for a daily health check. Alert on `needs_attention` after the cron window. A terminated invocation or a failure before it acquires the run claim can only be detected through the timestamps and Vercel logs.

```sql
select s.last_started, s.last_success, s.last_error,
  s.last_success is null
    or s.last_success < now() - interval '26 hours'
    or s.last_error is not null
    or (s.last_started > s.last_success and s.last_started < now() - interval '2 minutes')
    as needs_attention
from (values (true)) as singleton(id)
left join catalogue_staging.sturents_hfs_sync_state s using (id);
```

After a failure, the last committed catalogue remains visible. Prices and offers are suppressed when their source observation passes 36 hours. Vercel does not retry failed cron invocations. Check the shared cooldown and any longer upstream `Retry-After` before an authorized recovery run.

## Initial review record

On 4 December 2026, StuRents confirmed that HearthAway is Live and the channel keys were regenerated. Homes for Students selects the accounts distributed to HearthAway. StuRents approved daily full requests, blocks identical requests within 15 minutes and refers request and volume limits to the signed API licence.

[PR #146](https://github.com/verveschool/v0-hearthaway/pull/146) verified three buildings and 51 room types across three operator accounts against an empty catalogue baseline. The pilot is a comparison point. Review the current account selection and the upstream property record count independently. That count includes disabled records and differs from the number of buildings after grouping.

The read-only accommodation database check on 4 December found zero Homes for Students or StuRents staging runs, no matching partner registration and no matching provider rows or exact withdrawn names in the catalogue query. The existing staging bucket is private. The repository provider config keeps all permissions off. Actual feed scope and rights to stage or copy images remain to be confirmed.

## First run

1. Confirm the Homes for Students company and each distributed landlord ID in Channel Manager. Confirm the upstream record count for that exact scope, including disabled records. Recover the pilot's reviewed single-building address mappings where available and reconfirm their postcodes, roads and property numbers. Otherwise hold ambiguous grouping for review. Verify the signed licence limits before requesting the feed.
2. Inject the regenerated `STURENTS_CHANNEL_ID` and `STURENTS_CHANNEL_KEY` into a private server process. Use a read-only PostgreSQL service for the accommodation project `yqhnwpgopurcmbifllku`. Configure TLS verification and the service credentials with mode 0600 on that host. Keep the operator JSON, database service configuration, run logs and captures outside the checkout. Disable shell tracing.
3. Set up the private working directory and create `sturents-operator.json` there with mode 0600.

```sh
umask 077
export PRIVATE_DIR=/srv/private/hearthaway/sturents
export PGSERVICE=hearthaway-accommodation-readonly
install -d -m 700 "$PRIVATE_DIR"
```

Use this schema and replace the placeholders with the confirmed values. Replace `null` with the independently confirmed integer.

```json
{
  "partner": "homes-for-students",
  "company_id": "REVIEWED_COMPANY_ID",
  "landlord_ids": ["REVIEWED_DISTRIBUTED_LANDLORD_ID"],
  "expected_count": null,
  "buildings": []
}
```

For each verified single-building landlord, the existing adapter accepts a building entry with `landlord`, a stable `building_id`, `name`, `postcode`, `road_name` and `property_number` (empty string if absent). Reuse reviewed building IDs on future runs.

From the repository root, run the importer tests and perform one read-only review.

```sh
node --test scripts/partner-import/*.test.mjs
bash scripts/partner-import/sturents-daily-review.sh
```

The script exports a fresh baseline with PostgreSQL in read-only mode, then runs the existing signed GET client and local audit. It prints the baseline path and writes the run evidence under `$PRIVATE_DIR/homes-for-students-*`. In case of 429 or network error, use the same state directory and wait for the persisted cooldown or the longer `Retry-After`. Use the already captured manifest for repeated validation.

```sh
node scripts/partner-import/cli.mjs dry-run \
  --input "$REVIEWED_RUN/manifest.json" \
  --config scripts/partner-import/configs/homes-for-students.json \
  --baseline "$REVIEWED_BASELINE" \
  --out "$REVIEWED_RUN/replay.json"
```

Set `REVIEWED_RUN` to the exact run directory and `REVIEWED_BASELINE` to the path printed for that run. Use the snapshot review from the original run when reviewing a replay.

## Review checklist

- Reconcile each distributed account's page and source counts with the independent total. Compare the building and room counts with the earlier three-building, 51-room sample and explain each difference. A wrong company, missing account, repeated source ID, incomplete pagination or count mismatch fails capture. A different account scope starts a new comparison. Investigate unexpected drops, including drops that a gain on another account could mask.
- Review `review.json` for manifest errors, duplicate room or offer IDs, and possible catalogue duplicates. Stable source keys identify rooms within properties. Ambiguous addresses or rooms with new source IDs require review before reuse or creation. Spot-check one property across the feed, manifest and catalogue baseline, including its rooms, images and GBP weekly prices.
- Check `snapshot-review.json` against Ashton House (Manchester), Beaverbank Place (Edinburgh) and Firhill Court (Glasgow). The run holds when a withdrawn name appears in raw or normalized inventory, even when the feed city differs. Verify aliases and stable feed IDs with the operator. The Homes for Students withdrawal takes precedence over a conflicting availability or promotional entry. Ask the operator to correct the account selection or feed before retrying. Affected catalogue records, if found through aliases or another provider, need a separate ownership decision.
- Use `changes.json` and `snapshot-review.json` to investigate missing buildings, rooms and offers. Retain the evidence until all missing IDs have a disposition. A missing ID requires confirmation against the contracted account scope and a complete snapshot before any future removal decision. The review performs no deactivations.
- Keep unavailable, restricted, unknown, unpriced, undated and expired offers out of public price selection. Review changed prices and select only from the latest complete snapshot, at the matching room and contract, in GBP per week per person. Preserve the source precision. If the last accepted capture is older than 36 hours, flag prices as stale and investigate before using them. The 36-hour review threshold allows one daily interval plus 12 hours for recovery.

## Daily job

After accepting the first full review, configure one server-side job per channel at 06:00 UTC (11:30 IST) with the same private state directory, an injected server secret environment and a monitored nonzero exit. Use a scheduler set to UTC. Run this exact command in the job after setting `PRIVATE_DIR`, `PGSERVICE` and the two StuRents variables through the job environment.

```sh
cd /srv/hearthaway
bash scripts/partner-import/sturents-daily-review.sh
```

For a UTC cron daemon that already injects the job environment, the entry is:

```cron
0 6 * * * cd /srv/hearthaway && /usr/bin/bash scripts/partner-import/sturents-daily-review.sh
```

The worker uses a shared lock and persisted cooldown for that channel. A rejected capture or review leaves the previous accepted comparison intact. Retain the protected evidence and review queue according to the signed licence. The job is a configuration example and has not been installed.

## Private staging after approval

Confirm the approved **test** Supabase project, staging schema, exact listing and image hosts, private bucket, active backend registration, permission reference, `can_import` and `can_copy_images`. Record rights only from authorized evidence. The local config guides review and cannot grant backend permissions. Keep `can_republish` disabled for this pilot.

With the approved test project URL and project ref set through the job environment and `HEARTHAWAY_IMPORT_SERVER_KEY` injected securely, use the already captured manifest only after the matching snapshot review passes, has no withdrawal matches and is still current. Run the exact-manifest stage in that test project so no additional feed request is needed.

```sh
node scripts/partner-import/cli.mjs stage \
  --input "$REVIEWED_RUN/manifest.json" \
  --config scripts/partner-import/configs/homes-for-students.json \
  --baseline "$REVIEWED_BASELINE" \
  --out "$REVIEWED_RUN/test-stage.json"
```

Verify every staged item and assigned canonical ID, room-to-property relationship, image provenance and private object receipt against the reviewed run. Re-run the same command to check idempotency. A failed run may be retried with `--resume` using the same reviewed inputs. The existing CLI has no public publishing command.

## Expanded portfolio discovery (review only)

The operator file may set `discover_landlords: true` for one independently verified
`company_id` and include the previously reviewed `landlord_ids`. Set positive
`maximum_count` and `maximum_requests` from the signed licence and an agreed run
budget; the latter includes the summary and every properties page. Run the usual
private daily-review command in dry-run mode, once per reviewed company. Do not
run this alongside the production cron: the local cache and lock are not shared
with the production database request gate. Coordinate the polling window and
preserve the same cache so identical requests remain at least 15 minutes apart.

`discovery.json` lists added and missing accounts. A missing reviewed account
stops capture. `discovery-holds.json` lists unmapped PBSA records for building
review; `review.json` compares source identities and addresses against the supplied
catalogue baseline. Its create counts for unmapped PBSA records are provisional
source rows, not new buildings. `snapshot-review.json` identifies withdrawn
names and held or missing prices and offers. A changed account scope has no
comparable previous checkpoint. No absence is treated as a withdrawal.

Discovery manifests are marked review-only and cannot be staged or sent to the
HFS projection. Existing account building mappings and slugs must be retained;
review each new building's address, source identity, room relationships and
potential duplicates against a current read-only catalogue export. The current
adapter supports one reviewed PBSA building per landlord; multi-building accounts
need further mapping work. House records follow their existing separate publisher,
which is not extended by this discovery path. Once scope, rights, mappings and
request budget are reviewed, production support requires corresponding route and
SQL snapshot contract changes and a separate approved release and import. Never
interpret a successful discovery as publication readiness.

A reviewed `buildings` mapping may include `address_aliases`, an array of exact
`postcode`, `road_name`, and `property_number` triples. Each triple must be
verified against the same building before it is added. Unknown variants, differing
cities or conflicting UPRNs still fail closed. The canonical address and building
ID remain unchanged.
