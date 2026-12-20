// KT's desk for the KT Live stage: the koalawallaland desk (shoji wall, green HHKB, pink kettle,
// pleated lamp, lilac wingback) with a few things from KT's real one, plus her swirl controller
// and the headset mic that clips to her silver ears. Pure geometry and two small textures; no logos.
// Units are the KT 3D model's (she stands about 1.9 tall). She sits at z = 0 facing the camera (+Z).
import * as T from 'three';
import { RoundedBoxGeometry } from '../../studio-room/vendor/addons/geometries/RoundedBoxGeometry.js';

export const DESK_TOP = .75;
export const CM = .0115;                       // one controller "centimetre" at her scale
const INK = 0x3a2234;
const file = n => new URL('./desk/' + n, import.meta.url).href;

function kit(ramp, inkWidth = .0022) {
  const loader = new T.TextureLoader(), ink = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
  ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * ' + inkWidth.toFixed(5) + ';'); };
  const tex = (n, srgb = true) => { const t = loader.load(n); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  // Same cel look as KT: flat colour, soft shadow step. Colours are toned down like her albedo.
  const toon = (color, o = {}) => new T.MeshToonMaterial({ color: new T.Color(color).multiplyScalar(.5), gradientMap: ramp, ...o });
  const glow = color => new T.MeshBasicMaterial({ color, toneMapped: false });
  function add(parent, geo, mat, x = 0, y = 0, z = 0, line = true) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m);
    if (line) m.add(new T.Mesh(geo, ink));
    return m;
  }
  return { tex, toon, glow, add, ink };
}
const rbox = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const tube = (pts, r, n = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 10);

