import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
import * as G from '../mall-world/balcony-game.js'; import { plantSVG } from '../mall-world/balcony-plants.js';
const all = (s, crop) => s.pods.reduce((t, _, i) => G.plant(t, i, crop), s), at = (s, o) => ({ ...s, ...o });
test('the power sum is the real one: 400 W, 4 hours, a quarter lost', () => { const f = G.forecast(G.start()); assert.equal(f.sun, 1.2); assert.equal(f.charge, Math.min(1, +(.6 + 1.2 - .25 - .3).toFixed(2))); });
test('tonight is exactly what you were shown', () => { let s = all(G.start(), 'lettuce'); for (let d = 0; d < 30; d++) { const f = G.forecast(s), [n] = G.run(s); assert.equal(n.charge, f.charge); assert.equal(n.tank, f.tank); assert.ok(n.charge >= 0 && n.charge <= 1 && n.tank >= 0 && n.tank <= 4); s = n; } });
test('water costs more battery in dry wind than in fog', () => { const cost = w => G.WEATHER[w].price; assert.ok(cost('santa') > cost('clear') && cost('clear') > cost('marine') && cost('marine') > cost('rain')); });
test('a flat battery stops the pump: nothing grows, nothing dies', () => { const s = at(all(G.start(), 'lettuce'), { charge: 0, day: 3, done: 3 }), [n, e] = G.run(s); assert.ok(e.cut); assert.deepEqual(n.pods, s.pods); assert.ok(n.tank >= s.tank); });
test('leaves manage on dim light, fruit waits', () => { let s = at(G.start(), { done: 6, tank: 6 }); s = G.setLights(G.plant(G.plant(s, 0, 'mizuna'), 1, 'berry'), 'dim'); const [n] = G.run(s); assert.equal(n.pods[0].age, .75); assert.equal(n.pods[1].age, 0); });
test('thirst sets a plant back but never kills it', () => { let s = at(all(G.start(), 'bok'), { done: 2, tank: 0, make: 0, charge: 1 }); s = at(s, { pods: s.pods.map((_, i) => i < 4 ? { crop: 'bok', age: 2, dry: 0 } : null) }); for (let i = 0; i < 8; i++) s = G.run(at(s, { charge: 1 }))[0]; assert.equal(s.pods[0].age, 0); assert.equal(s.pods[0].crop, 'bok'); });
test('herbs and fruit come back after picking, heads of lettuce don’t', () => { const s = at(G.start(), { done: 1, pods: [{ crop: 'basil', age: 4, dry: 0 }, { crop: 'lettuce', age: 3, dry: 0 }, ...Array(10).fill(null)] }); const a = G.pick(s, 0), b = G.pick(a, 1); assert.equal(a.pods[0].age, 2); assert.equal(b.pods[1], null); assert.deepEqual(b.pantry, { basil: 1, lettuce: 1 }); });
test('every ask can be grown by the time it is asked, and the last wants one of everything', () => { G.ASKS.forEach((a, i) => { for (const k in a.need) assert.ok(G.CROPS[k].stage <= i, `${a.who}: ${k}`); }); assert.deepEqual(Object.keys(G.ASKS.at(-1).need), Object.keys(G.CROPS)); });
test('never three gray days running', () => { for (let d = 3; d < 4000; d++) assert.ok(![d, d - 1, d - 2].every(k => ['marine', 'rain'].includes(G.weather(k))), String(d)); });
test('someone who reads the numbers finishes in under 45 days, and ignoring water gets nowhere', () => {
  const play = act => { let s = G.start(); while (!s.won && s.day < 120) { const g = G.gear(s); for (let i = 0; i < g.pods; i++) s = G.buzz(G.pick(s, i), i); while (!s.won && G.canGive(s)) s = G.give(s); if (s.won) break; const a = G.ask(s); for (let i = 0; i < G.gear(s).pods; i++) { const k = Object.keys(a.need).find(k => (s.pantry[k] ?? 0) + s.pods.filter(p => p?.crop === k).length < a.need[k]); if (k && s.pods[i] && !a.need[s.pods[i].crop]) s = G.pull(s, i); if (k) s = G.plant(s, i, k); } s = G.run(act(s))[0]; } return s.won; };
  const smart = s => { for (const l of ['full', 'dim', 'off']) for (const m of [1, .5, 0]) { const t = G.setMake(G.setLights(s, l), m), f = G.forecast(t); if (!f.cut && !f.dry) return t; } return s; }; const w = play(smart); assert.ok(w > 20 && w < 45, String(w)); assert.equal(play(s => G.setMake(s, 0)), 0); });
