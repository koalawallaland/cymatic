// gate-props.js: the things on the desk in the testing room (dive-gate.js) and on the cover: a
// Gateway tape, a small clear cup of the pink drink, the five cards and the headphones. All drawn here; nothing is loaded.
// The headphones are the beige classroom listening-center kind, in KT's beigey pink (25 Dec 2026): a wide flat strap, two
// steel rods a side, domed cups, thick black oval cushions and a coiled cord. The plaque says GATE; no real brand is on them.
import * as T from 'three';

export const SYMBOLS = ['circle', 'plus', 'waves', 'square', 'star'], INK = ['#e2408f', '#7a49d6', '#2f7fe0', '#d9489a', '#8a4fe0'];
export function drawSymbol(g, i, r = 72, color = INK[i]) {   // centred on 0,0
  const k = r / 72; g.save(); g.scale(k, k); g.lineWidth = i === 1 ? 40 : 17; g.lineJoin = 'round'; g.strokeStyle = color; g.beginPath();
  if (i === 0) g.arc(0, 0, 72, 0, 7);
  if (i === 1) { g.moveTo(-76, 0); g.lineTo(76, 0); g.moveTo(0, -76); g.lineTo(0, 76); }
  if (i === 2) for (const q of [-44, 0, 44]) for (let y = -84; y <= 84; y += 4) g[y === -84 ? 'moveTo' : 'lineTo'](q + 15 * Math.sin(y / 84 * Math.PI * 1.5), y);
  if (i === 3) g.rect(-66, -66, 132, 132);
  if (i === 4) { for (let j = 0; j < 11; j++) { const R = j % 2 ? 36 : 86, a = -Math.PI / 2 + j * Math.PI / 5; g[j ? 'lineTo' : 'moveTo'](R * Math.cos(a), R * Math.sin(a)); } g.closePath(); }
  g.stroke(); g.restore();
}
const clampTilt = a => Math.max(-1.25, Math.min(1.25, a));
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
export function cardFace(i) {   // 0 to 4, or -1 for the back
  const [c, g] = canvas(280, 400); g.beginPath(); g.roundRect(3, 3, 274, 394, 26); g.fillStyle = i < 0 ? '#3a2a78' : '#fffaf4'; g.fill(); g.lineWidth = 5; g.strokeStyle = i < 0 ? '#ff9bd6' : '#f3a9d0'; g.beginPath(); g.roundRect(20, 20, 240, 360, 16); g.stroke(); g.translate(140, 200);
  if (i >= 0) drawSymbol(g, i); else { for (let r = 22; r < 112; r += 18) { g.globalAlpha = .75; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, r, r * 1.45, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#3a2a78'; g.fillRect(-88, -20, 176, 40); g.fillStyle = '#ffd6ee'; g.font = '26px Michroma, sans-serif'; g.textAlign = 'center'; g.fillText('CRYNET', 0, 10); }
  return tex(c);
}
export function makeCard(front, back, w = .064, h = .0914) {
  const g = new T.Group(), geo = new T.PlaneGeometry(w, h), m = map => new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .42 }), f = new T.Mesh(geo, m(front)), b = new T.Mesh(geo, m(back)); b.rotation.y = Math.PI; f.position.z = .0004; b.position.z = -.0004; g.add(f, b); g.userData = { f, b }; return g;
}
export function makeTape(env) {   // a cassette, 10 cm wide, facing +z
  const g = new T.Group(), [c, d] = canvas(1000, 640); d.fillStyle = '#8f7fd0'; d.fillRect(0, 0, 1000, 640); d.fillStyle = '#fffaf2'; d.beginPath(); d.roundRect(56, 44, 888, 440, 22); d.fill();
  const s = d.createLinearGradient(56, 0, 944, 0); s.addColorStop(0, '#ff8fcb'); s.addColorStop(1, '#7fc7ff'); d.fillStyle = s; d.fillRect(56, 176, 888, 20); d.fillStyle = '#3b1c4d'; d.textAlign = 'left'; d.font = '74px Michroma, sans-serif'; d.fillText('GATEWAY', 90, 146); d.textAlign = 'right'; d.font = '40px Michroma, sans-serif'; d.fillText('CRYNET', 912, 144);
  d.textAlign = 'center'; d.font = 'italic 500 47px Fraunces, Georgia, serif'; d.fillText('“I am more than my physical body.”', 500, 254);
  d.fillStyle = '#4a3a6e'; d.beginPath(); d.roundRect(250, 290, 500, 160, 80); d.fill(); d.fillStyle = '#17101f'; d.beginPath(); d.roundRect(400, 318, 200, 104, 12); d.fill(); d.fillStyle = '#5a2f2a'; d.beginPath(); d.arc(385, 370, 62, -1, 1); d.fill();
  for (const x of [330, 670]) { d.fillStyle = '#fffaf2'; d.beginPath(); d.arc(x, 370, 54, 0, 7); d.fill(); d.fillStyle = '#17101f'; for (let i = 0; i < 6; i++) { d.save(); d.translate(x, 370); d.rotate(i * Math.PI / 3 + .3); d.fillRect(-8, 22, 16, 26); d.restore(); } d.beginPath(); d.arc(x, 370, 24, 0, 7); d.fill(); }
  d.fillStyle = '#a596e0'; d.beginPath(); d.moveTo(210, 640); d.lineTo(250, 516); d.lineTo(750, 516); d.lineTo(790, 640); d.fill(); d.fillStyle = '#17101f'; for (const x of [300, 420, 580, 700]) { d.beginPath(); d.arc(x, 590, 15, 0, 7); d.fill(); }
  const body = new T.MeshStandardMaterial({ color: '#8f7fd0', roughness: .4, envMap: env, envMapIntensity: .6 }), face = new T.MeshStandardMaterial({ map: tex(c), roughness: .45, envMap: env, envMapIntensity: .4 }); g.add(new T.Mesh(new T.BoxGeometry(.1, .064, .011), [body, body, body, body, face, body])); return g;
}
export function makeCup(env, label = true) {   // a small clear plastic cup, 7 cm tall, stands on y = 0. userData.level(k, tilt) sets how full it is, 0 to 1.
  const g = new T.Group(), R0 = .019, R1 = .027, H = .07, at = y => R0 + (R1 - R0) * y / H, V = a => a.map(p => new T.Vector2(...p));
  const drink = new T.MeshPhysicalMaterial({ color: '#ff6fb9', transparent: true, opacity: .74, roughness: .06, emissive: '#ff4fa6', emissiveIntensity: .34, side: T.DoubleSide, envMap: env, envMapIntensity: .8 }), shell = new T.MeshPhysicalMaterial({ color: '#f4f6ff', transparent: true, opacity: .2, roughness: .05, side: T.DoubleSide, depthWrite: false, envMap: env, envMapIntensity: 2.4 });
  const wet = new T.Mesh(new T.BufferGeometry(), drink); wet.renderOrder = 2; g.add(wet);
  // The surface stays level while the cup tips: tilt is the cup's rotation.x, and the drink runs up the lower side.
  const N = 40, R = 9, C = 5, verts = new Float32Array((N + 1) * (R + C + 1) * 3), idx = []; for (let j = 0; j < N; j++) for (let i = 0; i < R + C; i++) { const a = j * (R + C + 1) + i, b = a + R + C + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  wet.geometry.setAttribute('position', new T.BufferAttribute(verts, 3)); wet.geometry.setIndex(idx); wet.frustumCulled = false;
  const level = (k, tilt = 0) => { wet.visible = k > .02; if (!wet.visible) return; const y0 = .004 + .05 * k, m = Math.tan(clampTilt(tilt)), top = z => Math.min(H - .002, Math.max(.0032, y0 + z * m)); let o = 0;
    for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2, sx = Math.cos(a), sz = Math.sin(a); let y = y0; for (let q = 0; q < 6; q++) y = (y + top((at(y) - .0014) * sz)) / 2; const e = at(y) - .0014;
      for (let i = 0; i <= R; i++) { const yy = .003 + (y - .003) * i / R, r = at(yy) - .0014; verts[o++] = r * sx; verts[o++] = yy; verts[o++] = r * sz; } for (let i = 1; i <= C; i++) { const r = e * (1 - i / C); verts[o++] = r * sx; verts[o++] = top(r * sz); verts[o++] = r * sz; } }
    wet.geometry.attributes.position.needsUpdate = true; wet.geometry.computeVertexNormals(); }; level(1);
  const out = new T.Mesh(new T.LatheGeometry(V([[0, 0], [R0, 0], [at(H * .5), H * .5], [R1, H]]), 48), shell); out.renderOrder = 3; g.add(out);
  const ring = (y, r, o) => { const m = new T.Mesh(new T.TorusGeometry(r, .0009, 8, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: o })); m.rotation.x = Math.PI / 2; m.position.y = y; m.renderOrder = 4; g.add(m); }; ring(H, R1, .9); ring(.0006, R0, .5);
  if (label) { const [c, d] = canvas(420, 200); d.fillStyle = '#fffaf2'; d.beginPath(); d.roundRect(4, 4, 412, 192, 18); d.fill(); d.strokeStyle = '#e2408f'; d.lineWidth = 7; d.stroke(); d.fillStyle = '#3b1c4d'; d.font = '84px Michroma, sans-serif'; d.textAlign = 'center'; d.fillText('GATE', 210, 132); const w = 1.75, m = new T.Mesh(new T.CylinderGeometry(at(.04) + .0008, at(.02) + .0008, .0205, 32, 1, true, -w / 2, w), (t => new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .5 }))(tex(c))); m.position.y = .03; m.renderOrder = 5; g.add(m); }
  g.userData = { level, height: H }; return g;
}
export const PHONES = '#f2cfb2';
export function makePhones(env) {   // stands on y = 0 on its cups, facing +z. userData.cord is where the cord leaves the cup, userData.mid the middle between the ears.
  const g = new T.Group(), V = a => a.map(p => new T.Vector2(...p)), EAR = .052, MID = .05;
  const skin = new T.MeshPhysicalMaterial({ color: PHONES, roughness: .36, clearcoat: .35, clearcoatRoughness: .3, envMap: env, envMapIntensity: .32 }), pad = new T.MeshPhysicalMaterial({ color: '#1d1922', roughness: .46, clearcoat: .25, clearcoatRoughness: .5, envMap: env, envMapIntensity: .3 }), dark = new T.MeshStandardMaterial({ color: '#0d0a12', roughness: .9 }), steel = new T.MeshStandardMaterial({ color: '#e8e6f0', metalness: 1, roughness: .16, envMap: env, envMapIntensity: 1 });
  const mesh = (geo, m, to, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; };
  const [c, d] = canvas(256, 256); d.fillStyle = '#3b2a4a'; d.fillRect(0, 0, 256, 256); d.strokeStyle = '#ffd6ee'; d.lineWidth = 6; d.beginPath(); d.arc(128, 128, 106, 0, 7); d.stroke(); d.fillStyle = '#ffd6ee'; d.font = '46px Michroma, sans-serif'; d.textAlign = 'center'; d.fillText('GATE', 128, 145); const plaque = new T.MeshStandardMaterial({ map: tex(c), roughness: .5 });
  // The strap: a flat band, wider than it is thick, that bows out before it comes down to the clips
  const A = 96, RX = .073, RY = .082, SY = MID + .044, pts = k => Array.from({ length: A + 1 }, (_, i) => { const a = Math.PI * i / A, q = Math.pow(Math.sin(a), .92); return [Math.cos(a) * (RX + k), SY + q * (RY + k)]; }), shape = new T.Shape(V([...pts(.0013), ...pts(-.0013).reverse()]));
  const strap = new T.ExtrudeGeometry(shape, { depth: .024, bevelEnabled: true, bevelSize: .0007, bevelThickness: .0012, bevelSegments: 2 }); strap.translate(0, 0, -.012); { const n = strap.attributes.normal, p = strap.attributes.position; for (let i = 0; i < n.count; i++) if (Math.abs(n.getZ(i)) < .1 && p.getY(i) > SY + .002) { const x = p.getX(i) / (RX * RX), y = (p.getY(i) - SY) / (RY * RY), l = Math.hypot(x, y), k = Math.sign(n.getX(i) * x + n.getY(i) * y) || 1; n.setXYZ(i, k * x / l, k * y / l, 0); } } mesh(strap, skin, g);
  for (const s of [-1, 1]) {
    const ear = new T.Group(); ear.position.set(s * EAR, MID, 0); ear.rotation.z = -s * .13; ear.scale.x = s; g.add(ear);   // +x points out of the head
    const turn = (prof, m, w = .84) => { const geo = new T.LatheGeometry(V(prof), 80); geo.rotateZ(-Math.PI / 2); const o = mesh(geo, m, ear); o.scale.z = w; return o; };
    turn([[.0, .004], [.043, .004], [.0465, .006], [.0472, .0095], [.0455, .014], [.040, .0205], [.031, .0255], [.022, .0272], [0, .0275]], skin);
    turn([[.0482, .0052], [.0492, .0066], [.0482, .008]], pad);
    turn(new T.SplineCurve(V([[.021, .004], [.0195, -.008], [.0225, -.0165], [.0295, -.0205], [.038, -.0195], [.0452, -.0135], [.0478, -.004], [.0468, .005]])).getPoints(36).map(p => [p.x, p.y]), pad);
    turn([[0, .0005], [.024, .0005]], dark);
    const hub = turn([[.0195, .02], [.0195, .0335], [.018, .0355], [0, .0357]], skin, 1); hub.position.y = -.006; const pl = mesh(new T.CircleGeometry(.0158, 40), plaque, ear, .0361, -.006, 0); pl.rotation.y = s * Math.PI / 2; if (s < 0) pl.scale.z = -1;
    // Two rods and their bend at the top, held by the clip at the end of the strap
    const rods = new T.Group(), X = .0265; rods.position.set(s * (EAR + X), MID, 0); rods.rotation.z = s * .03; g.add(rods); for (const z of [-.0065, .0065]) mesh(new T.CylinderGeometry(.0013, .0013, .088, 10), steel, rods, 0, .046, z); const bend = mesh(new T.TorusGeometry(.0065, .0013, 8, 20, Math.PI), steel, rods, 0, .09, 0); bend.rotation.y = Math.PI / 2;
    const clip = new T.Group(); clip.position.set(s * (EAR + X - .001), MID + .043, 0); g.add(clip); for (const [w, h, dd, y] of [[.011, .017, .03, 0], [.016, .003, .035, -.008]]) { const r = .0022, q = new T.Shape(); q.roundRect ? q.roundRect(-dd / 2, -h / 2, dd, h, Math.min(r, h / 2.2)) : q.moveTo(-dd / 2, -h / 2).lineTo(dd / 2, -h / 2).lineTo(dd / 2, h / 2).lineTo(-dd / 2, h / 2); const geo = new T.ExtrudeGeometry(q, { depth: w - .0016, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 2 }); geo.translate(0, 0, -w / 2 + .0008); geo.rotateY(Math.PI / 2); mesh(geo, skin, clip, 0, y, 0); }
  }
  const cord = new T.Object3D(); cord.position.set(-EAR - .012, .006, .012); g.add(cord); mesh(new T.CylinderGeometry(.0034, .0024, .016, 12), dark, cord).rotation.x = -.7;
  g.userData = { cord, mid: MID }; return g;
}
export function makeCord(env) {   // a coiled cord. userData.lay(points) runs it through those points: plain at both ends, coiled between.
  const N = 900, K = 6, R = .0018, geo = new T.BufferGeometry(), P = new Float32Array((N + 1) * K * 3), Q = new Float32Array((N + 1) * K * 3), idx = [], m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#1a161f', roughness: .42, envMap: env, envMapIntensity: .35 })); m.frustumCulled = false;
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; idx.push(a, b, a + K, b, b + K, a + K); } geo.setIndex(idx); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(Q, 3));
  const p = new T.Vector3(), t = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3(), line = Array.from({ length: N + 1 }, () => new T.Vector3());
  m.userData.lay = points => { const c = new T.CatmullRomCurve3(points, false, 'centripetal'), sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    for (let i = 0; i <= N; i++) { const k = i / N; c.getPoint(k, p); c.getTangent(k, t); u.crossVectors(t, up).normalize(); v.crossVectors(u, t); const r = .0058 * sm((k - .14) / .05) * sm((.88 - k) / .05), w = (k - .14) * Math.PI * 2 * 52; line[i].copy(p).addScaledVector(u, r * Math.cos(w)).addScaledVector(v, r * Math.sin(w)); }
    for (let i = 0; i <= N; i++) { t.subVectors(line[Math.min(N, i + 1)], line[Math.max(0, i - 1)]).normalize(); a.crossVectors(t, Math.abs(t.y) > .9 ? u.set(1, 0, 0) : up).normalize(); b.crossVectors(a, t); for (let j = 0; j < K; j++) { const w = j / K * Math.PI * 2, o = (i * K + j) * 3, x = Math.cos(w), y = Math.sin(w); for (const [n, ax] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const q = a[ax] * x + b[ax] * y; Q[o + n] = q; P[o + n] = line[i][ax] + q * R; } } }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
  return m;
}
export function studioLight(renderer) {   // soft boxes to reflect in the steel and the plastic
  const s = new T.Scene(); s.background = new T.Color('#3a2a66'); const box = (w, h, x, y, z, color, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(2, 6, -5, 1, 2, '#ffffff', 6); box(1, 5, 5, 1, 3, '#ffc4e8', 5); box(6, 2, 0, 6, 0, '#cfdcff', 4); const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
