// Every sound is made here in code. Nothing plays until the first tap.
let C, out, nz; export let muted = false;
export const wake = () => { try { if (!C) { C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createGain(); out.gain.value = .5; out.connect(C.destination); nz = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1; } C.resume(); } catch {} };
export const mute = m => { muted = m; if (out) out.gain.value = m ? 0 : .5; };
const env = (v, a, d, t = 0) => { const g = C.createGain(), n = C.currentTime + t; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n+a); g.gain.exponentialRampToValueAtTime(.0004, n+a+d); g.connect(out); return g; };
const noise = (f, q, v, a, d, t = 0, type = 'bandpass', f2) => { if (!C || muted) return; const s = C.createBufferSource(), b = C.createBiquadFilter(), n = C.currentTime+t; s.buffer = nz; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, n); if (f2) b.frequency.exponentialRampToValueAtTime(f2, n+a+d); s.connect(b).connect(env(v, a, d, t)); s.start(n, Math.random()*.8); s.stop(n+a+d+.05); };
const tone = (f, f2, v, a, d, t = 0, type = 'sine') => { if (!C || muted) return; const o = C.createOscillator(), n = C.currentTime+t; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f2, n+a+d); o.connect(env(v, a, d, t)); o.start(n); o.stop(n+a+d+.05); };
export const S = {
  sniff: () => { for (let i = 0; i < 3; i++) noise(2100, 1.4, .16, .03, .07, i*.13, 'bandpass', 1400); },
  step: () => noise(500, .8, .05, .005, .05), scratch: () => noise(1500, .7, .28, .01, .13, 0, 'bandpass', 700), dig: () => { noise(700, .7, .3, .01, .12, 0, 'bandpass', 320); },
  toot: () => { tone(118, 74, .16, .02, .34, 0, 'sawtooth'); tone(83, 60, .1, .02, .3, .03, 'square'); }, plop: () => { tone(230, 88, .4, .005, .12); noise(380, 1, .14, .004, .07); },
  clang: () => { for (const [f, d] of [[311,.9],[587,.7],[922,.6],[1480,.4]]) { tone(f, f*.985, .13, .003, d); tone(f*1.03, f, .07, .003, d*.6, .19); } noise(2600, .6, .3, .003, .16); noise(1400, .5, .16, .003, .2, .2); },
  thud: () => { tone(120, 45, .5, .004, .2); noise(480, .7, .25, .003, .2); }, squish: () => { noise(420, 3, .4, .03, .2, 0, 'bandpass', 170); tone(150, 70, .15, .02, .15); },
  shake: () => { for (let i = 0; i < 9; i++) noise(900, .8, .2, .01, .05, i*.075); }, rip: () => noise(4200, .8, .2, .02, .3, 0, 'highpass'), snap: () => { noise(3000, 1, .3, .002, .05); tone(500, 900, .1, .003, .05); },
  bag: () => { for (let i = 0; i < 5; i++) noise(5200, .9, .13, .006, .05, i*.07 + Math.random()*.03, 'highpass'); }, splash: () => noise(1800, .5, .3, .05, .7, 0, 'bandpass', 900),
  star: () => { tone(660, 660, .1, .01, .16); tone(880, 880, .1, .01, .16, .1); tone(1320, 1320, .1, .01, .3, .2); }};
