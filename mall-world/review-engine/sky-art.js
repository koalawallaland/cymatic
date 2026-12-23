// sky-art.js — the lit works of Sky Node · 45F [ph], all drawn in shaders of our own:
//  · the panel wall: a hundred light boxes in red, blue, green and white, each carrying one of our marks (a Chladni
//    figure, signal traces, an orbit diagram, a ping, a spectrum, a constellation, a plot, the 110/220/330 triad);
//    they brighten as you pass and a tap plays the panel's tone and settles its sand into the figure for that pitch;
//  · the banded orb: a giant planet of scrolling colour bands that speeds up, opens its gaps and brightens as you near;
//  · the aura frames in the red corridor: soft gradients that breathe, with a bright fringe at the edge.
// Inspired by YOSHIROTTEN's BEYOND EARTH at TOKYO NODE; none of his works is reproduced.
import * as T from 'three';
import { canvasTex, glowTex, smooth, OUT, GLSL_NOISE } from './sky-kit.js?v=2';

// ---------- the panel wall ----------
const panelVS = `
attribute vec3 aBg; attribute vec3 aInk; attribute float aMotif; attribute float aSeed; attribute float aGlow; attribute float aTap; attribute float aAspect;
varying vec2 vUv; varying vec3 vBg; varying vec3 vInk; varying float vMotif; varying float vSeed; varying float vGlow; varying float vTap; varying float vAspect;
void main(){ vUv = uv; vBg = aBg; vInk = aInk; vMotif = aMotif; vSeed = aSeed; vGlow = aGlow; vTap = aTap; vAspect = aAspect;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`;
const panelFS = `
uniform float uTime; uniform float uMotion;
varying vec2 vUv; varying vec3 vBg; varying vec3 vInk; varying float vMotif; varying float vSeed; varying float vGlow; varying float vTap; varying float vAspect;
${GLSL_NOISE}
const float PI = 3.14159265;
float line(float d, float w){ return smoothstep(w, w * .35, abs(d)); }
float chladni(vec2 u, float n, float m){ return cos(n * PI * u.x) * cos(m * PI * u.y) - cos(m * PI * u.x) * cos(n * PI * u.y); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  float t = uTime * uMotion * (.35 + vGlow * 1.3 + vTap * 2.0) + vSeed * 40.0;
  vec2 u = vUv; vec2 p = (u - .5) * vec2(vAspect, 1.0);
  float m = 0.0; int k = int(vMotif + .5);
  float n1 = 1.0 + floor(vSeed * 4.0), n2 = n1 + 1.0 + floor(fract(vSeed * 7.0) * 3.0);
  if (k == 0) { float s = .5 + .5 * sin(t * .4); float f = mix(chladni(u, n1, n2), chladni(u, n1 + 1.0, n2), s); m = line(f, .09); }
  else if (k == 1) { for (int i = 0; i < 3; i++) { float fi = float(i); float y = (fi - 1.0) * .24 + .07 * sin(p.x * (9.0 + fi * 5.0 + vSeed * 6.0) - t * (1.0 + fi * .4)) * (.6 + .4 * sin(p.x * 2.0 + fi)); m = max(m, line(p.y - y, .022)); } }
  else if (k == 2) { m = smoothstep(.13, .12, length(p)) * .9; vec2 e = p / vec2(.42, .17); m = max(m, line(length(e) - 1.0, .07)); float a = t * .6; m = max(m, smoothstep(.05, .035, length(p - vec2(cos(a) * .42, sin(a) * .17))));
    vec2 q = mat2(.8, -.6, .6, .8) * p / vec2(.32, .12); m = max(m, line(length(q) - 1.0, .09) * .8); }
  else if (k == 3) { vec2 c = vec2(-.32 * vAspect, -.3); float d = length(p - c); float ang = atan(p.y - c.y, p.x - c.x); float sector = smoothstep(.05, .2, ang) * smoothstep(1.6, 1.3, ang);
    m = smoothstep(.05, .03, d) + line(fract(d * 4.0 - t * .45) - .5, .06) * sector * smoothstep(.95, .2, d); }
  else if (k == 4) { float bx = (u.x - .08) / .84 * 11.0; float id = floor(bx); float h = .15 + .65 * vnoise(vec2(id * 1.7, t * .9 + vSeed * 9.0)); m = step(0.0, bx) * step(bx, 11.0) * step(.18, fract(bx)) * step(fract(bx), .82) * step(.12, u.y) * step(u.y, .12 + h * .78); }
  else if (k == 5) { vec2 prev = vec2(0.0); for (int i = 0; i < 7; i++) { float fi = float(i); vec2 d = (vec2(hash12(vec2(fi, vSeed * 13.0)), hash12(vec2(fi + 9.0, vSeed * 7.0))) - .5) * vec2(vAspect * .8, .75); d += .02 * vec2(sin(t + fi), cos(t * .8 + fi)); m = max(m, smoothstep(.05, .035, length(p - d))); if (i > 0) m = max(m, line(seg(p, prev, d), .008) * .8); prev = d; } }
  else if (k == 6) { vec2 g = fract(u * vec2(10.0 * vAspect, 8.0)); m = (step(g.x, .05) + step(g.y, .06)) * .22; float y = .5 + .25 * sin(u.x * 7.0 + t * .5) * cos(u.x * 2.3 - t * .3) + .06 * vnoise(vec2(u.x * 30.0, t)); m = max(m, line(u.y - y, .03)); }
  else { for (int i = 1; i <= 3; i++) { float r = .12 * float(i); float a = atan(p.y, p.x); m = max(m, line(length(p) - r, .022) * step(.25, fract(a / 6.283 + t * .03 * float(i)))); float b = t * (.3 + .2 * float(i)); m = max(m, smoothstep(.04, .025, length(p - r * vec2(cos(b), sin(b))))); } }
  // a tap: the sand jumps, then settles into the figure for this panel's pitch
  float tap = smoothstep(.0, .15, vTap);
  if (vTap > .001) { float sharp = mix(.02, .25, vTap * vTap); float f = chladni(u, n1, n2); float sand = line(f, sharp) + (1.0 - sharp * 4.0) * .0; m = mix(m, max(sand, step(.985, hash12(floor(u * 90.0) + floor(t * 6.0))) * vTap), tap); }
  float pulse = .62 + .06 * sin(uTime * uMotion * .6 + vSeed * 6.283);
  float bright = pulse + vGlow * .55 + vTap * .9;
  vec3 col = mix(vBg, vInk, clamp(m, 0.0, 1.0));
  // a light box: brighter in the middle, a fine pixel grain, a thin dark lip
  vec2 c = abs(u - .5) * 2.0; float lip = smoothstep(1.0, .965, max(c.x, c.y * (1.0 + .02 * vAspect)));
  float hot = 1.0 - .18 * dot(c, c);
  float grain = .94 + .06 * sin(u.x * 520.0) * sin(u.y * 360.0);
  gl_FragColor = vec4(col * bright * hot * grain * lip, 1.0);
  ${OUT}
}`;
export const PANEL_COLORS = { red: ['#e8261d', ['#2ee35a', '#2346ff', '#ffe12a', '#ffffff']], blue: ['#1b3cff', ['#3cff5e', '#ff2a26', '#ffffff', '#ffe12a']], green: ['#22d23a', ['#1d33ff', '#ff2620', '#ff3ad6']], white: ['#f3f1ec', ['#1d36ff', '#ea2620', '#111111']], dark: ['#0f1016', ['#2346ff', '#e8261d']] };
const pickColor = r => r < .3 ? 'red' : r < .6 ? 'blue' : r < .78 ? 'green' : r < .92 ? 'white' : 'dark';

