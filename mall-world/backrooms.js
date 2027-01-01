// The Backrooms: an endless back-of-house under every real place in Mall World. You arrive by noclipping through a
// wall. Rooms are built 32 m at a time around you from a seed (backrooms-rules.js) and dropped behind you.
import * as B from './backrooms-rules.js?v=5';
import * as W from './mw-state.js?v=web14-mk1';
import { mountHud } from './mw-hud.js?v=web14-mk1';
import { mountKT } from './kt-body.js?v=walk1';
import * as D from './district-data.js?v=2';
import { makeTex } from './hillsdale-tex.js?v=3';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { makeLook } from './look.js?v=look10';
import { lampCones } from './maps-look.js?v=look8';

const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search), debug = qs.has('debug');
const from = D.allIds().includes(qs.get('from')) ? qs.get('from') : null;
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
const store = (() => { try { return localStorage; } catch { return null; } })();
const EYE = 1.6, R = .3, REACH = mobile ? 1 : 2;
let T, R3, scene, cam, comp, tex, hemi, mirror, bloom, st = B.load(store), level = st.level, seed = st.seed;
const me = { x: 2, z: 2, yaw: Math.PI * .75, pitch: 0, t: 0 };
const watcher = { on: false, t: 0, x: 0, z: 0 };
const A3 = B.ARCHIVE; let water, records = [], recordMats = {}, archiveEnv;
const chunks = new Map(), keys = new Set(); let joy = { x: 0, y: 0, on: false }, lookTouch = null, started = false, paused = false, mats, watcherSprite, lights = [], audio;
let mwHud; const places = D.allIds().filter(id => id !== 'backrooms');

