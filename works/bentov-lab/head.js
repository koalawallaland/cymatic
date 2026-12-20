// Instrument 03, The Head: does the heart's push reach the mind? Bentov's route from the 1970s, and the one found in 2024.
import * as M from './math.js?v=2';
import { el, C, tag, knob, btn, seg, reads, scope, text, line, num, save, audio } from './ui.js?v=1';
const { TAU, clamp } = M, f1 = v => v.toFixed(1), big = v => Math.round(v).toLocaleString('en-US');
const hzText = v => v < 10 ? f1(v) + ' Hz' : big(v) + ' Hz';

// One side view of a head, facing right, in a 0–1 box. Drawn for this page.
const FACE = [[.37, 1.02], [.345, .86], [.275, .76], [.19, .62], [.155, .43], [.21, .20], [.36, .075], [.54, .06], [.70, .12], [.785, .25], [.805, .37], [.80, .425], [.85, .50], [.885, .555], [.83, .588], [.832, .625], [.855, .645], [.828, .668], [.845, .70], [.822, .735], [.828, .79], [.79, .835], [.70, .845], [.61, .86], [.585, .92], [.59, 1.02]];
const LOBE = [[.24, .47], [.205, .36], [.26, .21], [.38, .13], [.53, .115], [.67, .175], [.74, .30], [.715, .41], [.62, .445], [.565, .50], [.45, .515], [.40, .56], [.30, .55]];
const FOLDS = [[[.30, .24], [.35, .30], [.31, .36]], [[.42, .16], [.43, .25], [.49, .28]], [[.56, .15], [.55, .24], [.61, .29]], [[.67, .22], [.64, .30], [.68, .36]], [[.26, .42], [.34, .43], [.38, .39]], [[.34, .50], [.43, .47], [.53, .47], [.60, .41]]];
const ARTERY = [[.47, 1.1], [.47, .92], [.485, .76], [.50, .62], [.53, .53], [.60, .47], [.69, .435]], NOSE = [.712, .432];
const smooth = (g, pts, P, shut) => { g.beginPath(); const n = pts.length; if (shut) { const a = pts[n - 1], b = pts[0]; g.moveTo(...P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); } else g.moveTo(...P(...pts[0])); for (let i = shut ? 0 : 1; i < (shut ? n : n - 1); i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(...P(...p), ...P((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)); } if (!shut) g.lineTo(...P(...pts[n - 1])); else g.closePath(); };
const along = (pts, u) => { const k = clamp(u, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), f = k - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };

const STEPS = { old: [
  ['m', 'Your heartbeat moves your head.', 'True. A camera can read your pulse from the tiny nod.', 'https://people.csail.mit.edu/balakg/pulsefromheadmotion.html', 'MIT, 2013'],
  ['s', 'The nod sends a flat sound wave through the brain.', 'His pitch is right: a 15 cm head would ring near 5,000 Hz. But a smooth heartbeat has almost nothing that fast in it to ring the head with.'],
  ['m', 'What does answer a slow push is the soft brain.', 'It rocks in the skull most easily at about 15 Hz, measured in three men. That’s about twice his 7.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4528602', 'Laksari, 2015'],
  ['h', 'The brain’s fluid spaces ring, and a signal runs round the sensory cortex seven times a second.', 'We found no recording of that loop.'],
  ['h', 'The loop gives the head a magnetic field.', 'The size he gave, a billionth of a gauss, is in the range of real brain fields. But ordinary nerve activity makes those, with or without his loop.', 'https://acris.aalto.fi/ws/portalfiles/portal/14383291/RevModPhys.65.413.pdf', 'Hämäläinen, 1993'],
], now: [
  ['m', 'Each beat pushes pressure into the head, and the brain moves with it.', 'MRI sees it shift by 0.04 to 0.8 mm in people.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9992013', 'Review of MRI studies'],
  ['m', 'In rat brains the push alone starts slow waves in the smell center.', 'Smooth the push away and the waves stop.', 'https://doi.org/10.1126/science.adk8511', 'Science, 2024'],
  ['m', 'In awake mice, 122 of 803 smell neurons fired a little more about 20 ms after a beat.', 'The extra was about a tenth. Breathing moved them far more.', 'https://www.biorxiv.org/content/10.1101/2023.07.27.550787', 'The study’s preprint'],
  ['h', 'The sensor is probably a channel called Piezo2.', 'Inferred: no drug blocks that channel alone.', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12339102/', 'Comment, 2025'],
  ['h', 'It colors what we feel and notice.', 'The authors suggest it. We found no test of it in people, and nothing on altered states.'],
] };
const ledger = k => el('ol', { class: 'steps' }, STEPS[k].map(([t, a, b, u, s]) => el('li', {}, tag(t), el('div', {}, el('p', {}, el('b', {}, a)), el('p', {}, b, ...(u ? [' ', el('a', { href: u }, s)] : []))))));

export function head(truth) {
  let route = 'now', t = 0, beatAt = -9, beats = 0, counts = [], bins = [], soft = false, only = false, taps = [], pulse = null, meas = null, rec = null, phase = 0;
  const say = el('p', { class: 'say', role: 'status' });

  /* the 2024 route: listen to a hundred smell neurons */
  const clear = () => { bins = M.expected(o()); counts = bins.map(() => 0); beats = 0; };
  const bpm = knob({ label: 'Heart rate', min: 40, max: 600, value: 60, fmt: v => v + ' a minute', on: clear }), dist = knob({ label: 'Heart to head', min: 3, max: 45, value: 30, fmt: v => v + ' cm', on: clear }), speed = knob({ label: 'Pulse speed', min: 2, max: 14, step: .5, value: 7, fmt: v => f1(v) + ' m/s', on: clear });
  const share = knob({ label: 'Cells that feel the beat', min: 0, max: 60, value: 15, fmt: v => v + ' of 100', on: clear }), lift = knob({ label: 'How much more they fire', min: 0, max: 60, value: 10, fmt: v => '+' + v + '%', on: clear });
  const o = () => ({ bpm: bpm.v, dist: dist.v / 100, speed: speed.v, share: share.v / 100, lift: soft ? 0 : lift.v / 100, only });
  const add = n => { if (n === 1) bins.forEach((b, i) => counts[i] += M.poisson(b.mean, Math.random)); else bins.forEach((b, i) => counts[i] += M.poisson(b.mean * n, Math.random)); beats += n; };
  const z = () => M.lean(counts, bins.map(b => b.up)), verdict = () => { const v = z(); return beats < 5 ? 'Listening' : v > 4 ? 'Clear' : v > 2 ? 'Maybe' : 'Can’t tell'; };
  const rd = reads([['a', 'Pulse reaches the head'], ['b', 'Beats heard'], ['c', 'Do they follow the beat?'], ['d', 'Beats you’d need']]);
  const who = seg('Which cells', [['All 100 cells', false], ['Only the ones that feel it', true]], v => { only = v; clear(); }), softB = btn('Smooth the pulse away', () => { soft = !soft; softB.setAttribute('aria-pressed', soft); clear(); say.textContent = soft ? 'The pulse is now flat, as in the rat test. However long you listen, nothing should show.' : 'The pulse is back.'; }); softB.setAttribute('aria-pressed', false);
  const human = btn('You', () => { bpm.set(pulse ? clamp(Math.round(pulse.bpm), 40, 600) : 60, true); dist.set(30, true); speed.set(7, true); clear(); }), mouse = btn('A mouse', () => { bpm.set(600, true); dist.set(3, true); speed.set(3, true); clear(); say.textContent = 'A mouse: the pulse lands after 10 ms and the cells answer by 20 ms, as in the study.'; });

  /* Bentov's route: one pace at a time */
  const pace = knob({ label: 'How fast you push', min: 0, max: 4.3, step: .005, value: Math.log10(7), fmt: v => hzText(10 ** v) }), size = knob({ label: 'Crown to base of the skull', min: 12, max: 20, value: 15, fmt: v => v + ' cm' });
  const hz = () => 10 ** pace.v, ring = () => M.ringHz(size.v / 100);
  const re = reads([['a', 'Length of that sound wave'], ['b', 'Does it fit in the head?'], ['c', 'The brain rocks'], ['d', 'Heartbeat left at this pace']]);

  /* the picture */
  const sc = scope('s', 'A head in profile with the pulse rising from the heart into the brain', (g, w, h) => {
    const s = Math.min(h * .84, w * .9), ox = (w - s) / 2 - s * .02, oy = h * .01, old = route === 'old', since = t - beatAt, T = 60 / bpm.v, arrive = dist.v / 100 / speed.v, SLOW = slow();
    const r = M.driven(hz(), M.BRAIN.wobble, M.BRAIN.q), nod = old ? Math.sin(phase) * s * .012 : Math.exp(-since / SLOW * 9) * Math.sin(since / SLOW * 22) * s * .006, rock = old ? Math.sin(phase - r.lag) * Math.min(1, r.gain / M.BRAIN.q) * s * .022 : 0, P = (x, y) => [ox + x * s, oy + y * s - nod], B = (x, y) => [ox + x * s + rock * .35, oy + y * s - nod - rock];
    smooth(g, FACE, P); g.strokeStyle = '#8d84c0'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.stroke();
    const land = old ? 0 : clamp(1 - Math.abs(since / SLOW - arrive - .03) / .09, 0, 1);
    smooth(g, LOBE, B, true); g.save(); g.clip();
    if (old) { const k = Math.PI * hz() / ring(), y0 = .115, y1 = .56, [, a] = B(0, y0), [, b] = B(0, y1), fill = g.createLinearGradient(0, a, 0, b), far = hz() > ring() * .2 ? 1 : .55; for (let i = 0; i <= 40; i++) { const v = Math.cos(k * i / 40) * Math.cos(phase) * far; fill.addColorStop(i / 40, v > 0 ? `rgba(255,154,213,${(.12 + .6 * v).toFixed(3)})` : `rgba(120,200,255,${(.12 - .6 * v).toFixed(3)})`); } g.fillStyle = fill; g.fillRect(ox, a - 20, s, b - a + 40); }
    else { g.fillStyle = `rgba(255,154,213,${.1 + .16 * land})`; g.fillRect(ox, oy, s, s); } g.restore();
    smooth(g, LOBE, B, true); g.strokeStyle = C.lilac; g.lineWidth = 2; g.stroke(); g.globalAlpha = .55; for (const f of FOLDS) { smooth(g, f, B); g.lineWidth = 1.5; g.stroke(); } g.globalAlpha = 1;
    if (old) { // his cortex loop and its field: drawn dashed, because nobody has shown them
      g.setLineDash([5, 6]); g.strokeStyle = C.gold; g.lineWidth = 1.6; for (const k of [.62, 1]) { g.beginPath(); g.ellipse(...P(.46, .33), s * .40 * k + s * .06, s * .24 * k + s * .05, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); } const loop = LOBE.map(([x, y]) => [.47 + (x - .47) * .8, .33 + (y - .33) * .8]); smooth(g, loop, B, true); g.stroke(); g.setLineDash([]); const a = along([...loop, loop[0]], t * .35 % 1); g.beginPath(); g.arc(...B(...a), 5, 0, TAU); g.fillStyle = C.gold; g.fill();
      text(g, 'dashed: his loop and field (hypothesis)', w / 2, h - 12, { align: 'center' }); text(g, hz() < ring() * .2 ? 'the whole brain is pushed and pulled as one' : 'now a wave fits inside the head', w / 2, h - 32, { align: 'center', c: C.ink });
    } else {
      smooth(g, ARTERY, P); g.strokeStyle = '#7b3a63'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); const u = since / SLOW / Math.max(arrive, 1e-3); if (u < 1.25) for (let i = 0; i < 9; i++) { const q = u - i * .035; if (q > 0 && q < 1) { g.beginPath(); g.arc(...P(...along(ARTERY, q)), 6.5 - i * .5, 0, TAU); g.globalAlpha = 1 - i / 9; g.fillStyle = C.pink; g.fill(); } } g.globalAlpha = 1;
      const fire = clamp(1 - Math.abs(since / SLOW - arrive - M.RESPOND) / .03, 0, 1) * (soft ? 0 : 1), [nx, ny] = P(...NOSE); g.beginPath(); g.ellipse(nx, ny, s * .034, s * .017, -.15, 0, TAU); g.fillStyle = fire > .05 ? C.mint : '#3c6f66'; g.fill(); if (fire > .05) { g.beginPath(); g.ellipse(nx, ny, s * (.034 + .03 * fire), s * (.017 + .03 * fire), -.15, 0, TAU); g.strokeStyle = C.mint; g.globalAlpha = fire; g.stroke(); g.globalAlpha = 1; }
      line(g, [[nx + s * .035, ny - 2], [ox + s * .875, oy + s * .36]], C.mint, 1.2); text(g, 'smell', ox + s * .86, oy + s * .30, { c: C.mint }); text(g, 'center', ox + s * .86, oy + s * .30 + 15, { c: C.mint });
      const pump = 1 + .22 * Math.exp(-since / SLOW * 12), hx = ox + .47 * s, hy = h - 22; g.beginPath(); const a = s * .032 * pump; g.moveTo(hx, hy + a); g.bezierCurveTo(hx - a * 2.1, hy - a * .3, hx - a, hy - a * 1.7, hx, hy - a * .6); g.bezierCurveTo(hx + a, hy - a * 1.7, hx + a * 2.1, hy - a * .3, hx, hy + a); g.fillStyle = C.pink; g.fill(); if (SLOW > 1) text(g, `shown ${Math.round(SLOW)}× slower`, w - 12, h - 12, { align: 'right' });
    }
  }, 440, 380);
  const slow = () => clamp(.42 / (dist.v / 100 / speed.v), 1, 14);

  /* the chart */
  const ch = scope('s', 'A chart for the route you chose', (g, w, h) => {
    if (rec) { const on = rec.wait <= 0; text(g, on ? `Recording: ${Math.ceil(rec.left)} s left` : `Starting in ${Math.ceil(rec.wait)}`, 14, 30, { c: C.ink, size: 19, bold: true }); text(g, rec.got ? '✓ Getting your signal' : 'Waiting for your phone’s motion sensor…', 14, 54, { c: rec.got ? C.mint : C.dim, size: 15 }); const top = Math.max(.06, ...rec.live.map(Math.abs)); line(g, rec.live.map((v, i) => [14 + i * (w - 28) / 180, h * .62 - v / top * h * .22]), C.mint, 2); return; }
    const x0 = 14, gw = w - 28, gy = h - 28;
    if (route === 'old') {
      const X = f => x0 + gw * Math.log10(f) / 4.3, Y = v => gy - clamp((Math.log10(v) + 8) / 9, 0, 1) * (gy - 44), curve = (fn, c) => line(g, Array.from({ length: 220 }, (_, i) => { const f = 10 ** (4.3 * i / 219); return [X(f), Y(fn(f))]; }), c, 2.5), R = ring();
      g.strokeStyle = C.grid; g.lineWidth = 1; for (let e = -8; e <= 0; e += 2) { g.beginPath(); g.moveTo(x0, Y(10 ** e)); g.lineTo(x0 + gw, Y(10 ** e)); g.stroke(); } for (const f of [1, 10, 100, 1000, 10000]) text(g, f === 1 ? '1 Hz' : f < 1000 ? f + '' : f / 1000 + 'k', X(f), h - 9, { align: f === 1 ? 'left' : 'center' }); 
      curve(f => M.pushLeft(f) * M.driven(f, R, 10).gain, C.gold); curve(f => M.pushLeft(f) * M.driven(f, M.BRAIN.wobble, M.BRAIN.q).gain, C.mint); curve(M.pushLeft, C.pink);
      const now = hz(); line(g, [[X(now), 40], [X(now), gy]], '#ffffff66', 1.5); g.beginPath(); g.arc(X(now), Y(M.pushLeft(now)), 6, 0, TAU); g.fillStyle = C.ink; g.fill();
      text(g, 'heartbeat', x0, 20, { c: C.pink }); text(g, 'rocking brain', x0 + 72, 20, { c: C.mint }); text(g, 'ringing head', x0 + 162, 20, { c: C.gold }); text(g, 'each line down: 100× weaker', x0, 36);
    } else {
      const T = 60 / bpm.v, n = counts.length, flat = bins[0].flat * Math.max(1, beats), dev = counts.map(c => c / flat - 1), span = Math.max(.02, only ? lift.v / 100 * 1.6 : lift.v * share.v / 1e4 * 1.4, beats ? 2.6 / Math.sqrt(flat) : 1), mid = h * .54, H = h * .34, bw = gw / n, ok = verdict() === 'Clear';
      line(g, [[x0, mid], [x0 + gw, mid]], '#5b5390', 1); if (beats) for (let i = 0; i < n; i++) { const v = clamp(dev[i] / span, -1.15, 1.15); g.fillStyle = bins[i].up > .3 ? (ok ? C.mint : C.gold) : '#6d63a6'; g.fillRect(x0 + i * bw + .5, v > 0 ? mid - v * H : mid, Math.max(1, bw - 1), Math.abs(v) * H); }
      const px = x0 + gw * ((dist.v / 100 / speed.v) % T) / T; line(g, [[px, 40], [px, gy - 2]], C.pink, 1.5); text(g, 'pulse lands', Math.min(px + 6, w - 90), 52, { c: C.pink }); text(g, 'Extra firing after each beat', x0, 20, { c: C.ink }); text(g, `+${Math.round(span * 1000) / 10}%`, w - 14, Math.max(58, mid - H + 4), { align: 'right' }); text(g, 'beat', x0, h - 9); text(g, 'next beat', w - 14, h - 9, { align: 'right' });
    }
  }, 240, 220);

  /* your own body */
  const tapB = btn('Tap along with your pulse', () => { const now = performance.now(); if (taps.length && now - taps.at(-1) > 4000) taps = []; taps.push(now); const r = M.tapRate(taps); if (r && r.perMin > 30 && r.perMin < 220) { pulse = { bpm: r.perMin, n: r.used }; const v = clamp(Math.round(r.perMin), 40, 600); if (v !== bpm.v) bpm.set(v); say.textContent = `${taps.length} taps, about ${Math.round(r.perMin)} a minute. The head now beats at your pace.`; } else say.textContent = `${taps.length} tap${taps.length > 1 ? 's' : ''}. Keep going: find the pulse in your wrist or neck.`; }, 'big');
  const beep = (...f) => { try { const { ctx, out } = audio(); f.forEach((v, i) => { const q = ctx.createOscillator(), a = ctx.createGain(), at = ctx.currentTime + i * .17; q.frequency.value = v; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(.12, at + .01); a.gain.exponentialRampToValueAtTime(.0001, at + .15); q.connect(a).connect(out); q.start(at); q.stop(at + .17); }); } catch {} };
  const onMove = e => { const a = e.accelerationIncludingGravity; if (!rec || !a || a.x == null) return; rec.got++; const m = Math.hypot(a.x, a.y, a.z); rec.mean = rec.mean === undefined ? m : rec.mean * .96 + m * .04; rec.live.push(m - rec.mean); if (rec.live.length > 180) rec.live.shift(); if (rec.wait <= 0) rec.s.push({ t: performance.now() / 1000, x: a.x, y: a.y, z: a.z }); };
  function stop() { removeEventListener('devicemotion', onMove); if (rec) ch.kind('s'); rec = null; nodB.textContent = 'Does your head move? (30 s)'; }
  async function nodTest() {
    if (rec) { stop(); say.textContent = 'Stopped. Nothing was kept.'; return; } beep(440); if (!('DeviceMotionEvent' in window)) { say.textContent = 'This device has no motion sensor the browser can read. Try it on a phone.'; return; }
    try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') { say.textContent = 'Motion access was not allowed, so nothing was recorded.'; return; } } catch (e) { say.textContent = 'Motion access failed: ' + e.message; return; }
    meas = null; rec = { wait: 8, left: 30, s: [], live: [], got: 0, at: performance.now() }; ch.kind('m'); nodB.textContent = 'Stop recording'; ch.node.scrollIntoView({ block: 'center' }); addEventListener('devicemotion', onMove); say.textContent = 'Lie on your back with the phone flat on your forehead. Keep still and breathe normally. One beep starts it, three end it.';
  }
  function finish() { const r = M.analyseMotion(rec.s); stop(); beep(...(r.error || !r.bpm ? [440, 330, 262] : [523, 659, 784])); if (r.error) { say.textContent = 'It didn’t work. ' + r.error; return; } meas = r; if (r.bpm) { pulse = { bpm: r.bpm, n: 0 }; bpm.set(clamp(Math.round(r.bpm), 40, 600)); } say.textContent = r.bpm ? `Yes. Your head moves with your heart, about ${Math.round(r.bpm)} times a minute.` : 'It recorded, but no steady heartbeat came through, so treat this one as noise. Try again lying very still.'; }
  const nodB = btn('Does your head move? (30 s)', nodTest);

  /* put together */
  const sideNow = el('div', { class: 'side' }, el('div', { class: 'row' }, btn('Hear 1,000 more beats', () => { add(1000); say.textContent = soft ? 'Still flat. Without the push there is nothing to find.' : verdict() === 'Clear' ? 'There it is. The bars just after the pulse lands stand above the rest.' : 'Not sure yet. The bump is hiding in ordinary chatter. Keep going.'; }, 'go'), btn('Start again', clear)), rd.node, who.node, el('div', { class: 'row' }, human, mouse, softB)), knobs = el('details', {}, el('summary', {}, 'Change the heart and the cells'), el('div', { class: 'side' }, bpm.node, dist.node, speed.node, share.node, lift.node)), sideOld = el('div', { class: 'side', hidden: true }, pace.node, size.node, el('div', { class: 'row' }, btn('His 7 a second', () => pace.set(Math.log10(7))), btn('Where the brain rocks', () => pace.set(Math.log10(15))), btn('Where the head rings', () => pace.set(Math.log10(ring())))), el('p', { class: 'note' }, 'Slide slowly from left to right. At 7 Hz no sound wave fits in a head. Near 5,000 Hz one does.'), re.node);
  const ln = ledger('now'), lo = ledger('old'); lo.hidden = true;
  const pick = seg('Route', [['Found in 2024', 'now'], ['Bentov, 1970s', 'old']], v => { route = v; const old = v === 'old'; if (rec) stop(); sideNow.hidden = knobs.hidden = ln.hidden = old; sideOld.hidden = lo.hidden = !old; say.textContent = ''; }); clear();
  return { node: [pick.node, el('div', { class: 'rig' }, sc.node, el('div', {}, sideNow, sideOld)), say, ch.node, knobs, el('h3', {}, 'Use your own body'), tapB, el('div', { class: 'row' }, nodB), el('p', { class: 'note' }, 'The head test uses the phone’s motion sensor. It is not calibrated and it is not a medical reading.'), el('h3', {}, 'Step by step'), ln, lo,
    btn('Save this result', () => { if (meas) save('Head motion', 'measurement', { peak: num(meas.peakHz, 'Hz', 'phone accelerometer spectrum peak'), ...(meas.bpm ? { heartRate: num(meas.bpm, '1/min', 'motion autocorrelation') } : {}) }, { seconds: meas.seconds, samplesPerSecond: meas.rate }, 'Uncalibrated'); else if (route === 'old') save('Head at one pace', 'model', { wave: num(M.BRAIN.sound / hz(), 'm', 'sound speed / pace'), rock: num(M.driven(hz(), M.BRAIN.wobble, M.BRAIN.q).gain, 'ratio', 'driven oscillator, 15 Hz, Q 5'), pushLeft: num(M.pushLeft(hz()), 'ratio', 'smoothed half-sine push') }, { hz: hz(), headCm: size.v }); else save('Smell neurons and the heartbeat', 'model', { lean: num(z(), 'standard errors', 'matched to the expected bump'), arrival: num(M.arriveMs(dist.v / 100, speed.v), 'ms', 'distance / pulse speed') }, { ...o(), beats, pulseSmoothed: soft }); }),
    ...truth('The heart’s push rocks the skull, rings the fluid inside the brain, and starts a current looping round the sensory cortex.', 'He was right that the push reaches the brain, and that some brain cells feel it. The route found in 2024 is different: pressure in the blood vessels, not a ringing skull. The effect is small, which is why it takes thousands of beats to see it.', '本托夫猜對了一件事：心跳的推力真的會傳到大腦。2024年的研究發現，老鼠的部分嗅覺神經元能直接感受到脈搏，但途徑是血管裡的壓力，而不是頭骨的共振。這個效應很小，要累積很多次心跳才看得出來。')],
    scopes: [sc, ch], leave() { if (rec) stop(); },
    step(dt) { t += dt; phase += dt * (2.4 + 1.1 * pace.v); if (t - beatAt >= Math.max(60 / bpm.v * 1, slow() * (dist.v / 100 / speed.v + .12))) { beatAt = t; if (route === 'now') add(1); }
      if (rec) { const e = (performance.now() - rec.at) / 1000, was = rec.wait; if (!rec.got && e > 4) { stop(); beep(440, 330, 262); say.textContent = 'It didn’t work. No motion signal is coming from this device. On an iPhone, allow motion access when Safari asks, then try again.'; } else { rec.wait = Math.max(0, 8 - e); if (was > 0 && rec.wait <= 0) beep(660); if (rec.wait <= 0 && (rec.left = Math.max(0, 38 - e)) <= 0) finish(); } } },
    tick() { if (route === 'now') { const n = M.beatsNeeded(bins); rd.set({ a: 'in ' + Math.round(M.arriveMs(dist.v / 100, speed.v)) + ' ms', b: big(beats), c: verdict(), d: Number.isFinite(n) ? 'about ' + big(Number(n.toPrecision(2))) : 'none would do' }); } else { const f = hz(), L = M.BRAIN.sound / f, left = M.pushLeft(f); re.set({ a: L >= 1 ? (L < 10 ? f1(L) : big(L)) + ' m' : Math.round(L * 100) + ' cm', b: f < ring() * .9 ? 'No, ' + (ring() / f < 10 ? f1(ring() / f) : big(ring() / f)) + '× too long' : 'Yes', c: f1(M.driven(f, M.BRAIN.wobble, M.BRAIN.q).gain) + '× the push', d: left > .01 ? Math.round(left * 100) + '%' : '1 part in ' + big(Number((1 / left).toPrecision(2))) }); } },
    state: () => ({ route, beats, counts, bins, z: z() }) };
}
