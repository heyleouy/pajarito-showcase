# pajarito UI showcase

A static Astro site that compares the 10 UI branches of
[`pajarito-platform`](https://github.com/heyleouy/pajarito-platform): nine design concepts and the
current UI. Every branch has the same features; only the interface changes.

| Variant | Branch | Port | Source tool |
| --- | --- | --- | --- |
| Current UI (Pacific) | `ui/current` | 4401 | pajarito |
| Fluid Command (concept A) | `ui/stitch-a` | 4402 | Google Stitch |
| Quiet Data (concept B) | `ui/stitch-b` | 4403 | Google Stitch |
| Pacific Native (concept C) | `ui/stitch-c` | 4404 | Google Stitch |
| Fluid Command | `ui/magicpatterns-fluid-command` | 4405 | Magic Patterns |
| Quiet Data | `ui/magicpatterns-quiet-data` | 4406 | Magic Patterns |
| Pacific Native | `ui/magicpatterns-pacific-native` | 4407 | Magic Patterns |
| Fluid Command | `ui/magicpath-fluid-command` | 4408 | MagicPath |
| Quiet Data | `ui/magicpath-quiet-data` | 4409 | MagicPath |
| Pacific Native | `ui/magicpath-pacific-native` | 4410 | MagicPath |

Each branch documents its concept in `docs/ui-variants/<variant>.md`: the source, the tokens, the
component mapping, and what was not replicated.

## What the site shows

- **Variants** (`/`): one card per branch, with desktop (1440) and mobile (390) screenshots of
  Explorar, the demand detail, Publicar pedido, Propuestas, Conexiones and Perfil. Each card links
  to its branch, its inventory, its source design, and its live server.
- **Variant page** (`/v/<variant>/`): every key screen next to the source design, when the source
  tool designed that screen. Screens marked "adaptada" were not in the source and take its visual
  language.
- **Compare** (`/compare/<screen>/`): one screen across all variants, side by side, with each
  variant's source design. Filters for variants, size and source need JavaScript; without it,
  everything shows.

## Requirements

- Node 22 and pnpm 10. On this machine:
  `export PATH=$HOME/.nvm/versions/node/v22.21.1/bin:$HOME/Library/pnpm:$PATH`.
- The sibling folders in `~/Documents/GitHub/personal/pajarito/`: `pajarito-platform` (with its
  `.env`), `pajarito-design-system` and `pajarito-brand-kit`.
- The local Supabase of `pajarito-platform` running on ports 554xx (`pnpm db:start` in
  `pajarito-platform`), with the demo data loaded (`pnpm db:seed:demo`).

## Open the showcase

```sh
pnpm install
pnpm build      # builds the design system, checks every screenshot exists, builds the site
pnpm preview    # http://127.0.0.1:4430
```

`pnpm dev` serves the same site with hot reload on the same port.

## Run the 10 branches ("probar en vivo")

```sh
pnpm up                  # or: bash scripts/up.sh [variant ...]
pnpm down                # or: bash scripts/down.sh [variant ...]
```

`scripts/up.sh`:

1. creates any missing worktree in `../ui-variants/<variant>/{pajarito-platform,pajarito-design-system}`;
2. rebuilds a branch only when its code changed since the last build;
3. starts it on its port with `APP_URL` set to that port, so email links stay on the same branch;
4. waits for `/api/health` and prints a summary.

Running it twice is safe. All branches share the local database. Logs are in `.run/`.

Sign in with a demo account (`*.demo.test`). The password is `SEED_DEMO_PASSWORD` in the platform
`.env`.

## Regenerate the screenshots

```sh
pnpm up
pnpm capture             # or: bash scripts/capture.sh [variant ...]
```

`scripts/capture.mjs` signs in only with the two fictional demo accounts of the product video. It
reuses the leak guard from `apps/web/demo-video/tour.spec.ts`: on every page load it looks for
`SEED_SUPERADMIN_EMAIL` in the page text. If the email appears, the script deletes that run's
screenshots and exits with status 1. Credentials are read from the platform `.env` and are never
written to disk. Only session cookies are saved, in `.auth/`, which git ignores.

Source designs are rendered from `pajarito-master-workspace/design-sources/renders` into
`public/sources/` with `pnpm sync-sources`.

## Verify every branch

```sh
bash scripts/verify.sh [variant ...]
```

For each branch, one at a time, the script:

1. restarts the branch server;
2. resets the database to the test fixtures;
3. runs the integration tests and the full E2E suite (including accessibility and responsive)
   with `E2E_BASE_URL` set to that branch's port.

When all branches are done, it restores the database (`pnpm db:reset`, then
`pnpm db:seed:demo`). Results go to `.run/verify/summary.tsv`.

**Warning:** this script wipes the local database while it runs.

## Not deployed

This site is not deployed. Cloudflare Pages previews, with one URL per branch, are planned.
