// The mushroom network (KT, 17 Dec 2026): play the Mushroom Trail's notes back and the caps wake a web that joins every
// scene. This file is the shared part: the places, the save, and the live map. It runs on every page, with or without
// the 3D world. The trail's puzzle is spore-wake.js, the button on the other scenes is spore-root.js, and the mushrooms
// standing in the world are review-engine/dream-spores.js.
// REAL: fungi do link plants underground and pass signals. STORY: that the link carries sound, maps and people.
export const KEY = 'mw-spores', PLAN_KEY = 'mw-spore-plans', WORLD = 'index.html', TRAIL = 'trail';

// x and y are places on the drawn map, not distances. `kind: page` is a scene with its own page.
export const PLACES = [
  { id: 'night', label: 'The Night Run', group: 'Chapter I scenes', kind: 'page', url: 'reaper-chase.html', x: 330, y: 500 },
  { id: 'trail', label: 'Mushroom Trail', group: 'Chapter I scenes', kind: 'page', url: 'unreal/mushroom-trail/', x: 500, y: 365 },
  { id: 'angel', label: 'The Angel Machine', group: 'Chapter I scenes', kind: 'page', url: 'angel-machine.html', x: 640, y: 285 },
  { id: 'relay', label: 'Moon Block Relay', group: 'Chapter I scenes', kind: 'page', url: 'moon-relay.html', x: 710, y: 195 },
  { id: 'lantern', label: 'Lantern Lane', group: 'Chapter I scenes', kind: 'page', url: 'lantern-lane-preview.html', x: 215, y: 655 },
  { id: 'bentov', label: 'The Pendulum Room', group: 'Chapter I scenes', kind: 'page', url: 'bentov-room.html', x: 835, y: 120 },
  { id: 'edelweiss', label: 'The Council Room', group: 'Chapter I scenes', kind: 'page', url: 'edelweiss.html', x: 945, y: 62 },
  { id: 'garden', label: 'Ciao Garden', group: 'Home', kind: 'page', url: 'ciao-garden.html?from=map', x: 1035, y: 128 },
  { id: 'hillsdale', label: 'The Receiving Level', group: 'Chapter I scenes', kind: 'page', url: 'hillsdale.html', x: 975, y: 255 },
  { id: 'condo', label: 'My place', group: 'Home', kind: 'world', x: 165, y: 545 },
  { id: 'workshop', label: 'Séance workshop', group: 'Home', kind: 'world', x: 55, y: 620 },
  { id: 'atrium', label: 'The Atrium', group: 'The mall', kind: 'world', x: 520, y: 205 },
  { id: 'tokyo', label: 'Tokyo Night Gallery', group: 'The mall', kind: 'world', x: 400, y: 265 },
  { id: 'toilets', label: 'Toilet World', group: 'The mall', kind: 'world', x: 610, y: 120 },
  { id: 'hotel', label: 'Hotel lobby', group: 'The mall', kind: 'world', x: 335, y: 110 },
  { id: 'plaza', label: 'The Plaza', group: 'The mall', kind: 'world', x: 510, y: 60 },
  { id: 'pools', label: 'Poolrooms', group: 'The mall', kind: 'world', x: 765, y: 60 },
  { id: 'airport', label: 'Sunset Terminal', group: 'Further out', kind: 'world', x: 850, y: 245 },
  { id: 'aircraft', label: 'The plane at the gate', group: 'Further out', kind: 'world', x: 945, y: 165 },
  { id: 'odaiba', label: 'The other end', group: 'Further out', kind: 'page', url: 'other-end.html', x: 285, y: 372 },
  { id: 'flight222', label: 'Flight 222', group: 'Further out', kind: 'page', url: 'flight222.html', x: 765, y: 268 },
  { id: 'jiufen', label: 'Jiufen · 九份', group: 'Further out', kind: 'world', x: 265, y: 215 },
  { id: 'lighthall', label: 'The Light Hall', group: 'Further out', kind: 'page', url: 'light-hall.html', x: 60, y: 235 },
  { id: 'shrine', label: 'Pink Shrine', group: 'Further out', kind: 'world', x: 150, y: 155 },
  { id: 'standard', label: 'The Standard', group: 'Further out', kind: 'world', x: 110, y: 400 },
  { id: 'ahwahnee', label: 'The Ahwahnee', group: 'Further out', kind: 'world', x: 55, y: 290 },
  { id: 'missionbeach', label: 'Mission Beach', group: 'The coast', kind: 'world', x: 620, y: 470 },
  { id: 'missionmarket', label: 'Mission Market', group: 'The coast', kind: 'world', x: 500, y: 540 },
  { id: 'belmont', label: 'Belmont Park', group: 'The coast', kind: 'world', x: 400, y: 625 },
  { id: 'catalinabay', label: 'Glass Bottom Boat', group: 'The coast', kind: 'world', x: 600, y: 600 },
  { id: 'catalina', label: 'Avalon', group: 'The coast', kind: 'world', x: 540, y: 670 },
  { id: 'delgrounds', label: 'The Del · Beach', group: 'The Del', kind: 'world', x: 760, y: 500 },
  { id: 'victorian', label: 'The Victorian', group: 'The Del', kind: 'world', x: 800, y: 390 },
  { id: 'cabanas', label: 'The Cabanas', group: 'The Del', kind: 'world', x: 925, y: 360 },
  { id: 'views', label: 'The Views', group: 'The Del', kind: 'world', x: 905, y: 465 },
  { id: 'village', label: 'Beach Village', group: 'The Del', kind: 'world', x: 880, y: 575 },
  { id: 'shore', label: 'Shore House', group: 'The Del', kind: 'world', x: 805, y: 645 },
];
// A tree, rooted at the trail, so there is always one way through.
export const ROOTS = [['trail', 'tokyo'], ['trail', 'angel'], ['trail', 'night'], ['trail', 'missionbeach'], ['night', 'condo'], ['condo', 'workshop'], ['condo', 'lantern'],
  ['condo', 'standard'], ['standard', 'ahwahnee'], ['tokyo', 'atrium'], ['tokyo', 'jiufen'], ['jiufen', 'shrine'], ['atrium', 'hotel'], ['atrium', 'toilets'], ['hotel', 'plaza'],
  ['toilets', 'pools'], ['angel', 'relay'], ['relay', 'bentov'], ['bentov', 'edelweiss'], ['edelweiss', 'hillsdale'], ['edelweiss', 'garden'],['angel', 'airport'], ['airport', 'aircraft'], ['missionbeach', 'missionmarket'], ['missionmarket', 'belmont'], ['missionbeach', 'catalinabay'],
  ['catalinabay', 'catalina'], ['missionbeach', 'delgrounds'], ['delgrounds', 'victorian'], ['victorian', 'cabanas'], ['delgrounds', 'views'], ['views', 'village'], ['delgrounds', 'shore'], ['shrine', 'lighthall'], ['airport', 'flight222'], ['trail', 'odaiba']];
