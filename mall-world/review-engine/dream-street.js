// dream-street.js — the street outside KT's place. One block, built for how it looks:
// generated brick, stucco, concrete and asphalt, real window and storefront detail, fire escapes,
// palms, street furniture, a low morning sun with shadows, and a limbo version of the same block.
// Everything is generated in code; nothing is downloaded.
import { dressModelY } from './dream-model-y.js?v=1';
import * as T from 'three';

const CX = 870, X0 = 847, X1 = 893, ZN = 5.25, ZC1 = 8.2, ZC2 = 16.2, ZF = 19.2;
export const STREET = { doorOut: [CX - 4, 6.4], doorIn: [CX - 4, 4.3], carSpot: [CX - 0.5, 9.4], turn: CX + 14 };

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const shadeHex = (hex, k) => { const c = new T.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };

export function mountStreet({ scene, world, player, mobile, renderer, carModel, carPaint, getPhase = () => 'day', getDusk = () => false, getLanternRestored = () => false, getViewPosition = () => player.pos, getBlackout = () => false }) {
  const shade = !mobile && !!renderer?.shadowMap.enabled, R = rng(7), root = new T.Group(); scene.add(root);
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  // ---- A morning sky for glass and paint to reflect, and a dome to stand under. Day was a flat silver overcast (KT's footage, 3 Dec 2026); since 28 Dec it has colour: blue overhead, lilac, then peach where the marine layer thins. ----
  const skyFace = (a, b, c) => canvas(64, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, a); gr.addColorStop(.6, b); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const env = new T.CubeTexture([skyFace('#8fb6e8', '#ffe2c0', '#8a8f9a'), skyFace('#7ea4dc', '#e9d6d0', '#8a8f9a'), skyFace('#9cc0f0', '#b9d2f2', '#dfe8f5'), skyFace('#55585f', '#55585f', '#55585f'), skyFace('#86acE2', '#f6dcc4', '#8a8f9a'), skyFace('#80a6dc', '#e2d4d6', '#8a8f9a')]);
  env.colorSpace = T.SRGBColorSpace; env.needsUpdate = true;
  const domeTex = (stops) => tex(canvas(8, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); for (const [o, c] of stops) gr.addColorStop(o, c); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); }));
  const skyDay = domeTex([[0, '#7f9fd0'], [.22, '#a3b9de'], [.36, '#cbc6e2'], [.45, '#eccfd2'], [.5, '#f6d9c4'], [.54, '#ecdccf'], [1, '#e0d6cf']]), skyLimbo = domeTex([[0, '#0d0f14'], [.4, '#1f2026'], [.5, '#5a3324'], [.56, '#2a2422'], [1, '#2a2422']]),
    skyDusk = domeTex([[0, '#1c1638'], [.28, '#3d2a66'], [.4, '#8a3f7a'], [.47, '#e0607a'], [.51, '#f59a55'], [.56, '#3a2738'], [1, '#2a2030']]);   // violet overhead, a coral-orange band on the horizon
  const dome = new T.Mesh(new T.SphereGeometry(140, 24, 16), new T.MeshBasicMaterial({ map: skyDay, side: T.BackSide, fog: false, depthWrite: false })); dome.position.set(CX, 0, 12); dome.renderOrder = -1; dome.visible = false; scene.add(dome);

  // ---- Generated surfaces. Each returns a colour map and a matching bump map. ----
  function surface(size, draw) { const bump = canvas(size, size, () => {}), col = canvas(size, size, (g) => draw(g, bump.getContext('2d'), size)); return { map: tex(col), bumpMap: tex(bump, false) }; }
  const speckle = (g, n, size, colour, a0, a1, r = 1.2) => { for (let i = 0; i < n; i++) { g.fillStyle = colour; g.globalAlpha = a0 + R() * (a1 - a0); g.fillRect(R() * size, R() * size, R() * r + .4, R() * r + .4); } g.globalAlpha = 1; };
  const brick = (base, mortar) => surface(512, (g, b, s) => {
    g.fillStyle = mortar; g.fillRect(0, 0, s, s); b.fillStyle = '#3a3a3a'; b.fillRect(0, 0, s, s);
    const rows = 26, bh = s / rows, bw = s / 9;
    for (let r = 0; r < rows; r++) for (let c = -1; c < 10; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0), k = (R() - .5) * .16 + (R() < .06 ? -.14 : 0);
      g.fillStyle = shadeHex(base, k); g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      b.fillStyle = `rgb(${190 + R() * 50 | 0},${190 + R() * 50 | 0},${190 + R() * 50 | 0})`; b.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      if (R() < .25) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x + 1.5, r * bh + bh * .55, bw - 3, bh * .4); }
    }
    speckle(g, 5000, s, '#000', .02, .09); speckle(g, 2500, s, '#fff', .02, .07);
  });
  const stucco = (base) => surface(512, (g, b, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s); b.fillStyle = '#808080'; b.fillRect(0, 0, s, s);
    speckle(g, 16000, s, '#000', .01, .05, 2); speckle(g, 12000, s, '#fff', .01, .06, 2); speckle(b, 14000, s, '#fff', .05, .3, 2.5); speckle(b, 14000, s, '#000', .05, .3, 2.5);
    for (let i = 0; i < 14; i++) { const x = R() * s, gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, 'rgba(60,45,35,.045)'); gr.addColorStop(1, 'rgba(60,45,35,0)'); g.fillStyle = gr; g.fillRect(x, 0, 20 + R() * 60, s); }   // rain streaks
  });
  const concrete = surface(512, (g, b, s) => {
    g.fillStyle = '#b9b3aa'; g.fillRect(0, 0, s, s); b.fillStyle = '#909090'; b.fillRect(0, 0, s, s);
    speckle(g, 22000, s, '#000', .02, .07, 2); speckle(g, 12000, s, '#fff', .02, .07, 2); speckle(b, 16000, s, '#000', .1, .35, 2);
    for (const gg of [g, b]) { gg.strokeStyle = gg === g ? 'rgba(60,56,50,.75)' : '#111'; gg.lineWidth = 3; for (const p of [0, s / 2]) { gg.beginPath(); gg.moveTo(p, 0); gg.lineTo(p, s); gg.moveTo(0, p); gg.lineTo(s, p); gg.stroke(); } }
    for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(40,36,32,.5)'; g.lineWidth = 1; g.beginPath(); let x = R() * s, y = R() * s; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - .5) * 60; y += (R() - .3) * 40; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(30,28,26,${.12 + R() * .2})`; g.beginPath(); g.arc(R() * s, R() * s, 2 + R() * 5, 0, 7); g.fill(); }                 // old gum
  });
  const asphalt = surface(512, (g, b, s) => {
    g.fillStyle = '#2f3034'; g.fillRect(0, 0, s, s); b.fillStyle = '#707070'; b.fillRect(0, 0, s, s);
    speckle(g, 30000, s, '#fff', .02, .1, 1.6); speckle(g, 20000, s, '#000', .04, .18, 2); speckle(b, 30000, s, '#fff', .1, .4, 2); speckle(b, 20000, s, '#000', .1, .4, 2);
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(20,20,22,${.25 + R() * .2})`; g.fillRect(R() * s, R() * s, 60 + R() * 120, 40 + R() * 90); }                         // patches
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(8,8,10,.8)'; g.lineWidth = 2 + R() * 2; g.beginPath(); let x = R() * s, y = R() * s; g.moveTo(x, y); for (let k = 0; k < 10; k++) { x += (R() - .5) * 70; y += (R() - .5) * 70; g.lineTo(x, y); } g.stroke(); }   // tar snakes
  });
  const M = (o) => new T.MeshStandardMaterial({ roughness: .85, ...o });
  const mats = {
    brickRed: M({ ...brick('#9a4a37', '#b9ab9c'), bumpScale: 1.4 }), brickTan: M({ ...brick('#b98d68', '#cfc3b2'), bumpScale: 1.4 }), brickDark: M({ ...brick('#6a3a30', '#8f8479'), bumpScale: 1.4 }),
    stuccoCream: M({ ...stucco('#ead9c2'), bumpScale: .6 }), stuccoPink: M({ ...stucco('#e6bfb2'), bumpScale: .6 }), stuccoSage: M({ ...stucco('#b9c4ae'), bumpScale: .6 }), stuccoWhite: M({ ...stucco('#f0ece4'), bumpScale: .6 }),
    walk: M({ ...concrete, bumpScale: .8, roughness: .9 }), road: M({ ...asphalt, bumpScale: 1, roughness: .78 }),
    glass: new T.MeshStandardMaterial({ color: '#18222c', roughness: .05, metalness: .9, envMap: env, envMapIntensity: 1.5 }),
    glassLit: new T.MeshStandardMaterial({ color: '#3a2c1c', roughness: .2, emissive: '#ffcf8a', emissiveIntensity: .55 }),
    iron: M({ color: '#1b1b1e', roughness: .55, metalness: .6 }), stone: M({ color: '#d8d0c2' }), curb: M({ color: '#a9a49b' }), leaf: M({ color: '#3b6634', side: T.DoubleSide }), leaf2: M({ color: '#587a3a', side: T.DoubleSide }),
    hedge: M({ ...surface(256, (g, b, sz) => { g.fillStyle = '#2f5230'; g.fillRect(0, 0, sz, sz); b.fillStyle = '#666'; b.fillRect(0, 0, sz, sz); speckle(g, 5000, sz, '#5d8a45', .3, .9, 5); speckle(g, 4000, sz, '#16301a', .3, .9, 5); speckle(b, 6000, sz, '#fff', .2, .8, 5); speckle(b, 6000, sz, '#000', .2, .8, 5); }), bumpScale: 2, roughness: 1 }),
  };
  const tile = { brickRed: 2, brickTan: 2, brickDark: 2, stuccoCream: 3, stuccoPink: 3, stuccoSage: 3, stuccoWhite: 3, walk: 3, road: 4 };
  const box = (parent, w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o; };
  const slab = (parent, w, h, key, x, y, z, rx = 0) => {                                   // a textured plane whose texture keeps real-world scale
    const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv, t = tile[key]; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / t, uv.getY(i) * h / t);
    const o = new T.Mesh(g, mats[key]); o.position.set(x, y, z); o.rotation.x = rx; parent.add(o); return o;
  };
  const signTex = (text, bg, fg) => tex(canvas(512, 96, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 96); g.fillStyle = fg; g.font = '600 54px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const spaced = text.split('').join(' '); g.fillText(spaced, 256, 50, 470); speckle(g, 900, 512, bg, .2, .6, 2);
  }));
  const stripes = (a, b) => tex(canvas(64, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 8, 0, 8, 64); } }));
  const grime = new T.MeshBasicMaterial({ map: tex(canvas(8, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(30,24,20,0)'); gr.addColorStop(1, 'rgba(30,24,20,.5)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 64); })), transparent: true, depthWrite: false });

  // ---- Dusk (3 Dec 2026): the real street at its most beautiful, once the ground has been held. Neon tubes over the
  // shop signs in three chosen colours, a glow on the wet ground under each, cool white lamps, one big sign over the street.
  // Our own art and names; the idea of a sunset-and-neon city is the only thing borrowed. ----
  const NEON = ['#ff4fa3', '#3ff0e0', '#ff8a5c'], neon = [], wet = [], painted = [];
  const glowTex = (text, colour, w = 512, h = 96, font = 54) => tex(canvas(w, h, (g) => {
    g.font = `600 ${font}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = text.split('').join(' ');
    for (const [blur, a] of [[22, .9], [10, 1], [0, 1]]) { g.shadowColor = colour; g.shadowBlur = blur; g.globalAlpha = a; g.fillStyle = blur ? colour : '#fff6fb'; g.fillText(t, w / 2, h / 2 + 2, w - 40); }
  }));
  const streak = (colour) => tex(canvas(16, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, colour); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.globalAlpha = .9; g.fillRect(0, 0, 16, 128); }));
  const additive = (map, opacity = 1) => new T.MeshBasicMaterial({ map, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  let neonN = 0, lanternWindow;
  const lanternGlass = new T.MeshBasicMaterial({color:'#ffcb80',toneMapped:false});
  function addNeon(g, text, w, far) {
    const c = NEON[neonN++ % 3], face = new T.Mesh(new T.PlaneGeometry(Math.min(w - 1.2, 5.6), .62), additive(glowTex(text, c)));
    face.position.set(w / 2, 3.33, .2); face.visible = false; g.add(face); neon.push(face);
    const pool = new T.Mesh(new T.PlaneGeometry(Math.min(w - 1.6, 4.6), 7), additive(streak(c), .32)); pool.rotation.x = -Math.PI / 2; pool.position.set(w / 2, .18, 3.6); pool.visible = false; g.add(pool); wet.push(pool);   // the sign smeared across wet pavement and kerb
  }

  // ---- One building. Local space: facade faces +z at z = 0, x runs 0..w. ----
  function building({ x, w, floors, wall, trim = '#efe7da', sign, signBg = '#2b3a34', signFg = '#f1e6cf', awning, fireEscape, home, far, lantern }) {
    const g = new T.Group(), G = 3.8, F = 3.1, H = G + (floors - 1) * F + .7, tm = M({ color: trim }), dark = M({ color: shadeHex(trim, -.45) });
    slab(g, w, H, wall, w / 2, H / 2, 0); { const low = home && !home.bare ? 3.21 : 0; box(g, w - .5, H - low, 7, M({ color: '#8d8377' }), w / 2, (H + low) / 2, -3.52); }   // facade + body. KT's is the only one with rooms in it, so its body starts above her ceiling: down here it stood in her living room and flickered through the walls. Every body is a little narrower than its front, so next door's sides aren't in her walls either
    const dirt = new T.Mesh(new T.PlaneGeometry(w, 1.4), grime); dirt.position.set(w / 2, .7, .012); g.add(dirt);                 // soot where wall meets sidewalk
    box(g, w + .12, .32, .4, tm, w / 2, H - .16, .16); box(g, w + .06, .12, .22, tm, w / 2, H - .5, .09); box(g, w, .16, .14, tm, w / 2, G, .06);   // cornice + belt course
    const n = Math.max(1, Math.floor((w - 1) / 2.3)), gap = w / n;
    for (let f = 1; f < floors; f++) for (let i = 0; i < n; i++) {                                                               // upper windows
      const cx = gap * (i + .5), cy = G + (f - 1) * F + 1.75;
      const glass=R()<.22?mats.glassLit:mats.glass;
      if(lantern&&f===1&&i===1)lanternWindow=box(g,1.2,1.7,.04,mats.glass,cx,cy,.02);
      else box(g,1.2,1.7,.04,glass,cx,cy,.02);
      for (const sx of [-1, 1]) box(g, .09, 1.88, .14, tm, cx + sx * .645, cy, .07); box(g, 1.38, .09, .14, tm, cx, cy + .9, .07); box(g, 1.2, .05, .1, tm, cx, cy, .06);
      box(g, 1.5, .09, .24, mats.stone, cx, cy - .9, .12); if (wall.startsWith('brick')) box(g, 1.5, .22, .08, mats.stone, cx, cy + 1.06, .04);
    }
    if (home) {                                                                             // KT's building: a quiet residential ground floor
      const dx = home.door - x; box(g, 1.05, 2.25, .08, M({ color: '#6b4a3a', roughness: .5 }), dx, 1.125, .05); for (const sx of [-1, 1]) box(g, .12, 2.4, .16, tm, dx + sx * .59, 1.2, .08);
      box(g, 1.5, .12, .16, tm, dx, 2.42, .08); box(g, 2.2, .1, 1.1, tm, dx, 2.75, .55); box(g, .16, .22, .12, mats.glassLit, dx + .95, 1.9, .1);        // door, canopy, porch lamp
      for (const wx of [3.2, 6.2, 9.4, 12.2]) { if (Math.abs(wx - dx) < 1.6 || wx > w - 1) continue; box(g, 1.5, 1.6, .04, mats.glass, wx, 1.9, .02); for (const sx of [-1, 1]) box(g, .09, 1.78, .14, tm, wx + sx * .795, 1.9, .07); box(g, 1.7, .09, .14, tm, wx, 2.75, .07); box(g, 1.8, .09, .24, mats.stone, wx, 1.05, .12); }
      if (!home.bare) { box(g, 1.7, .75, .7, mats.hedge, 1.15, .38, .55); box(g, 9.2, .75, .7, mats.hedge, 9, .38, .55); }                         // the hedges he stops at
    } else {                                                                                // a shopfront
      const frame = M({ color: shadeHex(signBg, .05), roughness: .5 }), sw = w - 1.2, doorX = w - 1.5;
      box(g, sw, .55, .16, dark, w / 2, .28, .08); box(g, sw, 2.35, .04, mats.glass, w / 2, 1.73, .03);
      for (let mx = .6; mx <= w - .59; mx += sw / Math.max(2, Math.round(sw / 1.5))) box(g, .08, 2.4, .12, frame, mx, 1.73, .08);
      box(g, sw, .09, .12, frame, w / 2, 2.92, .08); box(g, sw, .09, .12, frame, w / 2, .58, .08); box(g, .95, 2.3, .06, M({ color: '#0b0d10', roughness: .2, metalness: .6 }), doorX, 1.15, .06);
      const board = box(g, w - .8, .72, .1, M({ color: signBg }), w / 2, 3.33, .07), face = new T.Mesh(new T.PlaneGeometry(Math.min(w - 1.2, 5.6), .62), new T.MeshStandardMaterial({ map: signTex(sign, signBg, signFg), roughness: .7 }));
      face.position.set(w / 2, 3.33, .125); g.add(face); painted.push(face); board.castShadow = shade; addNeon(g, sign, w, far);
      if (awning) { const a = new T.Mesh(new T.BoxGeometry(w - 1.4, .05, 1.25), new T.MeshStandardMaterial({ map: stripes(awning, '#f4eee2'), roughness: .9 })); a.material.map.repeat.set((w - 1.4) / 1.2, 1); a.position.set(w / 2, 2.78, .6); a.rotation.x = .42; g.add(a); for (const sx of [-1, 1]) box(g, .03, .03, 1.1, mats.iron, w / 2 + sx * (w - 1.5) / 2, 2.62, .55); }
    }
    if (fireEscape && floors > 2) {
      const cx = w * .5;
      for (let f = 1; f < floors; f++) {
        const y = G + (f - 1) * F + .62; box(g, 2.9, .05, 1, mats.iron, cx, y, .55);
        for (let k = 0; k < 13; k++) box(g, .03, .05, 1, mats.iron, cx - 1.4 + k * .233, y + .03, .55);
        box(g, 2.9, .04, .04, mats.iron, cx, y + 1, 1.04); box(g, 2.9, .04, .04, mats.iron, cx, y + .5, 1.04);
        for (let k = 0; k <= 6; k++) box(g, .03, 1, .03, mats.iron, cx - 1.45 + k * .483, y + .5, 1.04); for (const sx of [-1, 1]) { box(g, .04, .04, 1, mats.iron, cx + sx * 1.45, y + 1, .55); box(g, .03, 1, .03, mats.iron, cx + sx * 1.45, y + .5, .08); }
        if (f < floors - 1) { const lad = new T.Group(); lad.position.set(cx + .2, y + F / 2, .72); lad.rotation.z = Math.atan2(F, 1.5) - Math.PI / 2; g.add(lad); const L = Math.hypot(F, 1.5); for (const sz of [-.2, .2]) box(lad, .04, L, .04, mats.iron, 0, 0, sz); for (let k = 0; k < 9; k++) box(lad, .03, .03, .4, mats.iron, 0, -L / 2 + (k + .5) * L / 9, 0); }
      }
      const y0 = G + .62; for (const sx of [-.2, .2]) box(g, .04, 2.1, .04, mats.iron, cx - 1.1 + sx, y0 - 1.05, .9); for (let k = 0; k < 6; k++) box(g, .4, .03, .03, mats.iron, cx - 1.1, y0 - .2 - k * .34, .9);   // drop ladder
    }
    g.position.set(far ? x + w : x, 0, far ? ZF : ZN); if (far) g.rotation.y = Math.PI; root.add(g); return g;
  }
  const near = [
    { x: X0, w: 9, floors: 3, wall: 'brickRed', sign: 'FLORIST', signBg: '#3b4a7a', awning: '#3b4a7a' },
    { x: 856, w: 7, floors: 2, wall: 'stuccoPink', sign: 'CAFÉ', signBg: '#5a2f2a', awning: '#b5523f' },
    { x: 863, w: 14, floors: 3, wall: 'stuccoCream', home: { door: STREET.doorOut[0] } },
    { x: 877, w: 8, floors: 3, wall: 'brickTan', sign: 'PHARMACY', signBg: '#7a3b2a', fireEscape: true },
    { x: 885, w: 8, floors: 2, wall: 'stuccoSage', sign: 'LAUNDRY', signBg: '#2f5a63', awning: '#2f5a63' },
  ], farSide = [
    { x: X0, w: 11, floors: 4, wall: 'brickDark', sign: 'HARDWARE', signBg: '#23302a', fireEscape: true },
    { x: 858, w: 8, floors: 2, wall: 'stuccoWhite', sign: 'BOOKS', signBg: '#6a2f3a', awning: '#6a2f3a' },
    { x: 866, w: 10, floors: 3, wall: 'brickRed', sign: 'KEYS · LOCKS', signBg: '#2a2a2e', fireEscape: true },
    { x: 876, w: 8, floors: 3, wall: 'stuccoCream', sign: 'DELI', lantern:true, signBg: '#31563a', awning: '#31563a' },
    { x: 884, w: 9, floors: 2, wall: 'brickTan', sign: 'RECORDS', signBg: '#43305c' },
  ];
  const shops = [], houses = [];   // shops: the remembered and dusk street. houses: KT's real street (her footage, 3 Dec 2026)
  for (const b of near) { const g = building(b); if (!b.home) shops.push(g); } for (const b of farSide) shops.push(building({ ...b, far: true }));
  for (const [x, ry, wall] of [[X0, Math.PI / 2, 'stuccoSage'], [X1, -Math.PI / 2, 'brickDark']]) { const g = building({ x: 0, w: 15, floors: 4, wall, sign: x === X0 ? 'HOTEL' : 'CINEMA', signBg: '#2c2c33' }); g.position.set(x, 0, ry > 0 ? ZF + .2 : ZN - .2); g.rotation.y = ry; shops.push(g); }

  // ---- KT's real street: the same lots as low two-storey houses set back behind lawns and hedges, terracotta roofs,
  // and the road running on past both ends of the block, under the palms, into the haze. Shown in the ordinary morning. ----
  const lawnMat = M({ ...surface(256, (g, b, sz) => { g.fillStyle = '#5f8a46'; g.fillRect(0, 0, sz, sz); b.fillStyle = '#777'; b.fillRect(0, 0, sz, sz); speckle(g, 9000, sz, '#7aa257', .2, .7, 2); speckle(g, 7000, sz, '#3f6a32', .2, .7, 2); speckle(g, 600, sz, '#9a8f5a', .2, .6, 3); speckle(b, 9000, sz, '#fff', .2, .6, 2); }), bumpScale: .5, roughness: 1 });
  const roofMat = M({ color: '#a4583c', roughness: .9 }), SET = 6;
  const roof = (parent, w, d, x, y, z) => { const r = new T.Mesh(new T.ConeGeometry(1, 1, 4, 1), roofMat); r.rotation.y = Math.PI / 4; r.scale.set(w * .74, 2.1, d * .74); r.position.set(x, y + 1.05, z); parent.add(r); return r; };
  const lawn = (parent, w, d, x, z) => { const g = new T.PlaneGeometry(w, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 3, uv.getY(i) * d / 3); const o = new T.Mesh(g, lawnMat); o.rotation.x = -Math.PI / 2; o.position.set(x, .17, z); parent.add(o); return o; };
  const HOUSE = ['stuccoCream', 'stuccoWhite', 'stuccoSage', 'stuccoPink', 'stuccoWhite', 'stuccoCream'];
  [...near.filter(b => !b.home), ...farSide.map(b => ({ ...b, far: true }))].forEach((b, i) => {
    const g = building({ x: b.x, w: b.w, floors: 2, wall: HOUSE[i % HOUSE.length], trim: '#f4efe6', home: { door: b.x + b.w / 2, bare: true }, far: b.far });
    g.position.z = b.far ? ZF + SET : ZN - SET; roof(g, b.w, 7, b.w / 2, 3.8 + 3.1 + .7, -3.5);
    lawn(g, b.w, SET, b.w / 2, SET / 2);                                                                                  // lawn in front (local +z is toward the street)
    if (i % 3 !== 1) box(g, b.w - .4, 1.05, .6, mats.hedge, b.w / 2, .55, SET - .3);                                      // a hedge on most lots, open lawn on some
    box(g, 1.1, .02, SET, mats.walk, b.w / 2, .18, SET / 2); houses.push(g);                                              // the path to the door
  });
  { // the road and lawns carry on past both ends, with plain houses, so the palm rows have somewhere to go
    const ext = new T.Group(); root.add(ext); houses.push(ext); const run = 90, body = M({ color: '#e8e0d2' }), win = M({ color: '#2a2f36', roughness: .3 }), yel = M({ color: '#d9b23a', roughness: .7 });
    for (const [a, sgn] of [[X0, -1], [X1, 1]]) {
      const cx = a + sgn * run / 2;
      slab(ext, run, ZC2 - ZC1, 'road', cx, .005, (ZC1 + ZC2) / 2, -Math.PI / 2); slab(ext, run, ZC1 - ZN, 'walk', cx, .16, (ZN + ZC1) / 2, -Math.PI / 2); slab(ext, run, ZF - ZC2, 'walk', cx, .16, (ZC2 + ZF) / 2, -Math.PI / 2);
      for (const dz of [-.09, .09]) box(ext, run, .006, .1, yel, cx, .012, (ZC1 + ZC2) / 2 + dz);
      lawn(ext, run, 14, cx, ZN - 7); lawn(ext, run, 14, cx, ZF + 7);
      for (let k = 0; k < 6; k++) for (const far of [0, 1]) {
        const x = a + sgn * (8 + k * 14 + (far ? 5 : 0)), w = 9 + R() * 3, z = far ? ZF + 9 : ZN - 9, f = far ? 1 : -1;
        box(ext, w, 6.4, 7, body, x, 3.2, z + f * 3.5); roof(ext, w, 7, x, 6.4, z + f * 3.5);
        for (const wx of [-w / 3, 0, w / 3]) for (const wy of [1.9, 5]) box(ext, 1.3, 1.4, .05, win, x + wx, wy, z - f * .02);
        box(ext, w, .9, .6, mats.hedge, x, .5, z - f * 2.5);
      }
    }
  }
  let realShown = null;
  const showReal = (on) => { realShown = on; for (const g of houses) g.visible = on; for (const g of shops) g.visible = !on; mats.road.emissive.set(on ? '#3c3d40' : '#000000'); };   // her road reads pale grey under cloud


  // ---- Ground ----
  const L = X1 - X0, mx = (X0 + X1) / 2;
  slab(root, L, ZC1 - ZN, 'walk', mx, .16, (ZN + ZC1) / 2, -Math.PI / 2); slab(root, L, ZF - ZC2, 'walk', mx, .16, (ZC2 + ZF) / 2, -Math.PI / 2); slab(root, L, ZC2 - ZC1, 'road', mx, .005, (ZC1 + ZC2) / 2, -Math.PI / 2);
  box(root, L, .16, .18, mats.curb, mx, .08, ZC1 + .09); box(root, L, .16, .18, mats.curb, mx, .08, ZC2 - .09); box(root, L, .16, ZC1 - ZN, mats.curb, mx, .075, (ZN + ZC1) / 2); box(root, L, .16, ZF - ZC2, mats.curb, mx, .075, (ZC2 + ZF) / 2);
  const paint = M({ color: '#e9e2c6', roughness: .7 }), yellow = M({ color: '#d9b23a', roughness: .7 });
  for (const dz of [-.09, .09]) box(root, L, .006, .1, yellow, mx, .012, (ZC1 + ZC2) / 2 + dz);
  for (let x = X0 + 3; x < X1; x += 6) for (const z of [ZC1 + 2.3, ZC2 - 2.3]) box(root, .1, .006, .9, paint, x, .012, z + (z < 12 ? -.45 : .45));
  world.box(mx, -.13, 12, L + 4, .24, 16, M({ color: '#2f3034' }));                              // the floor you actually stand on
  const wall = (minX, maxX, minZ, maxZ) => world.colliders.push({ minX, maxX, minZ, maxZ });
  wall(X0 - 2, X1 + 2, ZN - .2, ZN + .18); wall(X0 - 2, X1 + 2, ZF - .18, ZF + .3); wall(X0 - 1, X0 + .3, ZN, ZF); wall(X1 - .3, X1 + 1, ZN, ZF);

  // ---- Street furniture ----
  function palm(x, z, h) {
    const g = new T.Group(); g.position.set(x, .16, z); root.add(g); const bark = M({ color: '#8a7460', roughness: 1 }); let lean = 0;
    for (let i = 0; i < 9; i++) { const seg = new T.Mesh(new T.CylinderGeometry(.16 - i * .006, .19 - i * .006, h / 9 + .04, 9), bark); lean += (R() - .5) * .04; seg.position.set(lean, (i + .5) * h / 9, 0); g.add(seg); }
    for (let i = 0; i < 16; i++) {                                                         // fronds: folded ribbons that rise, arc over and droop
      const len = 2.6 + R() * 1.1, droop = .5 + R() * 1.0, N = 8, pos = [], idx = []; let y = 0, z = 0;
      for (let k = 0; k <= N; k++) { const t = k / N, ang = 1.0 - (1.0 + droop) * t, w = .62 * Math.sin(Math.PI * (.06 + .94 * t)) ** .7; if (k) { y += Math.sin(ang) * len / N; z += Math.cos(ang) * len / N; } pos.push(-w / 2, y - .07, z, 0, y, z, w / 2, y - .07, z); }
      for (let k = 0; k < N; k++) { const a0 = k * 3; idx.push(a0, a0 + 3, a0 + 1, a0 + 1, a0 + 3, a0 + 4, a0 + 1, a0 + 4, a0 + 2, a0 + 2, a0 + 4, a0 + 5); }
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
      const f = new T.Mesh(fg, i % 3 ? mats.leaf : mats.leaf2); f.position.set(lean, h - .1, 0); f.rotation.y = i / 16 * Math.PI * 2 + R() * .4; g.add(f);
    }
    const crown = new T.Mesh(new T.SphereGeometry(.3, 8, 6), bark); crown.position.set(lean, h - .1, 0); g.add(crown);
    box(g, 1.3, .06, 1.3, M({ color: '#4a3b2f', roughness: 1 }), 0, .01, 0); world.colliders.push({ minX: x - .25, maxX: x + .25, minZ: z - .25, maxZ: z + .25 });
  }
  for (let x = X0 + 5; x < X1 - 2; x += 9.5) { palm(x, ZC1 - .7, 9 + R() * 2); palm(x + 4.5, ZC2 + .7, 9 + R() * 2); }
  const bulbs = [];
  for (let x = X0 + 9.7; x < X1; x += 14) for (const [z, s] of [[ZC1 - .5, 1], [ZC2 + .5, -1]]) {
    const xx = x + (s < 0 ? 7 : 0); box(root, .12, 4.6, .12, mats.iron, xx, 2.46, z); box(root, .26, .5, .26, mats.iron, xx, .41, z); box(root, .08, .08, 1.3, mats.iron, xx, 4.7, z + s * .6);
    const b = new T.Mesh(new T.SphereGeometry(.17, 12, 8), new T.MeshStandardMaterial({ color: '#f4efe2', emissive: '#ffd9a0', emissiveIntensity: 0 })); b.position.set(xx, 4.6, z + s * 1.2); root.add(b); bulbs.push(b);
  }
  const red = M({ color: '#b3302a', roughness: .5 }), blue = M({ color: '#2f4f8a', roughness: .5 }), green = M({ color: '#2f4a3a', roughness: .6 });
  const cyl = (r, h, m, x, y, z) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, 12), m); o.position.set(x, y, z); root.add(o); return o; };
  cyl(.11, .55, red, 861, .43, ZC1 - .45); cyl(.14, .1, red, 861, .72, ZC1 - .45); box(root, .34, .1, .1, red, 861, .5, ZC1 - .45);                          // hydrant
  box(root, .5, 1.05, .5, blue, 880.5, .68, ZC1 - .6); box(root, .5, .2, .5, blue, 880.5, 1.28, ZC1 - .6);                                                    // mailbox
  for (const x of [858.5, 874, 888]) { cyl(.24, .8, green, x, .56, ZN + .5); cyl(.26, .04, mats.iron, x, .98, ZN + .5); }                                     // bins
  for (let x = X0 + 4; x < X1; x += 6) { cyl(.03, 1.1, mats.iron, x, .71, ZC1 - .32); box(root, .12, .24, .1, M({ color: '#5a5f66', metalness: .6, roughness: .4 }), x, 1.36, ZC1 - .32); }   // meters
  for (const x of [853, 889]) { box(root, 1.6, .06, .45, M({ color: '#6b4a3a' }), x, .62, ZC2 + 1.9); box(root, 1.6, .5, .05, M({ color: '#6b4a3a' }), x, .92, ZC2 + 2.12); for (const sx of [-.7, .7]) box(root, .06, .46, .4, mats.iron, x + sx, .39, ZC2 + 1.9); }   // benches
  for (const [x, z] of [[859, ZF - .6], [879.5, ZF - .6], [850, ZN + .55]]) { box(root, .9, .5, .5, M({ color: '#8a5a44' }), x, .41, z); box(root, .8, .4, .4, mats.hedge, x, .8, z); }                                 // planters

  // ---- KT's real street (her footage, 3 Dec 2026): very tall, thin fan palms in long rows down both kerbs,
  // carrying on past the ends of the block so their heads show over the roofs, and a STOP painted on the road. ----
  {
    const N = [], seg = 7, rows = [];
    for (let x = X0 - 70; x <= X1 + 70; x += seg) for (const z of [ZC1 - .35, ZC2 + .35]) { const xx = x + (z > 12 ? seg / 2 : 0) + (R() - .5) * 1.2; if (xx > X0 + 1 && xx < X1 - 1 && Math.abs(xx - STREET.doorOut[0]) < 2.2) continue; rows.push([xx, z, 17 + R() * 6]); }
    const trunkG = new T.CylinderGeometry(.11, .17, 1, 7); trunkG.translate(0, .5, 0);
    const trunks = new T.InstancedMesh(trunkG, M({ color: '#8f8576', roughness: 1 }), rows.length);
    const skirtG = new T.ConeGeometry(.55, 1.6, 9, 1, true); skirtG.translate(0, -.8, 0);
    const skirts = new T.InstancedMesh(skirtG, M({ color: '#8a7a5c', roughness: 1, side: T.DoubleSide }), rows.length);          // the dead fronds hanging under the head
    const pos = [], idx = []; let v = 0;
    for (let i = 0; i < 13; i++) {                                                                              // a small head of stiff fan fronds
      const a = i / 13 * Math.PI * 2, up = .25 + R() * .35, len = 1.3 + R() * .3, c = Math.cos(a), sn = Math.sin(a), w = .42;
      const tip = [c * len * Math.cos(up), Math.sin(up) * len - .25, sn * len * Math.cos(up)];
      pos.push(0, 0, 0, tip[0] - sn * w, tip[1], tip[2] + c * w, tip[0] + sn * w, tip[1], tip[2] - c * w); idx.push(v, v + 1, v + 2); v += 3;
    }
    const headG = new T.BufferGeometry(); headG.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); headG.setIndex(idx); headG.computeVertexNormals();
    const heads = new T.InstancedMesh(headG, M({ color: '#4f6b3c', side: T.DoubleSide }), rows.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler();
    rows.forEach(([x, z, h], i) => {
      e.set((R() - .5) * .05, 0, (R() - .5) * .05); q.setFromEuler(e);
      m4.compose(new T.Vector3(x, .16, z), q, new T.Vector3(1, h, 1)); trunks.setMatrixAt(i, m4);
      const top = new T.Vector3(0, h, 0).applyQuaternion(q).add(new T.Vector3(x, .16, z)); e.set(0, R() * 7, 0); q.setFromEuler(e);
      m4.compose(top, q, new T.Vector3(1, 1, 1)); heads.setMatrixAt(i, m4); m4.compose(top, q, new T.Vector3(1, 1, 1)); skirts.setMatrixAt(i, m4);
      if (x > X0 && x < X1) world.colliders.push({ minX: x - .2, maxX: x + .2, minZ: z - .2, maxZ: z + .2 });
    });
    for (const o of [trunks, heads, skirts]) { o.castShadow = shade; root.add(o); }
    const stopTex = tex(canvas(256, 96, (g) => { g.fillStyle = '#f2f0ea'; g.font = '700 86px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 128, 52); }));
    const stop = new T.Mesh(new T.PlaneGeometry(2.6, 1.4), new T.MeshStandardMaterial({ map: stopTex, transparent: true, roughness: .8, depthWrite: false }));
    stop.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); stop.position.set(X1 - 7.5, .014, ZC2 - 2.1); root.add(stop);               // reads to a driver heading for the end of the block
    box(root, .35, .006, 3.4, M({ color: '#f2f0ea', roughness: .7 }), X1 - 6, .013, ZC2 - 2.1);                                       // the stop line
    const signTx = tex(canvas(128, 128, (g) => { g.fillStyle = '#b8231f'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; g.lineTo(64 + 62 * Math.cos(a), 64 + 62 * Math.sin(a)); } g.fill(); g.strokeStyle = '#f2f0ea'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#f2f0ea'; g.font = '700 34px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 64, 66); }));
    box(root, .06, 2.4, .06, mats.iron, X1 - 5.4, 1.36, ZC2 + .45);
    const sign = new T.Mesh(new T.CircleGeometry(.4, 8), new T.MeshStandardMaterial({ map: signTx, roughness: .6, side: T.DoubleSide })); sign.rotation.set(0, -Math.PI / 2, Math.PI / 8); sign.position.set(X1 - 5.45, 2.5, ZC2 + .45); root.add(sign);
  }

  // ---- Cars: KT's Model Y at the kerb outside her door, two neighbours ----
  let playerCar = null;
  if (carModel) {
    const park = (x, z, ry, colour, mine) => {
      const c = carModel.clone(true); const lights = []; c.traverse(o => { if (o.isLight) lights.push(o); }); for (const l of lights) l.parent.remove(l); const mineP = { m: null }; dressModelY(c, { env, paint: () => mineP.m, plate: !!mine });
      if (mine) playerCar = c;
      if (mine) { const m = mineP.m = carPaint.clone(); m.envMap = env; m.envMapIntensity = .22; m.color.set('#24262c'); c.traverse(o => { if (o.isMesh && o.material === carPaint) o.material = m; }); }   // daylight needs less reflection to stay charcoal
      if (colour) { const m = mineP.m = new T.MeshStandardMaterial({ color: colour, roughness: .35, metalness: .55, envMap: env, envMapIntensity: .8, side: T.DoubleSide }); c.traverse(o => { if (o.isMesh && o.material === carPaint) o.material = m; }); }
      c.position.set(x, 0, z); c.rotation.set(0, ry, 0); c.traverse(o => { if (o.isMesh) o.castShadow = shade; }); root.add(c); world.colliders.push({ minX: x - 2.4, maxX: x + 2.4, minZ: z - 1.05, maxZ: z + 1.05 });
    };
    park(STREET.carSpot[0], STREET.carSpot[1], Math.PI / 2, null, true); park(858, ZC1 + 1.2, Math.PI / 2, '#d8d4cc'); park(884, ZC2 - 1.2, -Math.PI / 2, '#7a2a2a');
  }
  root.traverse(o => { if (o.isMesh) { o.receiveShadow = shade; if (o.material !== mats.glass && o.material !== grime && o.geometry.type !== 'PlaneGeometry') o.castShadow = shade; } });

  // ---- Light ----
  const sun = new T.DirectionalLight('#ffd9b0', 3.1); sun.castShadow = shade; sun.visible = false; scene.add(sun, sun.target);
  if (shade) { sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 110; sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; }
  const fill = new T.DirectionalLight('#9fc0ff', .55); fill.visible = false; scene.add(fill, fill.target);
  const ember = new T.PointLight('#ff6a2a', 0, 60, 1.4); ember.position.set(X0 + 2, 6, 12); scene.add(ember);
  // the big sign: on the roof across the street from KT's door, facing her. A ring over the word, like a halo.
  const mark = new T.Group(); mark.position.set(STREET.doorOut[0] + 4, 10.7, ZF - 1.2); mark.visible = false; scene.add(mark);
  for (const sx of [-2.2, 2.2]) box(mark, .12, 2.4, .12, mats.iron, sx, 1.2, 0); box(mark, 5.2, .1, .1, mats.iron, 0, .9, 0);
  const word = new T.Mesh(new T.PlaneGeometry(6.4, 1.3), additive(glowTex('ALWAYS OPEN', NEON[0], 1024, 192, 104))); word.position.set(0, 1.6, .1); word.rotation.y = Math.PI; mark.add(word);
  const ring = new T.Mesh(new T.TorusGeometry(.62, .05, 8, 48), new T.MeshBasicMaterial({ color: NEON[1], toneMapped: false, fog: false })); ring.position.set(0, 2.85, .1); ring.rotation.x = -.35; mark.add(ring);
  const markPool = new T.Mesh(new T.PlaneGeometry(9, 14), additive(streak(NEON[0]), .18)); markPool.rotation.x = -Math.PI / 2; markPool.position.set(STREET.doorOut[0] + 4, .02, 12); markPool.visible = false; scene.add(markPool);
  const lamp = new T.PointLight('#dfe8ff', 0, 16, 1.6); lamp.position.set(STREET.doorOut[0] + 4.7, 4.4, ZC1 - .5); scene.add(lamp);   // one cool white lamp near the door: speculars on the wet road
  const dusk = { fog: new T.Color('#3b2a4c'), sun: new T.Color('#ff8a4a'), fill: new T.Color('#6a5aa8'), road: { r: mats.road.roughness, m: mats.road.metalness } };
  const litGlassColor=mats.glassLit.color.clone(), closedGlassColor=new T.Color('#31273c');
  const bulbDay = new T.Color('#ffd9a0'), bulbDusk = new T.Color('#e8f0ff');
  let wasDusk = null;
  const hemi = scene.children.find(o => o.isHemisphereLight), hemiBase = hemi ? hemi.intensity : 1, haze = new T.Color('#e6d5d6'), smoke = new T.Color('#1d1c1f');

  function setDusk(on) {
    if (renderer) { if (on) { dusk.exposure = renderer.toneMappingExposure; renderer.toneMappingExposure = dusk.exposure * .68; } else if (dusk.exposure) { renderer.toneMappingExposure = dusk.exposure; dusk.exposure = 0; } }   // the lit world darkens; neon is not tone-mapped, so it stays bright
    wasDusk = on; for (const o of neon) o.visible = on; for (const o of painted) o.visible = !on; for (const o of wet) o.visible = on; mark.visible = markPool.visible = on;
    mats.road.roughness = on ? .32 : dusk.road.r; mats.road.metalness = on ? .15 : dusk.road.m; mats.walk.roughness = on ? .55 : .9;   // wet
    mats.glassLit.color.copy(litGlassColor);mats.glassLit.emissiveIntensity = on ? 1.1 : .55; for (const b of bulbs) { b.material.emissive.copy(on ? bulbDusk : bulbDay); b.material.emissiveIntensity = on ? 2.4 : 0; }
  }
  return {
    get lanternLit(){return lanternWindow?.material===lanternGlass;},
    get dusk() { return !!wasDusk; }, get real() { return !!realShown; },
    playerCar, lamps: bulbs.map(b => [b.position.x, b.position.y - .1, b.position.z]), road: [mx, (ZC1 + ZC2) / 2, L, ZC2 - ZC1], get lampsOn() { return bulbs[0].material.emissiveIntensity > 0; },
    update(dt, time, amount, active, quiet) {
      const p = getViewPosition(), blackout = getBlackout();
      const here = p.x > X0 - 1 && p.x < X1 + 1 && p.z > ZN - .1 && p.z < ZF + .4, d = here && getDusk(), limbo = getPhase() === 'limbo' && !d;
      if(lanternWindow)lanternWindow.material=getPhase()==='limbo'&&getLanternRestored()?lanternGlass:mats.glass;
      const real = getPhase() !== 'limbo' && !getDusk(); if (real !== realShown) showReal(real);   // the real street by day; the shop block is how it is remembered
      dome.visible = sun.visible = fill.visible = here; if (!here) { ember.intensity = 0; lamp.intensity = 0; if (wasDusk) setDusk(false); return; }
      if (d !== wasDusk) setDusk(d);
      if (d) {
        mark.visible=markPool.visible=!blackout;
        for(const o of neon)o.visible=!blackout;
        for(const o of painted)o.visible=blackout;
        for(const o of wet)o.visible=!blackout;
        for(const b of bulbs)b.material.emissiveIntensity=blackout?0:2.4;
        mats.glassLit.color.copy(blackout?closedGlassColor:litGlassColor);
        mats.glassLit.emissiveIntensity=blackout?0:1.1;
        dome.material.map = skyDusk; sun.visible = true; sun.color.copy(dusk.sun); sun.intensity = blackout ? .19 : .9; fill.color.copy(dusk.fill); fill.intensity = blackout ? .19 : .35;
        sun.target.position.set(player.pos.x, 0, 12); sun.position.set(player.pos.x - 40, 7, 12 + 6);                       // nearly down, at the end of the street
        fill.target.position.set(player.pos.x, 0, 12); fill.position.set(player.pos.x + 20, 30, 30);
        if (hemi) hemi.intensity = hemiBase * .2;
        if (scene.fog) { scene.fog.color.copy(dusk.fog); scene.fog.near = 22; scene.fog.far = 120; }
        ember.color.set(NEON[0]); ember.position.set(STREET.doorOut[0] + 4, 11.5, ZF - 2); ember.intensity = quiet ? 26 : 26 + 3 * Math.sin(time * 9) * Math.sin(time * 2.3);   // the big sign hums a little
        if(blackout)ember.intensity=0;lamp.intensity=blackout?0:14; ring.rotation.z = time * .15;
        return;
      }
      sun.color.set('#f4f1ea'); sun.intensity = 1.25; fill.color.set('#e3e8ef');   // overcast: soft, nearly shadowless (KT's footage) ember.color.set('#ff6a2a'); ember.position.set(X0 + 2, 6, 12); lamp.intensity = 0;
      dome.material.map = limbo ? skyLimbo : skyDay; sun.visible = !limbo; fill.intensity = limbo ? .18 : 1.1;
      sun.target.position.set(player.pos.x, 0, 12); sun.position.set(player.pos.x + 10, 60, 12 - 6);   // high behind the cloud: short, soft shadows          // low and raking along the street, so palms, lamps and cars throw long shadows fill.target.position.set(player.pos.x, 0, 12); fill.position.set(player.pos.x - 20, 18, -10);
      if (hemi) hemi.intensity = hemiBase * (limbo ? .22 : .85);
      if (scene.fog) { scene.fog.color.copy(limbo ? smoke : haze); scene.fog.near = limbo ? 6 : 30; scene.fog.far = limbo ? 55 : 150; }
      ember.intensity = limbo ? 55 + (quiet ? 0 : 18 * Math.sin(time * 6) * Math.sin(time * 1.7)) : 0;
      const lit = limbo && getLanternRestored();   // KT, 25 Dec: the relay brings the whole block back, not one window
      mats.glassLit.emissiveIntensity = limbo && !lit ? 0 : .55; for (const b of bulbs) b.material.emissiveIntensity = lit ? 2.2 : 0;
    }
  };
}
