// mycelium-pilot.js: the mushroom network flies the little plane (KT, 27 Dec 2026).
// It grows from the cabin floor into the pilot's seat, joins the dials, the yoke, the wings and the tail, and then it steers.
// The light on the threads is not decoration. A knock on a wing travels in to the mushrooms, they work out an answer, and
// the answer travels back out to the edge that has to move. That loop (sense, compare, act, sense again) is what cybernetics is.
// REAL: a feedback loop can keep a plane level. Fungi pass electrical and chemical signals. STORY: that they could do this.
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const CH = { LEFT: 0, RIGHT: 1, TAIL: 2, FIN: 3, DIALS: 4, YOKE: 5, NOSE: 6, CABIN: 7 }, SPEED = 14, HIST = 64, TICK = 1 / 30;
// The network's own note colours: a place on the circle of fifths, never red (red is danger). Same rule as pd-mycelium.js.
const FIFTHS = [0, 1, 2, -1, 3, -2, 4, 1], hue = k => (((190 - 30 * k) % 360 + 360) % 360) / 360;

/* ---------- the pilot: no pictures, so it can be tested on its own ---------- */
// reach (0 to 1 each) is how far the network has grown to the wings, the tail and the yoke. Nothing it hasn't reached can be felt or moved.
export function makeAutopilot({ far = [5.2, 5.2, 5.0] } = {}) {
  const s = { roll: 0, pitch: 0, dRoll: 0, dPitch: 0, aileron: 0, elevator: 0, gustL: 0, gustR: 0, gustP: 0, feel: [0, 0, 0], act: [0, 0, 0], calm: 0 };
  const line = d => { const q = [], wait = Math.round(d / SPEED / TICK); return v => { q.push(v); return q.length > wait ? q.shift() : 0; }; };   // a nerve: what goes in comes out later
  const sense = [line(far[0]), line(far[1]), line(far[2])], move = [line(far[0]), line(far[2])]; let left = 0;
  function tick(reach) {
    const wings = Math.min(reach[0], reach[1]), kick = (s.gustL - s.gustR) * 1.5;
    s.dRoll += (kick + s.aileron * 1.7 * wings - s.dRoll * .55 - s.roll * .12) * TICK; s.roll = clamp(s.roll + s.dRoll * TICK, -1.1, 1.1);
    s.dPitch += (s.gustP * 1.1 + s.elevator * 1.2 * reach[2] - s.dPitch * .9 - s.pitch * .5) * TICK; s.pitch = clamp(s.pitch + s.dPitch * TICK, -.5, .5);
    // what each end feels, and how strongly, on its way in
    s.feel = [clamp(Math.abs(s.gustL) + Math.abs(s.dRoll) * .8 * (s.dRoll > 0 ? 1 : .35)) * reach[0], clamp(Math.abs(s.gustR) + Math.abs(s.dRoll) * .8 * (s.dRoll < 0 ? 1 : .35)) * reach[1], clamp(Math.abs(s.gustP) + Math.abs(s.dPitch) * 1.6) * reach[2]];
    const r = sense[0](s.roll * wings), dr = sense[1](s.dRoll * wings), p = sense[2]((s.pitch * .9 + s.dPitch * 1.1) * reach[2]);
    const wantA = clamp(-(r * .3 + dr * .55), -1, 1), wantE = clamp(-p * .6, -1, 1); s.act = [Math.abs(wantA), Math.abs(wantA), Math.abs(wantE)];
    s.aileron = move[0](wantA); s.elevator = move[1](wantE);
    s.gustL *= .93; s.gustR *= .93; s.gustP *= .93; s.calm = mix(s.calm, Math.abs(s.roll) + Math.abs(s.dRoll) + Math.abs(s.pitch) < .12 ? 1 : 0, .02);
  }
  return Object.assign(s, { gust(side, k = 1) { if (side > 0) s.gustL += k; else if (side < 0) s.gustR += k; else s.gustP += k; }, step(dt, reach) { left += Math.min(dt, .25); let n = 0; while (left >= TICK) { left -= TICK; tick(reach); n++; } return n; } });
}

