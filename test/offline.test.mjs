// Every page and module must be in the service worker's offline list, or the app breaks offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const pub = new URL('../public/', import.meta.url);
const sw = readFileSync(new URL('sw.js', pub), 'utf8');
const core = JSON.parse(sw.match(/const CORE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));

test('the service worker caches every page and module the app loads', () => {
  const needed = readdirSync(pub).filter(f => /\.(js|html|css|svg|webmanifest)$/.test(f) && f !== 'sw.js');
  for (const f of [...needed, 'vendor/qrcode.js', 'demo-audio/player.js', 'demo-audio/clips.js']) assert.ok(core.includes(f), `${f} missing from sw.js CORE`);
});

test('pages link the manifest and modules import only local files', () => {
  for (const page of ['index.html', 'verify.html']) assert.match(readFileSync(new URL(page, pub), 'utf8'), /rel="manifest"/);
  for (const f of readdirSync(pub).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(new URL(f, pub), 'utf8');
    assert.doesNotMatch(src, /from\s+['"]https?:/, `${f} imports from the network`);
  }
});
