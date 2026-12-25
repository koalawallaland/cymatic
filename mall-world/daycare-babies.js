// daycare-babies.js: the daycare's babies. Everything here is modeled in code except Coco's own kitties, whose GLBs come from
// Coco Beans. A baby is one soft lump of a body, a head bigger than the body, low wide-set eyes and very small feet.
// makeBaby(spec, copy) returns { root, set, update, bounds }. `copy` is what's wrong with a W4TCHERS copy (see daycare-game.js).
import * as T from 'three';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const KINDS = {   // main color, belly, accent
  bunny: ['#fff1f4', '#ffffff', '#ffb3cf'], bear: ['#e9b98a', '#fff0dc', '#c98a5e'], duck: ['#ffe27a', '#fff6cf', '#ff9f45'], fox: ['#ffa368', '#fff4e6', '#7c4a3a'],
  axolotl: ['#ffc3dc', '#ffe8f1', '#ff6fa8'], lamb: ['#fffaf0', '#fffdf8', '#e8c9b4'], panda: ['#ffffff', '#ffffff', '#4a4258'], otter: ['#b98a6b', '#f6dfc6', '#7d5742'],
  penguin: ['#7f93c9', '#ffffff', '#ffb04d'], dragon: ['#a9e8cf', '#f3ffe3', '#ffcf6b'], onesie: ['#ffd9c2', '#ffd9c2', '#ffb6c9'], kitty: ['#ffffff', '#ffffff', '#ffb3cf'],
};
const cache = new Map(), once = (k, f) => cache.get(k) || (cache.set(k, f()), cache.get(k));
const ball = (seg = 40) => once('ball' + seg, () => new T.SphereGeometry(1, seg, Math.round(seg * .7)));
// Soft felt: a pale rim where the light grazes it, the way short plush fur catches light.
function felt(color, rim = .55) {
  const m = new T.MeshStandardMaterial({ color, roughness: .92 }), c = new T.Color(color).lerp(new T.Color('#ffffff'), .55);
  m.onBeforeCompile = s => { s.uniforms.uRim = { value: c }; s.uniforms.uRimK = { value: rim }; s.fragmentShader = 'uniform vec3 uRim;uniform float uRimK;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float rimF=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.4);outgoingLight+=uRim*rimF*uRimK*(.35+.65*dot(outgoingLight,vec3(.33)));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'felt1'; return m;
}
const flat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .5, ...o });
// A big wet eye, drawn once per colour and mood: deep iris, two catchlights, a soft glow at the bottom.
function eyeTex(iris, kind = 'open') {
  return once(`eye|${iris}|${kind}`, () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.lineCap = 'round';
    if (kind === 'shut' || kind === 'glad') { g.strokeStyle = '#4a2c3c'; g.lineWidth = 20; g.beginPath(); kind === 'shut' ? g.arc(0, -22, 66, .22 * Math.PI, .78 * Math.PI) : g.arc(0, 44, 70, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
    else { g.fillStyle = '#2b1826'; g.beginPath(); g.ellipse(0, 0, 100, 116, 0, 0, TAU); g.fill(); if (kind !== 'void') { const q = g.createLinearGradient(0, -90, 0, 112); q.addColorStop(0, '#2b1826'); q.addColorStop(.42, iris); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 8, 84, 100, 0, 0, TAU); g.fill(); g.fillStyle = '#23131f'; g.beginPath(); g.ellipse(0, -2, 48, 62, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-34, -46, 32, 36, -.3, 0, TAU); g.fill(); g.beginPath(); g.arc(36, 34, 15, 0, TAU); g.fill(); g.globalAlpha = .55; g.beginPath(); g.arc(-22, 62, 9, 0, TAU); g.fill(); g.globalAlpha = 1; }
      else { g.fillStyle = '#ff2f52'; g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.fill(); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; });
}
function mouthTex(kind) {
  return once('mouth|' + kind, () => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.translate(128, 50); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#6b3a4c'; g.lineWidth = 11;
    if (kind === 'w') { g.beginPath(); g.arc(-26, 0, 26, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(26, 0, 26, 0, Math.PI); g.stroke(); }
    if (kind === 'open') { g.fillStyle = '#c94f6d'; g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(0, 14, 40, 0); g.quadraticCurveTo(34, 74, 0, 76); g.quadraticCurveTo(-34, 74, -40, 0); g.fill(); g.stroke(); g.fillStyle = '#ff9db4'; g.beginPath(); g.ellipse(0, 56, 20, 13, 0, 0, TAU); g.fill(); }
    if (kind === 'sad') { g.beginPath(); g.arc(0, 40, 30, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
    if (kind === 'wide') { g.lineWidth = 9; g.beginPath(); g.moveTo(-96, -6); g.quadraticCurveTo(0, 54, 96, -6); g.stroke(); for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 20, 24 - i * i * 1.5 - 9); g.lineTo(i * 20, 24 - i * i * 1.5 + 9); g.stroke(); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; });
}
const ovalTex = (color, s) => once(`oval|${color}|${s}`, () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.rotate(s * .45); g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, 46, 60, 0, 0, TAU); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; });
const decal = map => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: true });
// A patch of the head's own surface, so a face lies on the curve and never floats.
function patch(rx, ry, rz, yaw, pitch, w, h) { const g = new T.PlaneGeometry(w, h, 10, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = yaw + p.getX(i) / rx, b = pitch + p.getY(i) / ry; p.setXYZ(i, Math.sin(a) * Math.cos(b) * rx * 1.012, Math.sin(b) * ry * 1.012, Math.cos(a) * Math.cos(b) * rz * 1.012); } g.computeVertexNormals(); return g; }
function bow(color) { const g = new T.Group(), m = flat(color, { roughness: .6 }); for (const s of [-1, 1]) { const o = new T.Mesh(ball(20), m); o.scale.set(.05, .034, .02); o.position.x = s * .045; o.rotation.z = s * .35; g.add(o); } const k = new T.Mesh(ball(16), m); k.scale.setScalar(.02); k.position.z = .012; g.add(k); return g; }

