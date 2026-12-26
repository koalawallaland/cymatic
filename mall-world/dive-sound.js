// dive-sound.js: the sound of the dive, all made live with Web Audio. A held chord in the arches, water and a slow
// whale voice in the sea, a bell for every jellyfish you brush, and under the fall a Shepard tone: seven sine waves an
// octave apart that slide down for ever and never arrive. Everything stops at the bottom.
const PENTA = [0, 2, 4, 7, 9];
export function makeSound() {
  let ac = null, out, wet, L = {}, shep = [], shepAt = 0, muted = false, nextSong = 0, nextMall = 0, song = 0;
  const now = () => ac.currentTime;
  const hall = () => { const n = ac.sampleRate * 3.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * t); d[i] = lp * Math.pow(1 - t, 2.6); } } return b; };
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  function start() {
    if (ac) { ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C();
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(ac.destination);
    out = gain(muted ? 0 : .8, lim); const rv = ac.createConvolver(); rv.buffer = hall(); rv.connect(gain(.9, out)); wet = gain(1, rv);
    // Arches: a soft open chord behind a filter
    L.pad = gain(0, out); L.pad.connect(gain(.5, wet)); L.padF = ac.createBiquadFilter(); L.padF.type = 'lowpass'; L.padF.frequency.value = 700; L.padF.connect(L.pad);
    for (const [f, g] of [[110, .3], [164.81, .22], [220, .16], [277.18, .1], [329.63, .08]]) for (const d of [-4, 5]) { const o = osc('triangle', f, gain(g * .3, L.padF)); o.detune.value = d; }
    // Sea: filtered noise and a low hum
    const nb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), nd = nb.getChannelData(0); let br = 0; for (let i = 0; i < nd.length; i++) { br = br * .985 + (Math.random() * 2 - 1) * .1; nd[i] = br; }
    const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; L.seaF = ac.createBiquadFilter(); L.seaF.type = 'lowpass'; L.seaF.frequency.value = 260; L.sea = gain(0, out); ns.connect(L.seaF); L.seaF.connect(L.sea); ns.start();
    L.low = gain(0, out); osc('sine', 55, gain(.5, L.low)); osc('sine', 82.6, gain(.22, L.low)); osc('sine', 41.2, gain(.3, L.low));
    // The fall
    L.shep = gain(0, out); L.shep.connect(gain(.35, wet)); for (let i = 0; i < 7; i++) { const g = gain(0, L.shep); shep.push({ o: osc('sine', 40, g), g }); }
  }
  const to = (g, v, t = .4) => g.gain.setTargetAtTime(v, now(), t);
  function tone(f, { at = 0, len = 2.4, vol = .1, type = 'sine', wetness = .8, bend = 0 } = {}) {
    if (!ac) return; const t = now() + at, g = ac.createGain(), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(f * bend, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); g.connect(gain(wetness, wet)); o.start(t); o.stop(t + len + .1);
  }
  // Her voice: a slow glide with a little wobble, sung into the hall.
  function whale(kind = 0) {
    if (!ac) return; const t = now(), o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(), f = ac.createBiquadFilter();
    const lines = [[[0, 196], [1.1, 262], [2.6, 174], [3.6, 156]], [[0, 131], [1.4, 118], [2.2, 233], [3.8, 208]], [[0, 294], [.8, 247], [2.4, 330], [4.2, 147]]][kind % 3];
    o.type = 'sawtooth'; o.frequency.setValueAtTime(lines[0][1], t); for (const [a, hz] of lines.slice(1)) o.frequency.exponentialRampToValueAtTime(hz, t + a);
    const end = lines.at(-1)[0]; v.frequency.value = 5.2; vg.gain.value = 3.5; v.connect(vg); vg.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + .7); g.gain.setValueAtTime(.11, t + end - .9); g.gain.linearRampToValueAtTime(0, t + end); o.connect(f); f.connect(g); g.connect(gain(.35, out)); g.connect(gain(1.1, wet)); o.start(t); v.start(t); o.stop(t + end + .1); v.stop(t + end + .1);
  }
  return {
    start, whale,
    get on() { return !!ac; }, get muted() { return muted; },
    mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .8, now(), .05); },
    sleep(s) { if (ac) s ? ac.suspend() : ac.resume(); },
    arch(i) { const n = PENTA[i % 5] + 12 * (i / 5 | 0); tone(440 * 2 ** (n / 12), { vol: .07, len: 3 }); tone(880 * 2 ** (n / 12), { vol: .025, len: 2, at: .03 }); },
    bell(i) { const n = PENTA[(i * 7) % 5] + 12 * (i % 3), f = 392 * 2 ** (n / 12); tone(f, { vol: .1, len: 2.8 }); tone(f * 2.76, { vol: .025, len: 1.1 }); tone(f * 2, { vol: .03, len: 2 }); },
    rim(i) { [220, 277.18, 329.63, 440].forEach((f, k) => tone(f * (1 + i * .1225), { vol: .06, len: 3.5, at: k * .05, type: 'triangle' })); tone(1600, { vol: .03, len: 1.6, bend: .25 }); },
    // The testing room (dive-gate.js): a tape with a slightly different low tone in each ear, the way the Monroe tapes do it
    tape(on) { if (!ac) return; if (on && !L.tape) { const g = gain(0, out), stop = []; for (const [p, f] of [[-1, 100], [1, 104]]) { const s = ac.createStereoPanner(); s.pan.value = p; s.connect(g); stop.push(osc('sine', f, gain(.5, s))); } const h = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .25; h.buffer = b; h.loop = true; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3800; h.connect(hp); hp.connect(gain(.05, g)); h.start(); stop.push(h); L.tape = { g, stop }; to(g, .2, .9); } if (!on && L.tape) { const { g, stop } = L.tape; L.tape = null; to(g, 0, .5); stop.forEach(o => o.stop(now() + 3)); } },
    click() { tone(180, { vol: .16, len: .07, type: 'square', wetness: .1 }); tone(1900, { vol: .03, len: .04, wetness: .1 }); },
    card() { if (!ac) return; const n = ac.sampleRate * .12 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .8; s.connect(f); f.connect(gain(.22, out)); s.start(); },
    sip() { [0, .42, .86].forEach((t, i) => tone(240 - i * 22, { at: .7 + t, vol: .07, len: .16, bend: .62, wetness: .15 })); tone(659.25, { at: 1.9, vol: .035, len: 3 }); },
    wake() { [220, 277.18, 329.63, 440].forEach((f, k) => tone(f, { vol: .07, len: 6, at: k * .22, type: 'triangle' })); tone(55, { vol: .22, len: 6, wetness: .4 }); },
    rise() { tone(41.2, { vol: .42, len: 3.5, wetness: .3 }); tone(82.4, { vol: .16, len: 4, bend: 1.5 }); },
    update(dt, s) {   // s: {arch, sea, fall, mall, hush} each 0..1
      if (!ac) return; const h = 1 - s.hush;
      to(L.pad, s.arch * .5 * h); L.padF.frequency.setTargetAtTime(500 + 900 * s.arch, now(), .8); to(L.sea, (.05 + s.sea * .5 + s.fall * .35) * h); L.seaF.frequency.setTargetAtTime(180 + 260 * s.sea + 900 * s.fall, now(), .6); to(L.low, (.03 + .16 * s.sea + .1 * s.fall) * h); to(L.shep, s.fall * .15 * h);
      shepAt = (shepAt + dt * (.05 + .06 * s.fall)) % 1; shep.forEach(({ o, g }, i) => { const p = (i + 1 - shepAt) / 7, f = 32 * 2 ** (p * 7); o.frequency.setTargetAtTime(f, now(), .02); g.gain.setTargetAtTime(Math.exp(-Math.pow((p - .42) / .2, 2)), now(), .05); });
      // The wrap from the lowest octave to the highest happens where its gain is nearly zero, so it isn't heard.
      if (s.sea > .5 && h > .5 && now() > nextSong) { if (nextSong) whale(song++); nextSong = now() + (nextSong ? 9 + Math.random() * 4 : 1.2); }
      if (s.mall > .4 && h > .5 && now() > nextMall) { tone([220, 277, 330, 415][Math.random() * 4 | 0], { vol: .055, len: 3.4, wetness: 1.3 }); nextMall = now() + .7 + Math.random() * 1.3; }   // the mall's own four notes, heard through water
    },
  };
}