export function buildPanelWall({ group, K, M, rnd, shared, interact, x, z0, z1, mirror }) {
  const cols = 14, rows = 7, list = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const portrait = rnd() > .82, w = portrait ? .78 + rnd() * .2 : 1.05 + rnd() * .45, h = portrait ? 1.05 + rnd() * .15 : .68 + rnd() * .3;
    const z = z0 - .9 - c * ((z0 - z1 - 1.8) / (cols - 1)) + (rnd() - .5) * .3, y = 1.2 + r * 1.17 + (rnd() - .5) * .14;
    const kind = pickColor(rnd()), [bg, inks] = PANEL_COLORS[kind];
    list.push({ i: list.length, c, r, z, y, w, h, kind, bg: new T.Color(bg).multiplyScalar(kind === 'white' ? .85 : 1), ink: new T.Color(inks[(rnd() * inks.length) | 0]), motif: (rnd() * 8) | 0, seed: rnd(), glow: 0, tap: 0 });
  }
  const n = list.length, geo = new T.PlaneGeometry(1, 1).rotateY(Math.PI / 2);
  const A = (k, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * size), size); geo.setAttribute(k, a); return a; };
  const aBg = A('aBg', 3), aInk = A('aInk', 3), aMotif = A('aMotif', 1), aSeed = A('aSeed', 1), aGlow = A('aGlow', 1), aTap = A('aTap', 1), aAsp = A('aAspect', 1);
  aGlow.setUsage(T.DynamicDrawUsage); aTap.setUsage(T.DynamicDrawUsage);
  const mesh = new T.InstancedMesh(geo, new T.ShaderMaterial({ uniforms: shared, vertexShader: panelVS, fragmentShader: panelFS }), n); mesh.name = 'sky-panels';
  const frames = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), M.blackFrame, n); frames.name = 'sky-panel-frames';
  const m4 = new T.Matrix4(), q = new T.Quaternion();
  list.forEach((p, i) => {
    mesh.setMatrixAt(i, m4.compose(new T.Vector3(x + .07, p.y, p.z), q, new T.Vector3(1, p.h, p.w)));
    frames.setMatrixAt(i, m4.compose(new T.Vector3(x + .03, p.y, p.z), q, new T.Vector3(.07, p.h + .05, p.w + .05)));
    aBg.setXYZ(i, p.bg.r, p.bg.g, p.bg.b); aInk.setXYZ(i, p.ink.r, p.ink.g, p.ink.b); aMotif.setX(i, p.kind === 'dark' ? (p.motif % 3) + 1 : p.motif); aSeed.setX(i, p.seed); aAsp.setX(i, p.w / p.h);
    if (p.kind === 'dark') { p.bg.multiplyScalar(1); }
    // the bottom two rows answer to E as well as to a tap
    if (p.r < 2) interact.push({ id: 'panel' + i, kind: 'panel', label: 'Play this panel', x: x + .9, z: p.z, reach: .95, panel: i, y: p.y });   // [ph]
  });
  mesh.computeBoundingSphere(); frames.computeBoundingSphere(); group.add(mesh, frames); mirror(mesh);
  // the wall's light on the floor: each column's colour, fading out into the room
  const spillTex = canvasTex(64, 64, (xx, w) => { const g = xx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); xx.fillStyle = g; xx.fillRect(0, 0, w, w); }, false);
  const sg = new T.PlaneGeometry(4.2, z0 - z1, 1, cols * 2).rotateX(-Math.PI / 2).translate(x + 2.15, .011, (z0 + z1) / 2), sc = new Float32Array(sg.attributes.position.count * 3);
  for (let i = 0; i < sg.attributes.position.count; i++) { const zz = sg.attributes.position.getZ(i); let r = 0, g = 0, b = 0, k = 0; for (const p of list) if (p.r < 3 && Math.abs(p.z - zz) < 1.1) { r += p.bg.r; g += p.bg.g; b += p.bg.b; k++; } k = Math.max(1, k) * 2.4; sc.set([r / k, g / k, b / k], i * 3); }
  sg.setAttribute('color', new T.BufferAttribute(sc, 3)); const uvs = sg.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setX(i, uvs.getX(i));
  const spill = new T.Mesh(sg, new T.MeshBasicMaterial({ map: spillTex, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); spill.renderOrder = 2; spill.name = 'sky-panel-spill'; group.add(spill);
  return {
    list, mesh,
    tap(i) { const p = list[i]; if (!p) return null; p.tap = 1; return p; },
    update(dt, player, quiet) {
      for (const p of list) {
        const d = Math.hypot(player.x - x, player.z - p.z, (player.y - p.y) * .6);
        const want = smooth(4.8, 1.3, d);
        p.glow += (want - p.glow) * Math.min(1, dt * 3);
        if (p.tap > 0) p.tap = Math.max(0, p.tap - dt * (quiet ? .25 : .32));
        aGlow.setX(p.i, p.glow); aTap.setX(p.i, p.tap);
      }
      aGlow.needsUpdate = aTap.needsUpdate = true;
    },
  };
}

// ---------- the banded orb ----------
const orbVS = `varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const orbFS = `
uniform float uTime; uniform float uMotion; uniform float uNear; uniform float uPulse; uniform float uPulseV; uniform float uR; uniform float uScroll;
varying vec3 vP; varying vec3 vN; varying vec3 vW;
${GLSL_NOISE}
vec3 pal(float x){
  x = fract(x);
  vec3 c = vec3(.02, .05, .35);
  c = mix(c, vec3(.05, .35, 1.0), smoothstep(.0, .12, x));
  c = mix(c, vec3(.2, 1.0, .55), smoothstep(.2, .28, x));
  c = mix(c, vec3(.05, .3, 1.0), smoothstep(.34, .42, x));
  c = mix(c, vec3(1.0, .45, .85), smoothstep(.5, .56, x));
  c = mix(c, vec3(.95, .12, .9), smoothstep(.62, .7, x));
  c = mix(c, vec3(.02, .02, .08), smoothstep(.76, .8, x));
  c = mix(c, vec3(.02, .05, .35), smoothstep(.94, 1.0, x));
  return c;
}
void main(){
  vec3 n = normalize(vP); float v = n.y * .5 + .5; float lon = atan(n.z, n.x);
  float warp = .035 * sin(lon * 2.0 + uTime * uMotion * .2) + .02 * vnoise(vec2(lon * 3.0, v * 8.0 + uTime * uMotion * .05));
  float b = v * 1.6 + uScroll + warp;
  vec3 col = pal(b);
  // speed streaks running around the planet
  float streak = vnoise(vec2(lon * 1.5 - uTime * uMotion * (.2 + uNear * .8), v * 120.0));
  col *= .75 + .5 * streak;
  // the black gaps open as you near
  float gap = smoothstep(.62, .64, fract(b * 2.0 + .3)) * smoothstep(.78, .76, fract(b * 2.0 + .3));
  col *= 1.0 - gap * uNear * .92;
  vec3 V = normalize(cameraPosition - vW); float fr = 1.0 - max(dot(vN, V), 0.0);
  col *= .62 + .25 * (1.0 - fr) + uNear * .32;
  col += vec3(.3, .4, 1.0) * pow(fr, 3.0) * (.4 + uNear * .5);
  // a tap: a white band runs up and down from where it landed
  float age = uPulse; float dv = abs(v - uPulseV);
  col += vec3(1.2, 1.1, 1.3) * smoothstep(.03, .0, abs(dv - (1.0 - age) * .6)) * age * 2.0;
  gl_FragColor = vec4(col * .95, 1.0);
  ${OUT}
}`;
export function buildOrb({ group, center, r, hi, mirror }) {
  const uni = { uTime: { value: 0 }, uMotion: { value: 1 }, uNear: { value: 0 }, uPulse: { value: 0 }, uPulseV: { value: .5 }, uR: { value: r }, uScroll: { value: 0 } };
  const orb = new T.Mesh(new T.SphereGeometry(r, hi ? 96 : 56, hi ? 64 : 36), new T.ShaderMaterial({ uniforms: uni, vertexShader: orbVS, fragmentShader: orbFS }));
  orb.position.copy(center); orb.name = 'sky-orb'; group.add(orb); mirror(orb);
  const glow = glowTex();
  const halo = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glow, color: '#5a6cff', transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.position.copy(center); halo.scale.setScalar(r * 3.4); halo.name = 'sky-orb-halo'; group.add(halo);
  const pool = new T.Mesh(new T.CircleGeometry(r * 1.9, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glow, color: '#7a3cff', transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  pool.position.set(center.x, .012, center.z); pool.renderOrder = 2; group.add(pool);
  const st = { near: 0, pulse: 0, scroll: 0, pulses: 0 };
  return {
    orb, uni, st,
    pulse(v = .5) { st.pulse = 1; st.pulses++; uni.uPulseV.value = v; },
    update(dt, t, player, camLocal, quiet) {
      const d = Math.hypot(player.x - center.x, player.z - center.z);
      const want = smooth(13, 4.6, d); st.near += (want - st.near) * Math.min(1, dt * 1.5);
      st.scroll += dt * (.012 + st.near * .05) * (quiet ? .1 : 1);
      st.pulse = Math.max(0, st.pulse - dt * .55);
      uni.uTime.value = t; uni.uMotion.value = quiet ? .1 : 1; uni.uNear.value = st.near; uni.uPulse.value = st.pulse; uni.uScroll.value = st.scroll;
      halo.quaternion.copy(camLocal); halo.scale.setScalar(r * (3.2 + st.near * 1.2 + st.pulse * .8)); halo.material.opacity = .4 + st.near * .3 + st.pulse * .3;
      pool.material.opacity = .45 + st.near * .4;
    },
  };
}

// ---------- the aura frames ----------
const auraVS = `attribute float aSeed; attribute float aGlow; varying vec2 vUv; varying float vSeed; varying float vGlow; void main(){ vUv = uv; vSeed = aSeed; vGlow = aGlow; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`;
const auraFS = `
uniform float uTime; uniform float uMotion; varying vec2 vUv; varying float vSeed; varying float vGlow;
${GLSL_NOISE}
void main(){
  vec2 p = (vUv - .5) * vec2(1.0, 1.45); float t = uTime * uMotion * (.08 + vGlow * .1) + vSeed * 20.0;
  vec2 w = vec2(fbm(p * 2.0 + vec2(t, -t * .7)), fbm(p * 2.0 + vec2(-t * .6, t) + 3.7)) - .5;
  vec2 q = p + w * .35;
  float r = length(q * vec2(1.0, .78 + .12 * sin(t * .7 + vSeed * 4.0)));
  float body = smoothstep(.42 + vGlow * .05, .05, r);
  vec3 c = mix(vec3(.12, .9, .55), vec3(.25, .7, 1.0), smoothstep(-.3, .3, q.x + sin(t) * .2));
  c = mix(c, vec3(1.0, .6, .85), smoothstep(.28, .1, length(q - vec2(.06 * sin(t * 1.3), -.08))));
  c = mix(c, vec3(1.0, .95, .5), smoothstep(.22, .05, length(q - vec2(-.05, .14 * cos(t)))));
  c = mix(c, vec3(1.0, 1.0, .96), smoothstep(.12, .0, r));
  c = mix(c, vec3(1.0, .3, .45), smoothstep(.0, .5, vSeed) * smoothstep(.3, .1, length(q - vec2(.12, -.2))) * .7);
  // a bright, broken fringe at the edge
  float edge = smoothstep(.03, .0, abs(r - .4 - .05 * fbm(q * 9.0 + t * 2.0))) * step(.45, fbm(q * 5.0 - t));
  vec3 bg = vec3(.12, .015, .02);
  vec3 col = mix(bg, c * (1.1 + vGlow * .5), body) + vec3(.95, 1.0, .3) * edge * 1.3;
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`;
export function buildAuras({ group, K, M, shared, interact, z0, z1, half, rnd, mirror }) {
  const list = [], per = 4;
  for (const s of [-1, 1]) for (let i = 0; i < per; i++) { const z = z0 - 4 - i * ((z0 - z1 - 8) / (per - 1)) - (s > 0 ? 2.2 : 0); list.push({ s, z, y: 1.85, w: 1.55, h: 2.4, seed: rnd(), glow: 0, tap: 0 }); }
  const n = list.length, geo = new T.PlaneGeometry(1, 1);
  const aSeed = new T.InstancedBufferAttribute(Float32Array.from(list, p => p.seed), 1), aGlow = new T.InstancedBufferAttribute(new Float32Array(n), 1); aGlow.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('aSeed', aSeed); geo.setAttribute('aGlow', aGlow);
  const mesh = new T.InstancedMesh(geo, new T.ShaderMaterial({ uniforms: shared, vertexShader: auraVS, fragmentShader: auraFS }), n); mesh.name = 'sky-auras';
  const m4 = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  list.forEach((p, i) => {
    const wx = p.s * (half - .2);
    mesh.setMatrixAt(i, m4.compose(new T.Vector3(wx - p.s * .07, p.y, p.z), q.setFromAxisAngle(Y, -p.s * Math.PI / 2), new T.Vector3(p.w, p.h, 1)));
    // a deep black frame with a lip
    const fx = wx - p.s * .03;
    for (const [dy, dz, h, d] of [[p.h / 2 + .06, 0, .12, p.w + .24], [-p.h / 2 - .06, 0, .12, p.w + .24], [0, p.w / 2 + .06, p.h, .12], [0, -p.w / 2 - .06, p.h, .12]]) K(M.blackFrame, new T.BoxGeometry(.1, h, d).translate(fx, p.y + dy, p.z + dz));
    K(M.blackFrame, new T.BoxGeometry(.04, p.h + .02, p.w + .02).translate(wx + p.s * .01, p.y, p.z));
    interact.push({ id: 'aura' + i, kind: 'aura', label: 'Look closer', x: wx - p.s * .9, z: p.z, reach: 1.1, aura: i });   // [ph]
  });
  mesh.computeBoundingSphere(); group.add(mesh); mirror(mesh);
  return {
    list, mesh,
    tap(i) { const p = list[i]; if (p) p.tap = 1; return p; },
    update(dt, player) {
      list.forEach((p, i) => { const d = Math.hypot(player.x - (p.s * (half - .2)), player.z - p.z); p.tap = Math.max(0, p.tap - dt * .4); const want = Math.min(1.6, smooth(4, 1.2, d) + p.tap); p.glow += (want - p.glow) * Math.min(1, dt * 2.5); aGlow.setX(i, p.glow); });
      aGlow.needsUpdate = true;
    },
  };
}
