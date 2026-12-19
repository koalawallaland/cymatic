// Bentov Resonance Laboratory: the arithmetic behind the instruments. No DOM, no audio, no randomness that isn't passed in.
// Everything here is a model or an estimator. README.md says what each one leaves out.
export const TAU = Math.PI * 2, G = 9.80665, PHI = (1 + Math.sqrt(5)) / 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* 01 · coupled oscillators ------------------------------------------------ */
export const pendulumOmega = L => Math.sqrt(G / L);                 // rad/s, small swings
export const lengthFor = hz => G / (TAU * hz) ** 2;

// Kuramoto mean-field coupling: each oscillator keeps its own pace and is pulled toward the others.
function drift(ph, om, K, out) {
  let c = 0, s = 0; const n = ph.length; for (const p of ph) { c += Math.cos(p); s += Math.sin(p); } c /= n; s /= n;
  for (let i = 0; i < n; i++) out[i] = om[i] + K * (s * Math.cos(ph[i]) - c * Math.sin(ph[i])); return out;
}
export function kuramotoStep(ph, om, K, dt) {
  const n = ph.length, a = drift(ph, om, K, []), b = drift(ph.map((p, i) => p + a[i] * dt / 2), om, K, []), c = drift(ph.map((p, i) => p + b[i] * dt / 2), om, K, []), d = drift(ph.map((p, i) => p + c[i] * dt), om, K, []);
  for (let i = 0; i < n; i++) ph[i] += dt * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6; return ph;
}
export function order(ph) { let c = 0, s = 0; for (const p of ph) { c += Math.cos(p); s += Math.sin(p); } return { r: Math.hypot(c, s) / ph.length, psi: Math.atan2(s, c) }; }
// Smallest coupling that has a fully locked state for these exact frequencies (self-consistency in u = K r).
export function criticalCoupling(om) {
  const n = om.length, mean = om.reduce((a, b) => a + b, 0) / n, d = om.map(o => o - mean), m = Math.max(...d.map(Math.abs)); if (m < 1e-12) return 0;
  let best = Infinity; for (let i = 0; i <= 2000; i++) { const u = m * (1 + 3 * (i / 2000) ** 2), r = d.reduce((a, x) => a + Math.sqrt(Math.max(0, 1 - (x / u) ** 2)), 0) / n; if (r > 0) best = Math.min(best, u / r); } return best;
}
// A damped oscillator pushed at f. gain 1 = the push held still.
export function driven(f, f0, Q) { const x = f / f0, re = 1 - x * x, im = x / Q; return { gain: 1 / Math.hypot(re, im), lag: Math.atan2(im, re) }; }

/* 02 · heart, aorta, body --------------------------------------------------- */
export const roundTripHz = (lengthM, speed) => speed / (2 * lengthM);
const EJECT = .28; // s, one heart push as a half sine
const push = t => t <= 0 || t >= EJECT ? 0 : Math.sin(Math.PI * t / EJECT);
// Pressure along a lossless tube that partly reflects at both ends. x from 0 (heart) to L (the far branch).
export function aortaPressure(x, t, { bpm, L, c, far, near = .3 }) {
  const T = 60 / bpm, back = far * near; let p = 0;
  for (let k = 0, g = 1; k < 24 && g > .004; k++, g *= back) for (const [d, a] of [[2 * k * L + x, g], [2 * (k + 1) * L - x, g * far]]) {
    const s = t - d / c; let u = ((s % T) + T) % T; p += a * push(u); }
  return p;
}
// Harmonics of the push at the heart end, then the same harmonics after the sitting body rings to them.
export function bodySpectrum(o, n = 256, top = 14) {
  const T = 60 / o.bpm, p = Array.from({ length: n }, (_, i) => aortaPressure(0, i * T / n, o)), out = [];
  for (let h = 1; h / T <= top && h < n / 2; h++) { let re = 0, im = 0; for (let i = 0; i < n; i++) { re += p[i] * Math.cos(TAU * h * i / n); im += p[i] * Math.sin(TAU * h * i / n); }
    const hz = h / T, drive = 2 * Math.hypot(re, im) / n * hz, move = drive * driven(hz, o.bodyHz, o.bodyQ).gain; out.push({ hz, drive, move }); }
  return out;
}
export function bandShare(spec, lo, hi, key = 'move') { let a = 0, b = 0; for (const s of spec) { const p = s[key] ** 2; b += p; if (s.hz >= lo && s.hz <= hi) a += p; } return b ? a / b : 0; }

