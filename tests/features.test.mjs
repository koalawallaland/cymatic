// Every module a registered Mall World feature depends on must still exist and still be loaded by the game.
// The full in-browser check is mall-world/tests/features.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const root = new URL('../mall-world/', import.meta.url);
const reg = JSON.parse(readFileSync(new URL('features.json', root), 'utf8')).features;
const html = readFileSync(new URL('index.html', root), 'utf8');
const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const src = n => readFileSync(new URL(`review-engine/${n}.js`, root), 'utf8');
const engine = readdirSync(new URL('review-engine/', root)).filter(f => f.endsWith('.js')).map(f => [f.slice(0, -3), src(f.slice(0, -3))]);

test('feature registry: ids unique, unbuilt features marked', () => {
  const ids = reg.map(f => f.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of reg) if (!f.modules.length) assert.ok(f.status, `${f.id} has no modules and no status`);
});

for (const f of reg) for (const m of f.modules) test(`feature ${f.id}: ${m} exists and is loaded`, () => {
  assert.ok(existsSync(new URL(`review-engine/${m}.js`, root)), `review-engine/${m}.js is missing`);
  const names = [...Object.entries(map).filter(([, v]) => v.includes(`review-engine/${m}.js`)).map(([k]) => k), `./${m}.js`];
  const loaded = names.some(a => engine.some(([n, s]) => n !== m && (s.includes(`'${a}`) || s.includes(`"${a}`)))) || html.includes(`<script src="review-engine/${m}.js`);
  assert.ok(loaded, `nothing in the game imports ${m}`);
});
