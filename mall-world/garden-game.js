// Ciao Garden: the rules. No page and no drawing, so they can be tested on their own. World: garden-world.js, creatures:
// garden-critters.js, screen: garden.js. A sanctuary: nothing here can be lost, hurt or starved. Creatures only ever gain.
// Eggs hatch at random. What you feed a creature, and how often you pet it, slowly changes how it looks.
export const KEY = 'mw-garden', MAX = 8, WARM = 3.2, GROWN = 14, EGG_EVERY = 9;
export const KINDS = ['koala', 'pup', 'newt', 'bun'];
export const KIND_NAME = { koala: 'winged koala', pup: 'cloud pup', newt: 'pond newt', bun: 'moth bunny' };   // [ph] names for Astra
export const FRUIT = { sky: { name: 'Sky fruit', trait: 'fly', color: '#8fc6ff' }, lily: { name: 'Lily fruit', trait: 'swim', color: '#6fe0c8' }, sun: { name: 'Sun fruit', trait: 'glow', color: '#ffd35c' }, berry: { name: 'Puff berry', trait: 'fluff', color: '#ff8fc0' } };
export const TRAITS = ['fly', 'swim', 'glow', 'fluff'], STEP = .125;
export const NAMES = ['Mochi', 'Puff', 'Pip', 'Yuzu', 'Miso', 'Clover', 'Bao', 'Pearl', 'Tofu', 'Lychee', 'Sprout', 'Dew', 'Taro', 'Nori', 'Plum', 'Kiki', 'Moon', 'Sesame', 'Peach', 'Lulu', 'Juniper', 'Fig', 'Echo'];   // [ph]
const num = (v, a, b, d = a) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d, int = (v, a, b, d = a) => Math.round(num(v, a, b, d));
export const start = () => ({ eggs: [{ id: 1, warm: 0 }, { id: 2, warm: 0 }], pals: [], fruit: { sky: 1, lily: 1, sun: 1, berry: 1 }, next: 3, love: 0, laid: 0, gift: false, mute: false });
export function load(store = globalThis.localStorage) {
  let s = null; try { s = JSON.parse(store?.getItem(KEY)); } catch { s = null; } if (!s || typeof s !== 'object' || !Array.isArray(s.pals) || !Array.isArray(s.eggs)) return start();
  const pals = s.pals.filter(p => p && KINDS.includes(p.kind)).slice(0, MAX).map(p => ({ id: int(p.id, 1, 1e6), kind: p.kind, name: NAMES.includes(p.name) ? p.name : NAMES[0], hue: num(p.hue, 0, 1), love: int(p.love, 0, 9999), rainbow: !!p.rainbow, ...Object.fromEntries(TRAITS.map(t => [t, num(p[t], 0, 1)])) }));
  const eggs = s.eggs.filter(Boolean).slice(0, MAX - pals.length).map(e => ({ id: int(e.id, 1, 1e6), warm: 0, ...(e.rainbow ? { rainbow: true } : {}) }));
  if (!pals.length && !eggs.length) return start();
  return { eggs, pals, fruit: Object.fromEntries(Object.keys(FRUIT).map(k => [k, int(s.fruit?.[k], 0, 99)])), next: Math.max(int(s.next, 1, 1e6), ...[...pals, ...eggs].map(q => q.id + 1)), love: int(s.love, 0, 1e6), laid: int(s.laid, 0, 1e6), gift: !!s.gift, mute: !!s.mute };
}
export function save(s, store = globalThis.localStorage) { try { store?.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on */ } }
const pal = (s, id) => s.pals.find(p => p.id === id);
export const grown = p => Math.min(1, p.love / GROWN);
// Keep an egg warm. It hatches into something nobody chose. Returns the new creature, or null while it's still an egg.
export function warm(s, id, dt, rand = Math.random) {
  const e = s.eggs.find(q => q.id === id); if (!e) return null; e.warm += dt / WARM; if (e.warm < 1) return null;
  const free = NAMES.filter(n => !s.pals.some(p => p.name === n)), fresh = KINDS.filter(k => !s.pals.some(p => p.kind === k)), from = fresh.length && s.pals.length < 4 ? fresh : KINDS;   // the first four are all different, so everyone meets every kind
  const p = { id: e.id, kind: from[Math.floor(rand() * from.length) % from.length], name: free[Math.floor(rand() * free.length) % free.length], hue: rand(), love: 0, rainbow: !!e.rainbow, fly: 0, swim: 0, glow: e.rainbow ? .5 : 0, fluff: 0 };
  s.eggs = s.eggs.filter(q => q !== e); s.pals.push(p); return p;
}
export const cool = (s, id, dt) => { const e = s.eggs.find(q => q.id === id); if (e) e.warm = Math.max(0, e.warm - dt / WARM * .5); };
const lay = (s, extra) => { if (s.pals.length + s.eggs.length >= MAX) return null; const e = { id: s.next++, warm: 0, ...extra }; s.eggs.push(e); return e; };
function loved(s, p, n) { p.love += n; s.love += n; if (s.love >= (s.laid + 1) * EGG_EVERY) { const e = lay(s); if (e) { s.laid++; return e; } } return null; }   // care, in time, brings another egg
export const pet = (s, id) => { const p = pal(s, id); return p ? { egg: loved(s, p, 1) } : null; };
export function feed(s, id, kind) { const p = pal(s, id), f = FRUIT[kind]; if (!p || !f || s.fruit[kind] < 1) return null; s.fruit[kind]--; p[f.trait] = Math.min(1, p[f.trait] + STEP); return { trait: f.trait, egg: loved(s, p, 2) }; }
export const pick = (s, kind) => { if (FRUIT[kind] && s.fruit[kind] < 99) s.fruit[kind]++; };
// in order, so a name she liked always comes round again
export const rename = (s, id) => { const p = pal(s, id); if (!p) return; const at = NAMES.indexOf(p.name); for (let i = 1; i < NAMES.length; i++) { const n = NAMES[(at + i) % NAMES.length]; if (!s.pals.some(q => q.name === n)) { p.name = n; break; } } return p.name; };
// Finishing the three words at the letter table leaves one rainbow egg, once. If the garden is full it waits.
export function gift(s, store = globalThis.localStorage) { if (s.gift) return null; let n = 0; try { n = JSON.parse(store?.getItem('mw-garden-table'))?.pages?.length || 0; } catch { n = 0; } if (n < 3) return null; const e = lay(s, { rainbow: true }); if (e) s.gift = true; return e; }