export const byId = Object.fromEntries(PLACES.map(p => [p.id, p]));

// Each place holds one note. Every root joins two notes a fifth apart and a note's colour is its place on the circle of
// fifths, the same rule as the mushrooms already in the mall (pd-mycelium.js). Reds are left out: red means danger.
{
  const NAMES = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const set = (p, k) => { const i = ((k % 12) + 12) % 12; Object.assign(p, { k, note: NAMES[i], hz: 261.63 * 2 ** (((i * 7) % 12) / 12), hue: (((190 - 30 * k) % 360) + 360) % 360, color: `hsl(${(((190 - 30 * k) % 360) + 360) % 360} 85% 68%)` }); };
  set(byId[TRAIL], 1); const queue = [TRAIL], seen = new Set(queue); let turn = 0;
  while (queue.length) { const a = queue.shift();
    for (const [p, q] of ROOTS) { const b = p === a ? q : q === a ? p : null; if (!b || seen.has(b)) continue; seen.add(b); if (b === 'lighthall' || b === 'flight222' || b === 'odaiba') continue; queue.push(b);   // coloured below, so adding it didn't recolour the rest
      const k = byId[a].k, up = k >= 4 ? false : k <= -2 ? true : turn++ % 2 === 0; set(byId[b], k + (up ? 1 : -1)); } }
  set(byId.lighthall, byId.shrine.k + (byId.shrine.k >= 4 ? -1 : 1)); set(byId.flight222, byId.airport.k + (byId.airport.k >= 4 ? -1 : 1)); set(byId.odaiba, byId[TRAIL].k + 1);
}

