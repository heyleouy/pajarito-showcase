#!/usr/bin/env node
/**
 * Screenshots one running pajarito branch with demo accounts only.
 *
 *   node scripts/capture.mjs --variant stitch-a --port 4402 [--screens all|explore,profile] [--out DIR] [--auth DIR]
 *
 * Output: <out>/<screen>@1440.png and <screen>@390.png (default out: public/shots/<variant>).
 * Credentials come from the platform .env (SEED_DEMO_PASSWORD); nothing is printed or written
 * except the session cookies in .auth/ (git-ignored).
 *
 * Leak guard (same rule as apps/web/demo-video/tour.spec.ts): every page that loads is checked
 * for SEED_SUPERADMIN_EMAIL; any hit deletes that run's shots and exits 1.
 */
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PAJARITO = process.env.PAJARITO_ROOT ?? resolve(ROOT, '..');

const { values: args } = parseArgs({
  options: {
    variant: { type: 'string' },
    port: { type: 'string' },
    screens: { type: 'string', default: 'default' },
    out: { type: 'string' },
    auth: { type: 'string' },
    env: { type: 'string', default: resolve(PAJARITO, 'pajarito-platform/.env') },
  },
});
if (!args.variant || !args.port) {
  console.error('usage: capture.mjs --variant <name> --port <port> [--screens all|a,b] [--out dir]');
  process.exit(2);
}

function readEnv(file) {
  if (!existsSync(file)) return {};
  const out = {};
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}
const env = { ...readEnv(args.env), ...process.env };
const PASSWORD = env.SEED_DEMO_PASSWORD ?? '';
const REAL = (env.SEED_SUPERADMIN_EMAIL ?? '').toLowerCase();
if (!PASSWORD) throw new Error('SEED_DEMO_PASSWORD missing (platform .env)');
if (!REAL) throw new Error('SEED_SUPERADMIN_EMAIL missing: the leak guard needs it');

/**
 * Fictional *.demo.test accounts from pnpm db:seed:demo. `a` has connections, received proposals and
 * a demand on a freshly seeded database; `b` is the demo-video viewer of Explorar.
 */
const CAST = {
  a: 'santiago.nunez31@agentes-del-prado.demo.test',
  b: 'agustina.pereira104@torres-del-sur-desarroll.demo.test',
};
for (const email of Object.values(CAST)) {
  if (!email.endsWith('.demo.test')) throw new Error(`not a demo account: ${email}`);
}

const firstLink = (list, prefix) => async (page) => {
  await page.goto(list);
  const hrefs = await page
    .locator(`main a[href^="${prefix}"]`)
    .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  const href = hrefs.find((h) => h && /\/[0-9a-f-]{36}/.test(h));
  if (!href) throw new Error(`no ${prefix}<id> link on ${list}`);
  return href;
};

/** name -> who + path. `default` = the showcase set. */
const SCREENS = {
  explore: { as: 'b', path: '/app/discover' },
  'demand-detail': { as: 'b', path: firstLink('/app/discover', '/app/demands/') },
  'demand-new': { as: 'a', path: '/app/demands/new' },
  proposals: { as: 'a', path: '/app/proposals' },
  connections: { as: 'a', path: '/app/connections' },
  profile: { as: 'a', path: '/app/profile' },
  dashboard: { as: 'a', path: '/app' },
  'my-demands': { as: 'a', path: '/app/my-demands' },
  notifications: { as: 'a', path: '/app/notifications' },
  'connection-detail': { as: 'a', path: firstLink('/app/connections', '/app/connections/') },
  settings: { as: 'a', path: '/app/settings' },
  login: { as: null, path: '/login' },
  landing: { as: null, path: '/' },
};
const DEFAULT = ['explore', 'demand-detail', 'demand-new', 'proposals', 'connections', 'profile'];
const names =
  args.screens === 'all' ? Object.keys(SCREENS) : args.screens === 'default' ? DEFAULT : args.screens.split(',');
for (const n of names) if (!SCREENS[n]) throw new Error(`unknown screen ${n}; known: ${Object.keys(SCREENS)}`);

const BASE = `http://127.0.0.1:${args.port}`;
const OUT = resolve(args.out ?? resolve(ROOT, 'public/shots', args.variant));
// One session folder per caller: parallel callers sharing a refresh token get it revoked.
const AUTH = resolve(args.auth ?? resolve(ROOT, '.auth'));
mkdirSync(OUT, { recursive: true });
mkdirSync(AUTH, { recursive: true });

const VIEWPORTS = [
  { width: 1440, opts: { viewport: { width: 1440, height: 900 } } },
  { width: 390, opts: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
];

const browser = await chromium.launch();
const leaks = [];
const written = [];

function guard(page) {
  page.on('load', async () => {
    const text = (await page.locator('body').innerText().catch(() => '')).toLowerCase();
    if (text.includes(REAL)) leaks.push(page.url());
  });
}

/** Cookies are host-scoped, not port-scoped: one login per account serves every branch. */
async function contextFor(who, opts) {
  const base = { ...opts, baseURL: BASE, locale: 'es-UY', timezoneId: 'America/Montevideo' };
  if (!who) return browser.newContext(base);
  const state = resolve(AUTH, `${CAST[who]}.json`);
  if (existsSync(state)) {
    const ctx = await browser.newContext({ ...base, storageState: state });
    const probe = await ctx.newPage();
    await probe.goto('/app');
    const ok = new URL(probe.url()).pathname.startsWith('/app');
    await probe.close();
    if (ok) return ctx;
    await ctx.close();
  }
  const ctx = await browser.newContext(base);
  const page = await ctx.newPage();
  guard(page);
  await page.goto('/login');
  await page.locator('input[type="email"], input[name="email"]').first().fill(CAST[who]);
  await page.locator('#password').fill(PASSWORD);
  await page.locator('form:has(#password) button[type="submit"]').first().click();
  await page.waitForURL(/\/app\/?$/, { timeout: 20_000 });
  await ctx.storageState({ path: state });
  await page.close();
  return ctx;
}

try {
  for (const { width, opts } of VIEWPORTS) {
    const contexts = {};
    for (const name of names) {
      const { as, path } = SCREENS[name];
      const key = as ?? 'anon';
      contexts[key] ??= await contextFor(as, opts);
      const page = await contexts[key].newPage();
      guard(page);
      const target = typeof path === 'function' ? await path(page) : path;
      const res = await page.goto(target, { waitUntil: 'networkidle' });
      if (!res || res.status() >= 400) throw new Error(`${name}: HTTP ${res?.status()} at ${target}`);
      await page.evaluate(() => document.fonts.ready);
      const file = resolve(OUT, `${name}@${width}.png`);
      await page.screenshot({ path: file, fullPage: true });
      written.push(file);
      await page.close();
    }
    for (const ctx of Object.values(contexts)) await ctx.close();
  }
} finally {
  await browser.close();
}

if (leaks.length) {
  for (const f of written) rmSync(f, { force: true });
  console.error(`LEAK: a real account appeared on ${leaks.length} page(s): ${[...new Set(leaks)].join(', ')}. Shots deleted.`);
  process.exit(1);
}
console.log(`${args.variant}: ${written.length} shots -> ${OUT}`);