// ---------- textures ----------
function canvasTex(w, h, draw, color = true, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; }
const noise = (x, w, h, n, a, col = '0,0,0') => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${col},${Math.random() * a})`; const s = 1 + Math.random() * 3; x.fillRect(Math.random() * w, Math.random() * h, s, s); } };
function levelMats(lv) {
  const std = o => new T.MeshStandardMaterial(o), relief = n => { const p = tex.named(n); return { normalMap: p.normalMap, roughnessMap: p.roughnessMap }; };   // the scanned nap and plaster under the drawn colours
  if (lv === 0) {
    const paper = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#c9b45a'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 32) { x.fillStyle = 'rgba(120,95,20,.13)'; x.fillRect(i, 0, 3, h); x.fillStyle = 'rgba(255,240,170,.08)'; x.fillRect(i + 16, 0, 2, h); }
      x.strokeStyle = 'rgba(110,90,20,.12)'; x.lineWidth = 2; for (let j = 0; j < h; j += 24) for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i + 6, j + 14); x.lineTo(i + 16, j + 6); x.lineTo(i + 26, j + 14); x.stroke(); }
      for (let k = 0; k < 7; k++) { const g = x.createRadialGradient(Math.random() * w, h - Math.random() * 120, 4, 0, 0, 0); const cx = Math.random() * w, cy = h - Math.random() * 90, r = 30 + Math.random() * 90; const gg = x.createRadialGradient(cx, cy, 2, cx, cy, r); gg.addColorStop(0, 'rgba(90,70,20,.28)'); gg.addColorStop(1, 'rgba(90,70,20,0)'); x.fillStyle = gg; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
      noise(x, w, h, 6000, .05); });
    const carpet = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8f7c4b'; x.fillRect(0, 0, w, h); noise(x, w, h, 40000, .12); noise(x, w, h, 12000, .08, '255,240,200');
      for (let k = 0; k < 5; k++) { const cx = Math.random() * w, cy = Math.random() * h, r = 40 + Math.random() * 100, g = x.createRadialGradient(cx, cy, 4, cx, cy, r); g.addColorStop(0, 'rgba(50,40,15,.35)'); g.addColorStop(1, 'rgba(50,40,15,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); } });
    const ceil = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d8d2b8'; x.fillRect(0, 0, w, h); noise(x, w, h, 4000, .06); x.strokeStyle = '#8f8a74'; x.lineWidth = 3; for (let i = 0; i <= w; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } });
    return { wall: std({ map: paper, roughness: 1, color: '#fff2c4', ...relief('white_plaster_02') }), floor: std({ map: carpet, roughness: 1, ...relief('velour_velvet') }), ceil: std({ map: ceil, roughness: .95, ...relief('white_plaster_02') }), panel: new T.MeshBasicMaterial({ color: '#fffbe6', toneMapped: false }), trim: std({ color: '#8b7a3c', roughness: .8 }) };
  }
  if (lv === 1) {
    const cw = tex.concreteWall(), cf = tex.concreteFloor();
    return { wall: std({ map: cw.map, normalMap: cw.normalMap, roughnessMap: cw.roughnessMap, color: '#b9b6ae' }), floor: std({ map: cf.map, normalMap: cf.normalMap, roughnessMap: cf.roughnessMap, color: '#9d9a92' }),
      ceil: std({ map: cw.map, color: '#55534e', roughness: 1 }), panel: new T.MeshBasicMaterial({ color: '#dfe9ff', toneMapped: false }), trim: std({ color: '#a3832a', roughness: .5, metalness: .4 }) };
  }
  if (lv === A3) {
    // glazed mint subway tile, brick bond, with a gloss map so the lamps streak across it
    const tile = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#9fb3a6'; x.fillRect(0, 0, w, h); const tw = 64, th = 32;
      for (let r = 0; r < h / th; r++) for (let c = -1; c < w / tw + 1; c++) { const ox = c * tw + (r % 2 ? tw / 2 : 0), y = r * th, v = 205 + Math.random() * 18;
        const g = x.createLinearGradient(0, y, 0, y + th); g.addColorStop(0, `rgb(${v - 12},${v + 22},${v + 4})`); g.addColorStop(.5, `rgb(${v - 22},${v + 10},${v - 6})`); g.addColorStop(1, `rgb(${v - 34},${v - 2},${v - 16})`);
        x.fillStyle = g; x.fillRect(ox + 2, y + 2, tw - 4, th - 4); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(ox + 4, y + 4, tw - 10, 2); }
      noise(x, w, h, 3000, .05); });
    const tileGloss = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1e1e1e'; for (let r = 0; r < h / 32; r++) for (let c = -1; c < w / 64 + 1; c++) x.fillRect(c * 64 + (r % 2 ? 32 : 0) + 3, r * 32 + 3, 58, 26); }, false);
    const checker = canvasTex(512, 512, (x, w, h) => { const q = w / 8; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = (i + j) % 2 ? 86 + Math.random() * 10 : 152 + Math.random() * 10; x.fillStyle = (i + j) % 2 ? `rgb(${v - 4},${v + 2},${v - 2})` : `rgb(${v},${v - 8},${v - 18})`; x.fillRect(i * q, j * q, q, q); }
      x.strokeStyle = 'rgba(40,36,30,.35)'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * q, 0); x.lineTo(i * q, h); x.moveTo(0, i * q); x.lineTo(w, i * q); x.stroke(); } noise(x, w, h, 9000, .06); });
    const plaster = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d9a596'; x.fillRect(0, 0, w, h); noise(x, w, h, 5000, .05); noise(x, w, h, 2000, .05, '255,230,210'); });
    return { wall: std({ map: tile, roughnessMap: tileGloss, roughness: .9, color: '#d6eadf', envMapIntensity: .3 }), floor: new T.MeshStandardMaterial({ map: checker, roughness: .42, envMapIntensity: .25 }),
      ceil: std({ map: plaster, roughness: 1, side: T.BackSide, color: '#ffd9c9', ...relief('white_plaster_02') }), panel: new T.MeshBasicMaterial({ color: '#fff4dc', toneMapped: false }), trim: std({ color: '#4f6b5d', roughness: .35 }),
      gold: new T.MeshStandardMaterial({ color: '#d7a640', metalness: 1, roughness: .28 }), rib: std({ color: '#e6b4a4', roughness: .9 }), wet: new T.MeshBasicMaterial({ color: '#2f4842', transparent: true, opacity: .55, depthWrite: false }) };
  }
  const mar = tex.terrazzo(), sh = tex.rollDoor();
  return { wall: std({ map: sh.map, normalMap: sh.normalMap, roughnessMap: sh.roughnessMap, metalness: .5, color: '#6d6a78' }), floor: new T.MeshPhysicalMaterial({ map: mar.map, color: '#4a4555', roughness: .25, clearcoat: 1 }),
    ceil: std({ color: '#121018', roughness: 1 }), panel: new T.MeshBasicMaterial({ color: '#c9b8ff', toneMapped: false }), trim: std({ color: '#2a2433', roughness: .6 }) };
}
function exitSign(color = '#3dff7a', text = 'EXIT') { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#0a0f0b'; x.fillRect(0, 0, 256, 96); x.fillStyle = color; x.shadowColor = color; x.shadowBlur = 18; x.font = '700 64px "Inter Tight",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 52); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function watcherTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(8,6,4,.95)'); g.addColorStop(1, 'rgba(8,6,4,.6)'); x.fillStyle = g;
  x.beginPath(); x.ellipse(64, 58, 20, 30, 0, 0, 6.283); x.fill();                           // head
  x.beginPath(); x.moveTo(40, 90); x.quadraticCurveTo(64, 80, 88, 90); x.lineTo(96, 300); x.lineTo(80, 500); x.lineTo(70, 500); x.lineTo(64, 320); x.lineTo(58, 500); x.lineTo(48, 500); x.lineTo(32, 300); x.closePath(); x.fill();
  x.fillStyle = 'rgba(236,230,214,.92)'; x.shadowColor = '#fff'; x.shadowBlur = 6; for (const ex of [56, 72]) { x.beginPath(); x.ellipse(ex, 54, 2.6, 1.4, 0, 0, 6.283); x.fill(); } x.shadowBlur = 0;   // two pale eyes, very small
  x.lineWidth = 7; x.strokeStyle = 'rgba(8,6,4,.9)'; x.beginPath(); x.moveTo(40, 100); x.quadraticCurveTo(14, 260, 22, 420); x.moveTo(88, 100); x.quadraticCurveTo(114, 260, 106, 420); x.stroke();   // long arms
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

// ---------- chunks ----------
function buildChunk(cx, cz) {
  const g = new T.Group(), S = B.SPAN, ox = cx * S, oz = cz * S, geos = [], trims = [];
  const floor = new T.Mesh(new T.PlaneGeometry(S, S), mats.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(ox + S / 2, 0, oz + S / 2); floor.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (level === 0 ? 8 : 6); }); g.add(floor);
  if (level !== A3) { const ceil = new T.Mesh(new T.PlaneGeometry(S, S), mats.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.set(ox + S / 2, B.H, oz + S / 2); ceil.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 13.3; }); g.add(ceil); }
  const walls = B.wallsOf(seed, level, cx, cz), pillars = B.pillarsOf(seed, level, cx, cz), segs = [];
  for (const [x0, z0, x1, z1] of walls) { const L = Math.hypot(x1 - x0, z1 - z0), bx = new T.BoxGeometry(x0 === x1 ? .2 : L + .2, B.H, x0 === x1 ? L + .2 : .2); fixUV(bx, L); bx.translate((x0 + x1) / 2, B.H / 2, (z0 + z1) / 2); geos.push(bx);
    const tr = new T.BoxGeometry(x0 === x1 ? .24 : L + .2, .12, x0 === x1 ? L + .2 : .24); tr.translate((x0 + x1) / 2, .06, (z0 + z1) / 2); trims.push(tr); segs.push([x0, z0, x1, z1, .1]); }
  for (const [x, z] of pillars) { const bx = new T.BoxGeometry(.9, B.H, .9); fixUV(bx, .9); bx.translate(x, B.H / 2, z); geos.push(bx); segs.push([x - .45, z, x + .45, z, .45]); }
  if (geos.length) { const m = new T.Mesh(mergeGeometries(geos), mats.wall); g.add(m); geos.forEach(q => q.dispose()); }
  if (trims.length) { const m = new T.Mesh(mergeGeometries(trims), mats.trim); g.add(m); trims.forEach(q => q.dispose()); }
  if (level === A3) return buildArchive(g, cx, cz, segs);
  // ceiling light panels: most on, some dead, some flickering
  const spots = [], flick = [];
  for (let i = 0; i < B.CHUNK; i++) for (let j = 0; j < B.CHUNK; j++) { if ((i + j) % 2) continue; const gx = cx * B.CHUNK + i, gz = cz * B.CHUNK + j, r = B.rand(seed, gx, gz, 60 + level); if (r < (level === 2 ? .55 : .12)) continue; spots.push({ x: gx * B.CELL + B.CELL / 2, z: gz * B.CELL + B.CELL / 2, flicker: r > .93 }); }
  const pg = new T.PlaneGeometry(1.2, .6); pg.rotateX(Math.PI / 2); const im = new T.InstancedMesh(pg, mats.panel, Math.max(1, spots.length)); const m4 = new T.Matrix4();
  whiteColors(im); spots.forEach((s, k) => { m4.makeTranslation(s.x, B.H - .01, s.z); im.setMatrixAt(k, m4); if (s.flicker) flick.push(k); }); im.count = spots.length; im.computeBoundingSphere(); g.add(im);
  // things
  const items = [];
  for (const it of B.itemsOf(seed, level, cx, cz)) {
    if (it.kind === 'receipt' && st.receipts.includes(it.id)) continue;
    const o = makeItem(it); g.add(o); items.push({ ...it, o });
    if (it.kind !== 'receipt') segs.push(it.kind === 'note' ? [it.x - .3, it.z, it.x + .3, it.z, .2] : [it.x - .9, it.z - .35, it.x + .9, it.z - .35, .15]);
  }
  const props = B.propsOf(seed, level, cx, cz).map(p => { const o = makeProp(p); g.add(o); const r = PROP_R[p.kind]; if (r) segs.push([p.x - r, p.z, p.x + r, p.z, r]); return { ...p, o }; });
  scene.add(g);
  return { g, segs, spots, flick, im, items, props };
}
// Level 3: a barrel vault over every hall, a rib at each cross hall, gold frames with aura records, globe lamps.
const R2 = B.CELL / 2;
function buildArchive(g, cx, cz, segs) {
  const S = B.SPAN, ox = cx * S, oz = cz * S, vaults = [], ribs = [], golds = [], byRec = {}, near3 = [];
  for (let i = 0; i < B.CHUNK; i++) { const v = new T.CylinderGeometry(R2, R2, S, 18, 1, true, -Math.PI / 2, Math.PI); v.rotateX(-Math.PI / 2); v.translate(ox + i * B.CELL + R2, B.H, oz + S / 2); vaults.push(v);
  }
  g.add(new T.Mesh(mergeGeometries(vaults), mats.ceil)); vaults.forEach(q => q.dispose());
  const { frames, lamps } = B.archiveOf(seed, cx, cz), wl = [], hasWall = new Set();
  for (const [a, b2] of [[cx, cz - 1], [cx + 1, cz], [cx + 1, cz - 1]]) for (const [x0, z0, x1, z1] of B.wallsOf(seed, level, a, b2)) if (x0 === x1) hasWall.add(`${Math.round(x0 / B.CELL)},${Math.round(z0 / B.CELL)}`);
  for (const [x0, z0, x1, z1] of B.wallsOf(seed, level, cx, cz)) { if (x0 !== x1) continue; hasWall.add(`${Math.round(x0 / B.CELL)},${Math.round(z0 / B.CELL)}`);
    const b = new T.BoxGeometry(.26, .05, z1 - z0); b.translate(x0, 0, (z0 + z1) / 2); wl.push(b); }
  // a plaster rib where a run of wall ends at a cross hall, only when both walls under it are there
  for (let i = 0; i < B.CHUNK; i++) for (let j = 0; j < B.CHUNK; j++) { const gx = cx * B.CHUNK + i, gz = cz * B.CHUNK + j;
    if (gz % B.ARCHIVE_CROSS !== 0 || !hasWall.has(`${gx},${gz - 1}`) || !hasWall.has(`${gx + 1},${gz - 1}`)) continue;
    const r = new T.TorusGeometry(R2 - .04, .09, 6, 18, Math.PI); r.translate(ox + i * B.CELL + R2, B.H, oz + j * B.CELL); ribs.push(r); }
  if (ribs.length) { g.add(new T.Mesh(mergeGeometries(ribs), mats.rib)); ribs.forEach(q => q.dispose()); }
  if (wl.length) { const line = new T.Mesh(mergeGeometries(wl), mats.wet); line.userData.waterline = true; g.add(line); wl.forEach(q => q.dispose()); }
  for (const f of frames) {
    const rec = records[f.n % records.length]; if (!rec) continue; const yaw = f.face > 0 ? Math.PI / 2 : -Math.PI / 2;
    const border = new T.BoxGeometry(1.18, 1.62, .07); border.rotateY(yaw); border.translate(f.x, 1.55, f.z); golds.push(border);
    const art = new T.PlaneGeometry(1, 1.44); art.rotateY(yaw); art.translate(f.x + f.face * .04, 1.55, f.z); (byRec[rec.key] ||= { art: [], tag: [] }).art.push(art);
    const tag = new T.PlaneGeometry(.5, .17); tag.rotateY(yaw); tag.translate(f.x + f.face * .02, 1.12, f.z + (f.face > 0 ? .9 : -.9)); byRec[rec.key].tag.push(tag); near3.push({ x: f.x + f.face * .9, z: f.z, key: rec.key });
  }
  if (golds.length) { g.add(new T.Mesh(mergeGeometries(golds), mats.gold)); golds.forEach(q => q.dispose()); }
  for (const [k, v] of Object.entries(byRec)) { const m = recordMats[k]; if (!m) continue; g.add(new T.Mesh(mergeGeometries(v.art), m.art), new T.Mesh(mergeGeometries(v.tag), m.tag)); [...v.art, ...v.tag].forEach(q => q.dispose()); }
  // globe lamps on short brass arms
  const sg = new T.SphereGeometry(.15, 14, 10), im = new T.InstancedMesh(sg, mats.panel, Math.max(1, lamps.length)), m4 = new T.Matrix4(), spots = [], flick = [];
  whiteColors(im);
  lamps.forEach((l, k) => { m4.makeTranslation(l.x, l.y, l.z); im.setMatrixAt(k, m4); spots.push({ x: l.x, z: l.z, y: l.y - .05, flicker: l.flicker }); if (l.flicker) flick.push(k); });
  im.count = lamps.length; im.computeBoundingSphere(); g.add(im);
  const arms = lamps.map(l => { const a = new T.BoxGeometry(.3, .04, .04); a.translate(l.x - l.face * .15, l.y - .06, l.z); return a; });
  if (arms.length) { g.add(new T.Mesh(mergeGeometries(arms), mats.gold)); arms.forEach(q => q.dispose()); }
  const items = [];
  for (const it of B.itemsOf(seed, level, cx, cz)) { if (it.kind === 'receipt' && st.receipts.includes(it.id)) continue; const o = makeItem(it); g.add(o); items.push({ ...it, o }); if (it.kind !== 'receipt') segs.push([it.x - .9, it.z - .35, it.x + .9, it.z - .35, .15]); }
  scene.add(g);
  return { g, segs, spots, flick, im, items, frames: near3 };
}
// An aura record: soft banded ovals of colour in a dark field, brighter the more of the thing you've done. Mall World's
// own drawing (aura-photo bands), not a copy of anyone's work.
function auraTex(rec) {
  return canvasTex(256, 368, (x, w, h) => {
    x.fillStyle = '#0d0b14'; x.fillRect(0, 0, w, h); if (!rec.lit) { x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(16, 16, w - 32, h - 32); noise(x, w, h, 2500, .08, '255,255,255'); return; }
    const cxp = w / 2, cyp = h * .52, g = Math.max(.25, Math.min(1, rec.glow));
    for (let k = 5; k >= 0; k--) { const r = (40 + k * 22) * (.7 + g * .4), hue = (rec.hue + (k % 2 ? 8 : -6) + 360) % 360, gg = x.createRadialGradient(cxp, cyp, r * .2, cxp, cyp, r);
      gg.addColorStop(0, `hsla(${hue},95%,${62 + k * 2}%,${.55 * g})`); gg.addColorStop(1, `hsla(${hue},95%,55%,0)`); x.save(); x.translate(cxp, cyp); x.scale(1, 1.45); x.translate(-cxp, -cyp); x.fillStyle = gg; x.beginPath(); x.arc(cxp, cyp, r, 0, 6.283); x.fill(); x.restore(); }
    const core = x.createRadialGradient(cxp, cyp - 18, 2, cxp, cyp - 18, 26); core.addColorStop(0, `rgba(255,255,255,${.85 * g})`); core.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = core; x.fillRect(0, 0, w, h);
    noise(x, w, h, 4000, .07, '255,255,255');
  });
}
function tagTex(rec, i) {
  const fit = (x, t, px, weight, maxW) => { let p = px; do { x.font = `${weight} ${p}px "Inter Tight",system-ui,sans-serif`; } while (x.measureText(t).width > maxW && --p > 12); };
  return canvasTex(600, 204, (x, w, h) => { x.fillStyle = '#f3ecdc'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b89a52'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
    const t1 = `№ ${String(i + 1).padStart(3, '0')} · ${rec.title}`, t2 = rec.lit ? rec.detail : 'Not archived yet';
    x.fillStyle = '#26211a'; fit(x, t1, 46, 700, w - 40); x.fillText(t1, 20, 80); x.fillStyle = '#5b5346'; fit(x, t2, 38, 500, w - 40); x.fillText(t2, 20, 150); });
}
function loadRecords() {
  records = B.recordsOf(W.progress(W.reader(store), mwHud?.state || W.load(store)));
  for (const m of Object.values(recordMats)) { m.art.map?.dispose(); m.tag.map?.dispose(); m.art.dispose(); m.tag.dispose(); }
  recordMats = {}; records.forEach((r, i) => { recordMats[r.key] = { art: new T.MeshBasicMaterial({ map: auraTex(r), toneMapped: false, color: r.lit ? '#ffffff' : '#8a8a8a' }), tag: new T.MeshStandardMaterial({ map: tagTex(r, i), roughness: .8 }) }; });
}
// Start every light white: three.js fills a new instanceColor with zeros, so the first flicker would turn the rest black.
function whiteColors(im) { im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3).fill(1), 3); }
function fixUV(geo, L) { const uv = geo.attributes.uv, p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), nz = Math.abs(n.getZ(i)); const u = nx > .5 ? p.getZ(i) : nz > .5 ? p.getX(i) : p.getX(i); uv.setXY(i, (u + L / 2) / 2.2, (p.getY(i) + B.H / 2) / 2.2); } }
const itemGeo = {};
// Things left behind (backrooms-rules.js propsOf), made of a few boxes each. PROP_R: how much floor each one blocks.
const PROP_R = { chair: .35, sign: .3, cart: .45, bags: .25, vending: .55, phone: 0 };
const box = (k, w, h, d) => itemGeo[k] ||= new T.BoxGeometry(w, h, d);
const pm = (k, o) => itemGeo[k + 'M'] ||= new T.MeshStandardMaterial({ roughness: .7, ...o });
function makeProp(p) {
  const g = new T.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  if (p.kind === 'chair') { const dark = pm('chair', { color: '#2b2730' }); add(box('seat', .5, .08, .5), dark, 0, .46, 0); add(box('back', .48, .5, .06), dark, 0, .78, -.24); add(box('pole', .05, .42, .05), mats.trim, 0, .23, 0); add(box('foot', .56, .04, .08), mats.trim, 0, .03, 0); add(box('foot', .56, .04, .08), mats.trim, 0, .03, 0).rotation.y = Math.PI / 2; g.userData.turn = .25 + B.rand(seed, p.x | 0, p.z | 0, 9) * .4; }
  else if (p.kind === 'sign') { const y = pm('wet', { color: '#f2c230', roughness: .4 }); add(box('panel', .42, .66, .03), y, 0, .31, .13, -.4); add(box('panel', .42, .66, .03), y, 0, .31, -.13, .4); add(box('stripe', .43, .07, .035), mats.trim, 0, .45, .16, -.4); add(box('stripe', .43, .07, .035), mats.trim, 0, .45, -.16, .4); }
  else if (p.kind === 'cart') { const wire = pm('wire', { color: '#9aa0a8', metalness: .8, roughness: .35, wireframe: true }); add(box('basket', .55, .42, .85), wire, 0, .72, 0); add(box('cbar', .6, .04, .04), mats.trim, 0, 1, -.48); for (const [x, z] of [[-.22, -.35], [.22, -.35], [-.22, .35], [.22, .35]]) add(box('wheel', .05, .1, .1), mats.trim, x, .05, z); g.rotation.z = .02; }
  else if (p.kind === 'bags') { [['#f1b6d2', -.16, 0, .1], ['#b8d8f0', .14, .08, -.2], ['#f3ecdc', .02, -.18, .5]].forEach(([c, x, z, r], k) => { const b = add(box('bag', .32, .4, .14), pm('bag' + k, { color: c, roughness: .9 }), x, .2, z); b.rotation.y = r; }); }
  else if (p.kind === 'vending') { add(box('vend', .9, 1.9, .75), pm('vend', { color: '#3a3f4a', metalness: .3 }), 0, .95, 0); const glow = add(box('vendGlow', .62, 1.2, .02), itemGeo.vendGlowM ||= new T.MeshBasicMaterial({ color: '#5f9fd6', toneMapped: false }), -.08, 1.15, .38); for (let r = 0; r < 4; r++) add(box('shelf', .58, .03, .04), mats.trim, -.08, .72 + r * .28, .4); g.userData.glow = glow; }
  else { add(box('phone', .2, .05, .1), pm('phoneB', { color: '#1b1b1f' }), 0, .03, 0); g.userData.led = add(box('led', .03, .02, .03), itemGeo.ledM ||= new T.MeshBasicMaterial({ color: '#ff3b3b', toneMapped: false }), .06, .06, .03); }
  return g;
}
function add2(g, geo, mat, x, y, z, rx = 0) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; }
function makeItem(it) {
  const g = new T.Group(); g.position.set(it.x, 0, it.z);
  if (it.kind === 'note') { add2(g, box('stand', .5, .9, .04), pm('stand', { color: '#e8d27a', roughness: .5 }), 0, .45, 0, -.18); add2(g, box('npaper', .3, .38, .01), itemGeo.paperM2 ||= new T.MeshStandardMaterial({ color: '#f6f1e2', emissive: '#fff6d8', emissiveIntensity: .25 }), 0, .56, .07, -.18); g.rotation.y = B.rand(seed, it.x | 0, it.z | 0, 7) * 6.283; return g; }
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
let stepT = 0, flickT = 0, lightT = 0, panelLit = false, staminaT = 6, blinkT = 4, darkT2 = 0, hemiBase = .55;
function frame(dt) {
  kt?.tick(dt); me.t += dt; const k = c => keys.has(c);
  let f = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), s = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
  if (joy.on) { f = -joy.y; s = joy.x; }
  const run = (k('ShiftLeft') || k('ShiftRight') || Math.hypot(joy.x, joy.y) > .92) && staminaT > 0; staminaT = Math.max(0, Math.min(6, staminaT + (run && (f || s) ? -dt : dt * .6)));
  const depth = level === A3 ? B.waterDepth(mwHud?.seen || 0) : 0, wade = 1 - Math.min(.45, depth * 1.1);
  if (level === A3) { water.position.set(me.x, depth, me.z); water.material.normalMap.offset.set(me.t * .01, me.t * .013); water.material.opacity = .2 + depth * 1.1;
    if (mirror) { mirror.position.set(me.x, depth, me.z); const u = mirror.material.uniforms; u.time.value = me.t; u.alpha.value = .3 + depth * 1.1; u.color.value.setRGB(.86 - depth * .7, .9 - depth * .45, .88 - depth * .5); }
    for (const c of chunks.values()) c.g.children.forEach(o => { if (o.userData.waterline) o.position.y = depth; }); }
  const v = (run ? 5.4 : 2.9) * wade, sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), go = kt.glide((-sin * f + cos * s) * v, (-cos * f - sin * s) * v, dt, 2.9), sp = go.speed * dt, p = { x: me.x + go.x * dt, z: me.z + go.z * dt };
  collide(p); const moved = Math.hypot(p.x - me.x, p.z - me.z); me.x = p.x; me.z = p.z;
  if (moved > .001) { stepT -= moved; if (kt.footfall() ?? stepT < 0) { stepT = run ? 1.1 : .8; audio?.step(level === A3); } }
  updateChunks();
  // flicker and the light pool
  flickT -= dt; if (flickT < 0) { flickT = .05 + Math.random() * .25; for (const c of chunks.values()) for (const i of c.flick) { const on = Math.random() > .35; c.im.setColorAt(i, new T.Color(on ? 0xffffff : 0x222222)); c.im.instanceColor.needsUpdate = true; } if (Math.random() < .15) audio?.buzz(); }
  lightT -= dt; if (lightT < 0) { lightT = .2; const near = []; for (const c of chunks.values()) for (const sp2 of c.spots) near.push([sp2, (sp2.x - me.x) ** 2 + (sp2.z - me.z) ** 2]); near.sort((a, b) => a[1] - b[1]);
    lights.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n[0].x, n[0].y ?? B.H - .25, n[0].z); l.intensity = (n[0].flicker ? 3 + Math.random() * 6 : 9) * (level === A3 ? .6 : 1) * (watcher.on && Math.hypot(n[0].x - watcher.x, n[0].z - watcher.z) < 7 ? (Math.random() < .5 ? .08 : .5) : 1); if (darkT2) l.intensity = 0; }); panelLit = near[0] && near[0][1] < 9 && !near[0][0].flicker; }
  // the Watcher
  const lookDir = { x: -Math.sin(me.yaw) * Math.cos(me.pitch), z: -Math.cos(me.yaw) * Math.cos(me.pitch) }; const wx = watcher.x - me.x, wz = watcher.z - me.z, wd = Math.hypot(wx, wz) || 1;
  const looking = watcher.on && (lookDir.x * wx + lookDir.z * wz) / (Math.hypot(lookDir.x, lookDir.z) * wd) > .9 && wd < 45;
  // The lights blink while it's near. In the dark you can't watch it, and it uses that.
  if (watcher.on && wd < 28 && !darkT2) { blinkT -= dt; if (blinkT < 0) { darkT2 = .42; blinkT = 3.5 + Math.random() * 3; audio?.thud(); } }
  if (darkT2) { darkT2 = Math.max(0, darkT2 - dt); lights.forEach(l => { l.intensity = 0; }); hemi.intensity = .04; if (!darkT2) { hemi.intensity = hemiBase; lightT = 0; } }
  const r = B.watcherStep(watcher, me, dt, { looking: looking && !darkT2, lit: panelLit, level, delay: W.watcherDelay(level === 2 ? 25 : 45, mwHud?.seen || 0), dark: darkT2 > 0 });
  watcherSprite.visible = watcher.on && !darkT2; watcherSprite.position.set(watcher.x, 1.35, watcher.z);
  { const close = Math.max(0, 1 - r.d / 8); watcherSprite.scale.set(1.05 + (looking ? Math.sin(me.t * 31) * .03 * close : 0), 2.7 + close * .5, 1); watcherSprite.position.y = 1.35 + close * .25; watcherSprite.material.rotation = Math.sin(me.t * .7) * .04 * close; }
  for (const c of chunks.values()) for (const p of c.props || []) {
    if (p.o.userData.turn) p.o.rotation.y += p.o.userData.turn * dt;
    if (p.o.userData.glow) p.o.userData.glow.visible = darkT2 ? false : Math.random() > .015;
    if (p.o.userData.led) { p.o.userData.led.visible = (me.t % 1.2) < .6; if (!p.rang && Math.hypot(p.x - me.x, p.z - me.z) < 7) { p.rang = true; audio?.ring(); } }
  }
  audio?.dread(watcher.on ? Math.max(0, 1 - r.d / 30) : 0);
  if (r.caught || dead) return caught();
  for (const c of chunks.values()) for (const it of c.items) if (it.o.userData.spin) it.o.userData.spin.rotation.z += dt;
  if (level === A3 && (recT -= dt) < 0) { recT = 4; const t = mwHud ? Math.round(mwHud.seen / 5) : 0; if (t !== recSeen) { recSeen = t; refreshRecords(); } }
  if (level === A3 && (readT -= dt) < 0) { readT = .3; let best = null, bd = 1.8; for (const c of chunks.values()) for (const f of c.frames || []) { const d = Math.hypot(f.x - me.x, f.z - me.z); if (d < bd) { bd = d; best = f; } }
    const rec = best && records.find(r => r.key === best.key), at = best ? `${best.x}:${best.z}` : '';
    if (darkT > 0) darkT -= .3;   // one of Astra's lines is up: let it be read before any frame speaks again
    else { if (rec && at !== lastRead) { const dark = rec.lit ? '' : B.darkLine(darkSeen, best.x, best.z); say(dark || `${rec.title} · ${rec.lit ? rec.detail : 'Not archived yet'}`, dark ? 5 : 2.5); if (dark) darkT = 5; } lastRead = at; } }
  hud(r.d, dt);
}
let recT = 0, recSeen = -1, readT = 0, lastRead = '', darkSeen = {}, darkT = 0;
// Redraw every record's aura and label in place, so frames already hung show what just happened.
function refreshRecords() { if (level !== A3) return; records = B.recordsOf(W.progress(W.reader(store), mwHud?.state || W.load(store))); records.forEach((r, i) => { const m = recordMats[r.key]; if (!m) return; m.art.map.dispose(); m.art.map = auraTex(r); m.art.color.set(r.lit ? '#ffffff' : '#8a8a8a'); m.tag.map.dispose(); m.tag.map = tagTex(r, i); }); }
function near() {
  let best = null, bd = 1e9;
  for (const c of chunks.values()) for (const it of c.items) { const d = Math.hypot(it.x - me.x, it.z - me.z), reach = it.kind === 'receipt' ? 1.6 : 2.4; if (d < reach && d < bd) { bd = d; best = it; } }
  return best;
}
function use() {
  const it = near(); if (!it) return;
  if (it.kind === 'receipt') { B.take(st, it.id); B.save(store, st); mwHud?.give('receipt'); mwHud?.bump('receipt', 'picked up a receipt'); it.o.parent?.remove(it.o); for (const c of chunks.values()) c.items = c.items.filter(x => x !== it); audio?.chime(); showReceipt(it.id); refreshRecords(); return; }
  if (it.kind === 'note') { audio?.chime(); $('nText').textContent = B.noteText(seed, it.id); card('noteCard'); return; }
  if (it.kind === 'stairs') { audio?.door(); B.descend(st); B.save(store, st); setLevel(st.level, true); if (st.level === A3) card('archiveCard'); return; }
  if (it.kind === 'exit') { audio?.door(); st.exits++; B.save(store, st); mwHud?.bump('exit', 'found an EXIT in the Backrooms'); refreshRecords(); const to = B.exitTo(places, it.id); card('exitCard'); $('exitWhere').textContent = D.NAMES[to]; $('exitGo').href = D.urlFor(to); }
}
let dead = false;
function caught() {
  if (dead) return; dead = true; mwHud?.bump('caught', 'the Watcher reached you'); st.caught++; st.best = Math.max(st.best, Math.round(me.t)); B.save(store, st); paused = true; document.exitPointerLock?.(); audio?.dread(0); audio?.slam();
  $('fade').style.transition = 'none'; $('fade').style.opacity = 1; setTimeout(() => { card('caughtCard'); $('caughtTime').textContent = `You lasted ${fmt(me.t)} on ${B.LEVELS[level].name}.`; }, 700);
}
function setLevel(lv, announce) {
  level = lv; st.level = lv; dead = false; clearChunks(); mats = levelMats(lv);
  if (lv === A3) { darkSeen = {}; lastRead = ''; darkT = 0; loadRecords(); archiveEnv ||= new T.PMREMGenerator(R3).fromScene(new RoomEnvironment(), .04).texture; scene.environment = archiveEnv; scene.fog.density = .036; water.visible = !mirror; if (mirror) mirror.visible = true; hemi.intensity = hemiBase = .28; R3.toneMappingExposure = .82; scene.environmentIntensity = .45; if (bloom) bloom.luminanceMaterial.threshold = .92; }
  else { scene.environment = null; scene.fog.density = .05; if (water) water.visible = false; if (mirror) mirror.visible = false; hemi.intensity = hemiBase = .55; R3.toneMappingExposure = 1.05; scene.environmentIntensity = 1; if (bloom) bloom.luminanceMaterial.threshold = .7; } Object.assign(me, { x: 2, z: 2, t: 0 }); Object.assign(watcher, { on: false, t: 0 }); blinkT = 4; darkT2 = 0;
  scene.fog.color.set(B.LEVELS[lv].fog); scene.background.set(B.LEVELS[lv].fog).multiplyScalar(.5); lights.forEach(l => l.color.set(lv === 1 ? '#dfe9ff' : lv === 2 ? '#c9b8ff' : lv === A3 ? '#ffd8b0' : '#fff1c0'));
  updateChunks(); if (announce) say(B.LEVELS[lv].name, 4);
}
function fmt(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${String(s).padStart(2, '0')}`; }

