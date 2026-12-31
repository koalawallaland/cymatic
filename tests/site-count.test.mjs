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

// Every page (KT, 30 Dec 2026).
import { execSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { GAME, PAGE, pageKey } from '../kwl-assets/site-count.js';
// Pages that aren't counted: KT's own totals pages, the teasers, and a page that allows no scripts from files.
const UNCOUNTED = ['studio/rig-lab/visits.html', 'blog/stats.html', 'mall-world/preview.html', 'mall-world-beta/preview.html', 'works/genesis/private-genome.html'];
const pages = execSync('git ls-files "*.html"', { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).split('\n').filter(f => f && !f.startsWith('.claude/'));

test('every public page loads the hidden counter once, from the right folder', () => {
  assert.ok(pages.length > 150);
  for (const f of pages) {
    const tags = at(f).match(/<script[^>]*site-count\.js[^>]*>/g) || [];
    if (UNCOUNTED.includes(f)) { assert.equal(tags.length, 0, f); continue; }
    // A new page needs this line before </body>, with one ../ for each folder it sits in.
    assert.deepEqual(tags, [`<script type="module" src="${'../'.repeat(f.split('/').length - 1)}kwl-assets/site-count.js?v=2">`], f);
    assert.ok(pageKey('/cymatic/' + f), f);
  }
});
test('a page is named by its address, and odd addresses are not counted', () => {
  assert.equal(pageKey('/cymatic/'), 'index'); assert.equal(pageKey('/cymatic/index.html'), 'index'); assert.equal(pageKey('/cymatic/home.html'), 'home');
  assert.equal(pageKey('/cymatic/blog/oreo/'), 'blog/oreo'); assert.equal(pageKey('/cymatic/blog/oreo/index.html'), 'blog/oreo'); assert.equal(pageKey('/cymatic/Blog/Oreo'), 'blog/oreo');
  assert.equal(pageKey('/cymatic/mall-world/'), 'mall-world'); assert.equal(pageKey('/cymatic/mall-world/daycare.html'), 'mall-world/daycare');
  for (const bad of ['/cymatic/a b', '/cymatic/%3Cscript%3E', '/cymatic/' + 'a'.repeat(81), '/cymatic/a.b/c']) assert.equal(pageKey(bad), null, bad);
  assert.equal(new Set(pages.map(f => pageKey('/cymatic/' + f))).size, pages.length);
  for (const g of GAME) assert.ok(pages.includes(`mall-world/${g}.html`), g);
});
test('page totals: anyone can add one, only the code reads them, junk is ignored, a day fills up', async () => {
  const db = new PGlite(); await db.exec('create role anon; create role authenticated; create role service_role;');
  for (const f of ['202612180001_kt_live_counts.sql', '202612300001_page_counts.sql']) await db.exec(await readFile(new URL('../supabase/migrations/' + f, import.meta.url), 'utf8'));
  const sql = at('supabase/migrations/202612300001_page_counts.sql'); assert.equal(sql.split(PAGE.source).length, 3);
  await db.exec("insert into public.kt_live_key (code_hash) values (sha256(convert_to('open sesame', 'UTF8')))");
  const anon = async (q, p = []) => { await db.exec('set role anon'); try { return (await db.query(q, p)).rows[0]?.j; } finally { await db.exec('reset role'); } };
  const hit = p => anon('select public.page_hit($1) as j', [p]), totals = () => anon("select public.page_totals('open sesame') as j");
  await hit('blog/oreo'); await hit('blog/oreo'); await hit('home');
  for (const bad of [null, '', 'Blog/Oreo', 'a b', '/blog', "x'; drop table y", 'a'.repeat(81), 'blog/oreo\n']) await hit(bad);
  assert.deepEqual((await totals()).map(r => [r.page, r.n]), [['blog/oreo', 2], ['home', 1]]);
  assert.equal(await anon("select public.page_totals('wrong') as j"), null);
  for (const q of ['select * from public.page_counts', 'delete from public.page_counts', "insert into public.page_counts values (now()::date, 'x', 1)"]) await assert.rejects(anon(q), /permission denied/);
  await db.exec("insert into public.page_counts select (now() at time zone 'America/Los_Angeles')::date, 'p' || i, 1 from generate_series(1, 398) i");
  await hit('one-too-many'); await hit('home'); await db.exec('update public.page_counts set n = 5000'); await hit('home');
  const t = await totals(); assert.equal(t.length, 400); assert.ok(!t.some(r => r.page === 'one-too-many')); assert.equal(t.find(r => r.page === 'home').n, 5000);
});
