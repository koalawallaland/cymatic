import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EVENTS, reached, passed } from '../kwl-assets/site-count.js';
const at = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the hidden counter and its database agree, and only the code opens the totals', () => {
  const sql = at('supabase/migrations/202612260001_site_counts.sql');
  for (const m of sql.matchAll(/event (?:not )?in \(([^)]+)\)/g)) assert.deepEqual(m[1].match(/\w+/g), EVENTS);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.site_counts from public, anon, authenticated/);
  assert.match(sql, /site_totals[\s\S]*kt_live_key where code_hash/);
});
test('each chapter stop counts once as a player moves forward', () => {
  const save = o => k => o[k] || {};
  assert.equal(reached(save({})), 0);
  assert.equal(reached(save({ 'mw-opening': { step: 'contact' } })), 2);
  assert.equal(reached(save({ 'mw-depths': { ended: true } })), 9);
  assert.deepEqual(passed(0, 2), ['stop1', 'stop2']);
  assert.deepEqual(passed(7, 9), ['stop8', 'end']);
  assert.deepEqual(passed(4, 2), []);
});
test('the desk and the game are counted, and the teaser is not', () => {
  for (const f of ['home.html', 'mall-world/index.html', 'mall-world/dive.html', 'mall-world/daycare.html']) assert.equal(at(f).split('site-count.js').length, 2, f);
  assert.ok(!at('mall-world/preview.html').includes('site-count.js'));
});
