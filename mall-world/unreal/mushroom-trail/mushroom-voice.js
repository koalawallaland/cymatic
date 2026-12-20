// How the mushrooms talk (KT, 11 Dec 2026: popping sounds from little plant synths that feel like language).
// Every mushroom has one word it always says: a short run of pops with its own rhythm and tune. All of it is
// made here from sine waves and a breath of noise. No samples. Reference, not source: Hainbach, "Mushrooms".
export const KINDS = ['mint', 'lilac', 'amber'];
// Mint is low, round and slow. Lilac talks in pairs. Amber chatters. Their home notes are the caps' own: A, E, A.
const TRAIT = {
  mint: { hz: 220, gap: .19, len: .15, count: [2, 3], bend: 1.5, body: 1 },
  lilac: { hz: 330, gap: .135, len: .11, count: [4, 4], bend: 1.75, body: .8 },
  amber: { hz: 440, gap: .085, len: .075, count: [5, 7], bend: 2.1, body: .62 },
};
const SCALE = [.75, 1, 1.2, 4 / 3, 1.5, 1.8, 2];   // A minor pentatonic-ish, so every word fits with every other
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// The three singers' words are written by hand, so they can be learned: rise; pair, pair; a run that lands at home.
const SONG = { mint: [[0, 1], [.2, 2], [.44, 4]], lilac: [[0, 4], [.11, 2], [.36, 4], [.47, 1]], amber: [[0, 1], [.085, 3], [.17, 4], [.255, 6], [.42, 1]] };
const pop = (T, at, note, vol = 1, up = true) => ({ at: +at.toFixed(3), hz: T.hz * SCALE[note], len: T.len, bend: up ? T.bend : 1 / T.bend, body: T.body, vol });
export function word(kind, id = 'singer') {
  const T = TRAIT[kind]; if (id === 'singer') return SONG[kind].map(([at, n]) => pop(T, at, n));
  const r = dice(id * 7919 + KINDS.indexOf(kind) * 101 + 17), [lo, hi] = T.count, n = lo + Math.floor(r() * (hi - lo + 1)), out = []; let at = 0, note = 1 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { out.push(pop(T, at, note, .7 + r() * .3, r() > .2)); at += T.gap * (kind === 'lilac' ? (i % 2 ? 2.1 : .8) : r() > .75 ? 1.9 : 1); note = Math.max(0, Math.min(SCALE.length - 1, note + Math.floor(r() * 5) - 2)); }
  return out;
}
export const wordLength = w => Math.max(...w.map(p => p.at + p.len)) + .08;
// How lit the cap should be, t seconds into its word: one flash per pop.
export function flash(w, t) { let e = 0; for (const p of w) { const d = t - p.at; if (d >= 0 && d < p.len * 2.4) e = Math.max(e, Math.exp(-d / (p.len * .8)) * p.vol); } return e; }
let hiss = null;
export function speak(ctx, out, w, { at = 0, vol = .5 } = {}) {
  const t0 = ctx.currentTime + .012 + at;
  if (!hiss || hiss.sampleRate !== ctx.sampleRate) { hiss = ctx.createBuffer(1, Math.round(ctx.sampleRate * .05), ctx.sampleRate); const d = hiss.getChannelData(0), r = dice(5); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; }
  for (const p of w) {
    const t = t0 + p.at, v = vol * p.vol;
    for (const [mul, amp, len] of [[1, p.body, p.len], [2.76, .16, p.len * .45]]) {   // a bubble, and the woody knock of its shell
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(p.hz * mul / Math.sqrt(p.bend), t); o.frequency.exponentialRampToValueAtTime(p.hz * mul * Math.sqrt(p.bend), t + len * .8);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * amp), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len * 1.6);
      o.connect(g).connect(out); o.start(t); o.stop(t + len * 1.7);
    }
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = hiss; f.type = 'bandpass'; f.frequency.value = Math.min(9000, p.hz * 5); f.Q.value = 1.4;
    g.gain.setValueAtTime(v * .22, t); g.gain.exponentialRampToValueAtTime(.0001, t + .022); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + .04);
  }
}