// ---- The controller. Local axes: x = u (KT's right), y = v (away from her), z = w (the face).
// Built in centimetres and scaled, so the numbers read like the real thing.
export function makeController(ramp) {
  const { tex, toon, glow, add } = kit(ramp, .09), g = new T.Group(); g.name = 'KT swirl controller';
  const skin = tex(file('pad-skin.webp'));
  const s = new T.Shape();
  s.moveTo(0, 3.5); s.lineTo(4.2, 3.7); s.bezierCurveTo(6.2, 3.9, 7.4, 3.2, 7.9, 1.2);
  s.bezierCurveTo(8.6, -1.4, 9.2, -4, 8.9, -5.6); s.bezierCurveTo(8.6, -7.2, 6.9, -7.2, 6.1, -5.6);
  s.bezierCurveTo(5.4, -4.1, 4.9, -2.7, 3.4, -2.6); s.lineTo(-3.4, -2.6);
  s.bezierCurveTo(-4.9, -2.7, -5.4, -4.1, -6.1, -5.6); s.bezierCurveTo(-6.9, -7.2, -8.6, -7.2, -8.9, -5.6);
  s.bezierCurveTo(-9.2, -4, -8.6, -1.4, -7.9, 1.2); s.bezierCurveTo(-7.4, 3.2, -6.2, 3.9, -4.2, 3.7); s.lineTo(0, 3.5);
  const body = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: true, bevelThickness: 1.25, bevelSize: 1.15, bevelOffset: -1.15, bevelSegments: 7, curveSegments: 14, steps: 1 });
  body.translate(0, 0, -.5);
  // Grips curl down and away from the face, and the skin is laid flat over the top.
  const droop = v => -.045 * Math.max(0, -v - .6) ** 2;
  const P = body.attributes.position, U = body.attributes.uv;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i); P.setZ(i, P.getZ(i) + droop(v)); U.setXY(i, (u + 10) / 20, (v + 7.5) / 15); }
  body.computeVertexNormals();
  const shell = toon('#ffffff', { map: skin }); shell.color.setScalar(.62);
  add(g, body, shell);
  const top = 1.75, white = toon('#fffafc'), grey = toon('#c9c3c8'), dark = toon('#6b6378');
  white.color.setScalar(.58);
  // Touch pad: the same swirl, set into a dark seam.
  add(g, rbox(6.5, 3, .3, .14), dark, 0, 2.15, top - .08, false);
  const pad = rbox(6.1, 2.7, .34, .16), pu = pad.attributes.uv, pp = pad.attributes.position;
  for (let i = 0; i < pp.count; i++) pu.setXY(i, .5 + pp.getX(i) / 20, .86 + pp.getY(i) / 15);
  add(g, pad, shell, 0, 2.2, top, false);
  const round = (r, h) => { const c = new T.CylinderGeometry(r * .93, r, h, 24); c.rotateX(Math.PI / 2); return c; };
  const sticks = [];
  for (const sx of [-1, 1]) {
    add(g, round(1.5, .3), grey, sx * 2.75, -.65, top, false);
    add(g, round(1.15, .34), dark, sx * 2.75, -.65, top + .02, false);
    const k = new T.Group(); k.position.set(sx * 2.75, -.65, top); g.add(k); sticks.push(k);
    add(k, round(.5, 1), grey, 0, 0, .5, false);
    const cap = lathe([[0, -.16], [.8, -.14], [1.04, .06], [1, .26], [.86, .3], [.62, .12], [0, .12]]); cap.rotateX(Math.PI / 2);
    add(k, cap, grey, 0, 0, 1.15);
  }
  const buttons = [];
  for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    buttons.push(add(g, round(.5, .4), white, 5.55 + x * 1.08, 1.45 + y * 1.08, top + .05));
    add(g, rbox(x ? .95 : .8, x ? .8 : .95, .4, .2), white, -5.55 + x * .82, 1.45 + y * .82, top + .05);
  }
  add(g, round(.5, .2), grey, 0, -.55, top);
  for (const sx of [-1, 1]) {
    add(g, rbox(.28, .75, .25, .12), grey, sx * 3.75, 3, top + .02, false);
    add(g, rbox(3, 1, 1.2, .45), white, sx * 5.5, 3.6, .55);          // shoulder
    const t = add(g, rbox(2.7, 1.5, 1.5, .6), dark, sx * 5.5, 3.7, -.95); t.rotation.x = .3;   // trigger
    add(g, rbox(.12, 2.5, .12, .05), glow(sx < 0 ? '#ffb3e6' : '#b9f5e4'), sx * 3.32, 2.2, top + .1, false);
  }
  g.scale.setScalar(CM);
  // Which way each thumb side faces, so her cuffs turn with the controller. The gripping hands themselves are part of the controller (below).
  g.userData.grip = {
    r: { thumb: [.25, -.16, .95] }, l: { thumb: [-.25, -.16, .95] }
  };
  g.userData.buttons = buttons; g.userData.sticks = sticks; g.userData.top = top;
  return g;
}

