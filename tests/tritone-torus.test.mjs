// The Tritone Torus (Bentov lab): the ring, the tones, the votes and the shared tally.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import * as T from '../works/bentov-lab/tritone-math.js';

test('the ring closes, and the cell straight across is always the tritone', () => {
  const cells = T.lattice(), at = (i, r) => cells.find(c => c.i === T.mod(i, T.COLS) && c.r === r); assert.equal(cells.length, 864);
  for (const c of cells) { assert.equal(at(c.i + 1, c.r).note, (c.note + 1) % 12); assert.equal(at(c.i + 18, c.r).note, (c.note + 6) % 12); const right = c.i + (c.r % 2), up = (c.r + 1) % T.ROWS; assert.equal(at(right, up).note, (c.note + 7) % 12); assert.equal(at(right - 1, up).note, (c.note + 6) % 12); }
  assert.deepEqual(cells.filter(c => c.eye).map(c => [c.eye, T.NOTES[c.note], c.light]), [[1, 'C', true], [2, 'F♯', false]]);
});
test('each tone is octaves of one note, and the curves trade places half an octave apart', () => {
  for (let n = 0; n < 12; n++) for (const curve of [0, 1]) { const p = T.partials(n, curve); assert.ok(p.length === 6 || p.length === 5, `${n} ${curve} ${p.length}`); p.slice(1).forEach((q, i) => assert.ok(Math.abs(q[0] / p[i][0] - 2) < 1e-9)); }
  const a = T.partials(0, 0).map(p => p[1]), b = T.partials(6, 1).map(p => p[1]); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-4));
});
test('a run starts on C, uses every note once, never plays a pair straight after its reverse, and splits the curves', () => {
  for (let k = 0; k < 300; k++) { const run = T.newRun(); assert.equal(run[0].start, 0); assert.equal(new Set(run.map(t => t.start)).size, 12); run.forEach((t, i) => { if (i) assert.notEqual(t.start % 6, run[i - 1].start % 6); assert.notEqual(t.curve, run.find(o => o.start === (t.start + 6) % 12).curve); }); }
});
test('a steady ear gets a peak in the right place; always saying up gets none', () => {
  const run = T.newRun(), high = new Set([10, 11, 0, 1, 2, 3]), votes = run.map(t => high.has(t.start) ? 0 : 1), c = T.circle(run, votes);
  assert.ok(Math.abs(c.size - 7.727) < .01); assert.ok(Math.abs(c.peak - .5) < 1e-9); assert.equal(c.p, 12 / 4096); assert.ok(c.clear); assert.equal(c.near, 'between C and C♯'); assert.equal(T.place(11.5), 'between B and C'); assert.equal(T.place(11.9), 'near C'); assert.deepEqual(c.share, T.NOTES.map((_, n) => +high.has(n)));
  const all = T.circle(run, run.map(() => 1)); assert.ok(all.size < 1e-9); assert.ok(!all.clear); assert.equal(all.p, 1); assert.equal(T.circle(run, votes.slice(0, 5)).clear, false);
});
test('about one random run in twenty, no more, is called clear', () => { const run = T.NOTES.map((_, start) => ({ start, curve: 0 })); let n = 0; for (let c = 0; c < 4096; c++) n += T.circle(run, run.map((_, i) => c >> i & 1)).clear; assert.ok(n / 4096 <= .05 && n > 0, n / 4096 + ''); });
test('a run is packed by starting note, not by the order played', () => { const run = T.newRun(), votes = run.map(t => t.start < 6 ? 1 : 0); assert.equal(T.pack(run, votes), 'uuuuuudddddd'); });

test('the tally: anyone can add a run and read totals, nobody can touch the table, junk is ignored, a day fills up', async () => {
  const db = new PGlite(); await db.exec('create role anon; create role authenticated; create role service_role;'); await db.exec(await readFile(new URL('../supabase/migrations/202612250001_tritone_tally.sql', import.meta.url), 'utf8'));
  const anon = async (q, p = []) => { await db.exec('set role anon'); try { return (await db.query(q, p)).rows[0]?.j; } finally { await db.exec('reset role'); } }, add = v => anon('select public.tritone_add($1) as j', [v]);
  assert.deepEqual(await anon('select public.tritone_totals() as j'), { runs: 0, up: Array(12).fill(0) });
  assert.deepEqual(await add('uuuuuudddddd'), { added: true, runs: 1, up: [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0] }); assert.deepEqual((await add('uddddddddddu')).up, [2, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1]);
  for (const bad of [null, '', 'uuu', 'uuuuuuddddddd', 'uuuuuuddddd1', "u'; drop table x", 'UUUUUUDDDDDD', 'uuuuuudddddd\n']) { const r = await add(bad); assert.equal(r.added, false); assert.equal(r.runs, 2); }
  for (const q of ['select * from public.tritone_votes', 'delete from public.tritone_votes', "insert into public.tritone_votes values (now()::date, 0, 1, 0)"]) await assert.rejects(anon(q), /permission denied/);
  await db.exec('update public.tritone_votes set up = 2000 - down'); const full = await add('uuuuuudddddd'); assert.equal(full.added, false); assert.equal(full.runs, 2000);
});