// The kitties were scanned with a shop tag on one ear. Find the tag by its red, then leave out every triangle around it.
export function untag(root) {
  root.updateWorldMatrix(true, true); root.traverse(o => { const g = o.geometry, img = o.isMesh && o.material.map?.image; if (!img || !g.attributes.uv) return; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, S, S); const px = x.getImageData(0, 0, S, S).data, flip = o.material.map.flipY, uv = g.attributes.uv, P = g.attributes.position, idx = g.index ? g.index.array : Uint32Array.from({ length: P.count }, (_, i) => i), M = o.material.map; M.updateMatrix();
    const mid = [], red = [], u = new T.Vector2(); for (let i = 0; i < idx.length; i += 3) { u.set(0, 0); const m = new T.Vector3(); for (let k = 0; k < 3; k++) { const j = idx[i + k]; u.x += uv.getX(j) / 3; u.y += uv.getY(j) / 3; m.x += P.getX(j) / 3; m.y += P.getY(j) / 3; m.z += P.getZ(j) / 3; } if (M.matrixAutoUpdate) u.applyMatrix3(M.matrix); const q = ((Math.min(S - 1, Math.max(0, Math.floor((flip ? 1 - u.y : u.y) * S))) * S) + Math.min(S - 1, Math.max(0, Math.floor(u.x * S)))) * 4; mid.push(m); if (px[q] > 150 && px[q + 1] < 70 && px[q + 2] < 80) red.push(m); }
    o.userData.red = red.length; if (red.length < 12) return; g.computeBoundingBox(); const size = g.boundingBox.getSize(new T.Vector3()).length(); let best = null, most = 0; for (const a of red) { let n = 0; for (const b of red) if (a.distanceToSquared(b) < (size * .05) ** 2) n++; if (n > most) { most = n; best = a; } }
    const near = red.filter(a => a.distanceTo(best) < size * .09), mean = near.reduce((a, b) => a.add(b), new T.Vector3()).divideScalar(near.length), R = Math.max(...near.map(a => a.distanceTo(mean))) * 1.12, reds = new Set(red), keep = []; root.userData.tag = o.localToWorld(mean.clone()); for (let i = 0; i < mid.length; i++) if (mid[i].distanceTo(mean) > R * .92 && !(reds.has(mid[i]) && mid[i].distanceTo(mean) < R * 2.2)) keep.push(idx[i * 3], idx[i * 3 + 1], idx[i * 3 + 2]); o.geometry = g.clone(); o.geometry.setIndex(keep); });
  return root;
}
export function makeBaby(spec, copy = null, kitties = null) {
  const [c0, c1, c2] = spec.colors || KINDS[spec.kind], root = new T.Group(), rig = new T.Group(), head = new T.Group(); root.add(rig); rig.add(head);
  const add = (p, geo, m, x, y, z, sx = 1, sy = sx, sz = sx, r = [0, 0, 0]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(...r); o.castShadow = true; p.add(o); return o; };
  const human = spec.kind === 'onesie', suit = human ? spec.suit || '#ffc9dc' : c0, skin = felt(human ? spec.skin || '#ffd9c2' : c0, human ? .3 : .6), body = felt(suit), belly = felt(human ? new T.Color(suit).lerp(new T.Color('#fff'), .55).getStyle() : c1, .3), acc = felt(c2, .4);
  const RX = .172, RY = .15, RZ = .152, ears = [], paws = [], parts = { head };
  if (spec.kind === 'kitty' && kitties?.[spec.model]) { const k = kitties[spec.model].clone(true), b = new T.Box3().setFromObject(k), s = .44 / (b.max.y - b.min.y); k.scale.multiplyScalar(s); k.position.y -= b.min.y * s; k.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } }); rig.add(k); head.visible = false; parts.model = k; const at = kitties[spec.model].userData.tag; parts.bow = bow(spec.bow); if (at) parts.bow.position.set(at.x * s, at.y * s + k.position.y, at.z * s + .02); else parts.bow.position.set(.075, .37, .09); parts.bow.rotation.set(0, .3, -.3); parts.bow.scale.setScalar(1.25); rig.add(parts.bow); }
  else {
    add(rig, ball(), body, 0, .115, 0, .115, .118, .105); add(rig, ball(), belly, 0, .108, .032, .083, .088, .08);
    for (const s of [-1, 1]) { paws.push(add(rig, ball(20), human ? body : (spec.kind === 'panda' || spec.kind === 'penguin' ? acc : body), s * .058, .022, .058, .037, .027, .05)); const arm = add(rig, ball(20), human ? body : (spec.kind === 'panda' ? acc : body), s * .108, .135, .035, .028, .05, .03, [0, 0, s * .5]); paws.push(arm); if (human) add(arm, ball(14), skin, 0, -.85, .25, .8, .5, .8); }
    head.position.set(0, .3, .012); const hood = human ? add(head, ball(), body, 0, .012, -.022, RX * 1.1, RY * 1.12, RZ * 1.05) : null; add(head, ball(), skin, 0, 0, human ? .012 : 0, human ? RX * .98 : RX, human ? RY * .97 : RY, RZ);
    for (const s of [-1, 1]) add(head, ball(20), skin, s * .07, -.052, .07, .07, .056, .066);   // cheeks
    const ear = (x, y, z, sx, sy, sz, rz, inner = true, m = human ? body : skin) => { const e = new T.Group(); e.position.set(x, y, z); e.rotation.z = rz; add(e, ball(24), m, 0, sy * .8, 0, sx, sy, sz); if (inner) add(e, ball(20), human ? belly : acc, 0, sy * .78, sz * .5, sx * .55, sy * .7, sz * .66); head.add(e); ears.push(e); return e; };
    const k = human ? spec.ears || 'bear' : spec.kind;
    if (k === 'bunny') for (const s of [-1, 1]) ear(s * .062, .105, -.01, .036, .088, .024, -s * .2);
    if (k === 'bear' || k === 'panda' || k === 'otter') for (const s of [-1, 1]) ear(s * .112, .09, -.01, k === 'otter' ? .026 : .044, k === 'otter' ? .026 : .044, .024, -s * .6, k !== 'panda', k === 'panda' ? acc : human ? body : skin);
    if (k === 'fox') for (const s of [-1, 1]) ear(s * .098, .085, -.01, .05, .068, .026, -s * .32);
    if (k === 'lamb') { for (const s of [-1, 1]) ear(s * .16, .03, .01, .03, .052, .02, -s * 1.75); const wool = felt('#fffdf6', .5); for (let i = 0; i < 15; i++) { const a = i * 2.4, r = Math.sqrt(i / 15) * .115; add(head, ball(16), wool, Math.cos(a) * r, .128 - r * r * 3.2, Math.sin(a) * r * .8 - .015, .044); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; add(rig, ball(14), wool, Math.cos(a) * .1, .1 + .035 * Math.sin(i * 2.6), Math.sin(a) * .085 - .012, .045); } }
    if (k === 'duck') { for (const s of [-1, 1]) add(head, ball(18), acc, 0, -.034 - (s < 0 ? .013 : 0), .158, .042, .013, .034); for (let i = -1; i <= 1; i++) add(head, ball(12), skin, i * .013, .165 + (i ? 0 : .012), 0, .009, .03, .009, [0, 0, -i * .45]); }
    if (k === 'penguin') { add(head, ball(18), acc, 0, -.03, .155, .024, .014, .024); add(head, ball(), belly, 0, -.015, .024, RX * .84, RY * .8, RZ * .92); }
    if (k === 'axolotl') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ear(s * .15, .055 - i * .045, -.03, .016, .05, .014, -s * (1.05 + i * .38), false, acc);
    if (k === 'dragon') { for (const s of [-1, 1]) add(head, new T.ConeGeometry(.02, .055, 14), acc, s * .07, .15, -.01, 1, 1, 1, [-.15, 0, -s * .3]); for (const s of [-1, 1]) { const w = add(rig, ball(18), acc, s * .12, .16, -.07, .05, .036, .009, [0, s * .7, s * .6]); ears.push(w); } add(rig, ball(18), body, 0, .06, -.12, .035, .03, .07); }
    if (k === 'panda') for (const s of [-1, 1]) { const o = new T.Mesh(patch(RX, RY, RZ, s * .49, -.05, .125, .135), new T.MeshBasicMaterial({ map: ovalTex(c2, s), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); o.renderOrder = 1; head.add(o); }
    if (k === 'fox') add(rig, ball(20), body, .09, .09, -.12, .05, .045, .09, [.5, -.5, 0]), add(rig, ball(16), belly, .13, .13, -.18, .033, .03, .04); if (k === 'bunny') add(rig, ball(16), belly, 0, .08, -.11, .037);
    if (human) { add(head, ball(14), felt(spec.hair || '#8a5a3c'), 0, .1, .108, .034, .02, .026, [.5, 0, .3]); add(head, ball(14), skin, 0, -.022, .162, .011, .009, .009); if (spec.pacifier) { parts.paci = new T.Group(); add(parts.paci, ball(18), flat('#8fd8ff'), 0, 0, 0, .034, .024, .009); const r = new T.Mesh(new T.TorusGeometry(.013, .004, 8, 24), flat('#ffd45e')); r.position.z = .013; parts.paci.add(r); parts.paci.position.set(0, -.066, .163); head.add(parts.paci); } }
    const HR = [RX, RY, RZ + (human ? .012 : 0)], yawE = .46, pitE = -.12, OUT = k === 'penguin' ? 1.045 : 1.006; parts.eyes = [-1, 1].map(s => { const e = new T.Mesh(patch(HR[0] * OUT, HR[1] * OUT, HR[2] * OUT * (k === 'penguin' ? 1.06 : 1), s * yawE, pitE, .1, .108), decal(eyeTex(spec.eye || '#8a5a3c'))); e.renderOrder = 3; head.add(e); return e; });
    parts.mouth = new T.Mesh(patch(...HR, 0, human ? -.54 : -.47, .08, .05), decal(mouthTex('w'))); parts.mouth.renderOrder = 3; parts.mouth.visible = k !== 'duck' && k !== 'penguin' && !parts.paci; head.add(parts.mouth);
    if (!human && !['duck', 'penguin'].includes(k)) add(head, ball(16), flat(k === 'axolotl' || k === 'dragon' ? c2 : '#7a4b56'), 0, -.044, .15, .013, .009, .009);
    const blush = new T.MeshBasicMaterial({ color: '#ff7fa6', transparent: true, opacity: .6, depthWrite: false, map: once('blush', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }), polygonOffset: true, polygonOffsetFactor: -1 }); for (const s of [-1, 1]) { const b = new T.Mesh(patch(RX * 1.05, RY * 1.03, RZ * 1.07, s * .72, -.42, .075, .05), blush); b.renderOrder = 2; head.add(b); }
    if (spec.bow) { parts.bow = bow(spec.bow); parts.bow.position.set(.085, .125, .07); parts.bow.rotation.set(-.4, .3, -.35); parts.bow.scale.setScalar(1.15); head.add(parts.bow); }
    if (spec.bib) { const b = add(rig, ball(24), flat(spec.bib, { roughness: .8 }), 0, .165, .072, .062, .045, .028, [-.35, 0, 0]); parts.bib = b; }
  }
  // What the copies get wrong. Each is something a careful look can catch; none is gory.
  const third = copy === 'eye' && parts.eyes ? new T.Mesh(patch(RX, RY, RZ, 0, .5, .06, .066), decal(eyeTex(spec.eye || '#8a5a3c'))) : null; if (third) { third.renderOrder = 3; head.add(third); }
  if (copy === 'bow' && parts.bow) { parts.bow.position.x *= -1; parts.bow.rotation.y *= -1; parts.bow.rotation.z *= -1; }
  if (copy === 'smile' && parts.mouth) { parts.mouth.visible = true; parts.mouth.geometry = patch(RX, RY, RZ, 0, -.4, .19, .075); if (parts.paci) parts.paci.visible = false; }
  if (copy === 'eye' && parts.model) for (const s of [0]) { const e = new T.Mesh(new T.PlaneGeometry(.06, .066), decal(eyeTex('#8a5a3c'))); e.position.set(s, .4, .16); e.renderOrder = 3; rig.add(e); }
  const st = { mood: 'calm', want: null, look: new T.Vector2(), hop: 0, seed: (spec.seed ?? 1) * 1.7, blink: 0, carried: false }; let shown = '';
  const face = (eye, mouth) => { const k = eye + mouth; if (k === shown || !parts.eyes) return; shown = k; for (const e of parts.eyes) e.material.map = eyeTex(spec.eye || '#8a5a3c', eye); if (copy !== 'smile') parts.mouth.material.map = mouthTex(mouth); else parts.mouth.material.map = mouthTex('wide'); };
  return { root, spec, copy, parts, get mood() { return st.mood; }, set(mood) { if (st.mood !== mood && (mood === 'glad' || mood === 'yay')) st.hop = 1; st.mood = mood; }, lookAt(x, y) { st.look.set(x, y); },
    update(t, dt) { const s = st.seed, m = st.mood, breathe = Math.sin(t * 2.2 + s) * .5 + .5, still = copy === 'still';
      const blink = !still && (t * .9 + s * 3) % 3.6 < .13; face(m === 'sleep' || (blink && m !== 'hollow') ? 'shut' : m === 'glad' || m === 'yay' ? 'glad' : m === 'hollow' ? 'void' : 'open', m === 'yay' || m === 'hungry' ? 'open' : m === 'sad' || m === 'scared' ? 'sad' : 'w');
      st.hop = Math.max(0, st.hop - dt * .55); const bounce = m === 'yay' ? Math.abs(Math.sin(t * 6 + s)) : Math.abs(Math.sin(st.hop * 9)) * st.hop; rig.position.y = bounce * .09; const q = still ? 0 : (breathe - .5) * .025 - bounce * .05 + (bounce > .02 && bounce < .2 ? .05 : 0); rig.scale.set(1 + q, 1 - q, 1 + q);
      const shake = m === 'scared' ? Math.sin(t * 38 + s) * .006 : 0; rig.position.x = shake; rig.rotation.z = still ? 0 : m === 'sleep' ? 0 : Math.sin(t * 1.3 + s) * .045; head.rotation.set(-st.look.y * .4 + (m === 'sleep' ? .32 : m === 'sad' ? .16 : 0), st.look.x * .6, still ? 0 : Math.sin(t * .9 + s * 2) * .1); if (still) head.rotation.set(0, st.look.x, 0);
      ears.forEach((e, i) => { e.rotation.x = still ? 0 : Math.sin(t * 2.4 + s + i) * .07 - bounce * .3 + (m === 'scared' ? .7 : 0); }); paws.forEach((p, i) => { if (i % 2) p.rotation.x = m === 'yay' || m === 'hungry' || m === 'up' ? -1.9 + Math.sin(t * 7 + i) * .25 : Math.sin(t * 2 + i) * .1; }); },
  };
}
// The daycare's regulars. `note` is what their grown-up wrote on the sign-in card, and it is always true.
export const ROSTER = [
  { id: 'mochi', name: 'Mochi', kind: 'bunny', eye: '#d0567f', bow: '#ff8fbe', note: 'Pink bow on her left ear side. Shy.', card: 'A bunny with a pink bow' },
  { id: 'biscuit', name: 'Biscuit', kind: 'bear', eye: '#7a4a2a', bib: '#8fd3ff', note: 'Blue bib. Hums when happy.', card: 'A bear in a blue bib' },
  { id: 'puddle', name: 'Puddle', kind: 'duck', eye: '#3f78c4', bow: '#7fc8ff', note: 'Blue bow. Will ask for a bath.', card: 'A duckling with a blue bow' },
  { id: 'maple', name: 'Maple', kind: 'fox', eye: '#a05a1c', bib: '#ffd45e', note: 'Yellow bib. Shakes when he’s scared, and that’s okay.', card: 'A fox in a yellow bib', scared: true },
  { id: 'bubbles', name: 'Bubbles', kind: 'axolotl', eye: '#c23f86', bow: '#b79bff', note: 'Lilac bow. Always smiling, but only a little.', card: 'An axolotl with a lilac bow' },
  { id: 'cloud', name: 'Cloud', kind: 'lamb', eye: '#5a78c8', bow: '#ffc3e0', note: 'Pink bow. Falls asleep anywhere.', card: 'A lamb with a pink bow' },
  { id: 'dot', name: 'Dot', kind: 'panda', eye: '#5b4a7a', bib: '#ff9ac2', note: 'Pink bib. Wants to be carried.', card: 'A panda in a pink bib' },
  { id: 'waddles', name: 'Waddles', kind: 'penguin', eye: '#3a5fae', bow: '#ff7f9f', note: 'Red bow. Slides instead of walking.', card: 'A penguin with a red bow' },
  { id: 'ember', name: 'Ember', kind: 'dragon', eye: '#2f9a78', bib: '#ffb37f', note: 'Orange bib. Hiccups are normal.', card: 'A dragon in an orange bib' },
  { id: 'river', name: 'River', kind: 'otter', eye: '#6a4630', bib: '#7fe0cf', note: 'Mint bib. Holds hands when he sleeps.', card: 'An otter in a mint bib' },
  { id: 'bean', name: 'Bean', kind: 'onesie', ears: 'bear', suit: '#ffd08f', skin: '#f0bd97', hair: '#5a3826', eye: '#7a4a2a', pacifier: true, note: 'Bear onesie. Never without the pacifier.', card: 'A baby in a bear onesie' },
  { id: 'pip', name: 'Pip', kind: 'onesie', ears: 'bunny', suit: '#ffc3dc', skin: '#ffdcc8', hair: '#c98a4a', eye: '#4a86c8', bow: '#ffffff', note: 'Bunny onesie, white bow. Giggles at everything.', card: 'A baby in a bunny onesie' },
  { id: 'juno', name: 'Juno', kind: 'onesie', ears: 'fox', suit: '#bfe6c8', skin: '#a8704c', hair: '#2c1c16', eye: '#5a3420', pacifier: true, note: 'Green fox onesie. Pacifier in, always.', card: 'A baby in a green fox onesie' },
  { id: 'cottoncandy', name: 'Cotton Candy', kind: 'kitty', model: 'cotton_candy', bow: '#a98bff', note: 'Coco’s kitty. Sings la la la.', card: 'Cotton Candy the kitty' },
  { id: 'miso', name: 'Miso', kind: 'kitty', model: 'miso', bow: '#ff8fbe', note: 'Coco’s kitty. Likes boxes.', card: 'Miso the kitty' },
  { id: 'emerald', name: 'Emerald', kind: 'kitty', model: 'gray_cat', bow: '#6fe0c8', note: 'Coco’s kitty. Purrs like an engine.', card: 'Emerald the kitty' },
  { id: 'sherbet', name: 'Sherbet', kind: 'kitty', model: 'sherbet', bow: '#ffd45e', note: 'Coco’s kitty. Always wants a snack.', card: 'Sherbet the kitty' },
].map((b, i) => ({ ...b, seed: i + 1 }));
