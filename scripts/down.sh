#!/usr/bin/env bash
# Stops the branch servers started by scripts/up.sh (all, or the variants named).
# Only kills a pid recorded in .run/ that is still listening on that variant's port.
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/variants.sh
for row in "${VARIANTS[@]}"; do
  read -r name port _ <<<"$row"
  [[ $# -gt 0 && " $* " != *" $name "* ]] && continue
  pidfile=".run/$name.pid"
  [[ -f "$pidfile" ]] || continue
  pid="$(cat "$pidfile")"
  if lsof -nP -a -p "$pid" -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    kill "$pid" && echo "stopped $name (:$port)"
  fi
  rm -f "$pidfile"
done
