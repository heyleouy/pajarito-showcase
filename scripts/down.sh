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
  # the recorded pid is the server itself (node adapter) or its parent (pnpm > wrangler > workerd)
  owned=0
  for l in $(lsof -nP -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null); do
    p=$l
    while [[ -n "$p" && "$p" -gt 1 ]]; do
      [[ "$p" == "$pid" ]] && owned=1 && break
      p="$(ps -o ppid= -p "$p" 2>/dev/null | tr -d ' ')"
    done
  done
  if [[ $owned == 1 ]]; then
    pkill -P "$pid" 2>/dev/null
    for l in $(lsof -nP -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null); do kill "$l" 2>/dev/null; done
    kill "$pid" 2>/dev/null; echo "stopped $name (:$port)"
  fi
  rm -f "$pidfile"
done
