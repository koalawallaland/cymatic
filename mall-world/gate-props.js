// gate-props.js: the things on the desk in the testing room (dive-gate.js) and on the cover: a
// Gateway tape, a small clear cup of the pink drink, and the five cards. All drawn here; nothing is loaded.
// The headphones aren't here yet: KT is choosing the right ones.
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
export function studioLight(renderer) {   // soft boxes to reflect in the steel and the plastic
  const s = new T.Scene(); s.background = new T.Color('#3a2a66'); const box = (w, h, x, y, z, color, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(2, 6, -5, 1, 2, '#ffffff', 6); box(1, 5, 5, 1, 3, '#ffc4e8', 5); box(6, 2, 0, 6, 0, '#cfdcff', 4); const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
