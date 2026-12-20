import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { sameBuilding } from '../mall-world/review-engine/dream-modes.js';
const read = p => readFileSync(new URL(`../mall-world/${p}`, import.meta.url), 'utf8'), roof = read('review-engine/dream-roof.js'), main = read('review-engine/main.js');
const rainbow = new Function(roof.match(/export (function rainbow[\s\S]*?\n})/)[1] + ';return rainbow')();
test('the rainbow light has every color, gaps between bands, and dark edges so it never ends in a hard square', () => {
  const n = 64; let peak = [0, 0, 0], dark = 0, inside = 0; for (let t = 0; t < 60; t += 5) { const d = rainbow(new Uint8Array(n * n * 4), n, t); for (let i = 0; i < n; i++) for (const k of [i, i * n]) assert.ok(d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2] < 60); for (let i = 0; i < n * n; i++) { const c = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], x = i % n - 32, y = (i / n | 0) - 32; if (x * x + y * y < 300) { inside++; if (Math.max(...c) < 40) dark++; } c.forEach((v, j) => { if (v > 2 * Math.max(...c.filter((_, q) => q !== j))) peak[j] = Math.max(peak[j], v); }); } }
  peak.forEach((v, i) => assert.ok(v > 120, `${'RGB'[i]} never shows: ${v}`)); assert.ok(dark / inside > .1 && dark / inside < .6, String(dark / inside));
});
test('the lobby and the roof count as home, the street and the mall do not', () => { for (const [x, z] of [[1300, 40], [1296.9, 36], [1460, 320], [1457, 326]]) assert.ok(sameBuilding({ x, z })); for (const [x, z] of [[870, 6], [0, 16], [1120, 40], [1460, 0]]) assert.ok(!sameBuilding({ x, z })); });
test('the roof waits to be built, stays out of the teaser, and saves nothing', () => { assert.match(main, /const roof=isTeaser\?null:mountRoof/); assert.match(roof, /if \(ship\) return;/); assert.ok(!/setItem|removeItem/.test(roof)); });
test('the lobby module is loaded once, under one key', () => { const key = s => s.match(/dream-lobby\.js\?v=(\w+)/)[1]; assert.equal(key(main), key(roof)); });