// ---- Her hands on the controller. KT's model has no finger bones, so these are posed around it
// (thumbs on the sticks, index fingers on the triggers, the rest wrapped under the grips) and ride
// with it. desk/grip-hand.bin is the right hand in controller centimetres; the left is its mirror.
// Made by desk/build-grip-hand.py from the WebXR generic hand (MIT, see desk/grip-hand-LICENSE.txt),
// slimmed and given long almond nails. The script prints WRIST and WRIST_END.
export const WRIST = [10.69, -7.78, -0.46], WRIST_END = [10.88, -12.13, -0.55];
export async function loadGripHands(ramp) {
  const b = await (await fetch(file('grip-hand.bin'))).arrayBuffer(), [nv, nt] = new Uint32Array(b, 0, 2), four = n => n + (-n & 3);
  let o = 8; const P = new Int16Array(b, o, nv * 3); o += four(nv * 6); const N = new Int8Array(b, o, nv * 3); o += four(nv * 3);
  const M = new Uint8Array(b, o, nv * 3); o += four(nv * 3); const I = new Uint16Array(b, o, nt * 3);
  const skin = new T.Color('#f7d4c9'), blush = new T.Color('#eda79f'), nail = new T.Color('#f783b8'), shine = new T.Color('#fff1f8'), c = new T.Color();
  const { toon, ink } = kit(ramp, .075), mat = toon('#ffffff', { vertexColors: true }); mat.color.setScalar(.6);
  const make = x => {
    const g = new T.BufferGeometry(), p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), col = new Float32Array(nv * 3), du = new Float32Array(nv * 3), dv = new Float32Array(nv * 3), wr = [0, 1, 2].map(() => new Float32Array(nv * 3)), idx = new Uint16Array(I);
    for (let i = 0; i < nv; i++) {
      const k = i * 3; p[k] = P[k] / 2000 * x; p[k + 1] = P[k + 1] / 2000; p[k + 2] = P[k + 2] / 2000; n[k] = N[k] / 127 * x; n[k + 1] = N[k + 1] / 127; n[k + 2] = N[k + 2] / 127;
      if (M[k + 2] > 127) c.copy(nail).lerp(shine, M[k + 1] / 255 * .75); else c.copy(skin).lerp(blush, M[k + 1] / 255 * .5);
      c.toArray(col, k); du[k] = dv[k + 1] = M[k] / 255;
      const a = Math.max(0, (WRIST[1] - p[k + 1]) / (WRIST[1] - WRIST_END[1])); wr.forEach((w, j) => { w[k + j] = a * a / (a + .12) * 1.12; });
    }
    if (x < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(idx, 1));
    // Two shapes slide the thumb tip sideways and up/down with the stick; three bend the wrist into the cuff.
    g.morphAttributes.position = [du, dv, ...wr].map(a => new T.BufferAttribute(a, 3)); g.morphTargetsRelative = true;
    const m = new T.Mesh(g, mat), line = new T.Mesh(g, ink); line.morphTargetInfluences = m.morphTargetInfluences; m.add(line); m.name = 'KT grip hand ' + (x > 0 ? 'right' : 'left');
    return m;
  };
  return { r: make(1), l: make(-1) };
}