/* ---------- growing it ---------- */
export function makeMyceliumPilot(T, plane, { rich = 1, seed = 7 } = {}) {
  let h = seed * 9301 + 49297; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647, spread = k => (rnd() - .5) * 2 * k, V = p => new T.Vector3(...p);
  const pal = FIFTHS.map(k => new T.Color().setHSL(hue(k), .85, .66)), far = new Array(8).fill(1);
  const P = [], N = [], D = [], R = [], C = [], I = [], caps = []; let cur = { P, N, D, R, C, I };
  // one thread: points, how far from the root it starts, thickness at each end, which nerve it belongs to
  function thread(pts, d0, r0, r1, ch, sides = r0 > .006 ? 5 : 3) {
    if (pts.length < 2) return d0; const c = new T.CatmullRomCurve3(pts.map(V), false, 'centripetal'), L = c.getLength(), n = Math.max(3, pts.length > 9 ? pts.length * 2 : 0, Math.min(64, Math.round(L / (r0 > .006 ? .045 : .05)))), g = new T.TubeGeometry(c, n, 1, sides), p = g.attributes.position, q = g.attributes.normal, o = cur.P.length / 3;
    for (let i = 0; i < p.count; i++) { const u = g.attributes.uv.getX(i), r = mix(r0, r1, u), nx = q.getX(i), ny = q.getY(i), nz = q.getZ(i); cur.P.push(p.getX(i) + nx * (r - 1), p.getY(i) + ny * (r - 1), p.getZ(i) + nz * (r - 1)); cur.N.push(nx, ny, nz); cur.D.push(d0 + u * L); cur.R.push(r); cur.C.push(ch); }
    for (const i of g.index.array) cur.I.push(i + o); g.dispose(); if (ch !== CH.CABIN) far[ch] = Math.max(far[ch], d0 + L); return d0 + L;
  }
  const cap = (at, size, d, ch, lean = [0, 1, 0], tint = ch) => caps.push({ at, size, d, ch, lean, tint });
  const wander = (a, b, n, k, fix = p => p) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, w = Math.sin(u * PI) * k; return fix([mix(a[0], b[0], u) + spread(w), mix(a[1], b[1], u) + spread(w * .6), mix(a[2], b[2], u) + spread(w)]); });

  // the root: a braid along the floor from behind the back seat, up the front of the pilot's seat
  const SEAT = [.26, 1.085, -.06], HUBD = 1.75;
  for (let k = 0; k < 7; k++) { const a = k * 2.4, s = .028 + .014 * (k % 3); thread([[.03 + Math.cos(a) * s * 2, .80, -1.18], [.02 + Math.cos(a + 1) * s, .806, -.8], [.01 + Math.cos(a + 2) * s, .81, -.45], [.03 + Math.cos(a + 3) * s, .815, -.05], [.12 + Math.cos(a) * s, .83, .17], [.24 + Math.cos(a + 1) * s * 1.6, .93, .165], [.26 + Math.cos(a) * s * 2, 1.07, .10], [SEAT[0] + Math.cos(a) * .05, 1.082, SEAT[2] + Math.sin(a) * .05]], 0, .0085 - (k % 3) * .002, .006, CH.CABIN); }
  // threads over the seat cushion and up its back, like a small nest
  for (let k = 0; k < 34 * rich; k++) { const a = rnd() * 2 * PI, r = .12 + rnd() * .11, x = clamp(SEAT[0] + Math.cos(a) * r, .06, .46), z = clamp(SEAT[2] + Math.sin(a) * r, -.27, .12); const end = [x, 1.073 - z * .06 + (z < -.24 ? .02 : 0), z], pts = wander(SEAT, end, 4, .025, p => [p[0], 1.072 - p[2] * .06, p[2]]); if (z < -.2) for (let i = 1; i <= 4; i++) pts.push([x + spread(.03), 1.09 + i * .09 * (.6 + rnd() * .5), -.292 - i * .016]); thread(pts, HUBD - .1, .004, .0016, CH.CABIN); }
  // the pilot
  cap(SEAT, .150, HUBD, CH.CABIN, [.02, 1, .03], 0); for (const [dx, dz, s, t] of [[-.10, .06, .075, 5], [.11, .05, .085, 1], [.05, .12, .055, 3], [-.05, .13, .045, 2], [-.13, -.05, .06, 4], [.14, -.06, .05, 6], [.02, -.13, .07, 1], [-.08, -.14, .045, 5]]) cap([SEAT[0] + dx, 1.075, SEAT[2] + dz], s, HUBD + .1 + rnd() * .5, CH.CABIN, [dx * 1.6, 1, dz * 1.6], t);

  // to the dials: down off the seat, up the middle of the panel, then a ring round every face
  const PZ = .588; for (let i = 0; i < 6; i++) { const cx = .375 - (i % 3) * .125, cy = 1.40 - Math.floor(i / 3) * .125; let d = HUBD; const from = [mix(.16, .36, i / 5), 1.05, .10];
    d = thread([SEAT, from, [from[0], .92, .24], [mix(from[0], cx, .5), 1.0, .46], [cx + spread(.02), 1.14, PZ - .012], [cx - .062, cy - .03, PZ]], d, .0052, .0036, CH.DIALS); thread(Array.from({ length: 15 }, (_, k) => { const a = PI + .4 + k / 14 * 2 * PI; return [cx + Math.cos(a) * .0625, cy + Math.sin(a) * .0625, PZ + Math.sin(k * 2.1) * .002]; }), d, .0036, .0024, CH.DIALS);
    for (let k = 0; k < 4 * rich; k++) { const a = rnd() * 2 * PI; thread(wander([cx + Math.cos(a) * .063, cy + Math.sin(a) * .063, PZ], [cx + Math.cos(a) * (.1 + rnd() * .07), clamp(cy + Math.sin(a) * (.1 + rnd() * .06), 1.2, 1.47), PZ], 3, .012, p => [p[0], p[1], PZ]), d + .25, .002, .001, CH.DIALS); } }
  for (let k = 0; k < 7; k++) { const x = .46 - k * .145 + spread(.03); thread([[clamp(x, -.44, .44), 1.44, PZ - .004], [x, 1.492, .575], [x + spread(.05), 1.506, .66 + rnd() * .12]], far[CH.DIALS] - .1, .003, .0022, CH.DIALS); cap([x, 1.503, .60 + rnd() * .07], .028 + rnd() * .026, far[CH.DIALS] + .05 + k * .04, CH.DIALS, [0, 1, -.25], k % 7); }

  // up the walls, over the windows and the ceiling: hull points pulled just inside the skin
  const wall = (z, a, k = .925) => { const p = plane.skin.hull(z, a); return [p[0] * k, mix(1.25, p[1], k), z]; };
  for (const side of [1, -1]) for (let k = 0; k < 9 * rich; k++) { const z0 = mix(.42, -1.4, (k + .5) / (9 * rich)), up = .55 + rnd() * .9, pts = [[side * .1, .806, z0 * .5], [side * .3, .80, z0 * .8]]; for (let i = 0; i <= 7; i++) { const a = mix(-.62, up, i / 7), z = z0 + Math.sin(i * 1.3 + k) * .05; pts.push(wall(z, side > 0 ? a : PI - a)); } thread(pts, HUBD - .7 + Math.abs(z0) * .3, .0055, .0014, CH.CABIN); }

  // fine growth that spreads over a surface and forks, the way it does across a log. on(u, v) gives a point.
  function creep(on, u, v, dir, d, len, r, ch, deep = 0) { const pts = [on(u, v)], step = .045; let a = dir, at = 0, kids = []; while (at < len) { a += spread(.42); u += Math.cos(a) * step; v += Math.sin(a) * step; const p = on(u, v); if (!p) break; pts.push(p); at += step; if (deep < 3 && rnd() < .42 * rich) kids.push([u, v, a + (rnd() < .5 ? 1 : -1) * (.5 + rnd() * .6), d + at]); } if (pts.length > 2) thread(pts, d, r, r * .45, ch, 3); for (const [x, y, b, e] of kids) creep(on, x, y, b, e, (len - (e - d)) * .75 + .05, r * .68, ch, deep + 1); }
  const floor = (x, z) => Math.abs(x) < .46 && z > -1.45 && z < .5 ? [x, .797, z] : null, face = (x, y) => Math.abs(x) < .47 && y > 1.19 && y < 1.478 ? [x, y, PZ + .004] : null, shelf = (x, z) => Math.abs(x) < .46 && z > .585 && z < .84 ? [x, 1.504, z] : null, back = (x, y) => x > .07 && x < .45 && y > 1.03 && y < 1.58 ? [x, y, -.298 - (y - 1.03) * .17] : null;
  for (let k = 0; k < 9; k++) creep(floor, .03 + spread(.03), -1.0 + k * .14, k % 2 ? .3 + rnd() : 2.6 + rnd(), .3 + k * .14, .55, .0034, CH.CABIN);
  for (let k = 0; k < 6; k++) creep(back, .14 + k * .05, 1.06, 1.57 + spread(.3), HUBD + .1, .5, .0034, CH.CABIN);
  for (let k = 0; k < 8; k++) creep(face, .44 - k * .125, 1.2 + rnd() * .06, 1.57 + spread(.7), far[CH.DIALS] - .5, .4, .0030, CH.DIALS);
  for (let k = 0; k < 7; k++) creep(shelf, .42 - k * .14, .6, 1.57 + spread(.6), far[CH.DIALS] - .1, .26, .0026, CH.DIALS);
  for (const side of [1, -1]) for (let k = 0; k < 7; k++) creep((z, a) => z < .45 && z > -1.45 && a > -.6 && a < 1.45 ? wall(z, side > 0 ? a : PI - a, .918) : null, .35 - k * .27, -.55, 1.57 + spread(.5), HUBD - .4 + k * .06, .95, .0034, CH.CABIN);
  // and over the outside of the cabin and the nose
  for (const side of [1, -1]) for (let k = 0; k < 10; k++) creep((z, a) => { if (z > 1.95 || z < -3.6 || a < -.5 || a > 1.5) return null; const p = plane.skin.hull(z, side > 0 ? a : PI - a); return [p[0] * 1.007, p[1] + .003, z]; }, 1.2 - k * .42, .02 + rnd() * .3, 1.2 + spread(.9), HUBD + 1.0 + Math.abs(.2 - k * .42) * .8, .8, .0052, k < 3 ? CH.NOSE : CH.TAIL);

  // out along the wings. A walker in span and depth, so the veins lie on the real wing, with twigs that head for the edges.
  const out = [];
  for (const [ch, side] of [[CH.LEFT, 1], [CH.RIGHT, -1]]) {
    const on = (s, x, up = .004) => { const p = plane.skin.wing(side, clamp(s, .012, .985), clamp(x, .02, .985)); return [p[0], p[1] + up, p[2]]; }, root = [side * .42, .80, .02];
    let d0 = thread([SEAT, [side > 0 ? .4 : -.02, 1.0, .1], [side * .34, .83, .06], root], HUBD, .008, .008, ch); const start = on(.05, .42, .008); d0 = thread([root, [side * .56, .80, .0], [side * .60, .93, .05], start], d0, .009, .011, ch);
    const veins = [[.42, .30, .0125], [.42, .72, .0105], [.42, .50, .009], [.42, .12, .007]];
    for (const [x0, x1, r] of veins) { let s = .05, x = x0, d = d0, pts = [on(s, x, .008)], heads = [], drift = 0; const goal = .97 - rnd() * .02;
      while (s < goal) { s = Math.min(goal, s + .035); drift = drift * .7 + spread(.028); x = clamp(mix(x, x1 + drift, .22) + drift * .5, .04, .95); pts.push(on(s, x, .007)); if (rnd() < .82) heads.push([s, x, pts.length - 1]); }
      const len = pts.slice(1).reduce((n, p, i) => { const q = pts[i]; return n + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, 0); thread(pts, d, r, .0045, ch);
      for (const [hs, hx, i] of heads) for (let b = 0; b < (rnd() < .5 ? 2 : 1); b++) { const dir = rnd() < .5 ? 1 : -1, n = 4 + Math.floor(rnd() * 5), tw = [on(hs, hx, .005)]; let bs = hs, bx = hx, sub = []; for (let j = 0; j < n; j++) { bs += .008 + rnd() * .014; bx += dir * (.028 + rnd() * .04); if (bx < .03 || bx > .975 || bs > .98) break; tw.push(on(bs, bx, .004)); sub.push([bs, bx]); }
        const dh = d + len * i / (pts.length - 1), e = thread(tw, dh, .0048 * mix(1, .7, hs), .0014, ch);
        for (const [ss, sx] of sub) if (rnd() < .6 * rich) { const g = rnd() < .5 ? 1 : -1; thread([on(ss, sx, .003), on(ss + .012, sx + g * .02, .003), on(ss + .02 + rnd() * .02, sx + g * (.03 + rnd() * .04), .002)], mix(dh, e, .7), .0022, .0008, ch); }
        if (tw.length > 3 && rnd() < .3) { const p = tw[tw.length - 1]; cap(p, .03 + rnd() * .045, e, ch, [side * -.1, 1, -.35], Math.floor(rnd() * 7)); } } }
    const tip = on(.965, .42); for (let k = 0; k < 5; k++) cap(on(.93 + k * .012, .2 + k * .14), .05 + rnd() * .05, far[ch] - .05 + k * .05, ch, [side * .35, 1, -.3], k); out.push(tip);
  }
  // back along the spine to the tail and up the fin
  for (const side of [1, -1]) for (const [a0, a1, ch, r] of [[.75, 1.12, CH.TAIL, .009], [.28, .62, CH.TAIL, .007], [1.2, 1.42, CH.FIN, .008]]) {
    const on = (z, a, up = .006) => { const c = plane.skin.hull(z, side > 0 ? a : PI - a), q = plane.skin.hull(z, side > 0 ? a : PI - a).map((v, i) => i === 0 ? v * (1 + up / .4) : i === 1 ? v + up : v); return [q[0], q[1], c[2]]; };
    const from = [side * .5, .84, -1.1], d = thread([SEAT, [side > 0 ? .3 : .0, .83, -.45], [side * .42, .81, -.8], from], HUBD, .006, .006, ch), pts = [[side * .55, 1.02, -1.45]]; let drift = 0; for (let z = -1.7; z > -3.95; z -= .15) { drift = drift * .7 + spread(.07); pts.push(on(z, clamp(mix(a0, a1, smooth(-1.7, -3.9, z)) + drift, .05, 1.52))); } const d1 = thread([from, ...pts], d, r, .005, ch);
    pts.forEach((p, i) => { if (i < 2 || i > pts.length - 2 || rnd() > .85) return; const z = p[2], a = mix(a0, a1, smooth(-1.7, -3.9, z)), g = rnd() < .5 ? 1 : -1; thread([p, on(z - .07, a + g * .12, .004), on(z - .15 - rnd() * .1, a + g * (.22 + rnd() * .2), .003)], d + (d1 - d) * i / pts.length, .0036, .001, ch); if (rnd() < .16) cap(on(z - .05, a), .035 + rnd() * .04, d + (d1 - d) * i / pts.length + .2, ch, [side * .3, 1, -.3], Math.floor(rnd() * 7)); });
    if (ch === CH.TAIL) for (const x of [.22, .55]) { const tp = [pts.at(-1)]; for (let s = .06; s < .96; s += .1) { const q = plane.skin.tail(side, s, clamp(x + spread(.08) + s * .12, .05, .95)); tp.push([q[0], q[1] + .005, q[2]]); if (rnd() < .5) { const b = plane.skin.tail(side, Math.min(.97, s + .08), .93); thread([[q[0], q[1] + .004, q[2]], [b[0], b[1] + .003, b[2]]], d1 + s * 1.3, .003, .001, ch); } } const e = thread(tp, d1, .006, .0025, ch); if (a0 > .5) cap(tp.at(-1), .07, e, ch, [side * .3, 1, -.3], 3); }
    else { const fp = [pts.at(-1)]; for (let s = .08; s < .95; s += .11) { const q = plane.skin.fin(s, clamp(.45 + spread(.2), .1, .9), side < 0); fp.push([q[0] + side * .005, q[1], q[2]]); const b = plane.skin.fin(Math.min(.96, s + .06), rnd() < .5 ? .1 : .94, side < 0); thread([fp.at(-1), [b[0] + side * .003, b[1], b[2]]], d1 + s * .8, .003, .001, ch); } const e = thread(fp, d1, .006, .0025, ch); if (side > 0) { cap([0, 2.345, -4.25], .085, e, ch, [0, 1, -.35], 1); cap([.02, 2.30, -4.13], .05, e + .1, ch, [.3, 1, 0], 5); } }
  }
  // forward over the nose to a ring behind the propeller
  for (let k = 0; k < 6; k++) { const a = mix(.35, PI - .35, k / 5), pts = [[Math.cos(a) * .42, .83, .5], wall(.7, a > PI / 2 ? PI - .1 : .1, .9), ]; pts.length = 1; const d = thread([SEAT, [.2, .83, .2], [Math.cos(a) * .4, .82, .55], [Math.cos(a) * .48, .95, .86]], HUBD, .005, .005, CH.NOSE), path = [[Math.cos(a) * .5, 1.0, .93]]; for (let z = 1.02; z < 2.07; z += .13) { const b = a + Math.sin(z * 7 + k) * .1, p = plane.skin.hull(z, b); path.push([p[0] * 1.012, p[1] + .006, z]); } const e = thread([[Math.cos(a) * .48, .95, .86], ...path], d, .0065, .003, CH.NOSE); if (k % 2) cap(path[3], .045 + rnd() * .03, e - .5, CH.NOSE, [Math.cos(a) * .7, 1, .1], k); }

  const mats = [], geos = [], group = new T.Group(); group.name = 'mycelium-pilot';
  // signals: a strip of recent history per nerve. Red is what is felt, green is what is sent. The shader reads it as light moving along the thread.
  const past = new Uint8Array(HIST * 8 * 4), tape = new T.DataTexture(past, HIST, 8, T.RGBAFormat); tape.magFilter = tape.minFilter = T.LinearFilter; tape.wrapS = T.RepeatWrapping; tape.needsUpdate = true;
  const U = { uGrow: { value: 0 }, uTape: { value: tape }, uHead: { value: 0 }, uFar: { value: far.slice() }, uPal: { value: pal }, uTime: { value: 0 }, uRest: { value: .24 } }, READ = `uniform float uGrow,uHead,uTime,uRest,uFar[8];uniform sampler2D uTape;uniform vec3 uPal[8];
    vec4 tapeAt(float ch,float back){return texture2D(uTape,vec2((uHead-clamp(back,0.,60.)-.5)/${HIST}.,(ch+.5)/8.));}
    vec2 signal(float ch,float d){float t=${(1 / SPEED / TICK).toFixed(5)},f=uFar[int(ch+.5)];return vec2(tapeAt(ch,(f-min(d,f))*t).r,tapeAt(ch,max(d-1.75,0.)*t).g);}`;
  const skinMat = new T.ShaderMaterial({ uniforms: U, vertexShader: `attribute float aD,aR,aC;varying float vD,vC;varying vec3 vN,vV;uniform float uGrow;void main(){vD=aD;vC=aC;float w=smoothstep(0.,.5,uGrow-aD);vec4 p=modelViewMatrix*vec4(position-normal*aR*(1.-w),1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying float vD,vC;varying vec3 vN,vV;${READ}
    void main(){if(vD>uGrow)discard;vec3 n=normalize(vN);float rim=1.-abs(dot(n,normalize(vV))),young=smoothstep(.55,0.,uGrow-vD);vec2 s=signal(vC,vD);vec3 note=uPal[int(vC+.5)];
      float breath=.75+.25*sin(vD*5.-uTime*1.6);vec3 c=mix(vec3(.90,.86,.96),note,.42)*(.16+.2*max(n.y,0.)+.25*rim)*(.55+uRest)+note*(uRest*1.7+.12)*breath;
      c+=vec3(.62,1.,.86)*s.x*s.x*3.4+vec3(1.,.55,.92)*s.y*s.y*3.;c+=(note+.4)*young*1.5;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); mats.push(skinMat);
  const build = b => { const g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(b.P, 3)); g.setAttribute('normal', f(b.N, 3)); g.setAttribute('aD', f(b.D, 1)); g.setAttribute('aR', f(b.R, 1)); g.setAttribute('aC', f(b.C, 1)); g.setIndex(b.I); g.computeBoundingSphere(); geos.push(g); return new T.Mesh(g, skinMat); };
  const web = build(cur); web.name = 'mycelium-web'; group.add(web);
  // the yoke has its own threads so they turn with it: two spirals round the wheel, and one that reaches back to the seat
  const Y = [{ P: [], N: [], D: [], R: [], C: [], I: [] }, { P: [], N: [], D: [], R: [], C: [], I: [] }], wheel = u => { const q = [[-.125, .095, -.015], [-.14, .04, -.015], [-.10, -.005, -.01], [0, 0, -.005], [.10, -.005, -.01], [.14, .04, -.015], [.125, .095, -.015]], c = wheel.c ??= new T.CatmullRomCurve3(q.map(V)); return c.getPoint(u); };
  Y.forEach((b, i) => { cur = b; const d = HUBD + .75 + i * .5; for (const dir of [1, -1]) for (let k = 0; k < 3; k++) thread(Array.from({ length: 40 }, (_, j) => { const u = .5 + dir * j / 39 * .49, p = wheel(u), a = j * (.42 + k * .13) + k * 2.1 + Math.sin(j * .7 + k) * .5; return [p.x + Math.cos(a) * .010 * dir, p.y + Math.sin(a) * .0175, p.z + Math.cos(a) * .0175]; }), d, .0032 - k * .0006, .0012, CH.YOKE, 4); });
  const wheels = Y.map((b, i) => { const m = build(b); plane.yokes[i].add(m); return m; });
  cur = { P: [], N: [], D: [], R: [], C: [], I: [] }; for (let k = 0; k < 4; k++) thread([SEAT, [.26 + spread(.05), 1.09, .10], [.26 + spread(.04), 1.12, .24], [.26 + spread(.012), 1.2, .37], [.26, 1.243, .44]], HUBD, .0048, .0038, CH.YOKE); thread([[.26, 1.25, .56], [.1, 1.2, .55], [-.1, 1.2, .55], [-.26, 1.25, .56]], HUBD + .7, .004, .003, CH.YOKE); const arm = build(cur); arm.name = 'mycelium-arm'; group.add(arm); U.uFar.value = far.slice();

  /* ---------- mushrooms: one shape, many of them ---------- */
  const shape = new T.BufferGeometry(); { const pos = [], nor = [], part = [], idx = [], seg = 20, lathe = (prof, k) => { const o = pos.length / 3; prof.forEach(([r, y], i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; for (let j = 0; j <= seg; j++) { const t = j / seg * 2 * PI; pos.push(Math.cos(t) * r, y, Math.sin(t) * r); nor.push(Math.cos(t) * ty / l, -tx / l, Math.sin(t) * ty / l); part.push(k); if (i && j) { const q = o + i * (seg + 1) + j; idx.push(q, q - seg - 1, q - 1, q - 1, q - seg - 1, q - seg - 2); } } }); };
    lathe([[.15, 0], [.115, .12], [.09, .5], [.085, 1.0], [.10, 1.32]], 0); lathe([[.10, 1.30], [.45, 1.27], [.80, 1.17], [.93, 1.09]], 2); lathe([[.93, 1.09], [1.0, 1.10], [1.01, 1.18], [.93, 1.42], [.74, 1.68], [.48, 1.86], [.22, 1.95], [.001, 1.97]], 1);
    shape.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); shape.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); shape.setAttribute('aPart', new T.Float32BufferAttribute(part, 1)); shape.setIndex(idx); geos.push(shape); }
  const n = caps.length; shape.setAttribute('aCap', new T.InstancedBufferAttribute(new Float32Array(caps.flatMap(c => [c.d, c.ch, c.tint, rnd() * 6.3])), 4));
  const capMat = new T.MeshStandardMaterial({ roughness: .42, side: T.DoubleSide }); capMat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aPart;attribute vec4 aCap;varying float vPart;varying vec3 vP,vNote;varying vec2 vSig;${READ}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vPart=aPart;vP=position;vNote=uPal[int(aCap.z+.5)];vSig=signal(aCap.y,aCap.y>6.5?1.8:aCap.x);float g=clamp((uGrow-aCap.x)*1.6,0.,1.),pop=1.-pow(1.-g,3.)*cos(g*9.);transformed*=vec3(mix(.3,1.,g),1.,mix(.3,1.,g))*max(pop,.0001);transformed.x+=sin(uTime*1.3+aCap.w)*.05*transformed.y*transformed.y*.3;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPart;varying vec3 vP,vNote;varying vec2 vSig;uniform float uRest;').replace('#include <color_fragment>', `float az=atan(vP.z,vP.x),yy=(vP.y-1.1)/.87;vec2 sc=vec2(az*2.4,yy*3.4),si=floor(sc),sf=fract(sc)-.5;float hs=fract(sin(dot(si,vec2(12.9,78.2)))*43758.5),spot=smoothstep(.30,.20,length(sf*vec2(max(length(vP.xz),.25)*1.3,1.)+vec2(hs-.5,fract(hs*7.)-.5)*.3))*step(.35,hs)*step(.12,yy)*step(yy,.93);
      float capOn=step(.5,vPart)*step(vPart,1.5),gill=step(1.5,vPart),rr=length(vP.xz),ribs=.62+.38*sin(atan(vP.z,vP.x)*34.);
      diffuseColor.rgb=mix(vec3(.93,.89,.96),mix(vNote,vec3(1.,.97,1.),.18+.3*smoothstep(.55,0.,rr)),capOn);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.97,.95),spot*capOn);diffuseColor.rgb=mix(diffuseColor.rgb,vNote*ribs*.8,gill);`).replace('#include <emissivemap_fragment>', `float beat=vSig.x*vSig.x*1.5+vSig.y*vSig.y*1.2;totalEmissiveRadiance+=vNote*(gill*ribs*(1.9+uRest*3.)+capOn*(.34+uRest*1.1)*(.45+.75*smoothstep(1.05,.3,rr)+spot*.5)+(1.-capOn-gill)*.6*smoothstep(.2,1.3,vP.y))*(.6+beat)+vec3(.8,1.,.95)*beat*.35*(capOn+gill);`); }; capMat.customProgramCacheKey = () => 'mycelium-cap'; mats.push(capMat);
  const mush = new T.InstancedMesh(shape, capMat, n), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0); caps.forEach((c, i) => { Q.setFromUnitVectors(up, V(c.lean).normalize()); M.compose(V(c.at), Q, new T.Vector3(c.size, c.size * (c.size > .12 ? 1.25 : 1.1), c.size)); mush.setMatrixAt(i, M); }); mush.name = 'mycelium-caps'; mush.castShadow = true; mush.frustumCulled = false; group.add(mush);
  // the pilot borrows the headset
  const set = new T.Group(), dark = new T.MeshStandardMaterial({ color: '#2b2836', roughness: .5 }), soft = new T.MeshStandardMaterial({ color: '#ff3f94', roughness: .6 }); mats.push(dark, soft); const add = (g, m, x, y, z, rz = 0) => { geos.push(g); const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = rz; set.add(o); return o; };
  add(new T.TorusGeometry(.158, .008, 6, 28, PI), dark, 0, 0, 0); for (const s of [1, -1]) { add(new T.CylinderGeometry(.036, .036, .03, 18), dark, s * .160, -.012, 0, PI / 2); add(new T.CylinderGeometry(.030, .032, .02, 18), soft, s * .143, -.012, 0, PI / 2); } const boom = new T.TubeGeometry(new T.CatmullRomCurve3([[.165, -.02, .02], [.155, -.055, .09], [.09, -.075, .145], [.03, -.078, .155]].map(V)), 14, .0035, 5); add(boom, dark, 0, 0, 0); add(new T.SphereGeometry(.011, 10, 8), dark, .03, -.078, .155); set.position.set(SEAT[0] + .004, SEAT[1] + .245, SEAT[2]); set.scale.setScalar(.001); group.add(set);
  const lamp = new T.PointLight('#9df5dc', 0, 1.9, 1.7); lamp.position.set(-.02, 1.52, .22); group.add(lamp); plane.root.add(group);

  const auto = makeAutopilot({ far: [far[0] - 1.75, far[1] - 1.75, far[2] - 1.75] }), full = Math.max(...far) + .8, reachOf = ch => smooth(far[ch] - 1.4, far[ch] + .1, U.uGrow.value); let head = 0, left = 0, t = 0;
  const write = (ch, a, b) => { const i = (ch * HIST + head) * 4; past[i] = clamp(a) * 255; past[i + 1] = clamp(b) * 255; past[i + 3] = 255; };
  const api = { group, auto, far, full, caps: n, tris: (web.geometry.index.count + arm.geometry.index.count + wheels.reduce((a, m) => a + m.geometry.index.count, 0)) / 3,
    grow(metres) { U.uGrow.value = Math.max(0, metres); const k = clamp((U.uGrow.value - HUBD - .5) * 1.6); set.scale.setScalar(Math.max(.001, k * (1 + Math.sin(k * PI) * .15))); return api; }, get grown() { return U.uGrow.value; },
    reach: () => [reachOf(0), reachOf(1), reachOf(2)],
    update(dt) { t += dt; U.uTime.value = t; const r = api.reach(); auto.step(dt, r); left += Math.min(dt, .5); while (left >= TICK) { left -= TICK; head = (head + 1) % HIST; const f = auto.feel, a = auto.act; write(0, f[0], a[0]); write(1, f[1], a[1]); write(2, f[2], a[2]); write(3, f[2] * .7, a[2] * .5); const busy = Math.max(...f), say = Math.max(...a); write(4, .1 + .1 * Math.sin(t * 2.2), say * .8); write(5, 0, Math.max(a[0], a[2])); write(6, .12, .2 + .15 * Math.sin(t * 5)); write(7, busy * .6, say * .7); }
      U.uHead.value = head + left / TICK; tape.needsUpdate = true; plane.controls(auto.aileron * r[0], auto.elevator * r[2]); const on = smooth(HUBD - .4, HUBD + .6, U.uGrow.value); lamp.intensity = on * (.26 + .12 * Math.sin(t * 1.7) + Math.max(...auto.act) * .3); return api; },
    glow(v) { U.uRest.value = v; return api; },
    dispose() { group.removeFromParent(); for (const m of wheels) m.removeFromParent(); for (const x of [...geos, ...mats, tape]) x.dispose(); mush.dispose(); } };
  return api.grow(0);
}
