// Pure parts of the hand, kept apart so they can be tested without a browser.
export const TYPES = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, uint32: Uint32Array, float32: Float32Array };

export function unpack(meta, buf) {
  const out = {}, [lo, hi] = meta.range;
  for (const [k, a] of Object.entries(meta.arrays)) out[k] = new TYPES[a.type](buf, a.off, a.len);
  for (const k of ['pos', 'hyPos', 'auPos']) {   // 16-bit grid back to units (1 unit = 10 cm)
    const q = out[k], f = new Float32Array(q.length / 4 * 3);
    for (let i = 0, j = 0; i < q.length; i += 4) for (let c = 0; c < 3; c++) f[j++] = lo + q[i + c] / 65535 * (hi - lo);
    out[k] = f;
  }
  return out;
}

// Flexion in radians per joint: [open, gathered]. Real fingers fold in a cascade, so the little finger leads.
export const POSES = {
  index: [[.02, .62], [.10, .88], [.06, .48]], middle: [[.06, .80], [.16, .98], [.09, .56]],
  ring: [[.10, .92], [.20, 1.04], [.12, .60]], pinky: [[.12, 1.0], [.24, 1.05], [.14, .62]], thumb: [[.02, .30], [.06, .42], [.08, .50]],
};
const PART = { proximal: 0, intermediate: 1, distal: 2 }, LAG = { thumb: 0, index: .5, middle: 1, ring: 1.5, pinky: 2 };
export function flex(name, curl, time = 0) {
  const finger = name.split('-')[0], p = POSES[finger]; if (!p || name.endsWith('tip')) return 0;
  let i = PART[name.split('-').pop()]; if (finger === 'thumb') i = name.endsWith('metacarpal') ? 0 : i === 0 ? 1 : 2; if (i === undefined) return 0;
  const breath = .022 * (1 + i * .4) * Math.sin(time * .55 - LAG[finger]), c = Math.min(1, Math.max(0, curl));
  return p[i][0] + (p[i][1] - p[i][0]) * c + breath * (1 - c * .5);
}

// Camera stops. `at` is a point, relative to a joint when one is given.
export const VIEWS = {
  whole: { at: [-.06, -.40, .1], from: [-.24, .05, 1], dist: 8.6, fit: .62, shift: .13 },
  tip: { joint: 13, at: [.02, .03, 0], from: [-.45, .12, -1], dist: 1.6, shift: .17 },
  threads: { joint: 10, at: [.02, .36, .08], from: [.2, .08, 1], dist: 2.7, shift: .16 },
  moss: { at: [.10, -1.22, .14], from: [-.5, .16, 1], dist: 2.9, shift: .16 },
};
