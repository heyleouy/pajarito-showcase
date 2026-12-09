#!/usr/bin/env bash
# Runs integration + E2E (accessibility and responsive included) for each branch, one at a time,
# against its own server from scripts/up.sh. WARNING: resets the local database (test fixtures)
# for every branch, then restores it at the end: `pnpm db:reset` (super admin from .env) and
# `pnpm db:seed:demo`.
#   bash scripts/verify.sh                 # all variants
#   bash scripts/verify.sh stitch-a ...    # some variants
# Results: .run/verify/<variant>.{integration,e2e}.log and .run/verify/summary.tsv
set -uo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.nvm/versions/node/v22.21.1/bin:$HOME/Library/pnpm:$PATH"
source scripts/variants.sh
OUT="$PWD/.run/verify"
mkdir -p "$OUT"
SUMMARY="$OUT/summary.tsv"
[[ -f "$SUMMARY" ]] || printf 'variant\tport\tintegration\te2e\tat\n' >"$SUMMARY"

tally() { # log kind -> "passed/total" or FAILED
  local log=$1
  if [[ $2 == vitest ]]; then
    grep -E '^\s+Tests ' "$log" | tail -1 | sed -E 's/^\s+Tests\s+//'
  else
    grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped)' "$log" | tr -s ' ' | tr '\n' ' '
  fi
}

for row in "${VARIANTS[@]}"; do
  read -r name port _ <<<"$row"
  [[ $# -gt 0 && " $* " != *" $name "* ]] && continue
  repo="$VARIANTS_DIR/$name/pajarito-platform"
  echo "▸ $name (:$port)"
  # fresh server: the in-memory rate limits (lib/http.ts) start empty
  bash scripts/down.sh "$name" >/dev/null
  bash scripts/up.sh "$name" | tail -1

  (cd "$repo" && pnpm db:reset:test </dev/null >"$OUT/$name.reset.log" 2>&1)
  (cd "$repo" && pnpm test:integration </dev/null >"$OUT/$name.integration.log" 2>&1)
  ires=$?
  (cd "$repo/apps/web" && E2E_BASE_URL="http://127.0.0.1:$port" npx playwright test </dev/null >"$OUT/$name.e2e.log" 2>&1)
  eres=$?
  i="$( [[ $ires == 0 ]] && echo ok || echo FAIL ) $(tally "$OUT/$name.integration.log" vitest)"
  e="$( [[ $eres == 0 ]] && echo ok || echo FAIL ) $(tally "$OUT/$name.e2e.log" pw)"
  printf '%s\t%s\t%s\t%s\t%s\n' "$name" "$port" "$i" "$e" "$(date +%H:%M)" >>"$SUMMARY"
  echo "  integration: $i"
  echo "  e2e:         $e"
done

echo "▸ restoring the local database: super admin + demo data"
root="$PAJARITO_ROOT/pajarito-platform"
(cd "$root" && pnpm db:reset </dev/null >"$OUT/restore.log" 2>&1 && pnpm db:seed:demo </dev/null >>"$OUT/restore.log" 2>&1) \
  && echo "  restored" || echo "  RESTORE FAILED (see $OUT/restore.log)"
# Personal team accounts live outside the repo (~/.config/pajarito); re-create them when present.
team="${PAJARITO_TEAM_SEED:-$HOME/.config/pajarito/seed-team.sh}"
if [ -x "$team" ]; then "$team" >>"$OUT/restore.log" 2>&1 && echo "  team accounts restored" || echo "  TEAM SEED FAILED (see $OUT/restore.log)"; fi
column -t -s $'\t' "$SUMMARY"
