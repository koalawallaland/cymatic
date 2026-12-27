// The Light Hall's rules (KT, 27 Dec 2026), with no pictures or sound, so they can be tested.
// Four lotuses, each with its own rhythm. You hear a bar, you tap it back, and that lotus keeps playing in its own colour.
// Nothing can be lost: a miss only asks again. When all four are awake, one bar together opens the hall.
export const BPM = 112, STEPS = 16, STEP = 60 / BPM / 4, BAR = STEP * STEPS, NEAR = .16, AHEAD = .3, KEY = 'mw-light-hall';
// Amida Sutra (T. 366): the lotuses in the pond each shine in their own colour. Readings as chanted in Japan.
export const LOTUS = [
  { id: 'blue', color: '#4f7bff', zh: '青色青光', kana: 'しょうしきしょうこう', en: 'Blue flowers, blue light', beat: [0, 4, 8, 12], does: 'the low drum' },
  { id: 'yellow', color: '#ffc94d', zh: '黄色黄光', kana: 'おうしきおうこう', en: 'Yellow flowers, yellow light', beat: [0, 6, 12], does: 'the bells' },
  { id: 'red', color: '#ff5f86', zh: '赤色赤光', kana: 'しゃくしきしゃっこう', en: 'Red flowers, red light', beat: [0, 3, 6, 10, 12], does: 'the wood block' },
  { id: 'white', color: '#f3efff', zh: '白色白光', kana: 'びゃくしきびゃっこう', en: 'White flowers, white light', beat: [0, 8], does: 'the long note' }];
// Shinran, Shōshinge (1224): the closing lines, sung together. "Monks and lay people of this age, all with one heart."
export const TOGETHER = { zh: '道俗時衆共同心', kana: 'どうぞくじしゅぐどうしん', en: 'Everyone, of one heart', beat: [0, 4, 8, 12] };
export function readSave(s = globalThis.localStorage) { try { const o = JSON.parse(s?.getItem(KEY) ?? 'null'); return { awake: LOTUS.map((_, i) => !!o?.awake?.[i]), open: !!o?.open && LOTUS.every((_, i) => !!o?.awake?.[i]) }; } catch { return { awake: LOTUS.map(() => false), open: false }; } }
export const writeSave = (g, s = globalThis.localStorage) => { try { s?.setItem(KEY, JSON.stringify({ awake: g.awake, open: g.open })); } catch { /* private window */ } };

// Time is given in seconds on one steady clock; bars start on multiples of BAR.
// The right rhythm, only shifted: finds one delay (up to 0.45s) that puts the taps on their beats, or null.
function evenly(beats, taps, need) {
  if (taps.length < need || taps.length > beats.length + 1) return null; let best = null, most = 0;
  for (let L = -.06; L <= .45; L += .01) { const hit = beats.map(b => taps.reduce((m, t) => Math.abs(t - b - L) < Math.abs(m) ? t - b - L : m, 9)).filter(o => Math.abs(o) < .08); if (hit.length < need) continue;
    const score = hit.length - Math.max(...hit.map(Math.abs)) * 2 - Math.abs(L) * .1; if (score > most) { most = score; best = L + hit.reduce((x, y) => x + y, 0) / hit.length; } }
  return best;
}
export function createHall(save = { awake: [], open: false }) {
  const g = { awake: LOTUS.map((_, i) => !!save.awake?.[i]), open: !!save.open, muted: LOTUS.map(() => false), turn: null, tries: 0, lag: 0, out: [] };
  const tell = (type, o = {}) => g.out.push({ type, ...o }), bars = t => Math.floor(t / BAR + 1e-6);
  const partOf = i => i === 4 ? TOGETHER : LOTUS[i], ready = () => g.awake.every(Boolean);
  // ask lotus i (or 4: all together) to play. It plays the next bar, then listens for the one after.
  g.ask = (i, t) => { if (i === 4 ? !ready() : g.awake[i]) return false; if (g.turn?.i !== i) g.tries = 0; const from = bars(t + AHEAD) + 1;   // the first note has to be far enough off to be queued
     g.turn = { i, from, hits: [], late: [], beats: partOf(i).beat.map(b => (from + 1) * BAR + b * STEP) }; tell('call', { i, at: from * BAR }); return true; };
  // a tap while it listens. Counts for the nearest beat that is still open.
  // Wireless headphones delay what you hear, so everyone's taps land late by about the same amount. g.lag is what it has learned about that.
  g.tap = at => { const q = g.turn, t = at - g.lag; if (!q || t < q.beats[0] - NEAR * 1.6) return null; let best = -1, d = NEAR; q.beats.forEach((b, k) => { const e = Math.abs(t - b); if (!q.hits[k] && e <= d) { d = e; best = k; } }); q.late.push(at); if (best < 0) { q.extra = (q.extra || 0) + 1; tell('off', { i: q.i }); return false; } q.hits[best] = true; tell('hit', { i: q.i, k: best, n: q.hits.filter(Boolean).length, of: q.beats.length }); return true; };
  g.step = t => { const q = g.turn; if (!q) return; if (!q.told && t >= q.beats[0] - STEP * 2) { q.told = true; tell('listen', { i: q.i }); }
    const all = q.beats.every((_, k) => q.hits[k]), over = t > q.beats.at(-1) + NEAR + .05 + (q.late.length ? .45 : 0); if (!all && !over) return;
    const need = q.beats.length - (q.beats.length > 3 ? 1 : 0), got = q.hits.filter(Boolean).length, fine = got >= need && (q.extra || 0) <= 3, even = fine ? null : evenly(q.beats, q.late, need); if (even !== null) g.lag = even;
    if (!fine && even === null) { g.turn = null; g.tries++; tell('again', { i: q.i, got, of: q.beats.length, tries: g.tries }); return; }
    g.turn = null; g.tries = 0; if (q.i === 4) { g.open = true; tell('open'); } else { g.awake[q.i] = true; g.fresh = t + BAR; tell('wake', { i: q.i, ready: ready() }); } };
  g.mute = (i, t = Infinity) => { if (!g.awake[i] || t < (g.fresh ?? 0)) return null;   // a last eager tap doesn't put a lotus straight back to sleep
     g.muted[i] = !g.muted[i]; tell('mute', { i, on: !g.muted[i] }); return !g.muted[i]; };
  g.ready = ready; g.phase = t => !g.turn ? 'rest' : t < (g.turn.from) * BAR ? 'wait' : t < g.turn.beats[0] - STEP * 2 ? 'call' : 'listen'; g.take = () => g.out.splice(0); return g;
}
