// The Code Bench: laser speckle, glyphs in fog, agreement between observers, the cortex map and sealed guesses. No DOM. Randomness is passed in.
const TAU = Math.PI * 2;
export const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const normal = rnd => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());
export const shuffle = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

/* laser speckle ----------------------------------------------------------- */
export function fft(re, im, n, o = 0, st = 1) {
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const a = o + i * st, c = o + j * st;[re[a], re[c]] = [re[c], re[a]];[im[a], im[c]] = [im[c], im[a]]; } }
  for (let l = 2; l <= n; l <<= 1) { const h = l >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(-TAU / l * k), s = Math.sin(-TAU / l * k); for (let i = k; i < n; i += l) { const p = o + i * st, q = p + h * st, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } }
}
// A rough wall gives light of random phase across the pupil; the picture on the retina is its Fourier transform. Mean brightness 1. `blend` adds independent patterns.
export function speckle(n, R, rnd, blend = 1) {
  const out = new Float32Array(n * n), m = Math.ceil(R);
  for (let b = 0; b < blend; b++) { const re = new Float32Array(n * n), im = new Float32Array(n * n); for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) if (x * x + y * y <= R * R) { const p = rnd() * TAU, k = ((y + n) % n) * n + (x + n) % n; re[k] = Math.cos(p); im[k] = Math.sin(p); }
    for (let i = 0; i < n; i++) fft(re, im, n, i * n, 1); for (let i = 0; i < n; i++) fft(re, im, n, i, n); for (let i = 0; i < out.length; i++) out[i] += re[i] * re[i] + im[i] * im[i]; }
  const u = mean(out); for (let i = 0; i < out.length; i++) out[i] /= u; return out;
}
export const contrast = I => { const u = mean(I); return Math.sqrt(mean(I.map(v => (v - u) ** 2))) / u; };
export const grainArcmin = (nm, pupilMm) => nm * 1e-9 / (pupilMm * 1e-3) * 180 / Math.PI * 60;
// How far the grain slides when the wall slides by 1. Nearsighted (negative) outruns the wall, farsighted falls behind or reverses. The .5 is ours.
export const slide = diopters => 1 - .5 * diopters;

/* glyphs in fog ------------------------------------------------------------ */
export const SIDE = 16, FOG = 60, REAL = 15;
export const blur = a => a.map((_, i) => { const X = i % SIDE, Y = i / SIDE | 0; let s = 0, w = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (X + u >= 0 && X + u < SIDE && Y + v >= 0 && Y + v < SIDE) { const q = (u ? .6 : 1) * (v ? .6 : 1); s += q * a[(Y + v) * SIDE + X + u]; w += q; } return s / w; });
export function likeness(a, b) { const A = mean(a), B = mean(b); let s = 0, p = 0, q = 0; a.forEach((v, i) => { s += (v - A) * (b[i] - B); p += (v - A) ** 2; q += (b[i] - B) ** 2; }); return p && q ? s / Math.sqrt(p * q) : 0; }
export function fogRun(shape, rnd) { const real = shuffle(Array.from({ length: FOG }, (_, i) => i < REAL), rnd), noise = real.map(() => Array.from({ length: SIDE * SIDE }, () => normal(rnd))); return { shape, real, noise, said: [], field: i => noise[i].map((v, k) => v + (real[i] ? 1.05 * shape[k] : 0)) }; }
// Average of the empty fields that drew a yes, minus the ones that drew a no (reverse correlation). Null without three of each.
export function innerShape(noise, said) { const y = noise.filter((_, i) => said[i]), n = noise.filter((_, i) => !said[i]); if (y.length < 3 || n.length < 3) return null; return blur(noise[0].map((_, k) => mean(y.map(f => f[k])) - mean(n.map(f => f[k])))); }
export function fogResult(run, rnd, tries = 400) {
  const empty = run.noise.filter((_, i) => !run.real[i]), said = run.said.filter((_, i) => !run.real[i]), hits = run.said.filter((v, i) => v && run.real[i]).length, shape = innerShape(empty, said), want = blur(run.shape); if (!shape) return { hits, ghosts: said.filter(Boolean).length, shape };
  const r = likeness(shape, want); let as = 0; for (let k = 0; k < tries; k++) if (likeness(innerShape(empty, shuffle(said, rnd)), want) >= r) as++; return { hits, ghosts: said.filter(Boolean).length, shape, r, p: (as + 1) / (tries + 1) };
}

/* two observers ------------------------------------------------------------- */
// Marks are {g, x, y} with x, y from 0 to 1. Each mark takes the other observer's best match, both ways round, averaged: full for same place and glyph, 40% for another glyph.
const oneWay = (a, b) => 100 * mean(a.map(p => Math.max(...b.map(q => Math.exp(-((p.x - q.x) ** 2 + (p.y - q.y) ** 2) / .02) * (p.g === q.g ? 1 : .4)))));
export const match = (a, b) => (oneWay(a, b) + oneWay(b, a)) / 2;
// Every way to call three of six fields "same", and how many look at least as good as the true one.
export function splits(scores, swapped) { const gap = s => mean(scores.filter((_, i) => !s[i])) - mean(scores.filter((_, i) => s[i])), true_ = gap(swapped); let of = 0, good = 0; for (let b = 0; b < 64; b++) { const s = scores.map((_, i) => b >> i & 1); if (s.reduce((a, v) => a + v) !== 3) continue; of++; if (gap(s) >= true_ - 1e-9) good++; } return { same: mean(scores.filter((_, i) => !swapped[i])), swap: mean(scores.filter((_, i) => swapped[i])), gap: true_, good, of }; }

/* waves on the cortex ------------------------------------------------------- */
// Plane waves in cortex coordinates (log distance from the center of gaze, angle). The count round the circle is whole, so the picture joins up.
export function waves(kind, tilt, k) { const w = a => [k * Math.cos(a), Math.round(k * Math.sin(a))], a = tilt * Math.PI / 180, one = w(a); if (kind === 'stripe') return [one]; if (kind === 'square') return [one, w(a + Math.PI / 2)]; const two = w(a + Math.PI / 3); return [one, two, [two[0] - one[0], two[1] - one[1]]]; }
export function firing(set, kind, u, v, ph = 0) { let s = 0; for (const [a, b] of set) { const c = Math.cos(a * u + b * v - ph); s += kind === 'square' ? Math.max(0, c) ** 5 * 1.6 : c; } s = kind === 'square' ? s - .35 : s / (set.length > 1 ? 1.6 : 1); return 1 / (1 + Math.exp(-5 * s)); }
export const toCortex = (x, y) => [Math.log(Math.hypot(x, y) + .012), Math.atan2(y, x)];

/* sealed glyphs ------------------------------------------------------------- */
export const SEALS = 24, CHOICES = 8;
export function luck(k, n = SEALS, p = 1 / CHOICES) { let sum = 0; for (let i = k; i <= n; i++) { let c = 1; for (let j = 0; j < i; j++) c = c * (n - j) / (j + 1); sum += c * p ** i * (1 - p) ** (n - i); } return Math.min(1, sum); }