const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// Taps in ms. Gaps far from the median are a missed or doubled tap, so they are left out.
export function tapRate(times) {
  const gaps = times.slice(1).map((t, i) => t - times[i]).filter(g => g > 250 && g < 12000); if (gaps.length < 4) return null;
  const m = median(gaps), ok = gaps.filter(g => Math.abs(g - m) < m * .35); if (ok.length < 4) return null; const mean = ok.reduce((a, b) => a + b, 0) / ok.length;
  return { perMin: 60000 / mean, sdMs: Math.sqrt(ok.reduce((a, b) => a + (b - mean) ** 2, 0) / (ok.length - 1)), used: ok.length };
}
// Phone on the chest: samples [{t (s), x, y, z (m/s²)}]. Uncalibrated. Returns a spectrum, the share of motion near 7 Hz
// and a heart rate only when the beats are regular enough to trust.
export function analyseMotion(samples, rate = 50) {
  if (samples.length < 100) return { error: 'Too few motion readings came through.' };
  const t0 = samples[0].t, dur = samples.at(-1).t - t0, got = samples.length / dur; if (dur < 12) return { error: 'The recording was too short.' }; if (got < 32) return { error: 'This device reports motion too slowly to see 7 Hz.' };
  const n = Math.floor(dur * rate), ax = { x: [], y: [], z: [] }; let j = 0;
  for (let i = 0; i < n; i++) { const t = t0 + i / rate; while (j < samples.length - 2 && samples[j + 1].t < t) j++; const a = samples[j], b = samples[j + 1], f = clamp((t - a.t) / (b.t - a.t || 1), 0, 1); for (const k of 'xyz') ax[k].push(a[k] + (b[k] - a[k]) * f); }
  const w = rate; // take away the slow tilt of breathing with a one-second moving average
  for (const k of 'xyz') { const s = ax[k], c = [0]; for (const v of s) c.push(c.at(-1) + v); ax[k] = s.map((v, i) => { const a = Math.max(0, i - (w >> 1)), b = Math.min(n, i + (w >> 1) + 1); return v - (c[b] - c[a]) / (b - a); }); }
  const N = 256, spec = [], win = Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(TAU * i / (N - 1)));
  for (let h = 5; h * rate / N <= 15; h++) { let p = 0, m = 0; for (let s = 0; s + N <= n; s += N / 2) { for (const k of 'xyz') { let re = 0, im = 0; for (let i = 0; i < N; i++) { const v = ax[k][s + i] * win[i]; re += v * Math.cos(TAU * h * i / N); im += v * Math.sin(TAU * h * i / N); } p += re * re + im * im; } m++; } spec.push({ hz: h * rate / N, move: Math.sqrt(p / m) }); }
  let env = ax.x.map((v, i) => i ? Math.hypot(v - ax.x[i - 1], ax.y[i] - ax.y[i - 1], ax.z[i] - ax.z[i - 1]) : 0); env = env.map((_, i) => { let a = 0, c = 0; for (let k = -3; k <= 3; k++) if (env[i + k] !== undefined) { a += env[i + k]; c++; } return a / c; });
  const mu = env.reduce((a, b) => a + b, 0) / n, e = env.map(v => v - mu), z = e.reduce((a, b) => a + b * b, 0) / n, cor = lag => { let a = 0; for (let i = lag; i < n; i++) a += e[i] * e[i - lag]; return a / (n - lag) / (z || 1); };
  let best = 0, at = 0; const lo = Math.round(.4 * rate), hi = Math.round(1.5 * rate), cs = []; for (let l = lo - 1; l <= hi + 1; l++) cs[l] = cor(l);
  for (let l = lo; l <= hi; l++) if (cs[l] > cs[l - 1] && cs[l] >= cs[l + 1] && cs[l] > best * 1.12) { best = cs[l]; at = l; }
  const peak = spec.reduce((a, b) => b.move > a.move ? b : a); return { spec, seconds: dur, rate: got, share7: bandShare(spec, 6, 8), peakHz: peak.hz, bpm: best > .3 ? 60 * rate / at : null, trust: best };
}

