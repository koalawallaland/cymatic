// sky-console.js — the control room of Sky Node · 45F [ph]. A long curved mission-control console of our own build, in
// the manner of a 1960s satellite ground-station desk (grey steel, square lit keys, toggles, round meters, a reel-to-reel
// unit, small green screens, a sloped writing desk), under a hanging wedge of crumpled insulation foil with rows of small
// windows, neon orbit rings on wires, a projected cloud field, a gold-foil satellite ring on a light box, and an alcove of
// reconstructed period photographs. Inspired by YOSHIROTTEN's BEYOND EARTH at TOKYO NODE, whose control room shows the
// real desk used for Japan's first satellite; every piece here, and every label, is our own.
// Send a signal from the TX key: the keys ripple out, the foil windows light one by one, the rings pulse and a tone rises.
// A while later something answers: the projection shifts, a faint tone comes back and the lights ripple home.
import * as T from 'three';
import { merge, boxAt, canvasTex, crinkleMaps, glowTex, smooth, OUT, GLSL_NOISE } from './sky-kit.js?v=2';

export const CONSOLE = { cx: 0, cz: -50, R: 6.8, seg: 9, step: 16 * Math.PI / 180, width: 1.95 };
export const RING_COLORS = ['#2f6bff', '#2bff7a', '#ffe23a', '#ff2a3c', '#ff8a1e'];
const KEY_COLORS = ['#fff6e8', '#ffb43a', '#4dff8a', '#5aa8ff', '#ff4a3a'];

