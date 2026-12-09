#!/usr/bin/env bash
# Starts the 10 pajarito branches on ports 4401-4410, all against the local Supabase (554xx).
#   bash scripts/up.sh             # every variant
#   bash scripts/up.sh stitch-a    # some variants
# Idempotent: creates a missing worktree, rebuilds only when the branch head changed since the
# last build, and leaves a server that already answers /api/health alone.
set -uo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.nvm/versions/node/v22.21.1/bin:$HOME/Library/pnpm:$PATH"
source scripts/variants.sh
RUN="$PWD/.run"
mkdir -p "$RUN"

healthy() { curl -fs "http://127.0.0.1:$1/api/health" >/dev/null 2>&1; }

ensure_worktree() { # name branch
  local dir="$VARIANTS_DIR/$1"
  for repo in pajarito-design-system pajarito-platform; do
    [[ -d "$dir/$repo" ]] && continue
    echo "  creating worktree $dir/$repo ($2)"
    # a design-system branch exists only when the variant changed tokens; otherwise use main
    git -C "$PAJARITO_ROOT/$repo" worktree add "$dir/$repo" "$2" >/dev/null 2>&1 \
      || git -C "$PAJARITO_ROOT/$repo" worktree add "$dir/$repo" -b "$2" "origin/$2" >/dev/null 2>&1 \
      || { [[ $repo == pajarito-design-system ]] && git -C "$PAJARITO_ROOT/$repo" worktree add --detach "$dir/$repo" origin/main >/dev/null; } \
      || return 1
    (cd "$dir/$repo" && pnpm install --frozen-lockfile </dev/null >/dev/null) || return 1
  done
  # the design-system build reads the brand kit from a sibling folder
  [[ -e "$dir/pajarito-brand-kit" ]] || ln -s "$PAJARITO_ROOT/pajarito-brand-kit" "$dir/pajarito-brand-kit"
  [[ -e "$dir/pajarito-platform/.env" ]] || ln -s "$PAJARITO_ROOT/pajarito-platform/.env" "$dir/pajarito-platform/.env"
}

declare -a SUMMARY
for row in "${VARIANTS[@]}"; do
  read -r name port branch <<<"$row"
  [[ $# -gt 0 && " $* " != *" $name "* ]] && continue
  web="$VARIANTS_DIR/$name/pajarito-platform/apps/web"
  echo "▸ $name ($branch) on :$port"
  ensure_worktree "$name" "$branch" || { SUMMARY+=("$name|$port|FAILED: worktree"); continue; }

  # build stamp = both heads + any uncommitted edits, so work in progress also triggers a rebuild
  head=""
  for repo in pajarito-platform pajarito-design-system; do
    d="$VARIANTS_DIR/$name/$repo"
    head+="$(git -C "$d" rev-parse HEAD):$( (git -C "$d" diff HEAD; git -C "$d" ls-files -o --exclude-standard | xargs -I{} cat "$d/{}" 2>/dev/null) | shasum | cut -c1-12);"
  done
  stale=0
  [[ ! -f "$web/dist/server/entry.mjs" && ! -f "$web/dist/_worker.js/index.js" || "$(cat "$RUN/$name.built" 2>/dev/null)" != "$head" ]] && stale=1
  if healthy "$port" && [[ $stale == 0 ]]; then SUMMARY+=("$name|$port|already up"); continue; fi
  if healthy "$port"; then
    echo "  code changed since the running build: restarting"
    bash scripts/down.sh "$name" >/dev/null
    for _ in $(seq 1 20); do healthy "$port" || break; sleep 0.5; done
    if healthy "$port"; then SUMMARY+=("$name|$port|FAILED: :$port busy (not started by up.sh?)"); continue; fi
  fi
  if [[ $stale == 1 ]]; then
    echo "  building…"
    if ! (cd "$web" && pnpm build </dev/null >"$RUN/$name.build.log" 2>&1); then
      SUMMARY+=("$name|$port|FAILED: build (see .run/$name.build.log)"); continue
    fi
    echo "$head" >"$RUN/$name.built"
  fi

  # exec: the recorded pid is node itself; the redirects detach it from this script's stdout
  # Cloudflare-adapter branches (wrangler.jsonc) run through `pnpm preview` (wrangler dev); the rest use the node adapter.
  if [[ -f "$web/wrangler.jsonc" ]]; then serve=(pnpm preview); else serve=(node --env-file-if-exists=../../.env ./dist/server/entry.mjs); fi
  (cd "$web" && exec env APP_URL="http://127.0.0.1:$port" PORT="$port" HOST=127.0.0.1 \
    nohup "${serve[@]}") </dev/null >"$RUN/$name.log" 2>&1 &
  echo $! >"$RUN/$name.pid"
  for _ in $(seq 1 60); do healthy "$port" && break; sleep 0.5; done
  if healthy "$port"; then SUMMARY+=("$name|$port|up"); else SUMMARY+=("$name|$port|FAILED: no /api/health (see .run/$name.log)"); fi
done

printf '\n%-30s %-6s %s\n' VARIANT PORT STATUS
for s in "${SUMMARY[@]}"; do IFS='|' read -r n p st <<<"$s"; printf '%-30s %-6s %s  http://127.0.0.1:%s\n' "$n" "$p" "$st" "$p"; done