/* 03 · the head -------------------------------------------------------------- */
// How much of a smooth half-sine heart push is left at a given pace, against a very slow one. Smoothed: the real curve has notches.
export const pushLeft = (hz, eject = EJECT) => 1 / (1 + (2 * hz * eject) ** 2);
export const BRAIN = { sound: 1500, wobble: 15, q: 5 };            // m/s; Hz and Q from tagged MRI of three men (Laksari 2015)
export const ringHz = headM => BRAIN.sound / (2 * headM);          // lowest standing sound wave, crown to base
export const arriveMs = (distM, speed) => 1000 * distM / speed;
// Smell neurons that fire a little more just after the pulse lands. Counts are per time bin, added up over many beats.
export const RESPOND = .010, SPREAD = .010;                        // s: the paper's 20 ms in a mouse is about 10 of travel and 10 of response; the spread is our guess
export function expected({ bpm, dist, speed, cells = 100, share = .15, lift = .1, rate = 10, only = false, bins = 40 }) {
  const T = 60 / bpm, peak = (dist / speed + RESPOND) % T, w = T / bins, hear = cells * share, rest = only ? 0 : cells - hear;
  return Array.from({ length: bins }, (_, i) => { let d = Math.abs((i + .5) * w - peak); d = Math.min(d, T - d); const up = Math.exp(-((d / SPREAD) ** 2) / 2); return { t: (i + .5) * w, up, flat: (hear + rest) * rate * w, mean: (rest + hear * (1 + lift * up)) * rate * w }; });
}
// Poisson counts; a rounded normal once the mean is large. `rnd` is passed in so a test can repeat itself.
export function poisson(m, rnd) { if (m > 40) return Math.max(0, Math.round(m + Math.sqrt(m) * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd()))); const L = Math.exp(-m); let k = 0, p = rnd(); while (p > L) { k++; p *= rnd(); } return k; }
// How far the counts lean toward the shape we expect, in standard errors. Around 0 when nothing is there.
export function lean(counts, shape) { const n = counts.length, all = counts.reduce((a, b) => a + b, 0), mu = shape.reduce((a, b) => a + b, 0) / n; let a = 0, v = 0; for (let i = 0; i < n; i++) { a += counts[i] * (shape[i] - mu); v += (shape[i] - mu) ** 2; } return all && v ? a / Math.sqrt(all / n * v) : 0; }
export function beatsNeeded(bins, z = 4) { const n = bins.length, mu = bins.reduce((a, b) => a + b.up, 0) / n; let a = 0, v = 0, f = 0; for (const b of bins) { a += b.mean * (b.up - mu); v += (b.up - mu) ** 2; f += b.flat; } const one = a / Math.sqrt(f / n * v); return one > 1e-12 ? (z / one) ** 2 : Infinity; }

