// The Light Hall's music, made in the page with no samples. Each lotus owns one layer. An original piece: it doesn't use or
// imitate Gyosen Asakura's tracks, and there is no sung sutra in it.
import { BAR, LOTUS, STEP, STEPS, TOGETHER } from './light-hall-game.js?v=1';
const D = 73.42, SC = [0, 3, 5, 7, 10, 12, 15, 17], hz = (n, o = 1) => D * o * 2 ** (n / 12), BELL = [7, 5, 3, 5, 0, 3, 5, 7], BASS = [0, 0, -4, -2];
export function makeSound() {
  let ac = null, out, verb, noise, on = true, t0 = 0, base = performance.now() / 1000, next = 0, live = false, last = 0;
  // One clock that never jumps: it follows the audio while that runs and the page's own timer while it doesn't, and is re-set at each change.
  const now = () => { const on = !!ac && ac.state === 'running', wall = performance.now() / 1000; if (on !== live) { if (on) t0 = ac.currentTime - last; else base = wall - last; live = on; next = 0; } return last = Math.max(last, on ? ac.currentTime - t0 : wall - base); };
  function start() { if (ac) { ac.resume?.(); return; } try { now(); ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; return; }
    out = ac.createGain(); out.gain.value = on ? .62 : 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.attack.value = .002; out.connect(c).connect(ac.destination);
    const n = ac.sampleRate * 3.2, ir = ac.createBuffer(2, n, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } verb = ac.createConvolver(); verb.buffer = ir; const w = ac.createGain(); w.gain.value = .5; verb.connect(w).connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.resume?.(); }
  const env = (at, a, len, v, wet = 0) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + len); g.connect(out); if (wet) { const s = ac.createGain(); s.gain.value = wet; g.connect(s).connect(verb); } return g; };
  const osc = (f, at, len, g, type = 'sine', to) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len * .5); o.connect(g); o.start(at); o.stop(at + len + .05); };
  const hiss = (at, len, v, f, q = 1, wet = 0) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(at, .002, len, v, wet)); s.start(at, Math.random() * .5, len + .05); };
  const voice = [
    (at, v, bar) => { osc(150, at, .34, env(at, .003, .34, .66 * v), 'sine', 44); hiss(at, .02, .16 * v, 2400); if (bar !== undefined) osc(hz(BASS[bar % 4], 1), at + STEP * 2, .26, env(at + STEP * 2, .01, .26, .30 * v), 'triangle'); },
    (at, v, bar, k = 0) => { const f = hz(BELL[(k + (bar || 0) * 3) % 8], 8); for (const [r, a, l] of [[1, .15, 2.2], [2.76, .07, 1.3], [5.4, .03, .6]]) osc(f * r, at, l, env(at, .003, l, a * v, .7)); },
    (at, v, bar, k = 0) => { const f = k % 2 ? 610 : 470; osc(f, at, .09, env(at, .001, .09, .5 * v, .22), 'triangle', f * .8); hiss(at, .03, .3 * v, f * 2.2, 5, .2); },
    (at, v, bar) => { const len = BAR * .56; for (const [n, a] of [[0, .10], [7, .075], [12, .06], [15, .035]]) for (const d of [-3, 4]) { const g = env(at, len * .4, len * 1.3, a * v, .6), o = ac.createOscillator(), b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 900; o.type = 'sawtooth'; o.detune.value = d; o.frequency.value = hz(n + (bar === undefined ? 0 : BASS[bar % 4]), 2); o.connect(b).connect(g); o.start(at); o.stop(at + len * 1.3 + .05); } }];
  const EXTRA = { hat: at => hiss(at, .035, .09, 8200, .8), clap: at => { for (const d of [0, .012, .024]) hiss(at + d, .12, .22, 1500, 1.2, .5); } };
  return { now, start, get delay() { return live ? Math.min(.35, ac.outputLatency || 0) : 0; }, get live() { return !!ac && ac.state === 'running'; }, mute(m) { on = !m; if (ac) out.gain.setTargetAtTime(on ? .62 : 0, ac.currentTime, .03); },
    // keep the next quarter second filled; g is the game
    pump(g) { if (!ac || ac.state !== 'running') { next = 0; return; } const t = now(); if (!next || next < t - .3) next = Math.ceil(t / STEP) * STEP; while (next < t + .25) { const n = Math.round(next / STEP), k = n % STEPS, bar = Math.floor(n / STEPS), at = next + t0, q = g.turn, calling = q && bar === q.from, hush = q ? .4 : 1;
        LOTUS.forEach((l, i) => { const j = l.beat.indexOf(k); if (j >= 0 && g.awake[i] && !g.muted[i]) voice[i](at, .8 * (q && q.i !== 4 ? hush : 1), bar, j); }); if (calling) { const p = q.i === 4 ? TOGETHER : LOTUS[q.i], j = p.beat.indexOf(k); if (j >= 0) q.i === 4 ? voice.forEach((f, i) => i !== 3 && f(at, .9, undefined, j)) : voice[q.i](at, 1.15, undefined, j); } else if (q && bar === q.from + 1 && k % 4 === 0) EXTRA.hat(at);
        if (g.open && !q) { if (k % 4 === 2) EXTRA.hat(at); if (k === 4 || k === 12) EXTRA.clap(at); } next += STEP; } },
    tap(i, k = 0) { if (ac) i === 4 ? voice.forEach((f, j) => j !== 3 && f(ac.currentTime, .8, undefined, k)) : voice[i](ac.currentTime, 1, undefined, k); },
    bowl() { if (!ac) return; const at = ac.currentTime; for (const [r, a, l] of [[1, .22, 6], [2.71, .10, 4], [5.15, .05, 2.2], [1.004, .16, 6]]) osc(hz(0, 4) * r, at, l, env(at, .004, l, a, .8)); },
    miss() { if (ac) osc(130, ac.currentTime, .12, env(ac.currentTime, .004, .12, .12), 'triangle', 90); }, quiet() { ac?.suspend?.(); }, wake() { ac?.resume?.(); } };
}
