// The Tritone Torus: the lattice of notes, the run order and the pitch circle. No DOM.
const TAU = Math.PI * 2;
export const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const mod = (a, b) => ((a % b) + b) % b;
export const COLS = 36, ROWS = 24, R = 1, TUBE = .5;

// A point on the ring: c is cells round the ring, r is rows round the tube.
export function point(c, r) { const u = TAU * c / COLS, v = TAU * r / ROWS, k = R + TUBE * Math.cos(v); return [k * Math.cos(u), k * Math.sin(u), TUBE * Math.sin(v)]; }
// Neighbours in a row are a semitone apart; one row up is a fifth to the right and a tritone to the left.
export const noteAt = (i, r) => mod(i - (r >> 1) + 7 * r, 12);
export function lattice() {
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < COLS; i++) {
    const c = i + (r % 2) / 2, u = TAU * c / COLS, v = TAU * r / ROWS, p = point(c, r), x = p[0] / (R + TUBE), y = p[1] / (R + TUBE), front = p[2] > 0;
    let light = x > 0; if (Math.hypot(x, y - .5) < .5) light = false; else if (Math.hypot(x, y + .5) < .5) light = true;
    if (front && Math.hypot(x, y - 2 / 3) < .16) light = true; if (front && Math.hypot(x, y + 2 / 3) < .16) light = false;
    cells.push({ i, r, p, light, note: noteAt(i, r), eye: r === 6 ? (i === 9 ? 1 : i === 27 ? 2 : 0) : 0, n: [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)],
      hex: [[0, -2 / 3], [.5, -1 / 3], [.5, 1 / 3], [0, 2 / 3], [-.5, 1 / 3], [-.5, -1 / 3]].map(d => point(c + d[0], r + d[1])) });
  }
  return cells;
}

// Six sine waves an octave apart under one bell-shaped loudness curve, centred on C5 (0) or half an octave higher (1).
export function partials(note, curve) {
  const low = 523.251 * (curve ? Math.SQRT2 : 1) / 8, out = [];
  for (let k = -6; k < 8; k++) { const hz = 261.626 * 2 ** (note / 12 + k), x = Math.log2(hz / low); if (x > 1e-6 && x < 6 - 1e-6) out.push([hz, .5 - .5 * Math.cos(TAU * x / 6)]); }
  return out;
}
// Twelve pairs, one from each starting note. C comes first, a pair never follows its own reverse, and the two directions of a pair get different curves.
export function newRun(rnd = Math.random) {
  const flip = Array.from({ length: 6 }, () => rnd() < .5 ? 0 : 1), order = [0], left = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  for (;;) { order.length = 1; const pool = [...left]; while (pool.length) order.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); if (!order.some((v, i) => i && v % 6 === order[i - 1] % 6)) break; }
  return order.map(start => ({ start, curve: (start < 6 ? 0 : 1) ^ flip[start % 6] }));
}
// Votes: up means the second note, six semitones on, sounded higher.
export const higher = (start, up) => up ? (start + 6) % 12 : start;
export function strength(high) { let x = 0, y = 0; for (const n of high) { x += Math.sin(TAU * n / 12); y += Math.cos(TAU * n / 12); } return { size: Math.hypot(x, y), peak: mod(Math.atan2(x, y), TAU) * 12 / TAU }; }
// Six high notes in a row centre between two notes, so say so instead of rounding.
export const place = v => { const i = Math.floor(v), f = v - i; return f > .3 && f < .7 ? `between ${NOTES[i % 12]} and ${NOTES[(i + 1) % 12]}` : `near ${NOTES[Math.round(v) % 12]}`; };
let all; // the pull of all 4,096 ways twelve votes can go
export function chance(size) { all ??= Array.from({ length: 4096 }, (_, c) => strength(NOTES.map((_, s) => higher(s, c >> s & 1))).size); return all.filter(v => v >= size - 1e-6).length / 4096; }
export function circle(run, votes) {
  const high = votes.map((up, i) => higher(run[i].start, up)), s = strength(high), done = votes.length === 12, p = done ? chance(s.size) : 1;
  return { ...s, p, done, clear: done && p < .05, near: place(s.peak), share: NOTES.map((_, n) => { const heard = votes.filter((_, i) => run[i].start % 6 === n % 6).length; return heard ? high.filter(h => h === n).length / heard : null; }) };
}
export const pack = (run, votes) => NOTES.map((_, s) => votes[run.findIndex(t => t.start === s)] ? 'u' : 'd').join('');
