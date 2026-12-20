// The Backrooms: an endless back-of-house under every real place in Mall World. You arrive by noclipping through a
// wall. Rooms are built 32 m at a time around you from a seed (backrooms-rules.js) and dropped behind you.
import * as B from './backrooms-rules.js?v=2';
import * as W from './mw-state.js?v=2';
import { mountHud } from './mw-hud.js?v=3';
import * as D from './district-data.js?v=2';
import { makeTex } from './hillsdale-tex.js?v=3';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search), debug = qs.has('debug');
const from = D.allIds().includes(qs.get('from')) ? qs.get('from') : null;
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
const store = (() => { try { return localStorage; } catch { return null; } })();
const EYE = 1.6, R = .3, REACH = mobile ? 1 : 2;
let T, R3, scene, cam, comp, tex, st = B.load(store), level = st.level, seed = st.seed;
const me = { x: 2, z: 2, yaw: Math.PI * .75, pitch: 0, t: 0 };
const watcher = { on: false, t: 0, x: 0, z: 0 };
const chunks = new Map(), keys = new Set(); let joy = { x: 0, y: 0, on: false }, lookTouch = null, started = false, paused = false, mats, watcherSprite, lights = [], audio;
let mwHud; const places = D.allIds().filter(id => id !== 'backrooms');

