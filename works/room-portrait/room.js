// Room Portrait: the arithmetic. An empty box with hard walls, and a weightless pearl hanging in it. No DOM here.
// Sizes are metres, [length, width, height]. README.md says what the model leaves out.
export const FT = .3048, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const soundSpeed = (celsius = 20) => 331.3 * Math.sqrt(1 + celsius / 273.15);

// The tones that fit between the walls, lowest first. n counts half waves along length, width and height.
export function tones(size, count = 10, c = soundSpeed()) {
  const out = [], top = size.map(s => Math.ceil(s / Math.min(...size)) * 3 + 4), lim = top.map(v => Math.min(v, 40));
  const cap = c / 2 * Math.hypot(3 / size[0], 3 / size[1], 3 / size[2]);
  for (let x = 0; x <= lim[0]; x++) for (let y = 0; y <= lim[1]; y++) for (let z = 0; z <= lim[2]; z++) { if (!(x + y + z)) continue; const hz = c / 2 * Math.hypot(x / size[0], y / size[1], z / size[2]); if (hz <= cap) out.push({ n: [x, y, z], hz }); }
  return out.sort((a, b) => a.hz - b.hz || b.n[0] - a.n[0] || b.n[1] - a.n[1]).slice(0, count).map((m, i) => ({ ...m, ph: i * 2.39996 % (2 * Math.PI) }));
}
// How loud a tone is at a spot (0–1 along each side). Full at the walls, nothing on its quiet lines.
export const loud = (m, at) => m.n.reduce((p, n, i) => p * Math.cos(n * Math.PI * at[i]), 1);
// How far the air, and the pearl with it, swings along each side. The same pressure in every tone; small numbers, only ratios matter.
export function reach(m, size, at) { const c = m.n.map((n, i) => Math.cos(n * Math.PI * at[i])), s = m.n.map((n, i) => Math.sin(n * Math.PI * at[i])); return [0, 1, 2].map(i => m.n[i] / size[i] / m.hz ** 2 * s[i] * c[(i + 1) % 3] * c[(i + 2) % 3]); }
// Where the pearl is, t seconds in, away from where it hangs. `pull` is reach() for each tone.
export function swing(list, pull, t) { let x = 0, y = 0, z = 0; for (let i = 0; i < list.length; i++) { const k = Math.cos(2 * Math.PI * list[i].hz * t + list[i].ph), p = pull[i]; x += p[0] * k; y += p[1] * k; z += p[2] * k; } return [x, y, z]; }

// The nearest simple ratio of two sides, if there is one close enough for the drawing to close up.
export function ratio(a, b, most = 6, slack = .001) { const r = Math.max(a, b) / Math.min(a, b); for (let q = 1; q <= most; q++) { const p = Math.round(r * q); if (p && p <= most * 2 && Math.abs(p / q / r - 1) < slack) return a >= b ? [p, q] : [q, p]; } return null; }
const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const note = hz => { const k = Math.round(69 + 12 * Math.log2(hz / 440)); return NAMES[(k % 12 + 12) % 12] + (Math.floor(k / 12) - 1); };
// Phones can't play a room's real tones, so they are raised by whole octaves until the lowest one can be heard.
export const raise = (hz, floor = 130) => Math.max(0, Math.ceil(Math.log2(floor / hz)));
export const walls = n => { const on = ['length', 'width', 'height'].filter((_, i) => n[i]); return on.length === 3 ? 'corner to corner' : on.join(' and '); };

export const ROOMS = [
  ['Bedroom', [13, 10.5, 8], 'ft'], ['Shower', [4, 3, 7.5], 'ft'], ['Hallway', [24, 3.5, 8], 'ft'], ['Perfect square', [12, 12, 8], 'ft'], ['Two by three', [15, 10, 8.5], 'ft'],
  ['KT’s condo', [14, 10, 3], 'm'], ['KT’s lobby', [12, 9, 3.3], 'm'], ['The Atrium', [48, 32, 6], 'm'],
];
export const toHash = (size, unit) => '#' + size.map(v => +(unit === 'ft' ? v / FT : v).toFixed(2)).join('x') + unit;
export function fromHash(h) { const m = /^#([\d.]+)x([\d.]+)x([\d.]+)(ft|m)$/.exec(h || ''); if (!m) return null; const v = [m[1], m[2], m[3]].map(Number), k = m[4] === 'ft' ? FT : 1; return v.every(n => n * k >= .6 && n * k <= 100) ? { size: v.map(n => n * k), unit: m[4] } : null; }
