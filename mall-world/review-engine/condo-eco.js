// The garden in KT's condo, in 3D: a shelf of plants under grow lights by the window, the balcony battery, a water maker, and the
// panels on the rail. Using any of it opens The Balcony (../balcony.js); what's here is drawn from the same save, so it grows as you play.
// Optional: nothing on Chapter I's path needs it. Replaces the three-button version (18 Dec 2026, #340).
import * as T from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CROPS, KEY, gear, hasBox, load, ripe } from '../balcony-game.js?v=2';
const AT = { shelf: [863.5, -2.7], battery: [863.5, -.72], maker: [863.5, -1.55] };

const tint = (g, c) => { const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const M = new T.Matrix4(), E = new T.Euler();
const leaf = (len, wide, lean, turn, c, y = 0) => tint(new T.IcosahedronGeometry(.5, 1), c).scale(wide, .012, len).translate(0, 0, len / 2).applyMatrix4(M.makeRotationFromEuler(E.set(-lean, turn, 0, 'YXZ'))).translate(0, y, 0);
const rod = (r, h, c, x = 0, z = 0, y = 0, lean = 0, turn = 0) => tint(new T.CylinderGeometry(r * .7, r, h, 5), c).translate(0, h / 2, 0).applyMatrix4(M.makeRotationFromEuler(E.set(lean, turn, 0, 'YXZ'))).translate(x, y, z);
const ball = (r, x, y, z, c) => tint(new T.IcosahedronGeometry(r, 1), c).translate(x, y, z);
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i, i * 2.4)).flat();
const SHAPE = {   // u: 0 sprout, 1 ready. Sizes in metres.
  micro: u => ring(12, (i, a) => { const r = .02 + (i % 4) * .014, h = .05 + .05 * u, x = Math.cos(a) * r, z = Math.sin(a) * r; return [rod(.003, h, '#e3f3cf', x, z), ball(.014, x, h, z, i % 3 ? '#7cc95a' : '#b7569b')]; }),
  mizuna: u => ring(10, (i, a) => leaf(.09 + .11 * u, .035, .5 + (i % 3) * .28, a, i % 2 ? '#5fae4a' : '#8fd06a')),
  lettuce: u => [...ring(10, (i, a) => leaf(.07 + .08 * u, .06 + .05 * u, .3 + (i % 3) * .35, a, i % 2 ? '#a9dd74' : '#c8ee98')), ball(.025 + .03 * u, 0, .05 + .03 * u, 0, '#dcf5b4')],
  basil: u => { const h = .08 + .16 * u; return [rod(.006, h, '#8c4a86'), ...ring(4 + Math.round(u * 8), (i, a) => leaf(.05 + .03 * u, .035, .35, a, i % 2 ? '#4d9a4a' : '#66b65b', h * (.35 + (i % 5) * .15))), ...(u > .85 ? [ball(.014, 0, h + .01, 0, '#b06bc4'), ball(.01, 0, h + .03, 0, '#8d4fa8')] : [])]; },
  scallion: u => ring(8, (i, a) => [rod(.007, .04, '#f6f9ec', Math.cos(a) * .015, Math.sin(a) * .015), rod(.006, .12 + .15 * u, i % 2 ? '#3f9b55' : '#62ba63', Math.cos(a) * .015, Math.sin(a) * .015, .03, .22, a)]),
  bok: u => ring(8, (i, a) => [leaf(.06 + .05 * u, .035, 1.05, a, '#f2f8e4'), leaf(.07 + .07 * u, .05 + .03 * u, .95, a, i % 2 ? '#2f8550' : '#46a362', .04 + .03 * u)]),
  shiso: u => { const h = .07 + .15 * u; return [rod(.006, h, '#7a3a63'), ...ring(4 + Math.round(u * 6), (i, a) => leaf(.06 + .05 * u, .05 + .02 * u, .3, a, i % 2 ? '#7d2f5e' : '#a34a7c', h * (.4 + (i % 4) * .19)))]; },
  berry: u => [...ring(8, (i, a) => [rod(.003, .06 + .05 * u, '#8fbf6a', 0, 0, 0, .6, a), leaf(.05 + .02 * u, .05, .2, a, i % 2 ? '#3f9350' : '#5bb163', .06 + .04 * u)]), ...(u >= .99 ? ring(5, (i, a) => ball(.02, Math.cos(a) * .085, .03, Math.sin(a) * .085, '#ea3a55')) : u > .45 ? ring(4, (i, a) => ball(.012, Math.cos(a) * .05, .12, Math.sin(a) * .05, '#ffffff')) : [])],
  tomato: u => { const h = .1 + .2 * u; return [rod(.006, h, '#4c8a3f'), ...ring(5 + Math.round(u * 9), (i, a) => leaf(.06 + .03 * u, .04, .25, a, i % 2 ? '#3f8f47' : '#5cab59', h * (.3 + (i % 6) * .13))), ...(u > .5 ? ring(7, (i, a) => ball(.021, Math.cos(a) * .06, h * (.3 + (i % 4) * .16), Math.sin(a) * .06, u >= .99 ? '#ee4a35' : '#a7cf6b')) : [])]; },
};
const cache = new Map();
const geo = (crop, u) => { const q = Math.round(u * 6) / 6, k = crop + q.toFixed(2); if (!cache.has(k)) cache.set(k, mergeGeometries(SHAPE[crop](q))); return cache.get(k); };

