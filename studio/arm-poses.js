// Rehearsal poses: the same samples the camera makes, played from a clock, so a review shot is the same every time.
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const RELAXED = [[0, 12, 14, -16], [14, 20, 12, 2], [18, 22, 13, 0], [21, 24, 14, -1], [24, 25, 14, -4]];
export const FINGER = {
  open: [[-6, 6, 4, -10], [2, 4, 2, 7], [2, 4, 2, 1], [3, 5, 2, -5], [4, 6, 3, -12]],
  soft: RELAXED,
  peace: [[22, 58, 52, 15], [1, 3, 2, 9], [1, 3, 2, -9], [78, 98, 58, 0], [80, 96, 56, 0]]
};
// Written for either hand: x is outward from her shoulder, and turned over for her right.
const hand = (side, h) => { const x = side === 'L' ? 1 : -1, flip = v => v && [v[0] * x, v[1], v[2]]; return { conf: 1, fingers: FINGER.open, elbow: null, ...h, wrist: flip(h.wrist), f: flip(h.f), n: flip(h.n), ...(h.elbow && { elbow: flip(h.elbow) }) }; };
const wave = (side, t) => { const w = Math.sin(t * 9.2) * smooth((t - .35) / .3); return hand(side, { wrist: [.34 + w * .07, .08, .27], elbow: [.24, -.42, .1], f: [.08 + w * .42, 1, .06], n: [-.08, 0, 1] }); };
const CLIPS = {
  neutral: [2, () => ({})],
  'wave-left': [3, t => ({ L: wave('L', t) })],
  'wave-right': [3, t => ({ R: wave('R', t) })],
  peace: [3, t => ({ R: hand('R', { wrist: [.27, .05, .34], elbow: [.25, -.42, .12], f: [-.18 + Math.sin(t * 2) * .05, 1, .05], n: [-.05, 0, 1], fingers: FINGER.peace }) })],
  across: [3, t => ({ R: hand('R', { wrist: mix([.12, -.62, .4], [-.62, -.28, .5], smooth((t - .2) / .9)), elbow: [.2, -.4, .3], f: [-1, .22, .1], n: [-.1, .1, -1], fingers: FINGER.soft }) })],
  cheek: [3.4, t => { const u = smooth((t - .3) / 2.2); return { L: hand('L', { wrist: mix([.42, .02, .34], [-.32, .1, .46], u), elbow: [.3, -.4, .2], f: mix([.1, 1, .05], [-.3, 1, 0], u), n: mix([-.2, 0, 1], [-.7, 0, -.7], u), fingers: FINGER.soft }) }; }],
  // Lost for a fifth of a second (held), then for well over a second (rests), then found again.
  lost: [6, t => ({ L: (t > 1.4 && t < 1.6) || (t > 2.4 && t < 3.9) ? null : wave('L', t) })],
  both: [3, t => ({ L: wave('L', t), R: wave('R', t + .17) })]
};
export const POSES = Object.keys(CLIPS);
export const lengthOf = name => CLIPS[name]?.[0] ?? 0;
/** ms on the clip's own clock to a sample. */
export function poseAt(name, ms) { const c = CLIPS[name]; if (!c) return null; const s = c[1](Math.max(0, ms) / 1000); return { t: ms, L: s.L || null, R: s.R || null }; }
