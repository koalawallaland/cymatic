import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLine, at, locate, newCar, stepCar, stepTide, CENTRE, TOP_R } from '../mall-world/coast-line.js';
const L = makeLine(), DT = 1 / 60;
test('the road is long, steep and climbs all the way', () => {
  assert(L.length > 1900 && L.length < 2700, 'length ' + L.length); const top = L.y.at(-1); assert(top > 220 && top < 400, 'top ' + top);
  assert(Math.max(...L.grade) > .3 && Math.max(...L.grade) < .4); assert(Math.min(...L.grade.slice(L.spiralAt / 2)) > -.02);
});
test('no bend is tighter than the car can take, and stacked turns keep clear of each other', () => {
  for (let i = 0; i < L.n; i++) assert(Math.abs(L.k[i]) < 1 / 13, `bend at ${i * 2} m: ${(1 / Math.abs(L.k[i])).toFixed(1)} m`);
  for (let i = L.spiralAt / 2; i < L.n; i += 3) for (let j = i + 40; j < L.n; j += 3) { const d = Math.hypot(L.x[i] - L.x[j], L.z[i] - L.z[j]); assert(d > 10.4 || L.y[j] - L.y[i] > 14, `turns touch at ${i * 2} and ${j * 2}: ${d.toFixed(1)}`); }
  assert(Math.hypot(L.x.at(-1) - CENTRE[0], L.z.at(-1) - CENTRE[1]) < TOP_R - 2);
});
test('locate finds the same place on the same turn', () => { for (let s = 0; s < L.length; s += 37) { const p = at(L, s), q = locate(L, p.x - p.tz * 1.5, p.z + p.tx * 1.5, s + 3); assert(Math.abs(q.s - s) < .7 && Math.abs(q.d - 1.5) < .15, `${s} -> ${q.s} ${q.d}`); } });
const drive = (assist, pilot, secs = 260) => { const c = newCar(L), t = { on: true, level: -4 }; let hits = 0, caught = false, vmax = 0; for (let i = 0; i < secs * 60; i++) { stepCar(c, pilot(c, i / 60), DT, L, { assist }); stepTide(t, c.y, c.s, DT, L); if (c.hit > 2) hits++; vmax = Math.max(vmax, c.v); if (t.level > c.y + .4) caught = true; assert([c.x, c.y, c.z, c.v].every(Number.isFinite)); if (c.top) return { t: i / 60, hits, caught, vmax, c }; } return { t: null, hits, caught, vmax, c }; };
test('holding Go and nothing else gets a phone player up, untidily, ahead of the tide', () => { const r = drive(.75, c => ({ go: c.v < 17 ? 1 : 0, steer: 0 })); assert(r.c.top, 'reached ' + r.c.s); assert(!r.caught); });
test('someone steering well is quick and clean', () => { const r = drive(.45, c => { const p = at(L, c.s + 6 + c.v * .5), rx = Math.cos(c.h), rz = -Math.sin(c.h), side = (p.x - c.x) * rx + (p.z - c.z) * rz; const need = Math.max(...[10, 20, 32].map(d => Math.abs(at(L, c.s + d).k))); return { go: c.v < Math.min(34, Math.sqrt(8 / Math.max(need, .005))) ? 1 : -.4, steer: Math.max(-1, Math.min(1, side * .22)) }; }); assert(r.c.top, 'reached ' + r.c.s); assert(!r.caught); assert(r.hits < 25, 'hits ' + r.hits); assert(r.t < 170, 'took ' + r.t); });
test('stopping on the climb lets the water reach you', () => { const c = newCar(L, L.spiralAt + 260), t = { on: true, level: c.y - 25 }; let s = 0; while (t.level < c.y && s < 300) { stepCar(c, {}, DT, L); stepTide(t, c.y, c.s, DT, L); s += DT; } assert(s > 8 && s < 60, 'took ' + s); });
test('it is heavy: a flick of the wheel takes a moment, and the handbrake lets the back go', () => {
  const c = newCar(L, 60); for (let i = 0; i < 300; i++) stepCar(c, { go: c.v < 24 ? 1 : 0 }, DT, L); const h = c.h; for (let i = 0; i < 6; i++) stepCar(c, { go: 0, steer: 1 }, DT, L, { assist: 0 }); assert(Math.abs(c.h - h) < .05);
  const slide = hand => { const c = newCar(L, 60, 0); for (let i = 0; i < 240; i++) stepCar(c, { go: c.v < 20 ? 1 : 0 }, DT, L); let m = 0; for (let i = 0; i < 40; i++) { stepCar(c, { steer: 1, hand }, DT, L, { assist: 0 }); m = Math.max(m, Math.abs(c.slip)); } return m; }; assert(slide(true) > slide(false) * 1.6, `${slide(true)} ${slide(false)}`);
});