export function mountCondoEco({ world, scene, morning, storage, pause, enter }) {
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .65, ...o }), glow = c => mat(c, { emissive: c, emissiveIntensity: 1.5 });
  const root = new T.Group(); root.name = 'balcony-garden'; scene.add(root); const add = (g, m, x, y, z, p = root) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.raycast = () => {}; p.add(o); return o; }, box = (w, h, d, m, x, y, z, p) => add(new T.BoxGeometry(w, h, d), m, x, y, z, p);
  const solid = (x, z, w, d) => world.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const white = mat('#fbf6ff'), dark = mat('#2a2f4a'), pot = mat('#ffffff'), ready = mat('#ffd65c'), pink = mat('#ff3fb8', { emissive: '#ff2fb0', emissiveIntensity: 1 }), lime = glow('#aada83'), aqua = mat('#6fd0e8', { transparent: true, opacity: .75, emissive: '#2a9cc0', emissiveIntensity: .5 }), cell = mat('#234a80', { metalness: .4, roughness: .25, emissive: '#16386b', emissiveIntensity: .4 }), green = new T.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: T.DoubleSide });

  // The shelf: three tiers, one earned at a time.
  const [SX, SZ] = AT.shelf, tiers = [.42, .92, 1.42], potG = new T.CylinderGeometry(.075, .058, .1, 12);
  for (const x of [-.2, .2]) for (const z of [-.66, .66]) box(.03, .42, .03, white, SX + x, .21, SZ + z); solid(SX, SZ, .52, 1.42);
  const rack = tiers.map((y, r) => { const g = new T.Group(); root.add(g); box(.46, .035, 1.36, white, SX, y, SZ, g); for (const z of [-.66, .66]) box(.03, .5, .03, white, SX - .2, y + .25, SZ + z, g); box(.12, .04, 1.3, pink, SX + .04, y + .48, SZ, g); return { g, pods: [0, 1, 2, 3].map(c => { const z = SZ - .48 + c * .32, p = add(potG, pot, SX, y + .07, z, g), plant = add(new T.BufferGeometry(), green, SX, y + .115, z, g); plant.rotation.y = c * 1.9 + r; return { p, plant, i: r * 4 + c }; }) }; });
  // The battery, with four lights; the water maker and its tank; panels and the hydropanel out on the rail.
  box(.42, .52, .6, dark, ...[AT.battery[0], .27, AT.battery[1]]); solid(...AT.battery, .5, .66); const bars = [0, 1, 2, 3].map(i => box(.02, .07, .09, lime, AT.battery[0] + .215, .34, AT.battery[1] - .18 + i * .12));
  box(.4, .5, .46, white, AT.maker[0], .26, AT.maker[1]); box(.36, .02, .42, dark, AT.maker[0], .52, AT.maker[1]); add(new T.CylinderGeometry(.16, .16, .5, 18, 1, true), mat('#e8f8ff', { transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false }), AT.maker[0], .78, AT.maker[1]); const water = add(new T.CylinderGeometry(.15, .15, .48, 18).translate(0, .24, 0), aqua, AT.maker[0], .54, AT.maker[1]); solid(...AT.maker, .48, .52);
  const panels = [.4, -1.05, 1.85].map(z => { const g = new T.Group(); g.position.set(862.2, 1, z); g.rotation.z = -.34; root.add(g); box(1.05, .05, 1.36, white, 0, 0, 0, g); box(.98, .02, 1.28, cell, 0, .035, 0, g); return g; }), hydro = box(1, .1, 1.1, mat('#bfeee9', { roughness: .2 }), 862.2, 1, -2.6); hydro.rotation.z = -.34;

  // From the third person fed: the unlabeled cooler on the floor, and its egg under glass on top of the battery.
  const cold = new T.Group(); root.add(cold); box(.34, .26, .26, mat('#e9f6ff'), AT.battery[0] + .05, .13, AT.battery[1] + .52, cold); box(.36, .05, .28, mat('#7fb9d8'), AT.battery[0] + .05, .28, AT.battery[1] + .52, cold);
  const egg = add(new T.SphereGeometry(.05, 14, 12).scale(1, 1.3, 1), mat('#fffdf4', { emissive: '#fff3d0', emissiveIntensity: .25 }), AT.battery[0], .61, AT.battery[1], cold); add(new T.SphereGeometry(.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#dff6ff', { transparent: true, opacity: .28, side: T.DoubleSide, depthWrite: false }), AT.battery[0], .54, AT.battery[1], cold).scale.y = 1.5;

  let s = load(storage);
  function refresh() {
    const g = gear(s); rack.forEach((t, r) => { t.g.visible = r * 4 < g.pods; for (const q of t.pods) { const p = s.pods[q.i]; q.plant.visible = !!p; q.p.material = ripe(p) ? ready : pot; if (p) { const u = p.age / CROPS[p.crop].days; q.plant.geometry = geo(p.crop, u); q.plant.scale.setScalar(.95 + .6 * u); } } });
    bars.forEach((b, i) => { b.visible = s.charge / g.cell > i / 4 + .02; }); water.scale.y = Math.max(.02, s.tank / g.tank); panels.forEach((p, i) => { p.visible = i < g.watts / 400; }); hydro.visible = g.hydro; cold.visible = hasBox(s);
  }
  refresh();

  // The screen. Loaded the first time someone opens it.
  let box2 = null, game = null, wait = false;
  async function open() {
    if (wait || box2?.open) return; wait = true; pause(); document.getElementById('intro').hidden = true;
    try {
      if (!game) { const here = p => new URL(p, import.meta.url).href; for (const p of ['../fonts/shrines.css?v=1', '../balcony.css?v=6']) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: here(p) }));
        box2 = Object.assign(document.createElement('dialog'), { id: 'balcony-box' }); box2.setAttribute('aria-label', 'The Balcony'); const st = document.createElement('style'); st.textContent = '#balcony-box{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:auto;background:#effaf2}'; const div = document.createElement('div'); box2.append(div); document.head.append(st); document.body.append(box2);
        const { mountBalcony } = await import('../balcony.js?v=6'); game = mountBalcony(div, { storage, phase: () => morning.phase, exitLabel: 'Back to the condo', onExit: () => box2.close(), onChange: next => { s = next; refresh(); } }); box2.addEventListener('close', () => { game.stop(); enter(); }); }
      game.refresh(); box2.showModal();
    } catch (e) { console.warn('The Balcony did not open', e); enter(); morning.say('The garden won’t open right now. Try again in a moment.', 5); } finally { wait = false; }
  }
  morning.hooks.push(({ dist, home }) => { if (!home || !['day', 'limbo'].includes(morning.phase)) return null; const plants = Math.min(dist(SX + .6, SZ), dist(AT.maker[0] + .5, AT.maker[1])), power = dist(AT.battery[0] + .5, AT.battery[1]), near = plants <= power; if (Math.min(plants, power) > .95) return null; const n = s.pods.filter(ripe).length; return { label: near ? n ? `Tend the garden · ${n} ready` : 'Tend the garden' : 'Check the balcony battery', run: open, low: true }; });
  return { open, refresh, get state() { return s; }, KEY };
}
