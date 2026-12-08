#!/usr/bin/env node
/**
 * Fails when scripts/variants.sh and src/data/variants.ts disagree, or when a variant lacks one
 * of the key-screen screenshots the site shows. Runs before every build.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sh = readFileSync(resolve(ROOT, 'scripts/variants.sh'), 'utf8');
const ts = readFileSync(resolve(ROOT, 'src/data/variants.ts'), 'utf8');

const fromSh = [...sh.matchAll(/^\s*"(\S+) (\d+) ui\/(\S+)"/gm)].map(([, n, p, b]) => {
  if (n !== b) throw new Error(`variants.sh: ${n} maps to branch ui/${b}`);
  return `${n}:${p}`;
});
const fromTs = [...ts.matchAll(/name: '([^']+)',\s*port: (\d+)/g)].map(([, n, p]) => `${n}:${p}`);
const errors = [];
if (fromSh.join() !== fromTs.join()) errors.push(`variant lists differ:\n  sh: ${fromSh}\n  ts: ${fromTs}`);

const screens = [...ts.matchAll(/\{ id: '([^']+)', label:/g)].map((m) => m[1]);
for (const nv of fromTs) {
  const name = nv.split(':')[0];
  for (const s of screens)
    for (const w of [1440, 390]) {
      const f = `public/shots/${name}/${s}@${w}.png`;
      if (!existsSync(resolve(ROOT, f))) errors.push(`missing ${f} (run scripts/up.sh ${name} && scripts/capture.sh ${name})`);
    }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`ok: ${fromTs.length} variants × ${screens.length} screens × 2 widths`);
