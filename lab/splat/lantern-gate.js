// The lantern gate: an original scene made of Gaussian splats, written as a standard 3DGS .ply in memory.
// No scan and no third-party asset: every point is placed by the code below, from a seeded random source so it is the
// same every time. Returns a Uint8Array any splat viewer can open.
const C0 = 0.28209479177387814;                     // SH band 0: stored colour = (rgb - 0.5) / C0
const logit = a => Math.log(a / (1 - a));

export function makeLanternGate({ count = 90000, seed = 7 } = {}) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283185307 * rnd());
  const pts = [];
  // x, y, z, r, g, b, alpha, size (metres), flat (0..1: how much thinner on its third axis)
  const put = (x, y, z, r, g, b, a, size, flat = 0) => pts.push(x, y, z, r, g, b, a, size, flat);
  const share = f => Math.round(count * f);

  // 1. The gate: a ring of warm gold standing on the ground.
  for (let i = share(.2); i--;) {
    const u = rnd() * 6.283185307, v = rnd() * 6.283185307, R = 1.55, r = .085 + .02 * gauss();
    const x = (R + r * Math.cos(v)) * Math.cos(u), y = 1.75 + (R + r * Math.cos(v)) * Math.sin(u), z = r * Math.sin(v);
    const k = .75 + .25 * Math.sin(u * 9);
    put(x, y, z, 1, .78 * k + .1, .36 * k, .85, .016 + .008 * rnd());
  }
  // 2. Inside the gate: a slow lilac-to-cyan swirl, soft and see-through.
  for (let i = share(.18); i--;) {
    const rr = Math.sqrt(rnd()) * 1.38, a = rnd() * 6.283185307 + rr * 2.4, m = rr / 1.38;
    put(rr * Math.cos(a), 1.75 + rr * Math.sin(a), .03 * gauss(), .72 - .45 * m, .5 + .35 * m, 1, .07 + .13 * (1 - m), .045 + .025 * rnd(), .8);
  }
  // 3. The ground: a dark plum disc with a faint gold path leading to the gate.
  for (let i = share(.38); i--;) {
    const rr = Math.sqrt(rnd()) * 6.5, a = rnd() * 6.283185307, x = rr * Math.cos(a), z = rr * Math.sin(a);
    const path = Math.exp(-(x * x) / .18) * (z > 0 ? 1 : .25), fade = Math.max(0, 1 - rr / 6.5);
    put(x, .02 * gauss(), z, .16 + .5 * path, .09 + .34 * path, .24 + .06 * path, (.5 + .2 * path) * (.25 + .75 * fade), .07 + .05 * rnd(), .9);
  }
  // 4. Lanterns: warm orbs strung along the path and up the hillside behind the gate.
  const lanterns = [];
  for (let k = 0; k < 7; k++) lanterns.push([(k % 2 ? 1 : -1) * .95, 1.05 + .08 * Math.sin(k), 1.1 + k * .8]);
  for (let k = 0; k < 16; k++) { const a = -1.2 + k * .16; lanterns.push([Math.sin(a) * (3 + k * .12), 1.6 + k * .2, -1.6 - Math.cos(a) * (1.4 + k * .1)]); }
  const perLantern = Math.floor(share(.19) / lanterns.length);
  for (const [lx, ly, lz] of lanterns) for (let i = perLantern; i--;) {
    const d = Math.abs(gauss()) * .055, a = rnd() * 6.283185307, c = 2 * rnd() - 1, sn = Math.sqrt(1 - c * c), glow = Math.exp(-d * 6);
    put(lx + d * sn * Math.cos(a), ly + d * c * 1.25, lz + d * sn * Math.sin(a), 1, .55 + .35 * glow, .22 + .3 * glow, .25 + .6 * glow, .012 + .014 * rnd());
  }
  // 5. Fireflies and stars, so there is depth when you orbit.
  while (pts.length / 9 < count) {
    const far = rnd() < .5, rr = far ? 9 + rnd() * 6 : 1 + rnd() * 5, a = rnd() * 6.283185307, y = far ? 1 + rnd() * 9 : .3 + rnd() * 3.2;
    put(rr * Math.cos(a), y, rr * Math.sin(a), .85 + .15 * rnd(), .85, .7 + .3 * rnd(), far ? .6 : .45, far ? .022 : .006);
  }

  const n = pts.length / 9, props = ['x', 'y', 'z', 'f_dc_0', 'f_dc_1', 'f_dc_2', 'opacity', 'scale_0', 'scale_1', 'scale_2', 'rot_0', 'rot_1', 'rot_2', 'rot_3'];
  const header = new TextEncoder().encode(`ply\nformat binary_little_endian 1.0\nelement vertex ${n}\n${props.map(p => `property float ${p}`).join('\n')}\nend_header\n`);
  const bytes = new Uint8Array(header.length + n * props.length * 4); bytes.set(header);
  const view = new DataView(bytes.buffer, header.length);
  for (let i = 0, o = 0; i < n; i++) {
    const p = i * 9, size = pts[p + 7], flat = pts[p + 8];
    const row = [pts[p], pts[p + 1], pts[p + 2], (pts[p + 3] - .5) / C0, (pts[p + 4] - .5) / C0, (pts[p + 5] - .5) / C0,
      logit(Math.min(.98, Math.max(.02, pts[p + 6]))), Math.log(size), Math.log(size * (1 - flat * .85)), Math.log(size), 1, 0, 0, 0];
    // Flat splats (ground, swirl) are thin on Y for the ground and thin on Z for the swirl: pick by height.
    if (flat) { const thin = Math.log(size * .15); if (pts[p + 1] < .3) { row[7] = Math.log(size); row[8] = thin; row[9] = Math.log(size); } else { row[7] = Math.log(size); row[8] = Math.log(size); row[9] = thin; } }
    for (const v of row) { view.setFloat32(o, v, true); o += 4; }
  }
  return bytes;
}
