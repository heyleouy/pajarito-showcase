# Single source of truth for the shell scripts: "<name> <port> <branch>".
# src/data/variants.json carries the same list plus display metadata.
VARIANTS=(
  "current 4401 ui/current"
  "stitch-a 4402 ui/stitch-a"
  "stitch-b 4403 ui/stitch-b"
  "stitch-c 4404 ui/stitch-c"
  "magicpatterns-fluid-command 4405 ui/magicpatterns-fluid-command"
  "magicpatterns-quiet-data 4406 ui/magicpatterns-quiet-data"
  "magicpatterns-pacific-native 4407 ui/magicpatterns-pacific-native"
  "magicpath-fluid-command 4408 ui/magicpath-fluid-command"
  "magicpath-quiet-data 4409 ui/magicpath-quiet-data"
  "magicpath-pacific-native 4410 ui/magicpath-pacific-native"
  "liquid-glass 4411 ui/liquid-glass"
)
PAJARITO_ROOT="${PAJARITO_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
VARIANTS_DIR="${VARIANTS_DIR:-$PAJARITO_ROOT/ui-variants}"