/* 04 · plates, drums, strings ------------------------------------------------ */
// Pitch by normalised autocorrelation (McLeod): the fundamental, not the loudest overtone.
export function pitch(buf, sr, lo = 70, hi = 1400) {
  const n = buf.length, half = n >> 1; let rms = 0; for (const v of buf) rms += v * v; rms = Math.sqrt(rms / n); if (rms < .002) return { hz: null, clarity: 0, rms };
  const a = Math.floor(sr / hi), b = Math.min(half, Math.ceil(sr / lo)), q = []; for (let l = a; l <= b; l++) { let ac = 0, m = 0; for (let i = 0; i < half; i++) { const x = buf[i], y = buf[i + l]; ac += x * y; m += x * x + y * y; } q[l] = m ? 2 * ac / m : 0; }
  let top = 0; for (let l = a + 1; l < b; l++) if (q[l] > q[l - 1] && q[l] >= q[l + 1]) top = Math.max(top, q[l]); if (top < .6) return { hz: null, clarity: top, rms };
  for (let l = a + 1; l < b; l++) if (q[l] > q[l - 1] && q[l] >= q[l + 1] && q[l] > top * .9) { const d = (q[l - 1] - q[l + 1]) / (2 * (q[l - 1] - 2 * q[l] + q[l + 1]) || 1); return { hz: sr / (l + d), clarity: q[l], rms }; } return { hz: null, clarity: top, rms };
}
export function besselJ(m, x) { const N = 48; let s = 0; for (let i = 0; i < N; i++) { const t = Math.PI * (i + .5) / N; s += Math.cos(m * t - x * Math.sin(t)); } return s / N; }
let zeros; export function drumZeros() { if (zeros) return zeros; zeros = []; for (let m = 0; m <= 8; m++) { let a = .5, n = 0, fa = besselJ(m, a); for (let x = a + .1; x < 24; x += .1) { const f = besselJ(m, x); if (fa * f < 0 && x > m) { let lo = x - .1, hi = x; for (let k = 0; k < 40; k++) { const c = (lo + hi) / 2; besselJ(m, lo) * besselJ(m, c) <= 0 ? hi = c : lo = c; } zeros.push({ m, n: ++n, z: (lo + hi) / 2 }); } fa = f; } } return zeros.sort((a, b) => a.z - b.z); }
// The modes nearest the tone, weighted by how strongly a plate with this Q answers.
export function plateModes(f, base, Q = 28) { const out = []; for (let m = 0; m <= 11; m++) for (let n = m + 1; n <= 12; n++) { const hz = base * (m * m + n * n); out.push({ m, n, hz, w: driven(f, hz, Q).gain * (f / hz) ** 2 }); } return pick(out); }
export function drumModes(f, base, Q = 28) { const z0 = drumZeros()[0].z; return pick(drumZeros().map(z => { const hz = base * z.z / z0; return { ...z, hz, w: driven(f, hz, Q).gain * (f / hz) ** 2 }; })); }
function pick(a) { a.sort((x, y) => y.w - x.w); const t = a.slice(0, 4), s = t[0].w; return t.map(x => ({ ...x, w: x.w / s })).filter(x => x.w > .08); }
export const plateField = (modes, x, y) => modes.reduce((a, { m, n, w }) => a + w * (Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y) - Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y)), 0);
export const drumField = (modes, r, th) => r > 1 ? 0 : modes.reduce((a, { m, z, w }) => a + w * besselJ(m, z * r) * Math.cos(m * th), 0);
// A string held at x=1 and shaken at x=0; loss keeps it finite at resonance. [in step with the shaking, a quarter turn off].
export function stringShape(f, base, x, loss = .02) { const k = Math.PI * f / base, s = u => [Math.sin(k * u) * Math.cosh(loss * k * u), Math.cos(k * u) * Math.sinh(loss * k * u)], [a, b] = s(1 - x), [c, d] = s(1), n = c * c + d * d; return [(a * c + b * d) / n, (b * c - a * d) / n]; }
export const stringSwing = (...a) => Math.hypot(...stringShape(...a));