// ---------- textures ----------
function canvasTex(w, h, draw, color = true, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; }
const noise = (x, w, h, n, a, col = '0,0,0') => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${col},${Math.random() * a})`; const s = 1 + Math.random() * 3; x.fillRect(Math.random() * w, Math.random() * h, s, s); } };
function levelMats(lv) {
  const std = o => new T.MeshStandardMaterial(o);
  if (lv === 0) {
    const paper = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#c9b45a'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 32) { x.fillStyle = 'rgba(120,95,20,.13)'; x.fillRect(i, 0, 3, h); x.fillStyle = 'rgba(255,240,170,.08)'; x.fillRect(i + 16, 0, 2, h); }
      x.strokeStyle = 'rgba(110,90,20,.12)'; x.lineWidth = 2; for (let j = 0; j < h; j += 24) for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i + 6, j + 14); x.lineTo(i + 16, j + 6); x.lineTo(i + 26, j + 14); x.stroke(); }
      for (let k = 0; k < 7; k++) { const g = x.createRadialGradient(Math.random() * w, h - Math.random() * 120, 4, 0, 0, 0); const cx = Math.random() * w, cy = h - Math.random() * 90, r = 30 + Math.random() * 90; const gg = x.createRadialGradient(cx, cy, 2, cx, cy, r); gg.addColorStop(0, 'rgba(90,70,20,.28)'); gg.addColorStop(1, 'rgba(90,70,20,0)'); x.fillStyle = gg; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
      noise(x, w, h, 6000, .05); });
    const carpet = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8f7c4b'; x.fillRect(0, 0, w, h); noise(x, w, h, 40000, .12); noise(x, w, h, 12000, .08, '255,240,200');
      for (let k = 0; k < 5; k++) { const cx = Math.random() * w, cy = Math.random() * h, r = 40 + Math.random() * 100, g = x.createRadialGradient(cx, cy, 4, cx, cy, r); g.addColorStop(0, 'rgba(50,40,15,.35)'); g.addColorStop(1, 'rgba(50,40,15,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); } });
    const ceil = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d8d2b8'; x.fillRect(0, 0, w, h); noise(x, w, h, 4000, .06); x.strokeStyle = '#8f8a74'; x.lineWidth = 3; for (let i = 0; i <= w; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } });
    return { wall: std({ map: paper, roughness: .92, color: '#fff2c4' }), floor: std({ map: carpet, roughness: 1 }), ceil: std({ map: ceil, roughness: .95 }), panel: new T.MeshBasicMaterial({ color: '#fffbe6', toneMapped: false }), trim: std({ color: '#8b7a3c', roughness: .8 }) };
  }
  if (lv === 1) {
    const cw = tex.concreteWall(), cf = tex.concreteFloor();
    return { wall: std({ map: cw.map, normalMap: cw.normalMap, roughnessMap: cw.roughnessMap, color: '#b9b6ae' }), floor: std({ map: cf.map, normalMap: cf.normalMap, roughnessMap: cf.roughnessMap, color: '#9d9a92' }),
      ceil: std({ map: cw.map, color: '#55534e', roughness: 1 }), panel: new T.MeshBasicMaterial({ color: '#dfe9ff', toneMapped: false }), trim: std({ color: '#a3832a', roughness: .5, metalness: .4 }) };
  }
  const mar = tex.terrazzo(), sh = tex.rollDoor();
  return { wall: std({ map: sh.map, normalMap: sh.normalMap, roughnessMap: sh.roughnessMap, metalness: .5, color: '#6d6a78' }), floor: new T.MeshPhysicalMaterial({ map: mar.map, color: '#4a4555', roughness: .25, clearcoat: 1 }),
    ceil: std({ color: '#121018', roughness: 1 }), panel: new T.MeshBasicMaterial({ color: '#c9b8ff', toneMapped: false }), trim: std({ color: '#2a2433', roughness: .6 }) };
}
function exitSign(color = '#3dff7a', text = 'EXIT') { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#0a0f0b'; x.fillRect(0, 0, 256, 96); x.fillStyle = color; x.shadowColor = color; x.shadowBlur = 18; x.font = '700 64px "Inter Tight",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 52); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function watcherTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(8,6,4,.95)'); g.addColorStop(1, 'rgba(8,6,4,.6)'); x.fillStyle = g;
  x.beginPath(); x.ellipse(64, 58, 20, 30, 0, 0, 6.283); x.fill();                           // head
  x.beginPath(); x.moveTo(40, 90); x.quadraticCurveTo(64, 80, 88, 90); x.lineTo(96, 300); x.lineTo(80, 500); x.lineTo(70, 500); x.lineTo(64, 320); x.lineTo(58, 500); x.lineTo(48, 500); x.lineTo(32, 300); x.closePath(); x.fill();
  x.lineWidth = 7; x.strokeStyle = 'rgba(8,6,4,.9)'; x.beginPath(); x.moveTo(40, 100); x.quadraticCurveTo(14, 260, 22, 420); x.moveTo(88, 100); x.quadraticCurveTo(114, 260, 106, 420); x.stroke();   // long arms
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

// ---------- chunks ----------
function buildChunk(cx, cz) {
  const g = new T.Group(), S = B.SPAN, ox = cx * S, oz = cz * S, geos = [], trims = [];
  const floor = new T.Mesh(new T.PlaneGeometry(S, S), mats.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(ox + S / 2, 0, oz + S / 2); floor.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (level === 0 ? 8 : 6); }); g.add(floor);
  const ceil = new T.Mesh(new T.PlaneGeometry(S, S), mats.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.set(ox + S / 2, B.H, oz + S / 2); ceil.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 13.3; }); g.add(ceil);
  const walls = B.wallsOf(seed, level, cx, cz), pillars = B.pillarsOf(seed, level, cx, cz), segs = [];
  for (const [x0, z0, x1, z1] of walls) { const L = Math.hypot(x1 - x0, z1 - z0), bx = new T.BoxGeometry(x0 === x1 ? .2 : L + .2, B.H, x0 === x1 ? L + .2 : .2); fixUV(bx, L); bx.translate((x0 + x1) / 2, B.H / 2, (z0 + z1) / 2); geos.push(bx);
    const tr = new T.BoxGeometry(x0 === x1 ? .24 : L + .2, .12, x0 === x1 ? L + .2 : .24); tr.translate((x0 + x1) / 2, .06, (z0 + z1) / 2); trims.push(tr); segs.push([x0, z0, x1, z1, .1]); }
  for (const [x, z] of pillars) { const bx = new T.BoxGeometry(.9, B.H, .9); fixUV(bx, .9); bx.translate(x, B.H / 2, z); geos.push(bx); segs.push([x - .45, z, x + .45, z, .45]); }
  if (geos.length) { const m = new T.Mesh(mergeGeometries(geos), mats.wall); g.add(m); geos.forEach(q => q.dispose()); }
  if (trims.length) { const m = new T.Mesh(mergeGeometries(trims), mats.trim); g.add(m); trims.forEach(q => q.dispose()); }
  // ceiling light panels: most on, some dead, some flickering
  const spots = [], flick = [];
  for (let i = 0; i < B.CHUNK; i++) for (let j = 0; j < B.CHUNK; j++) { if ((i + j) % 2) continue; const gx = cx * B.CHUNK + i, gz = cz * B.CHUNK + j, r = B.rand(seed, gx, gz, 60 + level); if (r < (level === 2 ? .55 : .12)) continue; spots.push({ x: gx * B.CELL + B.CELL / 2, z: gz * B.CELL + B.CELL / 2, flicker: r > .93 }); }
  const pg = new T.PlaneGeometry(1.2, .6); pg.rotateX(Math.PI / 2); const im = new T.InstancedMesh(pg, mats.panel, Math.max(1, spots.length)); const m4 = new T.Matrix4();
  spots.forEach((s, k) => { m4.makeTranslation(s.x, B.H - .01, s.z); im.setMatrixAt(k, m4); if (s.flicker) flick.push(k); }); im.count = spots.length; im.computeBoundingSphere(); g.add(im);
  // things
  const items = [];
  for (const it of B.itemsOf(seed, level, cx, cz)) {
    if (it.kind === 'receipt' && st.receipts.includes(it.id)) continue;
    const o = makeItem(it); g.add(o); items.push({ ...it, o });
    if (it.kind !== 'receipt') segs.push([it.x - .9, it.z - .35, it.x + .9, it.z - .35, .15]);
  }
  scene.add(g);
  return { g, segs, spots, flick, im, items };
}
function fixUV(geo, L) { const uv = geo.attributes.uv, p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), nz = Math.abs(n.getZ(i)); const u = nx > .5 ? p.getZ(i) : nz > .5 ? p.getX(i) : p.getX(i); uv.setXY(i, (u + L / 2) / 2.2, (p.getY(i) + B.H / 2) / 2.2); } }
const itemGeo = {};
function makeItem(it) {
  const g = new T.Group(); g.position.set(it.x, 0, it.z);
  if (it.kind === 'receipt') { const p = new T.Mesh(itemGeo.paper ||= new T.PlaneGeometry(.22, .42), itemGeo.paperM ||= new T.MeshStandardMaterial({ color: '#f6f1e2', emissive: '#fff6d8', emissiveIntensity: .35, roughness: .9, side: T.DoubleSide })); p.rotation.set(-Math.PI / 2, 0, B.rand(seed, it.x | 0, it.z | 0) * 6); p.position.y = .02; g.add(p);
    const halo = new T.Mesh(itemGeo.halo ||= new T.RingGeometry(.35, .42, 32), itemGeo.haloM ||= new T.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: .5, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = .015; g.add(halo); g.userData.spin = halo; }
  else if (it.kind === 'exit') { const frame = new T.Mesh(itemGeo.frame ||= new T.BoxGeometry(1.4, 2.3, .25), mats.trim); frame.position.y = 1.15; g.add(frame);
    const door = new T.Mesh(itemGeo.door ||= new T.BoxGeometry(1.1, 2.1, .3), itemGeo.doorM ||= new T.MeshStandardMaterial({ color: '#2c2f2a', roughness: .5, metalness: .6 })); door.position.y = 1.05; g.add(door);
    const sign = new T.Mesh(itemGeo.sign ||= new T.PlaneGeometry(.8, .3), itemGeo.signM ||= new T.MeshBasicMaterial({ map: exitSign(), toneMapped: false })); sign.position.set(0, 2.5, .14); g.add(sign); const s2 = sign.clone(); s2.rotation.y = Math.PI; s2.position.z = -.14; g.add(s2);
    g.rotation.y = B.rand(seed, it.x | 0, it.z | 0, 5) < .5 ? 0 : Math.PI / 2; }
  else { const well = new T.Mesh(itemGeo.well ||= new T.BoxGeometry(1.6, .05, 2.4), itemGeo.wellM ||= new T.MeshBasicMaterial({ color: '#050505' })); well.position.y = .02; g.add(well);
    const rail = new T.Mesh(itemGeo.rail ||= new T.BoxGeometry(1.7, .9, .06), mats.trim); rail.position.set(0, .45, -1.2); g.add(rail);
    const sign = new T.Mesh(itemGeo.dsign ||= new T.PlaneGeometry(.8, .3), itemGeo.dsignM ||= new T.MeshBasicMaterial({ map: exitSign('#ffb43d', '↓ DOWN'), toneMapped: false })); sign.position.set(0, 1.4, -1.2); g.add(sign); }
  return g;
}
function updateChunks() {
  const ccx = Math.floor(me.x / B.SPAN), ccz = Math.floor(me.z / B.SPAN), want = new Set();
  for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) { const k = `${ccx + i},${ccz + j}`; want.add(k); if (!chunks.has(k)) chunks.set(k, buildChunk(ccx + i, ccz + j)); }
  for (const [k, c] of chunks) if (!want.has(k)) { scene.remove(c.g); c.g.traverse(o => { if (o.geometry && !Object.values(itemGeo).includes(o.geometry)) o.geometry.dispose(); }); chunks.delete(k); }
}
function clearChunks() { for (const [k, c] of chunks) { scene.remove(c.g); c.g.traverse(o => { if (o.geometry && !Object.values(itemGeo).includes(o.geometry)) o.geometry.dispose(); }); } chunks.clear(); }

// ---------- movement ----------
function collide(p) {
  for (let pass = 0; pass < 2; pass++) for (const c of chunks.values()) for (const [x0, z0, x1, z1, th] of c.segs) {
    if (Math.max(x0, x1) + 1 < p.x - R || Math.min(x0, x1) - 1 > p.x + R || Math.max(z0, z1) + 1 < p.z - R || Math.min(z0, z1) - 1 > p.z + R) continue;
    const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.z - z0) * dz) / L2));
    const qx = x0 + dx * t, qz = z0 + dz * t, ex = p.x - qx, ez = p.z - qz, d = Math.hypot(ex, ez), need = R + th;
    if (d < need) { const k = d > 1e-6 ? (need - d) / d : 0; p.x += ex * k; p.z += ez * k; p.hit = true; }
  }
}
let stepT = 0, flickT = 0, lightT = 0, panelLit = false, staminaT = 6;
function frame(dt) {
  me.t += dt; const k = c => keys.has(c);
  let f = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), s = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
  if (joy.on) { f = -joy.y; s = joy.x; }
  const run = (k('ShiftLeft') || k('ShiftRight') || Math.hypot(joy.x, joy.y) > .92) && staminaT > 0; staminaT = Math.max(0, Math.min(6, staminaT + (run && (f || s) ? -dt : dt * .6)));
  const sp = (run ? 5.4 : 2.9) * dt, sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), p = { x: me.x + (-sin * f + cos * s) * sp, z: me.z + (-cos * f - sin * s) * sp };
  collide(p); const moved = Math.hypot(p.x - me.x, p.z - me.z); me.x = p.x; me.z = p.z;
  if (moved > .001) { stepT -= moved; if (stepT < 0) { stepT = run ? 1.1 : .8; audio?.step(); } }
  updateChunks();
  // flicker and the light pool
  flickT -= dt; if (flickT < 0) { flickT = .05 + Math.random() * .25; for (const c of chunks.values()) for (const i of c.flick) { const on = Math.random() > .35; c.im.setColorAt(i, new T.Color(on ? 0xffffff : 0x222222)); c.im.instanceColor.needsUpdate = true; } if (Math.random() < .15) audio?.buzz(); }
  lightT -= dt; if (lightT < 0) { lightT = .2; const near = []; for (const c of chunks.values()) for (const sp2 of c.spots) near.push([sp2, (sp2.x - me.x) ** 2 + (sp2.z - me.z) ** 2]); near.sort((a, b) => a[1] - b[1]);
    lights.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n[0].x, B.H - .25, n[0].z); l.intensity = n[0].flicker ? 3 + Math.random() * 6 : 9; }); panelLit = near[0] && near[0][1] < 9 && !near[0][0].flicker; }
  // the Watcher
  const lookDir = { x: -Math.sin(me.yaw) * Math.cos(me.pitch), z: -Math.cos(me.yaw) * Math.cos(me.pitch) }; const wx = watcher.x - me.x, wz = watcher.z - me.z, wd = Math.hypot(wx, wz) || 1;
  const looking = watcher.on && (lookDir.x * wx + lookDir.z * wz) / (Math.hypot(lookDir.x, lookDir.z) * wd) > .9 && wd < 45;
  const r = B.watcherStep(watcher, me, dt, { looking, lit: panelLit, level, delay: W.watcherDelay(level === 2 ? 25 : 45, mwHud?.seen || 0) });
  watcherSprite.visible = watcher.on; watcherSprite.position.set(watcher.x, 1.35, watcher.z);
  audio?.dread(watcher.on ? Math.max(0, 1 - r.d / 30) : 0);
  if (r.caught || dead) return caught();
  for (const c of chunks.values()) for (const it of c.items) if (it.o.userData.spin) it.o.userData.spin.rotation.z += dt;
  hud(r.d);
}
function near() {
  let best = null, bd = 1e9;
  for (const c of chunks.values()) for (const it of c.items) { const d = Math.hypot(it.x - me.x, it.z - me.z), reach = it.kind === 'receipt' ? 1.6 : 2.4; if (d < reach && d < bd) { bd = d; best = it; } }
  return best;
}
function use() {
  const it = near(); if (!it) return;
  if (it.kind === 'receipt') { B.take(st, it.id); B.save(store, st); mwHud?.give('receipt'); mwHud?.bump('receipt', 'picked up a receipt'); it.o.parent?.remove(it.o); for (const c of chunks.values()) c.items = c.items.filter(x => x !== it); audio?.chime(); showReceipt(it.id); return; }
  if (it.kind === 'stairs') { audio?.door(); B.descend(st); B.save(store, st); return setLevel(st.level, true); }
  if (it.kind === 'exit') { audio?.door(); st.exits++; B.save(store, st); mwHud?.bump('exit', 'found an EXIT in the Backrooms'); const to = B.exitTo(places, it.id); card('exitCard'); $('exitWhere').textContent = D.NAMES[to]; $('exitGo').href = D.urlFor(to); }
}
let dead = false;
function caught() {
  if (dead) return; dead = true; mwHud?.bump('caught', 'the Watcher reached you'); st.caught++; st.best = Math.max(st.best, Math.round(me.t)); B.save(store, st); paused = true; document.exitPointerLock?.(); audio?.dread(0); audio?.slam();
  $('fade').style.transition = 'none'; $('fade').style.opacity = 1; setTimeout(() => { card('caughtCard'); $('caughtTime').textContent = `You lasted ${fmt(me.t)} on ${B.LEVELS[level].name}.`; }, 700);
}
function setLevel(lv, announce) {
  level = lv; st.level = lv; dead = false; clearChunks(); mats = levelMats(lv); Object.assign(me, { x: 2, z: 2, t: 0 }); Object.assign(watcher, { on: false, t: 0 });
  scene.fog.color.set(B.LEVELS[lv].fog); scene.background.set(B.LEVELS[lv].fog).multiplyScalar(.5); lights.forEach(l => l.color.set(lv === 1 ? '#dfe9ff' : lv === 2 ? '#c9b8ff' : '#fff1c0'));
  updateChunks(); if (announce) say(B.LEVELS[lv].name, 4);
}
function fmt(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; }

// ---------- HUD ----------
let toastT = 0;
function say(t, sec = 3) { $('say').textContent = t; toastT = sec; }
function hud(wd) {
  const n = B.receiptsHere(st, level), L = B.LEVELS[level];
  $('goal').textContent = n >= B.RECEIPTS_FOR_COMPASS ? 'Find an EXIT. The receipts point the way.' : `Find an EXIT. Receipts here: ${n} of ${B.RECEIPTS_FOR_COMPASS}`;
  $('coords').textContent = `${L.name.toUpperCase()} · ${fmt(me.t)}`;
  const it = near(); $('use').hidden = !it; if (it) $('use').textContent = it.kind === 'receipt' ? 'Pick up the receipt' : it.kind === 'exit' ? 'Open the EXIT' : 'Go down';
  const ex = n >= B.RECEIPTS_FOR_COMPASS ? B.nearestExit(seed, level, me.x, me.z) : null; $('compass').hidden = !ex;
  if (ex) { const a = Math.atan2(ex.x - me.x, ex.z - me.z), rel = a - (me.yaw + Math.PI); $('compass').style.transform = `rotate(${-rel}rad)`; }
  $('stam').style.setProperty('--s', staminaT / 6);
  document.body.classList.toggle('near', wd < 12);
  if (toastT > 0) { toastT -= 1 / 30; if (toastT <= 0) $('say').textContent = ''; }
}
function showReceipt(id) { const r = B.receiptText(seed, id); $('rStore').textContent = r.store; $('rTime').textContent = r.time; $('rItems').innerHTML = r.items.map(i => `<li><span>${i}</span><span>1</span></li>`).join(''); $('rTotal').textContent = r.total; card('receipt'); }
function card(id) { for (const c of document.querySelectorAll('.card')) c.hidden = c.id !== id; paused = true; document.exitPointerLock?.(); }
function closeCards() { for (const c of document.querySelectorAll('.card')) c.hidden = true; paused = false; lock(); }

// ---------- audio: the hum, the flicker, carpet steps, the dread ----------
function makeAudio() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(); out.gain.value = .5; out.connect(A.destination);
  const hum = A.createOscillator(), hum2 = A.createOscillator(), hg = A.createGain(), lp = A.createBiquadFilter(); hum.type = 'sawtooth'; hum.frequency.value = 120; hum2.type = 'sine'; hum2.frequency.value = 60; lp.type = 'lowpass'; lp.frequency.value = 900; hg.gain.value = .045;
  hum.connect(lp); hum2.connect(lp); lp.connect(hg); hg.connect(out); hum.start(); hum2.start();
  const dr = A.createOscillator(), dg = A.createGain(); dr.type = 'sine'; dr.frequency.value = 38; dg.gain.value = 0; dr.connect(dg); dg.connect(out); dr.start();
  const nb = A.createBuffer(1, A.sampleRate * .4, A.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (A.sampleRate * .05));
  const burst = (gain, freq, rate = 1) => { const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); s.buffer = nb; s.playbackRate.value = rate; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(out); s.start(); };
  const tone = (fr, t = .3, g0 = .1, type = 'sine') => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(g0, A.currentTime); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + t); o.connect(g); g.connect(out); o.start(); o.stop(A.currentTime + t); };
  return { A, step: () => burst(.18, level === 0 ? 400 : 1400, .8 + Math.random() * .3), buzz: () => burst(.05, 3000, 2), chime: () => { tone(880, .4, .08); setTimeout(() => tone(1320, .5, .06), 90); }, door: () => { burst(.4, 200, .5); tone(70, .8, .2, 'triangle'); }, slam: () => { burst(.8, 120, .4); tone(45, 1.4, .4, 'sawtooth'); },
    dread: v => { dg.gain.setTargetAtTime(v * .35, A.currentTime, .3); dr.frequency.setTargetAtTime(38 + v * 30, A.currentTime, .3); hg.gain.setTargetAtTime(.045 * (1 - v * .7), A.currentTime, .3); } };
}

// ---------- boot ----------
async function boot() {
  T = await import('three');
  R3 = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' }); R3.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2)); R3.setSize(innerWidth, innerHeight);
  R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.05; R3.outputColorSpace = T.SRGBColorSpace; $('view').append(R3.domElement);
  cam = new T.PerspectiveCamera(mobile ? 74 : 68, innerWidth / innerHeight, .05, 140); cam.rotation.order = 'YXZ';
  scene = new T.Scene(); scene.background = new T.Color('#5f572f'); scene.fog = new T.FogExp2('#bfae62', .05);
  scene.add(new T.HemisphereLight('#fff6d6', '#6b5a2a', .55));
  for (let i = 0; i < (mobile ? 4 : 7); i++) { const l = new T.PointLight('#fff1c0', 0, 11, 1.4); scene.add(l); lights.push(l); }
  tex = makeTex(T, R3, { mobile });
  watcherSprite = new T.Sprite(new T.SpriteMaterial({ map: watcherTex(), transparent: true, depthWrite: false })); watcherSprite.scale.set(1.05, 2.7, 1); watcherSprite.visible = false; scene.add(watcherSprite);
  setLevel(level, false);
  try { const P = await import('postprocessing'); comp = new P.EffectComposer(R3, { frameBufferType: T.HalfFloatType }); comp.addPass(new P.RenderPass(scene, cam));
    const grain = new P.NoiseEffect({ blendFunction: P.BlendFunction.SCREEN, premultiply: true }); grain.blendMode.opacity.value = .07;
    comp.addPass(new P.EffectPass(cam, new P.BloomEffect({ intensity: .9, luminanceThreshold: .7, mipmapBlur: true }), new P.VignetteEffect({ darkness: .62, offset: .28 }), grain));
  } catch { comp = null; }
  addEventListener('resize', () => { R3.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); comp?.setSize(innerWidth, innerHeight); });
  $('fromName').textContent = from ? `You pushed through a wall in ${D.NAMES[from]}.` : 'You pushed through a wall.';
  $('wake').href = $('wakeUp').href = from ? D.urlFor(from) : 'index.html'; $('levelName').textContent = B.LEVELS[level].name; $('levelNote').textContent = B.LEVELS[level].note;
  mwHud = mountHud({ here: 'the Backrooms', hidden: true, avoid: ['.top'], minTop: () => innerWidth < 560 ? 200 : 172, onOpen: () => { paused = true; }, onClose: () => { if (![...document.querySelectorAll('.card')].some(c => !c.hidden)) { paused = false; lock(); } } });
  $('loading').hidden = true; card('title');
  if (debug) window.__br = { me, watcher, st: () => st, B, step: (n, dt) => { for (let i = 0; i < n; i++) frame(dt || 1 / 30); }, render, place: (x, z) => { me.x = x; me.z = z; updateChunks(); }, near, use, keys, setLevel, chunks: () => chunks.size, look: (y, p = 0) => { me.yaw = y; me.pitch = p; } };
  let last = performance.now();
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (started && !paused) frame(dt); render(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
function render() { const bob = Math.sin(me.t * 7) * .025; cam.position.set(me.x, EYE + bob, me.z); cam.rotation.set(me.pitch, me.yaw, 0); if (comp) comp.render(); else R3.render(scene, cam); }

// ---------- input ----------
addEventListener('keydown', e => { keys.add(e.code); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); if (!started || paused) return; if (e.code === 'KeyE' || e.code === 'Enter') use(); if (e.code === 'Escape') card('menu'); });
addEventListener('keyup', e => keys.delete(e.code));
function lookBy(dx, dy) { me.yaw -= dx * .0032; me.pitch = Math.max(-1.3, Math.min(1.2, me.pitch - dy * .0032)); }
addEventListener('mousemove', e => { if (document.pointerLockElement) lookBy(e.movementX, e.movementY); });
{ const pad = $('pad'), knob = $('knob'), v = $('touchlook');
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); joy.on = true; joy.id = e.pointerId; const r = pad.getBoundingClientRect(); joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2; mv(e); });
  const mv = e => { if (!joy.on || e.pointerId !== joy.id) return; let dx = (e.clientX - joy.cx) / 50, dy = (e.clientY - joy.cy) / 50; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; };
  pad.addEventListener('pointermove', mv); const end = e => { if (e.pointerId !== joy.id) return; joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  v.addEventListener('pointerdown', e => { v.setPointerCapture(e.pointerId); lookTouch = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  v.addEventListener('pointermove', e => { if (!lookTouch || e.pointerId !== lookTouch.id) return; lookBy((e.clientX - lookTouch.x) * 1.5, (e.clientY - lookTouch.y) * 1.5); lookTouch.x = e.clientX; lookTouch.y = e.clientY; });
  const lend = e => { if (lookTouch?.id === e.pointerId) lookTouch = null; }; v.addEventListener('pointerup', lend); v.addEventListener('pointercancel', lend); }
// A lock asked for without a click (a card closed by a key, or by KT's autopilot) is refused; that's fine, so say nothing.
const lock = () => { if (!mobile) { try { R3?.domElement.requestPointerLock?.()?.catch?.(() => {}); } catch {} } };
$('start').onclick = () => { closeCards(); started = true; $('hud').hidden = false; mwHud?.show(); try { audio ||= makeAudio(); audio.A.resume(); } catch {} $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0; };
$('use').onclick = () => use(); $('menuBtn').onclick = () => card('menu');
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => closeCards();
$('again').onclick = () => { st.level = 0; B.save(store, st); setLevel(0, true); $('fade').style.transition = 'opacity 1.2s'; $('fade').style.opacity = 0; closeCards(); };
document.addEventListener('click', e => { if (started && !paused && e.target === R3?.domElement && !document.pointerLockElement) lock(); });
boot().catch(err => { console.error(err); $('loading').textContent = 'The Backrooms could not load. ' + (err?.message || ''); });
