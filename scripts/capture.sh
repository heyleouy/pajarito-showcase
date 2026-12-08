#!/usr/bin/env bash
# Regenerates showcase screenshots for every branch that is up (see scripts/up.sh).
#   bash scripts/capture.sh            # all variants that answer /api/health
#   bash scripts/capture.sh stitch-a   # one variant
# Demo accounts only; fails if the super admin's email shows up on any page.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.nvm/versions/node/v22.21.1/bin:$HOME/Library/pnpm:$PATH"
source scripts/variants.sh

status=0
for row in "${VARIANTS[@]}"; do
  read -r name port _ <<<"$row"
  [[ $# -gt 0 && " $* " != *" $name "* ]] && continue
  if ! curl -fs "http://127.0.0.1:$port/api/health" >/dev/null; then
    echo "skip $name: nothing on :$port (run scripts/up.sh)"; continue
  fi
  node scripts/capture.mjs --variant "$name" --port "$port" </dev/null || status=1
done
exit $status