// ---------- HUD ----------
let toastT = 0;
function say(t, sec = 3) { $('say').textContent = t; toastT = sec; }
function hud(wd, dt = 1 / 30) {
  const n = B.receiptsHere(st, level), L = B.LEVELS[level];
  $('goal').textContent = n >= B.RECEIPTS_FOR_COMPASS ? 'Find an EXIT. The receipts point the way.' : `Find an EXIT. Receipts here: ${n} of ${B.RECEIPTS_FOR_COMPASS}`;
  $('coords').textContent = `${L.name.toUpperCase()} · ${fmt(me.t)}`;
  const it = near(); $('use').hidden = !it; if (it) $('use').textContent = it.kind === 'receipt' ? 'Pick up the receipt' : it.kind === 'exit' ? 'Open the EXIT' : it.kind === 'note' ? 'Read the note' : 'Go down';
  const ex = n >= B.RECEIPTS_FOR_COMPASS ? B.nearestExit(seed, level, me.x, me.z) : null; $('compass').hidden = !ex;
  if (ex) { const a = Math.atan2(ex.x - me.x, ex.z - me.z), rel = a - (me.yaw + Math.PI); $('compass').style.transform = `rotate(${-rel}rad)`; }
  $('stam').style.setProperty('--s', staminaT / 6);
  document.body.classList.toggle('near', wd < 12);
  if (toastT > 0) { toastT -= dt;   // real seconds, so a message lasts as long on a 120 Hz screen
    if (toastT <= 0) $('say').textContent = ''; }
}
function showReceipt(id) { const r = B.receiptText(seed, id); $('rStore').textContent = r.store; $('rTime').textContent = r.time; $('rItems').innerHTML = r.items.map(i => `<li><span>${i}</span><span>1</span></li>`).join(''); $('rTotal').textContent = r.total; card('receipt'); }
function card(id) { for (const c of document.querySelectorAll('.card')) c.hidden = c.id !== id; paused = true; document.exitPointerLock?.(); mwHud?.hide(); }
function closeCards() { for (const c of document.querySelectorAll('.card')) c.hidden = true; paused = false; lock(); if (started) mwHud?.show(); }

