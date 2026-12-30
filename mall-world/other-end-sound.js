// other-end-sound.js: everything you hear at The Other End, made in the page with no samples. It starts on the first tap.
export function makeSound() {
  let ac = null, out, verb, noise, on = true, L = null, H = null;
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, to = (p, v, s = .2) => ac && p.setTargetAtTime(v, ac.currentTime, s);
  function start() { if (ac) return void ac.resume?.(); try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; return; }
    out = ac.createGain(); out.gain.value = on ? .75 : 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -18; out.connect(c).connect(ac.destination); const n = ac.sampleRate * 3.2 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6; } verb = ac.createConvolver(); verb.buffer = ir; verb.connect(gain(.5, out));
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 210; const room = gain(.05, out); s.connect(f).connect(room); s.start();   // an empty building's air
    const pad = [110, 165, 220, 277.2].map((hz, i) => { const g = gain(0, out), a = ac.createOscillator(), b = ac.createOscillator(); g.connect(verb); a.frequency.value = hz; b.frequency.value = hz * 1.004; b.type = 'triangle'; a.connect(g); b.connect(gain(.3, g)); a.start(); b.start(); return g; });
    const hum = gain(0, out), h = ac.createOscillator(), ref = gain(0, out), k = ac.createOscillator(); hum.connect(verb); h.connect(hum); k.connect(ref); h.start(); k.start(); L = { pad, room }; H = { hum, h, ref, k }; }
  const ping = (f, v = .08, len = 1.6, at = 0, type = 'sine', wet = .7) => { if (!ac) return; const t = ac.currentTime + at, g = ac.createGain(), o = ac.createOscillator(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.type = type; o.frequency.value = f; o.connect(g); g.connect(out); g.connect(gain(wet, verb)); o.start(t); o.stop(t + len + .05); };
  const puff = (f, v, len) => { if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g); g.connect(out); g.connect(gain(.35, verb)); s.start(t, Math.random()); s.stop(t + len + .05); };
  return { start, get on() { return on; }, mute(m) { on = !m; if (ac) to(out.gain, on ? .75 : 0, .04); }, sleep() { ac?.suspend?.(); }, wake() { ac?.resume?.(); },
    warm(k) { L?.pad.forEach((g, i) => to(g.gain, .024 * k / (1 + i * .35), 1.4)); }, step() { puff(210, .16, .1); puff(1300, .035, .05); },
    touch(k) { const S = [220, 330, 440]; [0, 1, 2].forEach(i => ping(S[(k + i) % 3] * (i === 2 ? 2 : 1), .075, 2, i * .11)); },
    // the cap you hold rises to the note the others are humming: close together they beat, together they are one
    hold(hz, v, aim, on_) { if (!H) return; to(H.h.frequency, hz * (.86 + .14 * Math.min(1.12, v / aim)), .03); to(H.k.frequency, hz, .03); to(H.hum.gain, on_ ? .07 : 0, .06); to(H.ref.gain, on_ ? .05 : 0, .08); },
    hum(i) { [1, 1.5, 2].forEach((r, k) => ping([220, 330, 440][i] * r, .07, 2.6, k * .08)); }, no() { ping(150, .05, .5, 0, 'triangle', .3); },
    him() { ping(440, .1, 1.1); ping(880, .025, .8); }, home() { ping(330, .11, 1.5); ping(495, .05, 1.4, .02); }, joined() { [220, 277.2, 330, 440, 554.4, 660].forEach((f, i) => ping(f, .075, 4, i * .14)); } };
}