// ---------- the panel art: two layouts side by side in one canvas, so printed outlines sit under the real keys ----------
// Panel coordinates are metres from the panel's centre: u across, v up. Upper panel 1.70 x 0.53, lower 1.70 x 0.28.
const UP = { w: 1.70, h: .53 }, LO = { w: 1.70, h: .28 };
const LAYOUTS = [
  { blocks: [{ u: -.78, v: .2, cols: 6, rows: 4, p: .068 }, { u: -.78, v: -.17, cols: 9, rows: 1, p: .068 }], dials: [[.0, .07, .075], [.2, .07, .075]], screen: [.6, .08, .3, .21], tags: [[-.6, .25, 'TLM 1'], [.1, .19, 'RCV'], [.6, .22, 'SCOPE'], [-.5, -.1, 'SEQ']] },
  { blocks: [{ u: .3, v: .2, cols: 6, rows: 4, p: .068 }, { u: -.22, v: -.17, cols: 8, rows: 1, p: .068 }], dials: [[-.12, .06, .09]], screen: [-.6, .08, .3, .21], tags: [[.5, .25, 'CMD'], [-.12, .2, 'ANT'], [-.6, .22, 'TRACK'], [.2, -.1, 'BAND']] },
];
function panelTex(rnd) {
  return canvasTex(1024, 512, (x, W, H) => {
    const pw = W / 2, sx = pw / UP.w, sy = H * .66 / UP.h;   // upper panel on the top two thirds, lower panel under it
    for (let k = 0; k < 2; k++) {
      const ox = k * pw, L = LAYOUTS[k];
      const g = x.createLinearGradient(ox, 0, ox, H); g.addColorStop(0, '#a3a9ae'); g.addColorStop(1, '#8a9095'); x.fillStyle = g; x.fillRect(ox, 0, pw, H);
      for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '20,20,25'},${rnd() * .06})`; x.fillRect(ox + rnd() * pw, rnd() * H, 1 + rnd() * 3, 1); }
      // seams and screws
      x.strokeStyle = 'rgba(30,32,36,.55)'; x.lineWidth = 3; x.strokeRect(ox + 4, 4, pw - 8, H * .66 - 6); x.strokeRect(ox + 4, H * .66 + 4, pw - 8, H * .34 - 8);
      x.fillStyle = '#5c6166'; for (const [px, py] of [[14, 14], [pw - 14, 14], [14, H * .66 - 14], [pw - 14, H * .66 - 14], [14, H * .66 + 16], [pw - 14, H * .66 + 16], [14, H - 16], [pw - 14, H - 16]]) { x.beginPath(); x.arc(ox + px, py, 4, 0, 6.283); x.fill(); }
      const P = (u, v) => [ox + (u + UP.w / 2) * sx, (UP.h / 2 - v) * sy];
      x.font = 'bold 15px ui-monospace, Menlo, monospace'; x.textBaseline = 'middle';
      for (const b of L.blocks) {
        const [ax, ay] = P(b.u - .045, b.v + .045), w = (b.cols * b.p + .02) * sx, h = (b.rows * b.p + .02) * sy;
        x.fillStyle = 'rgba(40,42,46,.25)'; x.fillRect(ax, ay, w, h); x.strokeStyle = '#2a2c30'; x.lineWidth = 2; x.strokeRect(ax, ay, w, h);
        for (let c = 0; c < b.cols; c++) { const [cx] = P(b.u + c * b.p, 0); x.fillStyle = '#222'; x.font = '9px ui-monospace, monospace'; x.fillText(String(c + 1), cx - 3, ay - 6); }
      }
      for (const [u, v, r] of L.dials) { const [cx, cy] = P(u, v); x.fillStyle = '#3a3d42'; x.beginPath(); x.arc(cx, cy, r * sx * 1.28, 0, 6.283); x.fill(); }
      const [scx, scy] = P(L.screen[0] - L.screen[2] / 2 - .02, L.screen[1] + L.screen[3] / 2 + .02); x.fillStyle = '#1b1d20'; x.fillRect(scx, scy, (L.screen[2] + .04) * sx, (L.screen[3] + .04) * sy);
      for (const [u, v, s] of L.tags) { const [tx, ty] = P(u, v); x.font = 'bold 13px ui-monospace, Menlo, monospace'; const w = x.measureText(s).width + 10; x.fillStyle = '#f1efe6'; x.fillRect(tx - w / 2, ty - 9, w, 18); x.fillStyle = '#16171a'; x.fillText(s, tx - w / 2 + 5, ty + 1); }
      // lower panel: a strip of tags under the toggles
      x.font = 'bold 11px ui-monospace, monospace';
      for (let i = 0; i < 8; i++) { const tx = ox + 50 + i * 58, ty = H * .66 + 60; x.fillStyle = '#efece2'; x.fillRect(tx - 18, ty, 36, 14); x.fillStyle = '#111'; x.fillText(['PWR', 'TX', 'RX', 'ANT', 'CAL', 'REC', 'MON', 'AUX'][i], tx - 14, ty + 7); }
      x.fillStyle = '#c8202a'; x.fillRect(ox + pw - 120, H - 42, 90, 22); x.fillStyle = '#fff'; x.font = 'bold 12px ui-monospace, monospace'; x.fillText('DESK ' + (k ? 'B' : 'A'), ox + pw - 108, H - 31);   // [ph] generic plate
    }
  });
}
function cabinetTex(rnd) {   // the lower doors: grey steel, two doors with a pull, a vent, a small plate
  return canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#8f9599'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .05})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1); }
    x.strokeStyle = 'rgba(30,32,36,.7)'; x.lineWidth = 3; x.strokeRect(8, 8, w / 2 - 12, h - 16); x.strokeRect(w / 2 + 4, 8, w / 2 - 12, h - 16);
    x.fillStyle = '#4a4e52'; x.fillRect(w / 2 - 22, h / 2 - 18, 8, 36); x.fillRect(w / 2 + 14, h / 2 - 18, 8, 36);
    x.fillStyle = '#5a5f63'; for (let i = 0; i < 7; i++) x.fillRect(40, 30 + i * 9, 120, 4);
    x.fillStyle = '#e9e5d8'; x.fillRect(w - 150, 30, 100, 18); x.fillStyle = '#222'; x.font = 'bold 11px ui-monospace, monospace'; x.fillText('UNIT  ' + (rnd() * 90 + 10 | 0), w - 142, 43);
  });
}
function dialTex() {   // a cream meter face with a red zone
  return canvasTex(256, 256, (x, w) => {
    const c = w / 2; x.fillStyle = '#efe9d8'; x.beginPath(); x.arc(c, c, c - 2, 0, 6.283); x.fill();
    x.strokeStyle = '#c62a22'; x.lineWidth = 10; x.beginPath(); x.arc(c, c, c * .72, -Math.PI * .25, Math.PI * .05); x.stroke();
    x.strokeStyle = '#1a1a1a'; x.fillStyle = '#1a1a1a'; x.font = 'bold 22px ui-monospace, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i <= 50; i++) { const a = -Math.PI * 1.25 + i / 50 * Math.PI * 1.5, r0 = i % 5 ? c * .78 : c * .7; x.lineWidth = i % 5 ? 2 : 4; x.beginPath(); x.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); x.lineTo(c + Math.cos(a) * c * .86, c + Math.sin(a) * c * .86); x.stroke(); if (!(i % 10)) x.fillText(String(i / 5), c + Math.cos(a) * c * .55, c + Math.sin(a) * c * .55); }
    x.fillStyle = '#333'; x.beginPath(); x.arc(c, c, 10, 0, 6.283); x.fill();
  });
}
function reelTex() {   // a tape reel seen face on: a pack of brown tape, an aluminium flange with three windows
  const t = canvasTex(256, 256, (x, w) => {
    const c = w / 2; x.clearRect(0, 0, w, w);
    x.fillStyle = '#3a2416'; x.beginPath(); x.arc(c, c, c * .82, 0, 6.283); x.fill();
    for (let r = c * .3; r < c * .82; r += 2) { x.strokeStyle = `rgba(90,60,40,${.2 + Math.random() * .3})`; x.lineWidth = 1; x.beginPath(); x.arc(c, c, r, 0, 6.283); x.stroke(); }
    x.fillStyle = '#c9ccd0'; x.beginPath(); x.arc(c, c, c - 1, 0, 6.283); x.arc(c, c, c * .9, 0, 6.283, true); x.fill();
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#b9bcc0';
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283; x.save(); x.translate(c, c); x.rotate(a); x.fillRect(-9, -c * .9, 18, c * .6); x.restore(); }
    x.fillStyle = '#d8dadd'; x.beginPath(); x.arc(c, c, c * .26, 0, 6.283); x.fill(); x.fillStyle = '#222'; x.beginPath(); x.arc(c, c, c * .08, 0, 6.283); x.fill();
  });
  return t;
}
// A reconstructed period photograph: never a real one. Line-drawn consoles in perspective and faceless operators,
// faded colour, grain, a white border. kind 0 is the room, kind 1 an operator with a headset at the desk.
function photoTex(kind, rnd) {
  return canvasTex(512, 360, (x, w, h) => {
    x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, w, h);
    const m = 18, iw = w - m * 2, ih = h - m * 2; x.save(); x.beginPath(); x.rect(m, m, iw, ih); x.clip();
    const g = x.createLinearGradient(0, m, 0, h); g.addColorStop(0, kind ? '#8fa0a4' : '#a7b0a8'); g.addColorStop(1, kind ? '#5d625e' : '#6e6a5e'); x.fillStyle = g; x.fillRect(m, m, iw, ih);
    const ink = 'rgba(40,38,34,.85)', steel = '#b9bdb6', lit = ['#f6f0c8', '#f2b25a', '#9fe0a8', '#a8c8f0'];
    if (!kind) {
      // two rows of consoles running away to the back wall
      for (const row of [0, 1]) {
        const y0 = 200 + row * 70, s = 1 - row * .3;
        x.fillStyle = steel; x.beginPath(); x.moveTo(40, y0); x.lineTo(470, y0 - 50 * s); x.lineTo(470, y0 - 50 * s - 60 * s); x.lineTo(40, y0 - 80 * s); x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = 1.5; x.stroke();
        for (let i = 0; i < 40; i++) { const t = i / 40, px = 50 + t * 410, py = y0 - 70 * s + t * 25 * s + (i % 2) * 8 * s; x.fillStyle = lit[(i * 7) % 4]; x.fillRect(px, py, 5 * s + 2, 4 * s + 2); }
      }
      // operators, seen from behind: no faces
      for (const [px, py, sc] of [[110, 250, 1], [230, 238, 1], [350, 226, .95], [180, 176, .7], [300, 168, .66]]) { x.fillStyle = 'rgba(30,30,32,.92)'; x.beginPath(); x.arc(px, py - 52 * sc, 15 * sc, 0, 6.283); x.fill(); x.beginPath(); x.ellipse(px, py - 10 * sc, 32 * sc, 36 * sc, 0, Math.PI, 0); x.fill(); x.fillStyle = '#e8e6df'; x.beginPath(); x.ellipse(px, py - 6 * sc, 28 * sc, 26 * sc, 0, Math.PI, 0); x.fill(); }
      x.fillStyle = 'rgba(255,255,240,.35)'; for (let i = 0; i < 6; i++) x.fillRect(40 + i * 75, 36, 46, 10);
    } else {
      x.fillStyle = steel; x.fillRect(m, 160, iw, 220); x.strokeStyle = ink; x.lineWidth = 2; x.strokeRect(m + 10, 170, iw - 20, 90);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 18; c++) { x.fillStyle = lit[(r * 5 + c * 3) % 4]; if ((r + c) % 3) x.fillRect(240 + c * 13, 182 + r * 16, 9, 9); }
      for (const [cx, cy] of [[90, 215], [160, 215]]) { x.fillStyle = '#efe9d8'; x.beginPath(); x.arc(cx, cy, 26, 0, 6.283); x.fill(); x.strokeStyle = ink; x.stroke(); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 15, cy - 14); x.stroke(); }
      for (const cx of [380, 450]) { x.strokeStyle = ink; x.lineWidth = 3; x.beginPath(); x.arc(cx, 90, 34, 0, 6.283); x.stroke(); x.beginPath(); x.arc(cx, 90, 8, 0, 6.283); x.stroke(); }
      x.fillStyle = 'rgba(26,26,28,.94)'; x.beginPath(); x.arc(210, 120, 30, 0, 6.283); x.fill(); x.beginPath(); x.ellipse(205, 210, 70, 80, 0, Math.PI, 0); x.fill();
      x.strokeStyle = 'rgba(26,26,28,.94)'; x.lineWidth = 6; x.beginPath(); x.arc(210, 118, 36, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); x.fillRect(240, 116, 10, 18);
      x.fillStyle = '#e9e7e0'; x.beginPath(); x.ellipse(205, 214, 62, 64, 0, Math.PI, 0); x.fill();
    }
    // make it read as an old print: soften it (down and up again), take most of the colour out, warm it, lift the
    // blacks, then grain and a soft vignette
    const sm = document.createElement('canvas'); sm.width = 140; sm.height = 98; sm.getContext('2d').drawImage(x.canvas, m, m, iw, ih, 0, 0, 140, 98);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(sm, 0, 0, 140, 98, m, m, iw, ih);
    x.globalCompositeOperation = 'saturation'; x.fillStyle = 'hsl(30, 14%, 50%)'; x.fillRect(m, m, iw, ih);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = '#dcc6a4'; x.fillRect(m, m, iw, ih);
    x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(58,48,38,.55)'; x.fillRect(m, m, iw, ih);
    x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${rnd() > .5 ? '255,248,236' : '24,18,12'},${rnd() * .16})`; x.fillRect(m + rnd() * iw, m + rnd() * ih, 1.2, 1.2); }
    for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(255,250,240,${rnd() * .12})`; x.lineWidth = .6; x.beginPath(); const sx0 = m + rnd() * iw, sy0 = m + rnd() * ih; x.moveTo(sx0, sy0); x.lineTo(sx0 + (rnd() - .5) * 30, sy0 + rnd() * 40); x.stroke(); }
    const v = x.createRadialGradient(w / 2, h / 2, ih * .3, w / 2, h / 2, iw * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,20,10,.45)'); x.fillStyle = v; x.fillRect(m, m, iw, ih);
    x.restore();
  });
}
function plaqueTex() {   // [ph] the plaque's words, for Astra
  return canvasTex(512, 360, (x, w, h) => {
    x.fillStyle = '#f2efe6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a2a2a'; x.lineWidth = 2; x.strokeRect(14, 14, w - 28, h - 28);
    x.fillStyle = '#1b1b1b'; x.font = 'bold 30px Georgia, serif'; x.fillText('THE DESK', 40, 78);
    x.font = '20px Georgia, serif';
    ['A ground-station desk of the kind that', 'sent the first commands up and wrote', 'down whatever came back.', '', 'Photographs reconstructed for this room.'].forEach((l, i) => x.fillText(l, 40, 130 + i * 34));
    x.font = '14px ui-monospace, monospace'; x.fillStyle = '#555'; x.fillText('SKY NODE · 45F', 40, h - 40);
  });
}
function keyTex() {   // the TX key's cap
  return canvasTex(128, 128, (x, w) => { x.fillStyle = '#ffb21e'; x.fillRect(0, 0, w, w); x.strokeStyle = '#7a3e00'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, w - 12); x.fillStyle = '#3a1a00'; x.font = 'bold 54px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TX', w / 2, w / 2 + 3); });
}

// ---------- shaders ----------
const screenFS = `
uniform float uTime; uniform float uMotion; uniform float uSend; uniform float uReply; varying vec2 vUv; varying float vSeed;
${GLSL_NOISE}
void main(){
  vec2 p = vUv; float t = uTime * uMotion;
  vec2 c = p * 2.0 - 1.0; float frame = smoothstep(1.0, .86, max(abs(c.x), abs(c.y) * 1.08));
  float y = .5 + .22 * sin(p.x * (8.0 + vSeed * 14.0) + t * (1.4 + vSeed * 2.0)) * (.6 + .4 * sin(t * .7 + vSeed * 9.0)) + .05 * (vnoise(vec2(p.x * 40.0, t * 3.0)) - .5);
  y += uReply * .25 * sin(p.x * 60.0 - t * 12.0) * exp(-abs(p.x - fract(t * .5)) * 6.0);
  float tr = smoothstep(.03, .0, abs(p.y - y));
  float grid = (step(.97, fract(p.x * 8.0)) + step(.96, fract(p.y * 6.0))) * .12;
  float sweep = uSend * smoothstep(.04, .0, abs(p.x - fract(t * .9)));
  float scan = .78 + .22 * sin(p.y * 300.0);
  vec3 col = vec3(.12, 1.0, .45) * (tr * 1.6 + grid + sweep * 1.4 + .05) * scan;
  col = mix(col, vec3(.4, .7, 1.0) * (tr * 1.6 + grid), uReply * .7);
  gl_FragColor = vec4(col * frame, 1.0);
  ${OUT}
}`;
const galaxyFS = `
uniform float uTime; uniform float uMotion; uniform float uReply; uniform float uHue; uniform float uTune; varying vec2 vUv;
${GLSL_NOISE}
vec3 hue(vec3 c, float h){ const vec3 k = vec3(.57735); float co = cos(h * 6.283); return c * co + cross(k, c) * sin(h * 6.283) + k * dot(k, c) * (1.0 - co); }
void main(){
  vec2 p = (vUv - .5) * vec2(2.3, 1.0); float t = uTime * uMotion * .04;
  float r = length(p - vec2(.15, -.05));
  vec2 w = vec2(fbm(p * 1.6 + vec2(t, -t)), fbm(p * 1.6 + vec2(-t * .7, t * 1.2) + 5.2));
  float f = fbm(p * 2.2 + w * 1.9);
  float g = fbm(p * 4.2 - w * 1.3 + 3.1);
  vec3 col = vec3(.0, .02, .16);
  col = mix(col, vec3(.0, .2, .85), smoothstep(.28, .46, f));
  col = mix(col, vec3(.02, .78, .3), smoothstep(.44, .6, f));
  col = mix(col, vec3(.8, .92, .06), smoothstep(.58, .72, f));
  col = mix(col, vec3(1.0, .6, .05), smoothstep(.7, .82, f) * .6);
  col = mix(col, vec3(.0, .55, .95), smoothstep(.62, .8, g) * (1.0 - smoothstep(.55, .7, f)) * .7);
  col *= .5 + .55 * smoothstep(.25, .75, f);
  float ring = uReply * smoothstep(.06, .0, abs(r - fract(uTime * .35) * 1.3)) * 1.5;
  col += vec3(.6, .85, 1.0) * ring;
  col = hue(col, uHue);
  float edge = smoothstep(.0, .05, vUv.x) * smoothstep(1.0, .95, vUv.x) * smoothstep(.0, .06, vUv.y) * smoothstep(1.0, .94, vUv.y);
  gl_FragColor = vec4(col * edge * .9 * (1.0 + uReply * .4), 1.0);
  ${OUT}
}`;
const terrainFS = `
uniform float uTime; uniform float uMotion; uniform float uTune; varying vec2 vUv;
${GLSL_NOISE}
void main(){
  vec2 p = vUv - .5; float r = length(p) * 2.0; float t = uTime * uMotion * .03;
  float h = fbm(p * 3.2 + vec2(t, t * .6));
  h = mix(h, 1.0 - r * .9, uTune);
  float lines = smoothstep(.41, .49, abs(fract(h * 9.0) - .5));
  vec3 col = mix(vec3(.05, .25, 1.0), vec3(.1, 1.0, .6), smoothstep(.3, .55, h));
  col = mix(col, vec3(1.0, .85, .2), smoothstep(.55, .7, h)); col = mix(col, vec3(1.0, .2, .7), smoothstep(.68, .85, h));
  float fill = .06 + .08 * smoothstep(.4, .8, h);
  float a = smoothstep(1.0, .7, r);
  gl_FragColor = vec4(col * (lines * .5 + fill * .8) * a, 1.0);
  ${OUT}
}`;
const beamFS = `uniform float uTime; uniform float uBeam; varying vec2 vUv; void main(){ float s = abs(sin(vUv.x * 6.283 * 2.0)); float edge = pow(1.0 - s, 3.0) * .7 + .1; float fl = .55 + .45 * smoothstep(.6, 1.0, sin(vUv.y * 30.0 - uTime * 18.0)); gl_FragColor = vec4(vec3(.55, .8, 1.3) * uBeam * fl * (1.0 - vUv.y * .6) * edge * .55, 1.0); ${OUT} }`;
const uvVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const instUvVS = 'attribute float aSeed; varying vec2 vUv; varying float vSeed; void main(){ vUv = uv; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }';

// A MeshStandardMaterial whose glow comes from a per-instance "lit" value and the instance colour.
function litMaterial(env, key, base = .3, k = 2.4) {
  const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .32, metalness: 0, envMap: env, envMapIntensity: .6 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit; varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 keyCol = diffuseColor.rgb; diffuseColor.rgb *= ${base.toFixed(2)};`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance = keyCol * vLit * ${k.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

export function buildControlRoom({ group, K, M, env, envFoil = env, q, rnd, shared, interact, proxies, solid, mirror, room }) {
  const hi = q > .5, { cx, cz, R, seg, step, width } = CONSOLE, H = room.h;
  const st = { send: 0, sendT: -1, wait: 0, replyAt: -1, reply: 0, replyT: -1, sent: 0, replies: 0, tune: 0, tuneT: -1, tuned: 0, hue: 0, near: 0, last: 0 };
  const panel = panelTex(rnd); panel.wrapS = T.ClampToEdgeWrapping;
  M.panel = new T.MeshStandardMaterial({ map: panel, roughness: .45, metalness: .3, envMap: env, envMapIntensity: .75 });
  M.cabinet = new T.MeshStandardMaterial({ map: cabinetTex(rnd), roughness: .5, metalness: .35, envMap: env, envMapIntensity: .7 });
  M.consoleDark = new T.MeshStandardMaterial({ color: '#2b2e33', roughness: .6, metalness: .5, envMap: env, envMapIntensity: .4 });
  M.consoleSteel = new T.MeshStandardMaterial({ color: '#9ca2a8', roughness: .38, metalness: .5, envMap: env, envMapIntensity: .9 });
  M.desk = new T.MeshPhysicalMaterial({ color: '#8c9298', roughness: .16, metalness: .55, clearcoat: .8, clearcoatRoughness: .08, envMap: env, envMapIntensity: .9 });

  // ---------- the arc: segment frames ----------
  const segs = [];
  const segMatrix = (theta, r = R) => new T.Matrix4().compose(new T.Vector3(cx + Math.sin(theta) * r, 0, cz - Math.cos(theta) * r), new T.Quaternion().setFromEuler(new T.Euler(0, -theta, 0)), new T.Vector3(1, 1, 1));
  const phiLo = Math.atan2(.17, .225), phiUp = Math.atan2(.11, .52);
  const upLocal = new T.Matrix4().compose(new T.Vector3(0, 1.262, -.255), new T.Quaternion().setFromEuler(new T.Euler(-phiUp, 0, 0)), new T.Vector3(1, 1, 1));
  const loLocal = new T.Matrix4().compose(new T.Vector3(0, .8875, -.115), new T.Quaternion().setFromEuler(new T.Euler(-phiLo, 0, 0)), new T.Vector3(1, 1, 1));
  const faceUV = (g, k, lower) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (k + uv.getX(i)) / 2, lower ? uv.getY(i) * .34 : .34 + uv.getY(i) * .66); return g; };
  function addSegment(m4, k, w = width) {
    K(M.consoleDark, boxAt(0, .045, -.33, w, .09, .54), m4);
    K(M.cabinet, new T.PlaneGeometry(w - .02, .62).translate(0, .41, .002), m4);
    K(M.consoleSteel, boxAt(0, .41, -.31, w, .64, .62), m4);
    K(M.desk, new T.BoxGeometry(w, .035, .42).rotateX(.06).translate(0, .755, .17), m4);
    K(M.consoleDark, boxAt(0, .735, .375, w, .05, .02), m4);
    K(M.consoleSteel, boxAt(0, .9, -.3, w, .26, .5), m4);
    K(M.consoleSteel, boxAt(0, 1.13, -.44, w, .84, .36), m4);
    K(M.consoleSteel, boxAt(0, 1.535, -.465, w, .03, .34), m4);
    K(M.consoleDark, boxAt(0, 1.52, -.29, w, .03, .04), m4);
    K(M.panel, faceUV(new T.PlaneGeometry(w - .04, .28), k, true).applyMatrix4(loLocal), m4);
    K(M.panel, faceUV(new T.PlaneGeometry(w - .04, .53), k, false).applyMatrix4(upLocal), m4);
    for (const s of [-1, 1]) K(M.consoleDark, boxAt(s * (w / 2 - .01), .78, -.12, .02, .06, .5), m4);
    segs.push({ m4, k, up: m4.clone().multiply(upLocal), lo: m4.clone().multiply(loLocal), w });
  }
  for (let i = 0; i < seg; i++) {
    const theta = (i - (seg - 1) / 2) * step, m4 = segMatrix(theta); addSegment(m4, i % 2);
    const b = new T.Box3(); for (const [lx, lz] of [[-.93, -.62], [.93, -.62], [-.93, .37], [.93, .37]]) b.expandByPoint(new T.Vector3(lx, 0, lz).applyMatrix4(m4)); solid(b.min.x, b.max.x, b.min.z, b.max.z);
  }
  // the curved back of the desk and its end panels
  const span = step * seg;
  K(M.consoleSteel, new T.CylinderGeometry(R + .63, R + .63, 1.52, 48, 1, true, Math.PI - span / 2, span).translate(cx, .76, cz));
  for (const s of [-1, 1]) { const th = s * span / 2, m4 = segMatrix(th); K(M.consoleDark, boxAt(s * .01, .77, -.2, .03, 1.54, 1.0), m4); }
  // a second, straight desk of three sections under the photographs (the alcove), facing into the room
  const alcove = [];
  for (let i = 0; i < 3; i++) { const z = -66.4 - i * 1.86, m4 = new T.Matrix4().compose(new T.Vector3(10.85, 0, z), new T.Quaternion().setFromEuler(new T.Euler(0, -Math.PI / 2, 0)), new T.Vector3(1, 1, 1)); addSegment(m4, (i + 1) % 2); alcove.push(segs.at(-1)); }
  solid(10.1, 11.9, -71.2, -65.4);

  // ---------- tape units and meter racks at both ends ----------
  const rackTex = canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#93999d'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * .05})`; x.fillRect(rnd() * w, rnd() * h, 3, 1); } x.strokeStyle = '#2a2c30'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#2b2e33'; x.fillRect(30, 250, w - 60, 46); x.fillStyle = '#c9ccd0'; x.fillRect(110, 258, 36, 30); x.fillStyle = '#e8e4d6'; x.fillRect(40, 320, 80, 16); x.fillRect(136, 320, 80, 16); x.fillStyle = '#111'; x.font = 'bold 11px ui-monospace, monospace'; x.fillText('REC', 66, 332); x.fillText('PLAY', 160, 332); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { x.fillStyle = '#5a5f63'; x.fillRect(36 + c * 32, 360 + r * 34, 22, 22); } });
  M.rack = new T.MeshStandardMaterial({ map: rackTex, roughness: .5, metalness: .4, envMap: env, envMapIntensity: .5 });
  const reels = [], racks = [];
  for (const s of [-1, 1]) {
    const th = s * (span / 2 + .13), m4 = segMatrix(th, R + .05);
    K(M.consoleSteel, boxAt(0, .9, -.3, .78, 1.8, .62), m4); K(M.rack, new T.PlaneGeometry(.74, 1.48).translate(0, 1.04, .012), m4); K(M.consoleDark, boxAt(0, 1.82, -.3, .8, .04, .64), m4);
    const p = new T.Vector3().setFromMatrixPosition(m4); solid(p.x - .5, p.x + .5, p.z - .5, p.z + .5);
    racks.push(m4);
    if (s < 0) for (const dx of [-.19, .19]) reels.push(m4.clone().multiply(new T.Matrix4().makeTranslation(dx, 1.5, .025)));
  }
  const reelMesh = new T.InstancedMesh(new T.CircleGeometry(.165, 40), new T.MeshStandardMaterial({ map: reelTex(), transparent: true, alphaTest: .4, roughness: .35, metalness: .6, envMap: env, side: T.DoubleSide }), reels.length);
  reelMesh.name = 'sky-reels'; group.add(reelMesh);

  // ---------- keys: hundreds, one draw ----------
  const keys = [];   // { seg, s (arc position), m4, base color, lit, blink, phase }
  const keyGeo = new T.BoxGeometry(.044, .044, .022, 1, 1, 1).translate(0, 0, .011);
  const addKey = (sg, panelM, u, v, color, si, big = 1) => { const m4 = panelM.clone().multiply(new T.Matrix4().compose(new T.Vector3(u, v, .002), new T.Quaternion(), new T.Vector3(big, big, 1))); keys.push({ seg: si, s: si + (u + .85) / 1.7, m4, color: new T.Color(color), lit: rnd() > .55 ? 1 : 0, blink: rnd() > .9, phase: rnd() * 6.28, flash: 0 }); };
  segs.forEach((sg, si) => {
    const L = LAYOUTS[sg.k];
    for (const b of L.blocks) for (let r = 0; r < b.rows; r++) for (let c = 0; c < b.cols; c++) {
      const col = b.rows === 1 ? KEY_COLORS[(c + si) % 5] : KEY_COLORS[(r * 2 + (c > 2 ? 1 : 0) + si) % 5];
      addKey(sg, sg.up, b.u + c * b.p, b.v - r * b.p, col, si);
    }
    for (let c = 0; c < 6; c++) addKey(sg, sg.lo, .25 + c * .085, -.065, KEY_COLORS[(c + si) % 5], si, 1.35);
  });
  const keyMesh = new T.InstancedMesh(keyGeo, litMaterial(env, 'sky-key'), keys.length); keyMesh.name = 'sky-keys';
  const keyLit = new Float32Array(keys.length); keyMesh.geometry.setAttribute('aLit', new T.InstancedBufferAttribute(keyLit, 1)); keyMesh.geometry.attributes.aLit.setUsage(T.DynamicDrawUsage);
  keys.forEach((kk, i) => { keyMesh.setMatrixAt(i, kk.m4); keyMesh.setColorAt(i, kk.color); });
  keyMesh.computeBoundingSphere(); group.add(keyMesh); mirror(keyMesh);

  // ---------- toggles ----------
  const toggles = [];
  segs.forEach((sg, si) => { for (let i = 0; i < 8; i++) toggles.push({ seg: si, m4: sg.lo.clone().multiply(new T.Matrix4().makeTranslation(-.7 + i * .116, .055, .004)), up: rnd() > .5 ? 1 : 0, a: 0 }); });
  for (const t of toggles) t.a = t.up;
  const nutMesh = new T.InstancedMesh(new T.CylinderGeometry(.013, .015, .012, 12).rotateX(Math.PI / 2).translate(0, 0, .006), M.chrome, toggles.length);
  const leverMesh = new T.InstancedMesh(new T.CylinderGeometry(.0045, .006, .05, 8).translate(0, .025, 0), M.chrome, toggles.length);
  nutMesh.name = 'sky-toggle-nuts'; leverMesh.name = 'sky-toggles';
  toggles.forEach((t, i) => nutMesh.setMatrixAt(i, t.m4));
  group.add(nutMesh, leverMesh);

  // ---------- meters, a clock, needles ----------
  const dials = [];
  segs.forEach((sg, si) => { for (const [u, v, r] of LAYOUTS[sg.k].dials) dials.push({ m4: sg.up.clone().multiply(new T.Matrix4().makeTranslation(u, v, .004)), r, val: .3 + rnd() * .3, target: .4, ph: rnd() * 6.28, clock: false }); });
  racks.forEach((m4, i) => { if (i === 1) for (const [dx, dy] of [[-.17, 1.55], [.17, 1.55], [0, 1.2]]) dials.push({ m4: m4.clone().multiply(new T.Matrix4().makeTranslation(dx, dy, .03)), r: .13, val: .4, target: .4, ph: rnd() * 6, clock: false }); });
  dials[Math.floor(dials.length / 2)].clock = true;
  const faceMesh = new T.InstancedMesh(new T.CircleGeometry(1, 40).translate(0, 0, .001), new T.MeshStandardMaterial({ map: dialTex(), roughness: .25, emissive: '#fff2dc', emissiveMap: null, emissiveIntensity: .25, envMap: env }), dials.length);
  const bezelMesh = new T.InstancedMesh(new T.TorusGeometry(1.06, .07, 8, 40), M.chrome, dials.length);
  const needleCount = dials.length + 1;
  const needleMesh = new T.InstancedMesh(new T.BoxGeometry(.04, 1, .004).translate(0, .5, .006), new T.MeshBasicMaterial({ color: '#1a0d0d' }), needleCount);
  faceMesh.name = 'sky-meters'; bezelMesh.name = 'sky-meter-bezels'; needleMesh.name = 'sky-needles';
  const S = new T.Matrix4(), tmpM = new T.Matrix4(), tq = new T.Quaternion(), tv = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
  dials.forEach((d, i) => { S.makeScale(d.r, d.r, d.r); faceMesh.setMatrixAt(i, tmpM.copy(d.m4).multiply(S)); bezelMesh.setMatrixAt(i, tmpM.copy(d.m4).multiply(S)); });
  group.add(faceMesh, bezelMesh, needleMesh);

  // ---------- small green screens ----------
  const screens = [];
  segs.forEach(sg => { const L = LAYOUTS[sg.k]; screens.push(sg.up.clone().multiply(new T.Matrix4().compose(new T.Vector3(L.screen[0], L.screen[1], .006), new T.Quaternion(), new T.Vector3(L.screen[2], L.screen[3], 1)))); });
  const screenGeo = new T.PlaneGeometry(1, 1); screenGeo.setAttribute('aSeed', new T.InstancedBufferAttribute(Float32Array.from(screens, () => rnd()), 1));
  const screenUni = { ...shared, uSend: { value: 0 }, uReply: { value: 0 } };
  const screenMesh = new T.InstancedMesh(screenGeo, new T.ShaderMaterial({ uniforms: screenUni, vertexShader: instUvVS, fragmentShader: screenFS }), screens.length);
  screens.forEach((m4, i) => screenMesh.setMatrixAt(i, m4)); screenMesh.name = 'sky-scopes'; group.add(screenMesh);

  // ---------- the TX key on the centre desk ----------
  const centre = segs[(seg - 1) / 2];
  const keyMat = new T.MeshStandardMaterial({ map: keyTex(), emissiveMap: null, emissive: '#ff9a10', emissiveIntensity: .9, roughness: .3, envMap: env });
  keyMat.emissiveMap = keyMat.map;
  const tx = new T.Mesh(new T.BoxGeometry(.13, .035, .13), keyMat); tx.name = 'sky-tx-key';
  tx.applyMatrix4(centre.m4.clone().multiply(new T.Matrix4().makeTranslation(0, .79, .2).multiply(new T.Matrix4().makeRotationX(.06))));
  const txGuard = new T.Mesh(new T.BoxGeometry(.2, .012, .2), M.consoleDark); txGuard.applyMatrix4(centre.m4.clone().multiply(new T.Matrix4().makeTranslation(0, .776, .2).multiply(new T.Matrix4().makeRotationX(.06)))); group.add(tx, txGuard);
  const txPos = new T.Vector3().setFromMatrixPosition(tx.matrix);
  const sendItem = { id: 'send', kind: 'send', label: 'Send a signal', x: txPos.x, z: txPos.z + .4, reach: 1.25, proxy: tx };   // [ph]
  tx.userData.item = sendItem; proxies.push(tx); interact.push(sendItem);
  // E beside any other section flips its switches
  segs.forEach((sg, si) => { if (sg === centre) return; const p = new T.Vector3(0, 0, .75).applyMatrix4(sg.m4); interact.push({ id: 'desk' + si, kind: 'desk', label: 'Flip the switches', x: p.x, z: p.z, reach: .85, seg: si }); });   // [ph]

  // ---------- the foil wedge ----------
  // silver, every small facet catching the room its own way; the purple, copper and green come only from the
  // iridescent film where the light hits, never painted on
  const cm = crinkleMaps(rnd), crinkle = cm.normal;
  M.foil = new T.MeshPhysicalMaterial({ color: '#dde0e7', metalness: 1, roughness: 1, roughnessMap: cm.rough, normalMap: crinkle, normalScale: new T.Vector2(1.1, 1.1), iridescence: .85, iridescenceIOR: 1.6, iridescenceThicknessRange: [240, 720], envMap: envFoil, envMapIntensity: 1.45, side: T.DoubleSide });
  const FZ = 5.5, yTop = H - .02, yBot = 3.25, top = [[-7.4, -62.6 + FZ], [7.4, -62.6 + FZ], [7.4, -71.8 + FZ], [-7.4, -71.8 + FZ]], bot = [[-.9, -66.9 + FZ], [.9, -66.9 + FZ], [.9, -67.5 + FZ], [-.9, -67.5 + FZ]];
  const tl = [], foilFaces = [];
  // big draped folds running down the wedge, a second set across them, and only then the small crumple
  const bump = (x, y, z) => .1 * Math.sin(x * 1.35 + z * .8 + Math.sin(y * 1.1) * 1.4) + .05 * Math.sin(x * 2.9 - y * 2.2 + z) * Math.sin(y * 3.1 + x * .6) + .018 * Math.sin(x * 9.7 - y * 7.1 + z * 3.3);
  const tints = [new T.Color('#eef0f6'), new T.Color('#e8c4a8'), new T.Color('#c8b8f0'), new T.Color('#e2e8f2')];
  for (let f = 0; f < 4; f++) {
    const a = new T.Vector3(top[f][0], yTop, top[f][1]), b = new T.Vector3(top[(f + 1) % 4][0], yTop, top[(f + 1) % 4][1]), c = new T.Vector3(bot[(f + 1) % 4][0], yBot, bot[(f + 1) % 4][1]), d = new T.Vector3(bot[f][0], yBot, bot[f][1]);
    const nu = hi ? 56 : 32, nv = hi ? 30 : 22, P = [], C = [], UV = [], I = [];
    const n = new T.Vector3().crossVectors(new T.Vector3().subVectors(b, a), new T.Vector3().subVectors(d, a)).normalize();
    const mid = a.clone().add(b).add(c).add(d).multiplyScalar(.25); if (n.dot(new T.Vector3(mid.x, 0, mid.z + 67.2 - FZ)) < 0) n.negate();   // outward
    const p = new T.Vector3(), e = new T.Vector3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      p.copy(a).lerp(b, u).multiplyScalar(1 - v).add(e.copy(d).lerp(c, u).multiplyScalar(v));
      // the windows sit in a calm band across the front and the sides (v .28 to .56), so the foil folds around them
      const band = f === 2 ? 1 : .02 + .98 * smooth(.13, .21, Math.abs(v - .41));
      const edge = Math.min(u, 1 - u, v, 1 - v) * 8, k = Math.min(1, edge) * band * (1 + .4 * Math.sin(u * 22) * Math.sin(v * 14));
      p.addScaledVector(n, bump(p.x, p.y, p.z) * 2.6 * k + .16 * Math.sin(v * Math.PI) * k);
      P.push(p.x, p.y, p.z); UV.push(u * a.distanceTo(b) / 3.2, v * a.distanceTo(d) / 3.2);
      const w = .5 + .5 * Math.sin(p.x * .6 + p.y * .9 + f) * Math.sin(p.z * .4 - p.y * .5), tc = tints[Math.floor((w * 3.99 + f) % 4)].clone().lerp(tints[(f + 1) % 4], .3 * Math.sin(p.x + p.y));
      C.push(tc.r, tc.g, tc.b);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q0 = j * (nu + 1) + i, q1 = q0 + nu + 1; I.push(q0, q1, q0 + 1, q1, q1 + 1, q0 + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
    tl.push(g); foilFaces.push({ a, b, c, d, n });
  }
  tl.push(new T.BoxGeometry(1.8, .06, .6).translate(0, yBot - .02, -67.2 + FZ));
  const foil = new T.Mesh(merge(tl), M.foil); foil.name = 'sky-foil'; group.add(foil);
  // rows of small recessed windows, across the front face and the two sides
  const wins = [];
  const onFace = (f, u, v) => { const F = foilFaces[f], p = F.a.clone().lerp(F.b, u).multiplyScalar(1 - v).add(F.d.clone().lerp(F.c, u).multiplyScalar(v)); const tx_ = new T.Vector3().subVectors(F.b, F.a).normalize(), m = new T.Matrix4().makeBasis(tx_, new T.Vector3().crossVectors(F.n, tx_), F.n); m.setPosition(p.addScaledVector(F.n, .045)); return m; };
  for (const [v, n0] of [[.34, 15], [.48, 13]]) for (let i = 0; i < n0; i++) { const u = .5 + (i - (n0 - 1) / 2) * (.84 / n0) * (1 - v * .5) / .83; wins.push({ m4: onFace(0, u, v), s: u }); }
  for (const f of [1, 3]) for (let i = 0; i < 5; i++) { const u = .2 + i * .15; wins.push({ m4: onFace(f, u, .36), s: f === 1 ? 1.05 + i * .02 : -.05 - i * .02 }); }
  const frameGeo = merge([boxAt(0, .13, 0, .34, .04, .08), boxAt(0, -.13, 0, .34, .04, .08), boxAt(-.15, 0, 0, .04, .22, .08), boxAt(.15, 0, 0, .04, .22, .08), boxAt(0, 0, -.035, .3, .24, .01)]);
  const winFrame = new T.InstancedMesh(frameGeo, M.blackFrame, wins.length), winPane = new T.InstancedMesh(new T.PlaneGeometry(.26, .22).translate(0, 0, -.028), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), wins.length);
  winFrame.name = 'sky-foil-window-frames'; winPane.name = 'sky-foil-windows';
  // each window also gets a soft warm halo just in front of its frame, so it reads lit even where the bloom is off
  const winHalo = new T.InstancedMesh(new T.PlaneGeometry(.62, .54).translate(0, 0, .05), new T.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), wins.length);
  winHalo.name = 'sky-foil-window-halos';
  wins.forEach((w, i) => { winFrame.setMatrixAt(i, w.m4); winPane.setMatrixAt(i, w.m4); winHalo.setMatrixAt(i, w.m4); w.glow = 1.7 + rnd() * .6; w.c = new T.Color(); w.c.setRGB(1, .3, .06).multiplyScalar(w.glow); winPane.setColorAt(i, w.c); winHalo.setColorAt(i, w.c); });
  group.add(winFrame, winPane, winHalo); mirror(winPane);

  // ---------- orbit rings on wires ----------
  const ringDefs = [];
  const ringSet = (c, radii, cols, tiltMax, spread, setId) => radii.forEach((r, i) => ringDefs.push({ set: setId, c: new T.Vector3(...c), r, color: new T.Color(cols[i % cols.length]), tilt: .45 + rnd() * (tiltMax - .45), ph: rnd() * 6.28, w: (.05 + rnd() * .06) * (rnd() > .5 ? 1 : -1), off: new T.Vector3((rnd() - .5) * spread, (rnd() - .5) * spread * .4, (rnd() - .5) * spread), pulse: 0, n: new T.Vector3(0, 1, 0) }));
  ringSet([cx, 5.05, cz + .4], [3.05, 2.7, 2.35, 2.0, 1.6], RING_COLORS, .95, 1.4, 0);
  ringSet([0, 2.75, -142.6], [1.25, 1.0, .78], ['#2f6bff', '#ff2a3c', '#2bff7a'], 1.1, .5, 1);
  const ringGeo = new T.TorusGeometry(1, hi ? .0115 : .014, hi ? 8 : 6, hi ? 200 : 110);
  const haloGeo = new T.TorusGeometry(1, .04, 6, hi ? 120 : 72);
  const ringMesh = new T.InstancedMesh(ringGeo, new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), ringDefs.length);
  const haloMesh = new T.InstancedMesh(haloGeo, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), ringDefs.length);
  ringMesh.name = 'sky-rings'; haloMesh.name = 'sky-ring-halos';
  for (const m of [ringMesh, haloMesh]) { m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; group.add(m); mirror(m); }
  const wirePos = new Float32Array(ringDefs.length * 12);
  const wires = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(wirePos, 3).setUsage(T.DynamicDrawUsage)), new T.LineBasicMaterial({ color: '#8a8290', transparent: true, opacity: .5 }));
  wires.name = 'sky-ring-wires'; wires.frustumCulled = false; group.add(wires);
  // fat invisible rings to tap
  ringDefs.forEach((d, i) => { if (d.set) return; const p = new T.Mesh(new T.TorusGeometry(d.r, .32, 4, 32)); p.visible = false; p.userData.item = { id: 'ring' + i, kind: 'ring' }; p.userData.ring = i; group.add(p); proxies.push(p); d.proxy = p; });
  // the mark under the rings: stand on it to tune them
  const tuneMark = { id: 'tune', kind: 'tune', label: 'Tune the orbits', x: cx, z: cz + 1.4, reach: 1.05 };   // [ph]
  interact.push(tuneMark);

  // ---------- the floor projection under the rings, the beam ----------
  const terrUni = { ...shared, uTune: { value: 0 } };
  const terrain = new T.Mesh(new T.CircleGeometry(3.1, 64).rotateX(-Math.PI / 2).translate(cx, .014, cz + .9), new T.ShaderMaterial({ uniforms: terrUni, vertexShader: uvVS, fragmentShader: terrainFS, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
  terrain.name = 'sky-floor-projection'; terrain.renderOrder = 2; group.add(terrain);
  const beamUni = { uTime: shared.uTime, uBeam: { value: 0 } };
  const beam = new T.Mesh(new T.CylinderGeometry(.22, .3, H, 24, 1, true).translate(cx, H / 2, cz + .4), new T.ShaderMaterial({ uniforms: beamUni, vertexShader: uvVS, fragmentShader: beamFS, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  beam.name = 'sky-beam'; beam.visible = false; group.add(beam);

  // ---------- the projected cloud field on the west wall ----------
  const galUni = { ...shared, uReply: { value: 0 }, uHue: { value: 0 }, uTune: terrUni.uTune };
  const galaxy = new T.Mesh(new T.PlaneGeometry(13, 5.6).rotateY(Math.PI / 2).translate(-room.w / 2 + .14, 3.65, -52), new T.ShaderMaterial({ uniforms: galUni, vertexShader: uvVS, fragmentShader: galaxyFS }));
  galaxy.name = 'sky-projection'; group.add(galaxy); mirror(galaxy);
  const glow = glowTex();
  const spill = (geo, color, op = 1) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, map: glow, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); m.renderOrder = 2; group.add(m); return m; };
  const galSpill = spill(new T.PlaneGeometry(6, 15).rotateX(-Math.PI / 2).translate(-room.w / 2 + 1.6, .012, -52), new T.Color('#2a6a9a'), .55);

  // ---------- the gold satellite ring on its light box ----------
  M.goldFoil = new T.MeshPhysicalMaterial({ color: '#e0ae4a', metalness: 1, roughness: 1, roughnessMap: cm.rough, normalMap: crinkle, normalScale: new T.Vector2(1.2, 1.2), clearcoat: .4, envMap: env, envMapIntensity: 1.4 });
  const satAt = [9.2, -47.4];
  K(M.lightbox, new T.CylinderGeometry(1.35, 1.38, .07, 48).translate(satAt[0], .035, satAt[1]));
  const satPts = [[.62, 0], [.95, 0], [.98, .03], [.98, .32], [.92, .36], [.66, .36], [.62, .32]].map(([r, y]) => new T.Vector2(r, y));
  const sat = new T.Group(); sat.position.set(satAt[0], .07, satAt[1]); sat.name = 'sky-satellite-ring';
  const satBody = new T.Mesh(new T.LatheGeometry(satPts, hi ? 72 : 40), M.goldFoil); sat.add(satBody);
  const satBits = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; satBits.push(new T.BoxGeometry(.09, .2, .05).translate(0, .18, 1.0).rotateY(a)); satBits.push(new T.CylinderGeometry(.018, .018, .12, 8).rotateX(Math.PI / 2).translate(0, .3, 1.04).rotateY(a + .26)); }
  sat.add(new T.Mesh(merge(satBits), M.chrome)); group.add(sat);
  spill(new T.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2).translate(satAt[0], .075, satAt[1]), new T.Color('#ffe2b0'), .55);
  solid(satAt[0] - 1.4, satAt[0] + 1.4, satAt[1] - 1.4, satAt[1] + 1.4);
  const satItem = { id: 'satellite', kind: 'satellite', label: 'Turn the ring', x: satAt[0], z: satAt[1] + 1.9, reach: 1.2, proxy: satBody };   // [ph]
  satBody.userData.item = satItem; proxies.push(satBody); interact.push(satItem);
  st.satSpin = 0;

  // ---------- the photographs and the plaque, above the alcove desk ----------
  const photoMat = k => new T.MeshStandardMaterial({ map: photoTex(k, rnd), roughness: .55, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: .1 });
  const wallX = room.w / 2 - .14;
  for (const [k, z] of [[0, -66.3], [1, -70.9]]) {
    const pm = photoMat(k); pm.emissiveMap = pm.map;
    const ph = new T.Mesh(new T.PlaneGeometry(1.7, 1.2).rotateY(-Math.PI / 2).translate(wallX - .05, 2.75, z), pm); ph.name = 'sky-photo'; group.add(ph);
    K(M.blackFrame, boxAt(wallX - .02, 2.75, z, .04, 1.32, 1.82));
  }
  const pq = new T.MeshStandardMaterial({ map: plaqueTex(), roughness: .7, emissive: '#ffffff', emissiveIntensity: .1 }); pq.emissiveMap = pq.map;
  const plaque = new T.Mesh(new T.PlaneGeometry(.78, .55).rotateY(-Math.PI / 2).translate(wallX - .03, 2.5, -68.6), pq); group.add(plaque);
  interact.push({ id: 'plaque', kind: 'plaque', label: 'Read the plaque', x: 9.7, z: -68.6, reach: 1.2 });   // [ph]

  // ---------- behaviour ----------
  const violet = new T.Color('#c86bff'), col = new T.Color(), wv = new T.Vector3(), up = new T.Vector3(0, 1, 0), side = new T.Vector3(), Zv = new T.Vector3(0, 0, 1), ringQ = new T.Quaternion(), mtx = new T.Matrix4(), sc = new T.Vector3(), cen = new T.Vector3();
  const sound = { tx: null, rx: null, click: null, tune: null };
  function send() {
    if (st.send || st.wait || st.reply) return false;
    st.send = 1; st.sendT = 0; st.sent++; for (const t of toggles) if (t.seg === (seg - 1) / 2 || rnd() > .5) t.up = 1;
    for (const d of dials) d.target = .85 + rnd() * .1;
    sound.tx?.(); return true;
  }
  function tune() { if (st.tuneT >= 0 && st.tuneT < 2) return false; st.tuneT = 0; st.tuned++; sound.tune?.(ringDefs.filter(d => !d.set).length); return true; }
  function pressKey(i) { const k = keys[i]; if (!k) return null; k.lit = k.lit ? 0 : 1; k.flash = 1; k.blink = false; sound.click?.(k.color); return k.lit; }
  function flipDesk(si) { let n = 0; for (const t of toggles) if (t.seg === si) { t.up = 1 - t.up; n++; } for (const k of keys) if (k.seg === si) { k.lit = rnd() > .45 ? 1 : 0; k.flash = .6; } sound.click?.(null, n); }
  function turnSat() { st.satSpin += Math.PI / 3; sound.sat?.(); }

  function update(dt, t, { player, quiet, inRoom }) {
    const motion = quiet ? .15 : 1;
    // the send and the answer
    if (st.send) {
      st.sendT += dt;
      if (st.sendT > 3.4) { st.send = 0; st.wait = 1; st.replyAt = 5 + rnd() * 3; st.waitT = 0; }
    } else if (st.wait) {
      st.waitT += dt;
      if (st.waitT > st.replyAt) { st.wait = 0; st.reply = 1; st.replyT = 0; st.replies++; st.hue += .17; sound.rx?.(); }
    } else if (st.reply) {
      st.replyT += dt; if (st.replyT > 4.5) { st.reply = 0; for (const d of dials) d.target = .35 + rnd() * .3; }
    }
    if (st.tuneT >= 0) { st.tuneT += dt; if (st.tuneT > 16) st.tuneT = -1; }
    const tuneTarget = st.tuneT >= 0 && st.tuneT < 13 ? 1 : 0;
    st.tune += (tuneTarget - st.tune) * Math.min(1, dt * (tuneTarget ? .9 : .35));
    const sendWave = st.send ? st.sendT * 3.2 : -9, replyWave = st.reply ? (seg + 2) - st.replyT * 3 : -9;
    const replyK = st.reply ? Math.sin(Math.min(1, st.replyT / 4.5) * Math.PI) : 0;
    screenUni.uSend.value = st.send || st.wait ? 1 : 0; screenUni.uReply.value = replyK;
    galUni.uReply.value = replyK; galUni.uHue.value += (st.hue - galUni.uHue.value) * Math.min(1, dt * .6); terrUni.uTune.value = st.tune;
    beamUni.uBeam.value = st.send ? Math.sin(Math.min(1, st.sendT / 3.4) * Math.PI) * 1.2 : 0; beam.visible = beamUni.uBeam.value > .01;
    if (!inRoom) return;
    // keys: the ones that blink, a wave out when sending, a wave home on the answer
    const mid = (seg - 1) / 2;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      let v = k.lit ? 1 : .04;
      if (k.blink && !quiet) v = Math.sin(t * 2.2 + k.phase) > .3 ? 1 : .04;
      const dS = Math.abs(Math.abs(k.s - mid - .5) - sendWave); if (dS < .6) v = Math.max(v, 1.6 * (1 - dS / .6));
      const dR = Math.abs(k.s - replyWave); if (st.reply && dR < .8) v = Math.max(v, 1.4 * (1 - dR / .8));
      if (k.flash > 0) { k.flash = Math.max(0, k.flash - dt * 2); v = Math.max(v, 1 + k.flash); }
      keyLit[i] = v;
    }
    keyMesh.geometry.attributes.aLit.needsUpdate = true;
    // toggles ease to their side
    toggles.forEach((tg, i) => { tg.a += (tg.up - tg.a) * Math.min(1, dt * 14); leverMesh.setMatrixAt(i, mtx.copy(tg.m4).multiply(tmpM.makeRotationX(Math.PI / 2 + .45 - tg.a * .9))); });
    leverMesh.instanceMatrix.needsUpdate = true;
    // needles, and the clock's two hands
    const now = new Date(), hrs = now.getHours() % 12 + now.getMinutes() / 60, mins = now.getMinutes() + now.getSeconds() / 60;
    let ni = 0;
    for (const d of dials) {
      const wob = quiet ? 0 : .03 * Math.sin(t * 3 + d.ph) + .015 * Math.sin(t * 11 + d.ph * 2);
      d.val += (d.target + wob - d.val) * Math.min(1, dt * 2.5);
      if (d.clock) {
        for (const [frac, len] of [[hrs / 12, .55], [mins / 60, .82]]) { mtx.copy(d.m4).multiply(tmpM.makeRotationZ(-frac * 6.283)).multiply(tmpM.makeScale(.13, d.r * len, 1)); needleMesh.setMatrixAt(ni++, mtx); }
      } else { mtx.copy(d.m4).multiply(tmpM.makeRotationZ(Math.PI * .75 - d.val * Math.PI * 1.5)).multiply(tmpM.makeScale(.1, d.r * .8, 1)); needleMesh.setMatrixAt(ni++, mtx); }
    }
    needleMesh.count = ni; needleMesh.instanceMatrix.needsUpdate = true;
    // reels: slow at rest, fast while sending
    const reelSpeed = (st.send ? 9 : st.reply ? -5 : .7) * motion;
    st.reelA = (st.reelA || 0) + dt * reelSpeed;
    reels.forEach((m4, i) => reelMesh.setMatrixAt(i, mtx.copy(m4).multiply(tmpM.makeRotationZ(st.reelA * (i ? 1.3 : 1)))));
    reelMesh.instanceMatrix.needsUpdate = true;
    // foil windows: warm and dim, then lit one by one, then a blue answer running back
    wins.forEach((w, i) => {
      let v = w.glow * (quiet ? 1 : .85 + .15 * Math.sin(t * .7 + i));
      col.setRGB(1, .3, .06);
      if (st.send || st.wait) { const at = .3 + w.s * 2.1; const age = (st.send ? st.sendT : 3.4 + st.waitT) - at; if (age > 0) { v = Math.max(v, 2.4 * Math.exp(-age * .35)); col.setRGB(1, .9, .72); } }
      if (st.reply) { const at = (1 - w.s) * 1.8, age = st.replyT - at; if (age > 0 && age < 2.2) { v = Math.max(v, 2.2 * Math.sin(age / 2.2 * Math.PI)); col.setRGB(.45, .7, 1.2); } }
      winPane.setColorAt(i, col.multiplyScalar(v)); winHalo.setColorAt(i, col);
    });
    winPane.instanceColor.needsUpdate = winHalo.instanceColor.needsUpdate = true;
    // satellite ring turns to its new angle
    sat.rotation.y += (st.satSpin - sat.rotation.y) * Math.min(1, dt * 1.2);
  }
  // the rings run in every room they can be seen from (the window room has its own three)
  function updateRings(dt, t, quiet, near) {
    const k = st.tune, motion = quiet ? 0 : 1;
    let wi = 0;
    ringDefs.forEach((d, i) => {
      const a = d.ph + t * d.w * motion, tilt = d.tilt * (1 - (d.set ? 0 : k)) + (quiet ? 0 : .04 * Math.sin(t * .3 + i));
      d.n.set(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a)).normalize();
      cen.copy(d.c).addScaledVector(d.off, 1 - (d.set ? 0 : k));
      if (!d.set) cen.y += k * (i - 2) * .12;
      ringQ.setFromUnitVectors(Zv, d.n);
      sc.setScalar(d.r); mtx.compose(cen, ringQ, sc); ringMesh.setMatrixAt(i, mtx); haloMesh.setMatrixAt(i, mtx);
      if (d.proxy) { d.proxy.position.copy(cen); d.proxy.quaternion.copy(ringQ); }
      // pulse: sending runs a light from the inner ring outward; tuning shifts every ring toward violet
      let pulse = 0;
      if (st.send && !d.set) { const ord = 4 - i, at = .6 + ord * .35, age = st.sendT - at; if (age > 0) pulse = 2.6 * Math.exp(-age * 1.4); }
      if (st.reply) pulse = Math.max(pulse, .9 * Math.sin(Math.min(1, st.replyT / 4.5) * Math.PI));
      d.pulse = pulse;
      col.copy(d.color).lerp(violet, d.set ? 0 : k * .35).multiplyScalar(1.7 + pulse + (d.set ? .2 : .25 * near));
      ringMesh.setColorAt(i, col); haloMesh.setColorAt(i, col);
      // wires from two opposite points to the ceiling
      side.crossVectors(d.n, up); if (side.lengthSq() < .01) side.set(1, 0, 0); side.normalize();
      const ceil = d.set ? 5.2 : H;
      for (const s of [-1, 1]) { wv.copy(cen).addScaledVector(side, s * d.r); wirePos.set([wv.x, wv.y, wv.z, wv.x, ceil, wv.z], wi); wi += 6; }
    });
    ringMesh.instanceMatrix.needsUpdate = haloMesh.instanceMatrix.needsUpdate = true; ringMesh.instanceColor.needsUpdate = haloMesh.instanceColor.needsUpdate = true;
    wires.geometry.attributes.position.needsUpdate = true;
  }
  return {
    st, keys, keyMesh, toggles, dials, wins, ringDefs, ringMesh, galaxy, galUni, terrain, foil, sat, segs, tx, sound,
    send, tune, pressKey, flipDesk, turnSat, update, updateRings,
    get tuned() { return st.tune; },
  };
}