// ---------- audio: the hum, the flicker, carpet steps, the dread ----------
function makeAudio() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(); out.gain.value = .5; out.connect(A.destination);
  const hum = A.createOscillator(), hum2 = A.createOscillator(), hg = A.createGain(), lp = A.createBiquadFilter(); hum.type = 'sawtooth'; hum.frequency.value = 120; hum2.type = 'sine'; hum2.frequency.value = 60; lp.type = 'lowpass'; lp.frequency.value = 900; hg.gain.value = .045;
  hum.connect(lp); hum2.connect(lp); lp.connect(hg); hg.connect(out); hum.start(); hum2.start();
  const dr = A.createOscillator(), dg = A.createGain(); dr.type = 'sine'; dr.frequency.value = 38; dg.gain.value = 0; dr.connect(dg); dg.connect(out); dr.start();
  const nb = A.createBuffer(1, A.sampleRate * .4, A.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (A.sampleRate * .05));
  const burst = (gain, freq, rate = 1) => { const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); s.buffer = nb; s.playbackRate.value = rate; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(out); s.start(); };
  const tone = (fr, t = .3, g0 = .1, type = 'sine') => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = fr; g.gain.setValueAtTime(g0, A.currentTime); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + t); o.connect(g); g.connect(out); o.start(); o.stop(A.currentTime + t); };
  return { A, step: wet => wet ? (burst(.22, 2400, 1.3 + Math.random() * .3), burst(.12, 700, .6)) : burst(.18, level === 0 ? 400 : 1400, .8 + Math.random() * .3), buzz: () => burst(.05, 3000, 2), chime: () => { tone(880, .4, .08); setTimeout(() => tone(1320, .5, .06), 90); }, door: () => { burst(.4, 200, .5); tone(70, .8, .2, 'triangle'); }, slam: () => { burst(.8, 120, .4); tone(45, 1.4, .4, 'sawtooth'); }, thud: () => { burst(.55, 90, .35); tone(42, .7, .25, 'triangle'); },
    ring: () => { for (let k = 0; k < 4; k++) setTimeout(() => { tone(440, .35, .05); tone(480, .35, .05); }, k * 500 + (k > 1 ? 900 : 0)); },
    dread: v => { dg.gain.setTargetAtTime(v * .35, A.currentTime, .3); dr.frequency.setTargetAtTime(38 + v * 30, A.currentTime, .3); hg.gain.setTargetAtTime(.045 * (1 - v * .7), A.currentTime, .3); } };
}