test('a broken or old save opens as a playable garden', () => { const store = v => ({ getItem: () => v }); for (const v of [null, '{', '[]', '{"pods":[{"crop":"constructor"},{"crop":"mizuna","age":99}],"tank":"x","done":-4,"charge":1e9}']) { const s = G.load(store(v)); assert.equal(s.pods.length, 12); assert.ok(s.charge <= 1 && s.done === 0); G.run(s); } });
test('all nine plants draw at every size, and nothing is for sale', () => { for (const k in G.CROPS) for (const u of [0, .3, .7, 1]) { const d = plantSVG(k, u); assert.ok(d.length > 80 && !/NaN|undefined/.test(d), k); } const ui = readFileSync(new URL('../mall-world/balcony.js', import.meta.url), 'utf8'); assert.doesNotMatch(ui, /\$\d|Anker|Costco|utm_/); });
test('tomato flowers wait for a buzz, and nothing else does', () => { let s = { ...G.start(), done: 7, tank: 8, charge: 2, make: 0, pods: [{ crop: 'tomato', age: 3, dry: 0 }, { crop: 'berry', age: 3, dry: 0 }, ...Array(10).fill(null)] }; for (let i = 0; i < 3; i++) s = G.run({ ...s, charge: 2, tank: 8 })[0]; assert.equal(s.pods[0].age, 4); assert.equal(s.pods[1].age, 6); assert.ok(G.needsBuzz(s.pods[0])); s = G.buzz(s, 0); assert.ok(!G.needsBuzz(s.pods[0])); s = G.run({ ...s, charge: 2, tank: 8 })[0]; assert.equal(s.pods[0].age, 5); });
const nights = list => { let s = { ...G.start(), done: 7 }; for (const o of list) { for (const k in G.TESTS) s = G.setTest(s, k, o[k] ?? true); s = G.run({ ...G.watch(s), charge: 2, tank: 8 })[0]; } return s; };
test('the box turns up after the third person is fed', () => { assert.ok(!G.hasBox({ ...G.start(), done: 2 })); assert.ok(G.hasBox({ ...G.start(), done: 3 })); });
test('changing two things at once settles nothing', () => { const s = nights([{}, { pump: false, fan: false }]); for (const k in G.TESTS) assert.equal(G.finding(s, k), null, k); });
test('the vial looks real until you can’t know where it is', () => { const open = nights([{}, { vial: false }]); const a = G.finding(open, 'vial'); assert.ok(a.matters && !a.settled); const blind = nights([{ know: false }, { know: false, vial: false }]), b = G.finding(blind, 'vial'); assert.ok(b.settled && !b.matters, JSON.stringify(b)); });
test('one change a night finds every cause, whatever order the nights come in', () => { for (let pad = 0; pad < 12; pad++) { const s = nights([...Array(pad).fill({}), {}, { pump: false }, {}, { fan: false }, {}, { zap: false }, {}, { know: false }, { know: false, vial: false }]); const got = Object.fromEntries(Object.keys(G.TESTS).map(k => [k, G.finding(s, k).matters])); assert.deepEqual(got, { pump: true, fan: true, zap: true, vial: false, know: true }, String(pad)); assert.ok(G.solved(s)); } });
test('the camera costs power, and a flat battery films nothing', () => { const s = { ...G.start(), done: 3, charge: 0, day: 3 }; const [n, e] = G.run(G.watch(G.setLights(s, 'off'))); assert.equal(n.nights.length, e.cut ? 0 : 1); assert.equal(n.bench, false); });
test('people keep knocking after the long table, and ask only for what can be grown', () => { let s = { ...G.start(), done: G.ASKS.length, won: 30, pantry: Object.fromEntries(Object.keys(G.CROPS).map(k => [k, 99])) }; for (let i = 0; i < 20; i++) { for (const k in G.ask(s).need) assert.ok(G.CROPS[k]); s = G.give(s); } assert.equal(s.fed, 20); assert.equal(s.won, 30); });
test('the planner gives the chat’s own answer', () => { const p = G.plan({ watts: 400, hours: 4, garden: .45, liters: 0, price: .6 }); assert.equal(p.makes, 1.2); assert.equal(p.left, .75); assert.ok(G.plan({ liters: 10, price: 1.5 }).left < 0); });
// ---- the 3D garden (balcony3d.js)
const read = p => readFileSync(new URL(`../mall-world/${p}`, import.meta.url), 'utf8');
test('the 3D garden loads only what the pages map, with the same rules module as the screen', () => {
  const b3 = read('balcony3d.js'), ui = read('balcony.js'), page = read('balcony.html'), mall = read('index.html');
  const deps = [...b3.matchAll(/(?:import\s[^'"]*|import\()\s*'([^']+)'/g)].map(m => m[1]); assert.deepEqual(deps.sort(), ['./balcony-game.js?v=2', 'three', 'three/addons/loaders/GLTFLoader.js']);
  assert.match(ui, /from '\.\/balcony-game\.js\?v=2'/); assert.match(ui, /import\('\.\/balcony3d\.js\?v=\d+'\)/);
  const map = JSON.parse(page.match(/<script type="importmap">(.*?)<\/script>/)[1]), cdn = 'https://cdn.jsdelivr.net/npm/three@0.165.0/';
  assert.equal(map.imports.three, cdn + 'build/three.module.js'); assert.equal(map.imports['three/addons/'], cdn + 'examples/jsm/');
  for (const f of ['build/three.module.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js']) assert.match(map.integrity[cdn + f] ?? '', /^sha384-[A-Za-z0-9+/]{64}$/, f);
  assert.ok(mall.includes(`"three/addons/": "${cdn}examples/jsm/"`) && mall.includes(`"three": "${cdn}build/three.module.js"`), 'Mall World maps three and its addons for the condo');
  assert.match(read('review-engine/condo-eco.js'), new RegExp(`'\\.\\./balcony\\.js\\?v=${page.match(/balcony\.js\?v=(\d+)/)[1]}'`));
});
test('every scanned texture and prop the 3D garden asks for is in the repo, and Poly Haven is credited', () => {
  const b3 = read('balcony3d.js'); assert.match(b3, /Poly Haven \(CC0\)/);
  for (const [, n] of b3.matchAll(/pbr\('([a-z_0-9]+)'/g)) for (const k of ['diff', 'nor', 'rough']) assert.ok(existsSync(new URL(`../mall-world/assets/polyhaven/tex/${n}/${k}.jpg`, import.meta.url)), n + k);
  for (const [, n] of b3.matchAll(/\['([a-z_0-9]+)', -?[\d.]+, -?[\d.]+, -?[\w.\s/]+\]/g)) assert.ok(existsSync(new URL(`../mall-world/assets/polyhaven/props/${n}.glb`, import.meta.url)), n);
  assert.doesNotMatch(b3, /\$\d|Anker|Costco|EcoFlow|Jackery|SOURCE Global|utm_/);
});
test('a tap in 3D and a button run the same code', () => {
  const ui = read('balcony.js'), acts = ui.match(/const ACT = \{(.*?)\};/)[1];
  for (const k of ['pod: podTap', 'lights:', 'maker:', 'day: runDay', 'ask: askTap', 'box: bench']) assert.ok(acts.includes(k), k);
  for (const k of ["else if (d.pod) podTap(+d.pod)", "else if (d.light) setLight(d.light)", "else if (d.make) setMake(", "else if ('give' in d) askTap()"]) assert.ok(ui.includes(k), k);
  const b3 = read('balcony3d.js'); for (const k of new Set([...b3.matchAll(/api\.act\('?([a-z]+)/g)].map(m => m[1]).filter(k => k !== 'o'))) assert.ok(acts.includes(k + ':'), k);
  assert.match(b3, /\[ph\] every line here is a placeholder for Astra/);
});