/* 06 · order without repetition, and a sound wave crossing a lattice ---------- */
export const SLOPES = { golden: 1 / PHI, silver: Math.SQRT2 - 1, periodic: .5 };
export function tiles(n, slope, phason = 0) { return Array.from({ length: n }, (_, k) => Math.floor((k + 1) * slope + phason) - Math.floor(k * slope + phason)); } // 1 long, 0 short
export function positions(t, long = PHI) { let x = 0; return t.map(v => { const p = x; x += v ? long : 1; return p; }); }
export function diffraction(xs, q) { let c = 0, s = 0; for (const x of xs) { c += Math.cos(q * x); s += Math.sin(q * x); } return (c * c + s * s) / xs.length ** 2; }
export const FOLDS = { 4: { waves: 2, conj: 0 }, 5: { waves: 5, conj: 2 }, 6: { waves: 3, conj: 0 }, 8: { waves: 4, conj: 3 }, 12: { waves: 6, conj: 5 } };
export function waveSet(fold, phason = 0) { const { waves, conj } = FOLDS[fold], step = fold === 5 ? TAU / 5 : Math.PI / waves; return Array.from({ length: waves }, (_, j) => { const a = j * step; return [Math.cos(a), Math.sin(a), conj ? phason * Math.cos(conj * a) : 0]; }); }
export const quasi = (set, x, y) => set.reduce((s, [a, b, p]) => s + Math.cos(a * x + b * y + p), 0) / set.length;

// Honeycomb with a Haldane second-neighbour term. The map from sound wave to t2 is our own one-line stand-in, not the
// calculation in arXiv:2612.16299: it only keeps "circular opens the gap, linear leaves it shut, stronger opens it wider".
const D = [[0, 1], [Math.sqrt(3) / 2, -.5], [-Math.sqrt(3) / 2, -.5]], B = [[Math.sqrt(3), 0], [-Math.sqrt(3) / 2, 1.5], [-Math.sqrt(3) / 2, -1.5]];
export const K_POINT = [4 * Math.PI / (3 * Math.sqrt(3)), 0];
export const t2From = (strength, phase) => .1 * strength ** 2 * Math.sin(phase);
export function bloch(kx, ky, t2) { let re = 0, im = 0, z = 0; for (const [x, y] of D) { re += Math.cos(kx * x + ky * y); im += Math.sin(kx * x + ky * y); } for (const [x, y] of B) z += 2 * t2 * Math.sin(kx * x + ky * y); return { re, im, z, e: Math.hypot(re, im, z) }; }
export const gapAtK = t2 => 2 * bloch(...K_POINT, t2).e;
// Chern number of the lower band, Fukui–Hatsugai–Suzuki plaquettes. Null when the gap is too small to mean anything.
export function chern(t2, N = 24) {
  if (gapAtK(t2) < .02) return null; const g1 = [TAU / Math.sqrt(3), TAU / 3], g2 = [0, 2 * TAU / 3], u = []; // in this gauge the Hamiltonian is periodic only up to a phase, so use bond vectors measured from one A site
  for (let i = 0; i <= N; i++) { u[i] = []; for (let j = 0; j <= N; j++) { const a = (i % N) / N, b = (j % N) / N, kx = a * g1[0] + b * g2[0], ky = a * g1[1] + b * g2[1]; const h = bloch(kx, ky, t2), c = Math.cos(ky), s = Math.sin(ky), re = h.re * c + h.im * s, im = h.im * c - h.re * s;
    let v = h.z > 0 ? [re, im, -(h.z + h.e), 0] : [h.z - h.e, 0, re, -im]; const n = Math.hypot(...v); u[i][j] = v.map(x => x / n); } }
  const link = (p, q) => [p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3], p[0] * q[1] - p[1] * q[0] + p[2] * q[3] - p[3] * q[2]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; let f = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const w = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => u[a][b]); let z = [1, 0]; for (let k = 0; k < 4; k++) z = mul(z, link(w[k], w[(k + 1) % 4])); f += Math.atan2(z[1], z[0]); }
  return Math.round(f / TAU);
}
export function timing(trials) { const r = trials.map(t => t.actual / t.target), n = r.length, m = r.reduce((a, b) => a + b, 0) / n, sd = n > 1 ? Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : 0; return { n, ratio: m, cv: sd / m }; }
