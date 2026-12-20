// The five patterns, as plain sums so they can be tested without a page.
// Each takes a point on the plate (-1..1), the mode numbers, and a phase, and returns a height u. u = 0 is a node: a line that stays still.
// These are the first instrument's formulas (4 Nov 2026), kept as they were. They are illustrations, not a solved plate.
export const LOW = 80, HIGH = 1400, NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const VIEWS = ['dome', 'chladni', 'interference', 'radial', 'fluid'];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const place = hz => clamp(Math.log(hz / LOW) / Math.log(HIGH / LOW), 0, 1);            // 0 at the lowest pitch, 1 at the highest
export const pitchAt = u => LOW * (HIGH / LOW) ** clamp(u, 0, 1);
export const modes = hz => { const d = place(hz), m = Math.round(1 + d * 8), n = Math.round(2 + d * 9); return { m, n, sources: clamp(m, 3, 8) }; };
export const mesh = hz => { const d = place(hz); return { rings: Math.round(9 + d * 22), ribs: Math.round(12 + d * 28) }; };
export const register = hz => hz < 175 ? 'chest' : hz < 300 ? 'middle' : hz < 520 ? 'head' : hz < 900 ? 'soprano' : 'coloratura';
export function note(hz) { const s = 69 + 12 * Math.log2(hz / 440), k = Math.round(s); return { midi: k, name: NAMES[((k % 12) + 12) % 12], octave: Math.floor(k / 12) - 1, cents: Math.round((s - k) * 100) }; }
export const hzOf = midi => 440 * 2 ** ((midi - 69) / 12);
export function height(view, x, y, { m, n, sources }, t) {
  const P = Math.PI, r = Math.hypot(x, y);
  if (view === 'chladni') return Math.cos(m * P * x + t) * Math.cos(n * P * y) - Math.cos(n * P * x) * Math.cos(m * P * y + t);
  if (view === 'radial') return Math.cos((4 + m * 1.4) * r * P - t) * Math.cos(m * Math.atan2(y, x));
  if (view === 'interference') { let u = 0; for (let g = 0; g < sources; g++) { const a = g / sources * P * 2; u += Math.sin(Math.hypot(x - .6 * Math.cos(a), y - .6 * Math.sin(a)) * (6 + m) * P - t); } return u / sources; }
  const g = 2 + m * .5; return .6 * Math.sin(g * x * P + t) + .4 * Math.cos(g * y * P - t * .7) + .4 * Math.sin(g * (x + y) * P * .7 + t * 1.3) + .3 * Math.cos(g * r * P * 2 - t);
}
// Pitch of a short piece of sound, by autocorrelation. Returns -1 when there isn't one.
export const loudness = a => { let t = 0; for (let i = 0; i < a.length; i++) t += a[i] * a[i]; return Math.sqrt(t / a.length); };
export function pitchOf(a, rate) {
  if (loudness(a) < .0015) return -1;
  const N = a.length, lo = Math.floor(rate / 1700), hi = Math.min(N - 2, Math.floor(rate / 55)), c = new Float32Array(hi + 2); let best = 0;
  for (let k = lo; k <= hi + 1; k++) { let s = 0; for (let i = 0; i < N - k; i++) s += a[i] * a[i + k]; c[k] = s / (N - k); if (k <= hi && c[k] > best) best = c[k]; }
  if (best < 1e-4) return -1;
  for (let k = lo + 1; k <= hi; k++) if (c[k] >= best * .9 && c[k] >= c[k - 1] && c[k] >= c[k + 1]) { const q = (c[k - 1] + c[k + 1] - 2 * c[k]) / 2, b = (c[k + 1] - c[k - 1]) / 2; return rate / (q ? k - b / (2 * q) : k); }
  return -1;
}