// ---- Ribbed cuffs pulled down over the heels of her hands. A soft tube from the hand, round the wrist
// and up over the jacket's own cuff, re-laid every frame so it bends with her arm. Controller centimetres.
export function makeCuff(ramp, side) {
  const { toon, ink } = kit(ramp, .075), RIBS = 30, SEG = RIBS * 4, RINGS = 18, n = (SEG + 1) * RINGS;
  const g = new T.BufferGeometry(), p = new Float32Array(n * 3), nn = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], c = new T.Color();
  for (let i = 0; i < RINGS; i++) for (let j = 0; j <= SEG; j++) {
    const k = (i * (SEG + 1) + j) * 3, groove = .5 + .5 * Math.cos(j / 4 * Math.PI * 2);
    c.set('#5f6351').lerp(new T.Color('#3c4034'), (1 - groove) * .75).toArray(col, k);
    if (i < RINGS - 1 && j < SEG) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx);
  const mat = toon('#ffffff', { vertexColors: true }); mat.color.setScalar(.6);
  const m = new T.Mesh(g, mat); m.frustumCulled = false; const line = new T.Mesh(g, ink); line.frustumCulled = false; m.add(line); m.name = 'KT cuff ' + side;
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), P = new T.Vector3(), D = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), s = side === 'r' ? 1 : -1;
  // up: which way her forearm runs, from the wrist toward the elbow.
  m.userData.lay = up => {
    A.set(s * 9.95, -3.9, -.75); B.set(s * WRIST[0], WRIST[1], WRIST[2]); C.copy(B).addScaledVector(up, 6.2);
    for (let i = 0; i < RINGS; i++) {
      // The first rings roll the knit edge under.
      const roll = [.8, .93, 1][i] ?? 1, t = i < 3 ? [.05, .006, .03][i] : .03 + (i - 2) / (RINGS - 3) * .97, u = 1 - t;
      P.copy(A).multiplyScalar(u * u).addScaledVector(B, 2 * u * t).addScaledVector(C, t * t);
      D.copy(B).sub(A).multiplyScalar(u).add(X.copy(C).sub(B).multiplyScalar(t)).normalize();
      X.set(s, 0, 0).addScaledVector(D, -s * D.x).normalize(); Y.crossVectors(D, X);
      const rx = (2.62 + .43 * t) * roll, ry = (3.45 - .4 * t) * roll;
      for (let j = 0; j <= SEG; j++) {
        const a = j / SEG * Math.PI * 2, rib = 1 + ([.004, .006, .012][i] ?? .028) * Math.cos(a * RIBS), x = Math.cos(a), y = Math.sin(a), k = (i * (SEG + 1) + j) * 3;
        for (let q = 0; q < 3; q++) { const X_ = X.getComponent(q), Y_ = Y.getComponent(q); p[k + q] = P.getComponent(q) + X_ * x * rx * rib + Y_ * y * ry * rib; nn[k + q] = X_ * x + Y_ * y + (i < 2 ? -D.getComponent(q) * .8 : 0); }
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return m;
}

// ---- Headset mic: a pivot on the silver ear, a thin silver arm past her cheek, a soft pink tip.
// Coordinates are KT's own standing ones (feet at 0); the caller hangs it on her head bone.
export function makeMic(ramp) {
  const { toon, glow, add } = kit(ramp, .0011), g = new T.Group(); g.name = 'KT headset mic';
  const silver = toon('#dcdcec'), pearl = toon('#f2eaff'), pink = toon('#f2a3cc');
  silver.color.set('#a8a3b4');
  const arm = [[.133, 1.782, .034], [.139, 1.748, .066], [.127, 1.714, .098], [.1, 1.69, .122], [.066, 1.68, .134]];
  add(g, tube(arm, .0027, 30), silver);
  const hub = new T.CylinderGeometry(.0145, .0165, .012, 22); hub.rotateZ(Math.PI / 2); hub.rotateY(-.5);
  add(g, hub, silver, .129, 1.787, .03);
  add(g, new T.SphereGeometry(.0085, 16, 12), pearl, .1362, 1.787, .0342, false);
  const foam = new T.CapsuleGeometry(.0092, .011, 6, 16); foam.rotateZ(Math.PI / 2); foam.rotateY(.45);
  add(g, foam, pink, .056, 1.6785, .1365);
  const led = add(g, new T.SphereGeometry(.0032, 10, 8), glow('#8fd8c0'), .08, 1.684, .1335, false);
  g.userData.led = led.material;
  return g;
}

function heartShape(r) {
  const s = new T.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.7, r * .1, -r * .9, r * 1.2, 0, r * .45); s.bezierCurveTo(r * .9, r * 1.2, r * 1.7, r * .1, 0, -r); return s;
}

export function createDeskSet(ramp) {
  const { tex, toon, glow, add } = kit(ramp);
  const root = new T.Group(); root.name = 'KT desk set';
  const backdrop = new T.Group(), furniture = new T.Group(), chair = new T.Group();
  root.add(backdrop, furniture, chair);

  // Shoji wall with the desk page's pink and teal neon.
  const wallM = new T.MeshBasicMaterial({ map: tex(file('wall.webp')), toneMapped: false });
  add(backdrop, new T.PlaneGeometry(4.3, 2.42), wallM, 0, .93, -1.35, false);
  add(backdrop, new T.PlaneGeometry(14, 8), new T.MeshBasicMaterial({ color: '#1f1428', toneMapped: false }), 0, .9, -1.37, false);
  // The cat on the wall monitor.
  const screenM = new T.MeshBasicMaterial({ map: tex(new URL('../../cat-poster.webp', import.meta.url).href), toneMapped: false });
  const plum = toon('#6d5a80'), silver = toon('#cbc4de');
  const mon = new T.Group(); mon.position.set(.78, 1.27, -1.1); mon.rotation.y = -.16; backdrop.add(mon);
  add(mon, rbox(.68, .44, .035, .02), silver); add(mon, new T.PlaneGeometry(.635, .395), screenM, 0, 0, .0185, false);
  add(backdrop, rbox(.05, .7, .05, .015), plum, .8, .8, -1.16, false);

  // Desk: plum top, pastel checker mat, closed front with a drawer.
  const top = DESK_TOP, wood = toon('#8b76a0'), woodDark = toon('#4a3a5c'), brass = toon('#e2b878'), ivory = toon('#fff4e6'), pink = toon('#ec9dbf');
  add(furniture, rbox(2.5, .045, .62, .02), wood, 0, top - .0225, .62);
  add(furniture, rbox(2.4, .72, .03, .01), woodDark, 0, top - .4, .88, false);
  for (const x of [-.62, .62]) { add(furniture, rbox(1.1, .17, .03, .012), wood, x, top - .16, .9); add(furniture, rbox(.2, .016, .02, .008), brass, x, top - .16, .925, false); }
  const matTex = tex(new URL('../../mall-world-beta/roblox-assets/tex-desktop.png', import.meta.url).href); matTex.wrapS = matTex.wrapT = T.RepeatWrapping; matTex.repeat.set(.9, .42);
  add(furniture, rbox(.98, .006, .4, .003), toon('#ffffff', { map: matTex }), 0, top + .003, .64, false);

  // HHKB-size board in matcha greens, facing her.
  const kb = new T.Group(); kb.position.set(.02, top + .012, .72); kb.rotation.y = Math.PI; furniture.add(kb);
  add(kb, rbox(.4, .022, .155, .01), ivory, 0, .006, 0).rotation.x = .07;
  const rows = [15, 14, 13, 12, 5], keyG = rbox(.0222, .013, .0222, .004), n = rows.reduce((a, b) => a + b);
  const keys = new T.InstancedMesh(keyG, toon('#ffffff'), n), o = new T.Object3D(), col = new T.Color(); let i = 0;
  rows.forEach((count, r) => {
    const widths = Array(count).fill(1); if (r === 1) widths[0] = 1.5; if (r === 2) { widths[0] = 1.7; widths[12] = 2.3; } if (r === 3) { widths[0] = 2.2; widths[11] = 1.8; } if (r === 4) { widths.splice(0, 5, 1, 1.4, 6, 1.4, 1); }
    const total = widths.reduce((a, b) => a + b), unit = (r === 4 ? .275 : .378) / total; let x = -unit * total / 2;
    widths.forEach((w, k) => {
      o.position.set(x + w * unit / 2, .027 - (r - 2) * .0021, (r - 2) * .0265); o.scale.set(w * unit / .0222 * .9, 1, 1.06); o.rotation.x = .07; o.updateMatrix(); keys.setMatrixAt(i, o.matrix);
      keys.setColorAt(i++, col.set(k === 0 || k === count - 1 ? '#93ad67' : '#c6dc97')); x += w * unit;
    });
  });
  kb.add(keys);

  // Pleated lamp, left of frame; pink gooseneck and dripper, right.
  const lamp = new T.Group(); lamp.position.set(-.76, top, .44); furniture.add(lamp);
  add(lamp, lathe([[0, 0], [.09, 0], [.095, .012], [.05, .04], [.022, .16], [.016, .3], [0, .3]]), ivory);
  const pleat = new T.CylinderGeometry(.115, .145, .25, 72, 1, true), pq = pleat.attributes.position;
  for (let k = 0; k < pq.count; k++) { const a = Math.atan2(pq.getX(k), pq.getZ(k)), q = 1 + .025 * Math.cos(a * 36); pq.setX(k, pq.getX(k) * q); pq.setZ(k, pq.getZ(k) * q); }
  const shadeM = toon('#ffe3b0', { emissive: '#ffb765', emissiveIntensity: .42, side: T.DoubleSide });
  add(lamp, pleat, shadeM, 0, .41, 0, false);
  for (const [y, r] of [[.285, .147], [.535, .117]]) add(lamp, new T.TorusGeometry(r, .004, 6, 48), brass, 0, y, 0, false).rotation.x = Math.PI / 2;

  const kettle = new T.Group(); kettle.position.set(.8, top, .45); kettle.rotation.y = 2.75; furniture.add(kettle);
  add(kettle, lathe([[0, 0], [.092, 0], [.098, .012], [.056, .165], [.05, .175], [0, .18]]), pink);
  add(kettle, lathe([[.05, .172], [.052, .182], [.02, .192], [.016, .212], [0, .215]]), brass);
  add(kettle, tube([[.08, .045, 0], [.135, .055, 0], [.145, .12, 0], [.165, .178, 0], [.2, .186, 0]], .0085), pink);
  add(kettle, tube([[-.052, .165, 0], [-.12, .168, 0], [-.137, .11, 0], [-.115, .055, 0]], .0105), brass);
  const pour = new T.Group(); pour.position.set(.535, top, .42); furniture.add(pour);
  const glass = new T.MeshPhongMaterial({ color: '#dcd2f0', transparent: true, opacity: .42, shininess: 90, side: T.DoubleSide, depthWrite: false });
  add(pour, lathe([[0, .002], [.058, .002], [.062, .02], [.04, .085], [.038, .1]]), glass, 0, 0, 0, false);
  add(pour, lathe([[0, .004], [.055, .004], [.052, .035], [0, .035]]), toon('#7a4630'), 0, 0, 0, false);
  add(pour, lathe([[.026, .1], [.03, .112], [.066, .17], [.063, .17], [.026, .114]]), pink);
  add(pour, new T.CylinderGeometry(.05, .05, .006, 28), pink, 0, .104, 0);

  // From KT's real desk: the pink can, the handheld with pink grips, the star-glitter resin kid,
  // pearls with a silver heart, and the e-ink tablet.
  const can = new T.Group(); can.position.set(.35, top, .6); can.rotation.y = -.5; furniture.add(can);
  add(can, lathe([[0, 0], [.026, 0], [.033, .01], [.033, .108], [.027, .12], [0, .12]]), pink);
  add(can, lathe([[.027, .118], [.029, .124], [.025, .124], [.023, .119], [0, .119]]), silver, 0, 0, 0, false);
  const label = new T.ShapeGeometry(heartShape(.015), 10); add(can, label, toon('#fff0f7'), 0, .062, .0338, false);
  for (const y of [.022, .098]) add(can, new T.TorusGeometry(.0334, .0013, 6, 36), toon('#d94d8c'), 0, y, 0, false).rotation.x = Math.PI / 2;

  const sw = new T.Group(); sw.position.set(-.44, top + .058, .56); sw.rotation.set(-.32, .3, 0); furniture.add(sw);
  add(sw, rbox(.2, .108, .014, .006), toon('#37304a')); add(sw, new T.PlaneGeometry(.176, .098), glow('#6d5fa0'), 0, 0, .0075, false);
  for (const sx of [-1, 1]) {
    add(sw, rbox(.037, .108, .016, .008), pink, sx * .119, 0, 0);
    add(sw, new T.CylinderGeometry(.0085, .0085, .012, 16), toon('#3d3350'), sx * .119, sx * -.022, .012, false).rotation.x = Math.PI / 2;
    for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) add(sw, new T.SphereGeometry(.003, 8, 6), toon('#3d3350'), sx * .119 + x * .0075, sx * .022 + y * .0075, .008, false);
  }

  const kid = new T.Group(); kid.position.set(-.31, top + .004, .78); kid.rotation.y = .35; furniture.add(kid);
  const resin = new T.MeshPhongMaterial({ color: '#e6ecf6', transparent: true, opacity: .46, shininess: 130, specular: '#ffffff', depthWrite: false });
  const blob = (x, y, z, sx, sy, sz) => { const m = add(kid, new T.SphereGeometry(1, 20, 16), resin, x, y, z, false); m.scale.set(sx, sy, sz); return m; };
  const parts = [[0, .085, 0, .034, .032, .032], [0, .035, 0, .025, .032, .022], [-.026, .045, .008, .009, .017, .009], [.026, .045, .008, .009, .017, .009], [-.014, .008, .016, .012, .01, .02], [.014, .008, .016, .012, .01, .02], [-.027, .112, 0, .012, .012, .008], [.027, .112, 0, .012, .012, .008]];
  parts.forEach(p => blob(...p));
  const starS = new T.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? .0011 : .0027; starS[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const stars = new T.InstancedMesh(new T.ShapeGeometry(starS), new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }), 90);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 90; k++) {
    const p = parts[k % 5 < 3 ? 0 : 1], a = rnd() * 6.283, c = rnd() * 2 - 1, q = Math.sqrt(1 - c * c), r = .6 + .34 * rnd();
    o.position.set(p[0] + q * Math.cos(a) * p[3] * r, p[1] + c * p[4] * r, p[2] + Math.abs(q * Math.sin(a)) * p[5] * r); o.rotation.set(rnd() - .5, rnd() - .5, rnd() * 6); o.scale.setScalar(.8 + rnd() * .7); o.updateMatrix(); stars.setMatrixAt(k, o.matrix); stars.setColorAt(k, col.set(['#ffffff', '#f6d6ee', '#d6f3ec'][k % 3]));
  }
  kid.add(stars);

  const pearls = new T.InstancedMesh(new T.SphereGeometry(.0082, 12, 10), toon('#ffe1e6'), 20);
  for (let k = 0; k < 20; k++) { const a = k / 21 * Math.PI * 2 + 1.8; o.position.set(.27 + Math.cos(a) * .05, top + .014, .8 + Math.sin(a) * .032); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); pearls.setMatrixAt(k, o.matrix); }
  furniture.add(pearls);
  const hg = new T.ExtrudeGeometry(heartShape(.012), { depth: .003, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 3 });
  const heart = add(furniture, hg, silver, .262, top + .01, .842); heart.rotation.x = -Math.PI / 2 + .3;
  const tab = new T.Group(); tab.position.set(-.52, top + .012, .78); tab.rotation.y = .22; furniture.add(tab);
  add(tab, rbox(.19, .008, .145, .003), toon('#4b4658')); add(tab, rbox(.172, .002, .13, .001), toon('#e9ebe4'), 0, .0045, 0, false);

  // Soft contact shadows, so nothing floats (no shadow-map pass: phones).
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 6, 32, 32, 32);
  gr.addColorStop(0, 'rgba(48,24,66,.5)'); gr.addColorStop(1, 'rgba(48,24,66,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const shadowM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthWrite: false });
  for (const [x, z, w, d] of [[-.76, .45, .3, .24], [.8, .46, .32, .25], [.535, .43, .19, .15], [.35, .61, .12, .1], [-.31, .785, .12, .1], [.02, .725, .52, .25], [-.44, .6, .36, .12]]) add(furniture, new T.PlaneGeometry(w, d), shadowM, x, top + .0075, z, false).rotation.x = -Math.PI / 2;

  // Lilac wingback, the chair from her Mall World desk.
  const velvet = toon('#a893c2'), cushion = (x, y, z, w, h, d, rx = 0, rz = 0) => { const m = add(chair, rbox(w, h, d, .075), velvet, x, y, z); m.rotation.set(rx, 0, rz); return m; };
  cushion(0, .4, 0, .74, .16, .6); cushion(0, .86, -.33, .66, .9, .15, -.08); cushion(0, 1.2, -.36, .74, .3, .17, -.08);
  for (const [y, xs] of [[1.245, [-.27, -.09, .09, .27]], [1.14, [-.18, 0, .18]]]) for (const x of xs) add(chair, new T.SphereGeometry(.013, 12, 8), toon('#d9c8ea'), x, y, -.272, false);
  for (const sx of [-1, 1]) { cushion(sx * .34, .98, -.27, .13, .62, .24, 0, -sx * .06); cushion(sx * .44, .62, -.02, .13, .13, .44); }
  add(chair, new T.CylinderGeometry(.035, .04, .34, 14), silver, 0, .17, 0, false);

  let powered = true;
  return {
    root, backdrop, furniture, chair, shade: shadeM,
    setBackdrop(on) { powered = on; backdrop.visible = on; }, get hasBackdrop() { return powered; },
    // k: 1 in place, 0 sunk below the stage.
    place(k) { const y = -1.7 * (1 - k); furniture.position.y = y; chair.position.y = y; furniture.visible = chair.visible = k > .01; }
  };
}