// ---------- boot ----------
async function boot() {
  T = await import('three');
  R3 = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' }); R3.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2)); R3.setSize(innerWidth, innerHeight);
  R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.05; R3.outputColorSpace = T.SRGBColorSpace; $('view').append(R3.domElement);
  cam = new T.PerspectiveCamera(mobile ? 74 : 68, innerWidth / innerHeight, .05, 140); cam.rotation.order = 'YXZ';
  scene = new T.Scene(); scene.background = new T.Color('#5f572f'); scene.fog = new T.FogExp2('#bfae62', .05);
  hemi = new T.HemisphereLight('#fff6d6', '#6b5a2a', .55); scene.add(hemi);
  for (let i = 0; i < (mobile ? 4 : 7); i++) { const l = new T.PointLight('#fff1c0', 0, 11, 1.4); scene.add(l); lights.push(l); }
  tex = makeTex(T, R3, { mobile });
  mwHud = mountHud({ here: 'the Backrooms', hidden: true, avoid: ['.top'], minTop: () => innerWidth < 560 ? 200 : 172, onOpen: () => { paused = true; }, onClose: () => { if (![...document.querySelectorAll('.card')].some(c => !c.hidden)) { paused = false; lock(); } } });
  watcherSprite = new T.Sprite(new T.SpriteMaterial({ map: watcherTex(), transparent: true, depthWrite: false })); watcherSprite.scale.set(1.05, 2.7, 1); watcherSprite.visible = false; scene.add(watcherSprite);
  // Level 3's standing water: a thin glassy sheet that follows you and rises with Seen
  const ripple = canvasTex(256, 256, (x, w, h) => { x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const cx = Math.random() * w, cy = Math.random() * h, r = 6 + Math.random() * 30; x.strokeStyle = `rgba(${100 + Math.random() * 56},${100 + Math.random() * 56},255,.5)`; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.stroke(); } }, false, [30, 30]);
  water = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshPhysicalMaterial({ color: '#3e5552', roughness: .6, metalness: 0, transparent: true, opacity: .28, normalMap: ripple, normalScale: new T.Vector2(.35, .35), envMapIntensity: .3, depthWrite: false }));
  water.rotation.x = -Math.PI / 2; water.visible = false; water.renderOrder = 2; scene.add(water);
  // On computers the water is a real mirror at half resolution, laid over the tiles at 40%, with a slow ripple.
  if (!mobile) {
    const RS = Reflector.ReflectorShader, shader = { name: 'ArchiveWater', uniforms: { ...T.UniformsUtils.clone(RS.uniforms), alpha: { value: .4 }, time: { value: 0 } }, vertexShader: RS.vertexShader,
      fragmentShader: RS.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float alpha; uniform float time;')
        .replace('vec4 base = texture2DProj( tDiffuse, vUv );', 'vec4 uv = vUv; uv.xy += vec2(sin(vUv.y * 22.0 + time * 1.3), cos(vUv.x * 19.0 + time * 1.1)) * .0016 * vUv.w; vec4 base = texture2DProj( tDiffuse, uv );')
        .replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', 'gl_FragColor = vec4( base.rgb * color, alpha );') };
    const k = Math.min(devicePixelRatio, 2) * .5;
    mirror = new Reflector(new T.PlaneGeometry(160, 160), { textureWidth: innerWidth * k | 0, textureHeight: innerHeight * k | 0, color: 0xd8e4e0, clipBias: .003, shader });
    mirror.material.transparent = true; mirror.material.depthWrite = false; mirror.rotation.x = -Math.PI / 2; mirror.visible = false; mirror.renderOrder = 2; scene.add(mirror);
  }
  // The finish: polished floors mirror on levels 1 and 2 (carpet doesn't, and the archive has its own water), a little light hangs under the panels.
  fin = makeLook({ renderer: R3, scene, mobile, still: matchMedia('(prefers-reduced-motion:reduce)').matches }); { const m = fin.floor({ w: 90, d: 90, y: .002, strength: .5, rough: .8, blur: 1.4, when: () => level === 1 || level === 2 }), c = lampCones(fin, lights, { opacity: .085, lift: .2, r0: .42, r1: 1.4, length: B.H - .1, fall: 1.3 });
    finish = () => { if (m) { m.strength = level === 1 ? .34 : .55; m.mesh.position.x = me.x; m.mesh.position.z = me.z; m.mesh.updateMatrixWorld(); } c(l => level === A3 ? 0 : Math.min(1, l.intensity / 9)); fin.draw(cam); }; }
  setLevel(level, false);
  try { const P = await import('postprocessing'); comp = new P.EffectComposer(R3, { frameBufferType: T.HalfFloatType }); comp.addPass(new P.RenderPass(scene, cam));
    const grain = new P.NoiseEffect({ blendFunction: P.BlendFunction.SCREEN, premultiply: true }); grain.blendMode.opacity.value = .07;
    comp.addPass(new P.EffectPass(cam, (bloom = new P.BloomEffect({ intensity: .9, luminanceThreshold: .7, mipmapBlur: true })), new P.VignetteEffect({ darkness: .62, offset: .28 }), grain, fin.grade(P, 'honey', { lift: [.03, .026, .012], warm: [1.02, 1, .96], amount: .6 })));
    if (level === A3) bloom.luminanceMaterial.threshold = .92;
  } catch { comp = null; }
  addEventListener('resize', () => { R3.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); comp?.setSize(innerWidth, innerHeight); });
  $('fromName').textContent = from ? `You pushed through a wall in ${D.NAMES[from]}.` : 'You pushed through a wall.';
  $('wake').href = $('wakeUp').href = from ? D.urlFor(from) : 'index.html'; $('levelName').textContent = B.LEVELS[level].name; $('levelNote').textContent = B.LEVELS[level].note; $('levelCredit').hidden = level !== A3;
  $('loading').hidden = true; card('title');
  const pt = { x: 0, z: 0 }; kt = mountKT({ cam, menuRow: document.querySelector('#menu .row'), dist: 2.4, at: () => ({ x: me.x, y: 0, z: me.z, yaw: me.yaw, pitch: me.pitch, show: !dead, scene }), blocked: (x, y, z) => { pt.x = x; pt.z = z; pt.hit = false; collide(pt); return pt.hit; }, top: () => B.H - .35 });
  if (debug) window.__br = { kt, me, watcher, st: () => st, B, step: (n, dt) => { for (let i = 0; i < n; i++) frame(dt || 1 / 30); }, render, place: (x, z) => { me.x = x; me.z = z; updateChunks(); }, near, use, keys, setLevel, chunks: () => chunks.size, records: () => records, water: () => water, scene: () => scene, look: (y, p = 0) => { me.yaw = y; me.pitch = p; }, dark: () => darkT2 > 0, props: () => [...chunks.values()].flatMap(c => c.props || []) };
  let last = performance.now();
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (started && !paused) frame(dt); render(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
function render() { const bob = Math.sin(me.t * 7) * .025; cam.position.set(me.x, EYE + bob, me.z); cam.rotation.set(me.pitch, me.yaw, 0); if (kt) kt.draw(paint); else paint(); }
let fin = null, finish = null; const paint = () => { finish?.(); if (comp) comp.render(); else R3.render(scene, cam); }; let kt = null;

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
