#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${PRIVATE_DIR:?Set PRIVATE_DIR to an absolute private directory outside the repository}"
: "${PGSERVICE:?Set PGSERVICE to the read-only accommodation catalogue connection}"
: "${STURENTS_CHANNEL_ID:?Inject the channel ID through the server secret manager}"
: "${STURENTS_CHANNEL_KEY:?Inject the regenerated channel key through the server secret manager}"

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.."
mkdir -p -- "$PRIVATE_DIR"
test -r "$PRIVATE_DIR/sturents-operator.json"
baseline=$(mktemp "$PRIVATE_DIR/baseline.XXXXXXXX")
if ! PGOPTIONS='-c default_transaction_read_only=on' psql -XAt --no-password \
  --set=ON_ERROR_STOP=1 --file=scripts/partner-import/baseline.sql > "$baseline"; then
  rm -f -- "$baseline"
  exit 1
fi
printf 'Catalogue baseline: %s\n' "$baseline"
node scripts/partner-import/batch.mjs dry-run homes-for-students "$baseline" "$PRIVATE_DIR" "$PRIVATE_DIR/sturents-operator.json"