// The garden from above, in metres. The world is built from the same numbers, so what you see is where you can walk.
export const R = 10.4, POND = { x: 2.5, z: -2.6, rx: 3.3, rz: 3.9 }, CLIFF = { x: 2.9, z: -8.3, rx: 3.9, rz: 1.9 }, TABLE = { x: -6, z: -3.6, r: 1.75 }, NEST = { x: -2.6, z: 1.6, r: 1 }, GATE = { x: 0, z: 9.6 };
export const TREES = [{ x: -8.3, z: 2.6, kind: 'berry' }, { x: 7.3, z: 1.6, kind: 'sky' }, { x: -3.2, z: -7.4, kind: 'sun' }, { x: 6.2, z: 5.6, kind: 'lily' }];
const ell = (o, x, z, pad = 0) => Math.hypot((x - o.x) / (o.rx + pad), (z - o.z) / (o.rz + pad));
export const inPond = (x, z, pad = 0) => ell(POND, x, z, pad) < 1;
export const blocked = (x, z, swim = false) => Math.hypot(x, z) > R || (!swim && inPond(x, z, -.25)) || ell(CLIFF, x, z, .3) < 1 || Math.hypot(x - TABLE.x, z - TABLE.z) < TABLE.r || Math.hypot(x - NEST.x, z - NEST.z) < NEST.r * .8 || TREES.some(t => Math.hypot(x - t.x, z - t.z) < .5);
// One step toward a place, sliding round whatever is in the way. Returns [x, z, moved].
export function walk(x, z, tx, tz, step, swim = false) { const d = Math.hypot(tx - x, tz - z); if (d < .02) return [x, z, 0]; const a = Math.atan2(tz - z, tx - x), q = Math.min(step, d); for (const o of [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2]) { const nx = x + Math.cos(a + o) * q, nz = z + Math.sin(a + o) * q; if (!blocked(nx, nz, swim)) return [nx, nz, q]; } return [x, z, 0]; }