// ---- the save ----
const read = (key, storage) => { try { const o = JSON.parse(storage?.getItem(key) ?? 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } };
const write = (key, value, storage) => { try { storage?.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const store = () => { try { return globalThis.localStorage; } catch { return undefined; } };
export function readWeb(storage = store()) {
  const o = read(KEY, storage) ?? {}, rooted = {};
  for (const [id, t] of Object.entries(o.rooted && typeof o.rooted === 'object' ? o.rooted : {})) if (byId[id] && Number.isFinite(t)) rooted[id] = t;
  const h = o.here, here = h && byId[h.id] && [h.x, h.z, h.yaw, h.t].every(Number.isFinite) ? { id: h.id, x: h.x, z: h.z, yaw: h.yaw, t: h.t } : null;
  return { v: 1, awake: Number.isFinite(o.awake) ? o.awake : 0, rooted: Number.isFinite(o.awake) && o.awake ? rooted : {}, here };
}
export const FIRST = [TRAIL, 'tokyo', 'condo'];      // where the trail comes out, and the way home
export function wakeWeb(storage = store(), now = Date.now()) {
  const w = readWeb(storage); if (w.awake) return w;
  w.awake = now; for (const id of FIRST) w.rooted[id] ??= now; write(KEY, w, storage); return w;
}
export function rootPlace(id, storage = store(), now = Date.now()) {
  const w = readWeb(storage); if (!w.awake || !byId[id] || w.rooted[id]) return false;
  w.rooted[id] = now; return write(KEY, w, storage);
}
export function standAt(here, storage = store(), now = Date.now()) {
  const w = readWeb(storage); if (!w.awake || !byId[here?.id]) return false;
  const r = n => +(+n || 0).toFixed(2); w.here = { id: here.id, x: r(here.x), z: r(here.z), yaw: r(here.yaw), t: now }; return write(KEY, w, storage);
}
export const readPlan = (id, storage = store()) => { const p = read(PLAN_KEY, storage)?.[id]; return p && Array.isArray(p.walls) ? p : null; };
export function savePlan(id, plan, storage = store()) { const all = read(PLAN_KEY, storage) ?? {}; all[id] = plan; return write(PLAN_KEY, all, storage); }

// Where a port lands. `base` is the mall-world/ folder.
export function portUrl(id, base) { const p = byId[id]; if (!p) return null; return new URL(p.kind === 'page' ? p.url : `${WORLD}?spore=${id}`, base).href; }

// What the other scenes have saved, read fresh each time so the map stays live.
export function sceneNews(storage = store()) {
  const prog = read('mallworld-progress', storage) ?? {}, angel = read('angel-machine-progress', storage), out = {};
  out.night = prog.reaperChase === 'cleared' ? (prog.reaperAlly ? 'The Reaper is on your team. The road is open.' : 'The Reaper remembers who it was. The road is open.') : prog.reaperBoss === 'defeated' ? 'You turned the Reaper back in the short drive. The full chase is still running.' : 'Something is still hunting on this road.';
  const locks = Array.isArray(angel?.best) ? angel.best.filter(n => n > 0).length : 0;
  out.angel = prog.angelBoss === 'defeated' ? 'Seal 444 is broken. The angel is awake.' : locks ? `${locks} of 8 locks broken.` : 'Seal 444 is holding. Eight locks.';
  out.trail = 'All three caps are singing. This is where the web starts.';
  return out;
}

// ---- sound ----
let ac = null;
export function ring(hz, { at = 0, len = 1.3, vol = .12 } = {}) {
  try { const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return; ac ??= new C(); ac.resume?.().catch?.(() => {});
    const t = ac.currentTime + .01 + at; for (const [f, v, type] of [[hz, vol, 'sine'], [hz * 2.01, vol * .22, 'sine'], [hz * .5, vol * .3, 'triangle']]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .05); } } catch {}
}
export const CAP = (color, lit = true) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9.6 12.5c.5 3.2.2 5.6-.8 8.2h6.4c-1-2.6-1.3-5-.8-8.2z" fill="#f2e9ff"/><path d="M2.6 13C2.6 7 6.700 3 12 3s9.400 4 9.400 10c-2.400 1.300-16.400 1.300-18.800 0z" fill="${color}" ${lit ? '' : 'opacity=".45"'}/><circle cx="8.600" cy="8.200" r="1.300" fill="#fff" opacity=".75"/><circle cx="14.200" cy="6.700" r="1" fill="#fff" opacity=".6"/></svg>`;
const CSS = `
#spore-map{--ink:#f5efff;--dim:#c5bade;box-sizing:border-box;width:min(1080px,100vw - 20px);max-width:none;max-height:calc(100dvh - 20px);margin:auto;padding:0;border:1px solid #6b5a94;border-radius:20px;background:#0f0a1d;color:var(--ink);font:15px/1.5 system-ui,sans-serif;overflow:auto;overscroll-behavior:contain}
#spore-map::backdrop{background:#07040fd9}
#spore-map *{box-sizing:border-box}
#spore-map [hidden]{display:none!important}#spore-map header{position:sticky;inset:0 auto auto;width:100%;z-index:2;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 14px 10px 18px;background:#0f0a1df2}
#spore-map h2{margin:0;font:600 20px/1.25 system-ui,sans-serif;text-wrap:balance}#spore-map header p{margin:0;color:var(--dim);font-size:14px}
#spore-map button{font:600 15px/1.25 system-ui,sans-serif;color:var(--ink);background:#251b3d;border:1px solid #6b5a94;border-radius:12px;min-height:44px;padding:8px 14px;cursor:pointer}
#spore-map button:focus-visible{outline:3px solid #8affd6;outline-offset:2px}
#spore-map .sp-body{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px;padding:0 14px 14px}
#spore-map .sp-web{display:block;width:100%;height:auto;border-radius:14px;background:radial-gradient(60% 60% at 50% 50%,#25184a,#120b24 70%);position:static;inset:auto;touch-action:manipulation}
#spore-map .sp-web text{font:600 15px system-ui,sans-serif;fill:#f5efff;paint-order:stroke;stroke:#120b24;stroke-width:5px;stroke-linejoin:round;pointer-events:none}
#spore-map .sp-web g.n{cursor:pointer}#spore-map .sp-web g.n.off text{fill:#a79bc4;font-weight:400}
#spore-map .sp-card{align-self:start;border:1px solid #4a3d6c;border-radius:14px;padding:14px;background:#170f2b}
#spore-map .sp-card h3{margin:0;font:600 19px/1.25 system-ui,sans-serif}#spore-map .sp-card p{margin:6px 0}#spore-map .sp-card .sp-st{color:var(--dim);font-size:14px}
#spore-map .sp-card canvas{position:static;inset:auto;display:block;width:100%;aspect-ratio:1.25;border-radius:10px;background:#0b0717;margin:10px 0}
#spore-map .sp-card .sp-go{width:100%;border:0;color:#24102f;background:#ffb2dc;min-height:48px;font-size:16px}#spore-map .sp-card .sp-go[disabled]{background:#3a3052;color:#b9adcf;cursor:default}
#spore-map .sp-list{padding:0 14px 18px}#spore-map .sp-list h3{margin:14px 0 6px;font:600 15px system-ui,sans-serif;color:var(--dim)}
#spore-map .sp-list ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}
#spore-map .sp-list button{width:100%;display:flex;gap:9px;align-items:center;text-align:left;font-weight:600}#spore-map .sp-list button.off{color:#b5a9cf;font-weight:400;background:#170f2b}#spore-map .sp-list button[aria-pressed=true]{border-color:#8affd6;background:#2c2250}
#spore-map .sp-list small{display:block;font-weight:400;font-size:13px;color:var(--dim)}
@media(max-width:760px){#spore-map{width:100vw;max-height:100dvh;height:100dvh;border:0;border-radius:0}#spore-map header{padding-top:max(10px,env(safe-area-inset-top))}#spore-map .sp-body{grid-template-columns:minmax(0,1fr)}#spore-map .sp-web text{font-size:22px;stroke-width:6px}#spore-map .sp-web g.n:not(.show) text{display:none}#spore-map .sp-list{padding-bottom:max(20px,env(safe-area-inset-bottom))}}`;

const NS = 'http://www.w3.org/2000/svg';
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!document.getElementById('dream-quiet')?.checked;
const ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 8 ? 'right now' : s < 90 ? 'a moment ago' : s < 5400 ? `${Math.round(s / 60)} minutes ago` : s < 129600 ? `${Math.round(s / 3600)} hours ago` : `${Math.round(s / 86400)} days ago`; };

// opts: base (mall-world/ URL), here() -> id of the scene we are in, live() -> { news:{id:text}, danger:[ids], pin:{id,x,z,yaw}, drone:{x,z}, plan(id) },
// port(id) -> true when handled in place, blocked() -> reason text or '', onOpen, onClose
export function mountMap(opts) {
  const base = opts.base; if (!document.getElementById('spore-map-css')) { const s = document.createElement('style'); s.id = 'spore-map-css'; s.textContent = CSS; document.head.append(s); }
  const dlg = document.createElement('dialog'); dlg.id = 'spore-map'; dlg.setAttribute('aria-labelledby', 'spore-map-title');
  dlg.innerHTML = `<header><div><h2 id="spore-map-title">The mushroom network</h2><p class="sp-count"></p></div><button type="button" class="sp-x">Close</button></header>
  <div class="sp-body"><svg class="sp-web" aria-hidden="true"></svg><section class="sp-card" aria-live="polite"><h3></h3><p class="sp-st"></p><canvas width="540" height="432" aria-hidden="true"></canvas><p class="sp-news"></p><button type="button" class="sp-go"></button></section></div><div class="sp-list"></div>`;
  document.body.append(dlg); const $ = s => dlg.querySelector(s), svg = $('.sp-web'), plan = $('.sp-card canvas'), pg = plan.getContext('2d');
  let chosen = TRAIL, timer = 0, raf = 0, tall = null, nodes = {}, lines = [], lastT = 0;
  const mk = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); parent.append(e); return e; };
  const xy = p => tall ? [40 + p.y * .95, 34 + p.x * 1.2] : [p.x, p.y];
  function draw() {
    const t = innerWidth <= 760; if (t === tall) return; tall = t; svg.replaceChildren(); nodes = {}; lines = [];
    svg.setAttribute('viewBox', tall ? '0 0 720 1220' : '0 0 1000 715');
    ROOTS.forEach(([a, b], i) => { const [ax, ay] = xy(byId[a]), [bx, by] = xy(byId[b]), dx = bx - ax, dy = by - ay, w = (i % 2 ? 1 : -1) * .16;
      const d = `M${ax} ${ay}C${(ax + dx * .3 - dy * w).toFixed(1)} ${(ay + dy * .3 + dx * w).toFixed(1)} ${(ax + dx * .7 + dy * w).toFixed(1)} ${(ay + dy * .7 - dx * w).toFixed(1)} ${bx} ${by}`;
      const path = mk('path', { d, fill: 'none', 'stroke-linecap': 'round' }, svg), pulse = mk('circle', { r: 5, fill: '#fff', opacity: 0 }, svg); lines.push({ a, b, path, pulse, t: (i * .37) % 1, len: 0 }); });
    for (const p of PLACES) { const [x, y] = xy(p), g = mk('g', { class: 'n', transform: `translate(${x} ${y})` }, svg); const halo = mk('circle', { r: 30, fill: p.color, opacity: 0 }, g), ring_ = mk('circle', { r: 24, fill: 'none', 'stroke-width': 3, stroke: '#8affd6', opacity: 0 }, g);
      mk('path', { d: 'M-4 1C-3 9-4 13-6 17H6C4 13 3 9 4 1Z', fill: '#f2e9ff' }, g); const cap = mk('path', { d: 'M-17 3C-17-9-9-16 0-16S17-9 17 3C12 6-12 6-17 3Z', fill: p.color }, g); mk('circle', { cx: -6, cy: -6, r: 2.4, fill: '#fff', opacity: .75 }, g); mk('circle', { cx: 5, cy: -9, r: 1.8, fill: '#fff', opacity: .6 }, g);
      const text = mk('text', { y: 36, 'text-anchor': x < 70 ? 'start' : x > (tall ? 590 : 930) ? 'end' : 'middle', x: x < 70 ? -20 : x > (tall ? 590 : 930) ? 20 : 0 }, g); text.textContent = p.label; mk('circle', { r: 34, fill: 'transparent' }, g);
      const pin = mk('path', { d: 'M0 -22L-9 -38A11 11 0 1 1 9 -38Z', fill: '#fff', stroke: '#24102f', 'stroke-width': 2, opacity: 0 }, g); g.addEventListener('click', () => pick(p.id)); nodes[p.id] = { g, halo, ring: ring_, cap, pin }; }
  }
  const live = () => { const w = readWeb(), l = opts.live?.() ?? {}; const pin = l.pin ?? (w.here ? { ...w.here } : null); return { w, pin, news: { ...sceneNews(), ...(l.news ?? {}) }, danger: new Set(l.danger ?? []), drone: l.drone ?? null, plan: l.plan ?? readPlan }; };
  function list(L) { const box = $('.sp-list'); if (!box.childElementCount) { const groups = [...new Set(PLACES.map(p => p.group))];
      box.innerHTML = groups.map(g => `<h3>${g}</h3><ul>${PLACES.filter(p => p.group === g).map(p => `<li><button type="button" data-id="${p.id}"><span class="i"></span><span><span class="l">${p.label}</span><small></small></span></button></li>`).join('')}</ul>`).join('');
      box.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) { pick(b.dataset.id); $('.sp-card').scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); } }); }
    for (const b of box.querySelectorAll('button')) { const p = byId[b.dataset.id], on = !!L.w.rooted[p.id], s = (on ? 'Unlocked' : 'Not unlocked yet') + (L.pin?.id === p.id ? ' · KT is here' : '') + (L.danger.has(p.id) ? ' · W4TCHER drone near' : '');
      b.classList.toggle('off', !on); b.setAttribute('aria-pressed', String(p.id === chosen)); const sm = b.querySelector('small'); if (sm.textContent !== s) sm.textContent = s; const key = on ? 'on' : 'off'; if (b.dataset.k !== key) { b.dataset.k = key; b.querySelector('.i').innerHTML = CAP(on ? p.color : '#8c80a8', on); } } }
  function drawPlan(L) { const data = L.w.rooted[chosen] && byId[chosen].kind === 'world' ? L.plan(chosen) : null; plan.hidden = !data; if (!data) return;
    const W = plan.width, H = plan.height, R = 27, s = H / (R * 2), [cx, cz] = data.at, X = x => W / 2 + (x - cx) * s, Y = z => H / 2 + (z - cz) * s, p = byId[chosen];
    pg.fillStyle = '#0b0717'; pg.fillRect(0, 0, W, H); pg.strokeStyle = '#231a3d'; pg.lineWidth = 1; for (let g = -35; g <= 35; g += 5) { pg.beginPath(); pg.moveTo(X(cx + g), 0); pg.lineTo(X(cx + g), H); pg.moveTo(0, Y(cz + g)); pg.lineTo(W, Y(cz + g)); pg.stroke(); }
    pg.fillStyle = '#8f7fc4'; for (const [a, b, c, d] of data.walls) pg.fillRect(X(a), Y(b), Math.max(2, (c - a) * s), Math.max(2, (d - b) * s));
    const dot = (x, z, r, c) => { pg.fillStyle = c; pg.beginPath(); pg.arc(X(x), Y(z), r, 0, 7); pg.fill(); };
    if (data.cap) { pg.globalAlpha = .25; dot(data.cap[0], data.cap[1], 26, p.color); pg.globalAlpha = 1; dot(data.cap[0], data.cap[1], 9, p.color); }
    const label = (t, x, y) => { pg.font = '600 22px system-ui'; pg.textAlign = 'center'; pg.lineWidth = 6; pg.strokeStyle = '#0b0717'; pg.strokeText(t, x, y); pg.fillStyle = '#fff'; pg.fillText(t, x, y); };
    if (L.drone && L.danger.has(chosen)) { dot(L.drone.x, L.drone.z, 11, '#ff4f7a'); label('drone', X(L.drone.x), Y(L.drone.z) - 18); }
    if (L.pin?.id === chosen) { const x = X(L.pin.x), y = Y(L.pin.z); pg.save(); pg.translate(x, y); pg.rotate(-L.pin.yaw); pg.fillStyle = '#fff'; pg.beginPath(); pg.moveTo(0, -16); pg.lineTo(10, 11); pg.lineTo(0, 5); pg.lineTo(-10, 11); pg.fill(); pg.restore(); label('KT', x, y + 36); } }
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function refresh() { const L = live(), p = byId[chosen], on = !!L.w.rooted[chosen], n = Object.keys(L.w.rooted).length, here = opts.here?.() ?? null;
    text($('.sp-count'), `${n} of ${PLACES.length} places unlocked`);
    for (const q of PLACES) { const N = nodes[q.id], r = !!L.w.rooted[q.id], bad = L.danger.has(q.id); N.g.classList.toggle('off', !r); N.g.classList.toggle('show', r || q.id === chosen); N.cap.setAttribute('fill', bad ? '#ff4f7a' : r ? q.color : '#54497a'); N.halo.setAttribute('fill', bad ? '#ff4f7a' : q.color); N.halo.setAttribute('opacity', r ? .28 : 0); N.ring.setAttribute('opacity', q.id === chosen ? 1 : 0); N.pin.setAttribute('opacity', L.pin?.id === q.id ? 1 : 0); }
    for (const l of lines) { const both = L.w.rooted[l.a] && L.w.rooted[l.b], one = L.w.rooted[l.a] || L.w.rooted[l.b]; l.on = both; l.path.setAttribute('stroke', both ? byId[l.a].color : one ? '#7a6aa8' : '#3a2f5c'); l.path.setAttribute('stroke-width', both ? 4 : 2); l.path.setAttribute('stroke-dasharray', both ? 'none' : '3 9'); if (!both) l.pulse.setAttribute('opacity', 0); }
    text($('.sp-card h3'), p.label); const inIt = here === chosen, pinHere = L.pin?.id === chosen;
    text($('.sp-card .sp-st'), `${p.note} · ${on ? 'Unlocked' : 'Not unlocked yet'}${inIt ? ' · You are here' : pinHere ? ` · KT was here ${ago(L.pin.t ?? Date.now())}` : ''}`);
    text($('.sp-card .sp-news'), on ? (L.danger.has(chosen) ? 'A W4TCHER drone is close. The caps here have turned red. ' : '') + (L.news[chosen] ?? 'Quiet. The roots are holding.') : 'The web can’t hear this place yet. Find its mushrooms and touch them.');
    const why = on && !inIt ? opts.blocked?.() ?? '' : '', go = $('.sp-go'); go.disabled = !on || inIt || !!why; text(go, inIt ? 'You are here' : !on ? 'Find its mushrooms first' : why || `Port to ${p.label}`); drawPlan(L); list(L); }
  function tick(now) { raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now; if (still()) { for (const l of lines) l.pulse.setAttribute('opacity', 0); return; }
    for (const l of lines) { if (!l.on) continue; l.len ||= l.path.getTotalLength(); l.t = (l.t + dt * 90 / l.len) % 1; const p = l.path.getPointAtLength(l.t * l.len); l.pulse.setAttribute('cx', p.x); l.pulse.setAttribute('cy', p.y); l.pulse.setAttribute('opacity', .9); } }
  function pick(id) { chosen = id; if (readWeb().rooted[id]) ring(byId[id].hz, { vol: .09 }); refresh(); }
  function close(resume = true) { if (!dlg.open) return; clearInterval(timer); cancelAnimationFrame(raf); dlg.close(); if (resume) opts.onClose?.(); }
  function go() { const id = chosen, w = readWeb(); if (!w.rooted[id] || id === (opts.here?.() ?? null) || opts.blocked?.()) return refresh(); for (const [i, r] of [1, 1.25, 1.5].entries()) ring(byId[id].hz * r, { at: i * .09 });
    close(false); if (opts.port?.(id)) return; const to = portUrl(id, base); (window.top === window ? window : window.top).location.href = to; }
  $('.sp-x').onclick = () => close(); $('.sp-go').onclick = go; dlg.addEventListener('cancel', e => { e.preventDefault(); close(); }); dlg.addEventListener('keydown', e => e.stopPropagation());
  addEventListener('resize', () => { if (dlg.open) { draw(); refresh(); } });
  return { get isOpen() { return dlg.open; }, pick, go, close, refresh,
    open(id) { if (dlg.open || !readWeb().awake) return false; opts.onOpen?.(); draw(); chosen = byId[id] ? id : opts.here?.() ?? TRAIL; refresh(); dlg.showModal(); dlg.scrollTop = 0; $('.sp-x').focus({ preventScroll: true }); lastT = performance.now(); raf = requestAnimationFrame(tick); timer = setInterval(refresh, 1000); return true; } };
}
