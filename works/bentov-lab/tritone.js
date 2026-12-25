// Instrument 09, The Tritone Torus: the same two notes go up for one listener and down for another. Find out which way your ear leans.
import * as T from './tritone-math.js?v=1';
import { rpc } from '../../studio/rig-lab/visits.js';
import { el, C, btn, seg, reads, scope, text, line, num, save, audio } from './ui.js?v=1';
const { NOTES, mod } = T, TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion:reduce)').matches, SENT = 'bentov-tritone-counted';
const LIVE = location.hostname === 'koalawallaland.github.io' && !navigator.webdriver, call = (n, b, o) => globalThis.__tally ? globalThis.__tally(n, b) : LIVE ? rpc(n, b, o) : Promise.reject(Error('preview'));
const LEVEL = Math.PI / 2; // the first note on the left and the second on the right, and both lit together, so nothing on screen hints at up or down
const counted = () => { try { return localStorage.getItem(SENT) === '1'; } catch { return false; } };

export function tritone(truth) {
  const cells = T.lattice(); let run = T.newRun(), votes = [], state = 'ready', heard = false, lit = 0, spin = LEVEL, shift = 0, turning = null, tilt = -.42, yaw = 0, drag = null, dirty = true, token = 0, ringing = [], view = 'mine', trouble = '', all = null, busy = false;

  /* the torus, redrawn only when something has moved */
  const pic = document.createElement('canvas');
  function ear(g, s) { // a koala ear curled into a wing
    g.save(); g.scale(s, 1); g.translate(.98, -1.12); g.lineWidth = .025; g.lineJoin = 'round'; g.strokeStyle = C.lilac;
    [[1.12, .27, .12, C.pink], [1.02, .25, -.24, C.lilac], [.86, .23, -.6, C.cyan], [.66, .2, -.98, C.mint]].forEach(([l, b, a, c]) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, b); g.bezierCurveTo(l * .5, b * 1.25, l * .95, b * .7, l, -b * .5); g.bezierCurveTo(l * .75, -b * .75, l * .4, -b * 1.1, 0, -b); g.closePath(); g.fillStyle = '#17132c'; g.fill(); g.fillStyle = c + '3d'; g.fill(); g.stroke(); g.restore(); });
    g.beginPath(); g.arc(0, 0, .5, 0, TAU); g.fillStyle = '#221c40'; g.fill(); g.stroke(); g.beginPath(); for (let a = 0; a < 9; a += .15) { const q = .3 - a * .028; g.lineTo(.03 + q * Math.cos(a - 2.4), .02 + q * Math.sin(a - 2.4)); } g.strokeStyle = C.pink; g.stroke(); g.restore();
  }
  function render(w, h, d) {
    pic.width = Math.round(w * d); pic.height = Math.round(h * d); const g = pic.getContext('2d'), S = Math.min(w / 4.3, (h - 30) / 3.35), D = 7, ox = w / 2, oy = h - 12 - 1.5 * S;
    g.setTransform(d * S, 0, 0, d * S, d * ox, d * oy); ear(g, 1); ear(g, -1); g.setTransform(d, 0, 0, d, d * ox, d * oy);
    const k = turning ? turning.k : 0, e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, a = tilt + (turning?.tumble ? TAU * e : 0), at = turning ? spin + (turning.to - spin) * e : spin, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(yaw), sb = Math.sin(yaw), cs = Math.cos(at), ss = Math.sin(at);
    const rot = p => { const x = p[0] * cs - p[1] * ss, y = p[0] * ss + p[1] * cs, v = y * ca - p[2] * sa, z = y * sa + p[2] * ca; return [x * cb + z * sb, v, z * cb - x * sb]; }, flat = q => { const m = S * D / (D - q[2]); return [q[0] * m, -q[1] * m]; };
    const seen = []; for (const c of cells) { const q = rot(c.p), n = rot(c.n); if (-n[0] * q[0] - n[1] * q[1] + n[2] * (D - q[2]) > 0) seen.push([q, n, c]); } seen.sort((m, n) => m[0][2] - n[0][2]);
    const on = c => lit && c.eye, name = c => NOTES[(c.note + shift) % 12]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const [q, n, c] of seen) {
      const pts = c.hex.map(p => flat(rot(p))), m = flat(q), t = n[0] * .6 + n[1] * .7, s = Math.max(0, -.35 * n[0] + .55 * n[1] + .75 * n[2]) ** 14; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath();
      g.fillStyle = c.light ? `hsl(${mod(285 + 110 * t, 360)} 80% ${Math.min(98, 85 + 9 * n[2] + 12 * s)}%)` : `hsl(${mod(262 + 80 * t, 360)} 48% ${10 + 30 * s + 6 * (1 - n[2])}%)`; g.fill(); g.lineWidth = Math.max(.6, S * .007); g.strokeStyle = c.light ? '#b99ad6' : '#7d72ad'; g.stroke();
      let area = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach((p, i) => { const o = pts[(i + 1) % 6]; area += p[0] * o[1] - o[0] * p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      const f = Math.min((x1 - x0) * .52, (y1 - y0) * .52, Math.abs(area) / 2 / Math.hypot(x1 - x0, y1 - y0) * .8); if (f > 5) { g.font = `700 ${f}px "Inter Tight",system-ui,sans-serif`; g.fillStyle = c.light ? '#1c1730' : C.ink; g.fillText(name(c), ...m); }
    }
    for (const [q, n, c] of seen) if (c.eye && n[2] > .2) { const m = flat(q), o = on(c), r = S * (o ? .25 : .19); g.beginPath(); g.arc(...m, r, 0, TAU); g.fillStyle = o ? C.gold : c.light ? '#fff' : '#0c0a1b'; g.fill(); g.lineWidth = S * .024; g.strokeStyle = o ? '#fff' : C.pink; g.stroke(); g.font = `400 ${r * .85}px Michroma,system-ui,sans-serif`; g.fillStyle = o || c.light ? '#1c1730' : C.ink; g.fillText(name(c), m[0], m[1] + r * .06); }
  }
  let pw = 0, ph = 0; document.fonts?.ready.then(() => { dirty = true; });
  const st = scope('s', 'A ring covered in note names, half pearl and half dark like a yin-yang. Its two eyes are the two notes being played, always half an octave apart', (g, w, h) => { const d = Math.min(2, devicePixelRatio || 1); if (dirty || pw !== w || ph !== h) { render(w, h, d); pw = w; ph = h; dirty = false; } g.drawImage(pic, 0, 0, w, h); }, 460, 330);
  st.cv.style.cursor = 'grab';
  st.cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, tilt, yaw]; st.cv.setPointerCapture?.(e.pointerId); }); st.cv.addEventListener('pointermove', e => { if (!drag) return; yaw = Math.max(-1, Math.min(1, drag[3] + (e.clientX - drag[0]) / 180)); tilt = Math.max(-1.2, Math.min(1.2, drag[2] + (e.clientY - drag[1]) / 180)); dirty = true; });
  for (const k of ['pointerup', 'pointercancel']) st.cv.addEventListener(k, () => { drag = null; });

  /* the tones */
  function hush() { token++; lit = 0; dirty = true; for (const o of ringing) { try { o.stop(); } catch {} } ringing = []; if (state === 'playing') state = heard ? 'heard' : 'ready'; }
  function tone(note, curve, at) { const { ctx, out } = audio(), g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.11, at + .015); g.gain.setValueAtTime(.11, at + .48); g.gain.linearRampToValueAtTime(0, at + .5); g.connect(out); for (const [hz, a] of T.partials(note, curve)) { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = hz; v.gain.value = a; o.connect(v).connect(g); o.start(at); o.stop(at + .52); ringing.push(o); } }
  async function play() {
    hush(); const me = token, { start, curve } = run[votes.length], { ctx } = audio(); state = 'playing'; say.textContent = ''; show(); try { await ctx.resume(); } catch {} if (me !== token) return;
    const t = ctx.currentTime + .08; tone(start, curve, t); tone((start + 6) % 12, curve, t + .5);
    const then = (ms, f) => setTimeout(() => { if (me === token) { f(); dirty = true; } }, ms); then(80, () => { lit = 1; }); then(580, () => { lit = 2; }); then(1100, () => { lit = 0; ringing = []; heard = true; state = 'heard'; say.textContent = 'Did it go up or down?'; show(); });
  }

  /* voting: the note you hear as higher takes the top */
  const setPair = () => { if (votes.length < 12) shift = run[votes.length].start; dirty = true; };
  function vote(up) { if (state !== 'heard') return; const { start } = run[votes.length], hi = T.higher(start, up), lo = (hi + 6) % 12; votes.push(up ? 1 : 0); heard = false; state = 'voted'; turning = { k: still ? 1 : 0, to: up ? Math.PI : 0, tumble: true, len: 1.1 }; if (votes.length === 12) { view = 'mine'; which.set(0, true); } say.textContent = `You heard ${NOTES[hi]} above ${NOTES[lo]}, so ${NOTES[hi]} takes the top. Someone else can hear the reverse.`; show(); playB.focus({ preventScroll: true }); }
  function settle() { const { to, then } = turning; spin = to; turning = null; dirty = true; return then; }
  function next() { if (turning) settle(); if (votes.length === 12) { sc.node.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); found.focus({ preventScroll: true }); return; } if (state !== 'voted') { play(); return; } setPair(); state = 'laying'; say.textContent = ''; turning = { k: still ? 1 : 0, to: LEVEL, len: .45, then: play }; show(); }
  function undo() { if (!votes.length) return; if (turning) settle(); hush(); votes.pop(); heard = false; state = 'ready'; spin = LEVEL; setPair(); say.textContent = 'That vote is gone. Play the pair again.'; show(); if (undoB.disabled) playB.focus({ preventScroll: true }); }
  function again() { if (turning) settle(); hush(); run = T.newRun(); votes = []; heard = false; state = 'ready'; spin = LEVEL; setPair(); say.textContent = 'A fresh run in a new order.'; show(); st.node.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); playB.focus({ preventScroll: true }); }
  const playB = btn('Play the pair', next, 'go'), upB = btn('It went up', () => vote(true)), downB = btn('It went down', () => vote(false)), undoB = btn('Undo', undo), againB = btn('Run it again', again), say = el('p', { class: 'say', role: 'status' }, 'Two notes, half an octave apart. There’s no right answer, only yours.'), rt = reads([['a', 'Pairs heard'], ['b', 'Heard going up']]);

  /* the pitch circle, and everyone's */
  const sc = scope('m', 'Your pitch circle: which of the twelve notes you heard as the higher one', (g, w, h) => {
    if (view === 'all') { if (!all?.runs || votes.length < 12) { text(g, all ? 'Nobody has added a run yet.' : votes.length < 12 ? 'Opens after your twelfth pair' : 'Not loaded yet', w / 2, h / 2, { align: 'center' }); return; }
      const x0 = 86, x1 = w - 52, y0 = 74, rh = (h - y0 - 14) / 12, cut = Math.min(20, rh - 5); text(g, 'Went up', x0, 60, { c: C.cyan, bold: true }); text(g, 'Went down', x1, 60, { c: C.pink, align: 'right', bold: true });
      NOTES.forEach((n, s) => { const y = y0 + s * rh, up = all.up[s] / all.runs, m = x0 + (x1 - x0) * up; text(g, `${n} to ${NOTES[(s + 6) % 12]}`, 14, y + cut * .75, { c: C.ink }); g.fillStyle = C.cyan; g.fillRect(x0, y, Math.max(0, m - x0 - 1), cut); g.fillStyle = C.pink; g.fillRect(m + 1, y, Math.max(0, x1 - m - 1), cut); text(g, Math.round(up * 100) + '%', x1 + 8, y + cut * .75); const i = run.findIndex(t => t.start === s); if (i < votes.length) { g.beginPath(); g.arc(votes[i] ? x0 + 11 : x1 - 11, y + cut / 2, 5, 0, TAU); g.fillStyle = '#1c1730'; g.fill(); } }); return; }
    const r = T.circle(run, votes), q = Math.min(w, h - 20) / 2 - 34, cx = w / 2, cy = h / 2 + 8, at = (n, k) => [cx + k * Math.sin(TAU * n / 12), cy - k * Math.cos(TAU * n / 12)]; g.beginPath(); g.arc(cx, cy, q, 0, TAU); g.strokeStyle = C.grid; g.lineWidth = 2; g.stroke();
    if (r.clear) { line(g, [[cx, cy], at(r.peak, q * .55)], C.gold, 8); g.beginPath(); g.moveTo(...at(r.peak, q * .74)); g.lineTo(...at(r.peak - .45, q * .54)); g.lineTo(...at(r.peak + .45, q * .54)); g.fillStyle = C.gold; g.fill(); }
    NOTES.forEach((n, i) => { const [x, y] = at(i, q), v = r.share[i]; g.beginPath(); g.arc(x, y, 23, 0, TAU); g.fillStyle = v == null ? '#0c0a1b' : v === 1 ? '#fff' : v ? C.lilac : '#3b3560'; g.fill(); g.strokeStyle = v == null ? '#4a4275' : C.lilac; g.lineWidth = 1.5; g.stroke(); text(g, n, x, y + 5, { align: 'center', size: 15, bold: true, c: v >= .5 ? '#1c1730' : C.ink }); });
  }, 430, 390);
  const which = seg('Whose ears', [['Your circle', 'mine'], ['Everyone', 'all']], v => { view = v; trouble = ''; if (v === 'all' && !all && votes.length === 12) load(); show(); }), found = el('p', { class: 'say', role: 'status', tabindex: -1 }), more = el('p', {}), addB = btn('Add my run to the tally', () => load(true)), saveB = btn('Save this run', () => { const r = T.circle(run, votes); save('The tritone torus', 'measurement', { peak: num(+r.peak.toFixed(2), 'semitones above C', 'middle of the notes heard as higher'), pull: num(+r.size.toFixed(2), 'count', 'vector sum of 12 votes, 7.73 at most'), chance: num(+r.p.toFixed(3), 'ratio', 'share of all possible votes at least this tidy') }, { votes: run.map((t, i) => ({ ...t, up: !!votes[i] })) }); });
  const consent = el('p', { class: 'note' }, 'Adding your run sends twelve ups and downs. They join a running total, nothing about you is stored, and each browser counts once.');
  async function load(mine) {
    if (busy) return; busy = true; trouble = ''; show();
    try { const got = await call(mine ? 'tritone_add' : 'tritone_totals', mine ? { p_votes: T.pack(run, votes) } : {}, { signal: AbortSignal.timeout?.(9000) }); if (!got || !Array.isArray(got.up) || got.up.length !== 12) throw Error('empty'); all = { runs: +got.runs || 0, up: got.up.map(Number) }; if (mine && got.added) { try { localStorage.setItem(SENT, '1'); } catch {} } if (mine && !got.added) trouble = 'The tally is full for today. Try again tomorrow.'; if (mine) { view = 'all'; which.set(1, true); } }
    catch { trouble = LIVE ? 'The tally didn’t answer. Your own circle is still here.' : 'The shared tally only runs on the live site.'; }
    busy = false; show(); if (mine && addB.hidden) found.focus({ preventScroll: true });
  }
  function show() {
    const n = votes.length, done = n === 12, r = T.circle(run, votes); playB.textContent = done ? 'See your circle' : state === 'voted' ? 'Next pair' : heard ? 'Play it again' : 'Play the pair'; for (const b of [upB, downB]) b.disabled = state !== 'heard'; undoB.disabled = !n; rt.set({ a: `${n} of 12`, b: n ? `${votes.filter(Boolean).length} of ${n}` : '–' });
    addB.hidden = consent.hidden = !done || counted(); addB.disabled = busy; saveB.disabled = againB.hidden = !done;
    if (view === 'all' && !done) { found.textContent = 'Finish your twelve pairs first.'; more.textContent = 'Seeing how other people voted could sway you.'; }
    else if (view === 'all') { found.textContent = busy ? 'Asking the tally…' : trouble || (all ? `${all.runs} ${all.runs === 1 ? 'run' : 'runs'} so far.` : ''); more.textContent = all?.runs ? 'Each bar is one pair of notes. Where a bar splits near the middle, people hear those same two notes in opposite directions. Dark dots are your votes.' : 'Add your run and you can be one of the first.'; }
    else { found.textContent = !done ? n ? 'It fills in as you go.' : 'Your circle is empty until you vote.' : r.clear ? `Your circle peaks ${r.near}.` : 'No steady peak this time.'; more.textContent = !done ? 'White notes sounded higher to you, dark ones lower, and lilac went both ways.' : votes.every(v => v === votes[0]) ? `You heard every pair go ${votes[0] ? 'up' : 'down'}, so no note comes out higher than its opposite. ${trouble}` : (r.clear ? 'Notes on one side sound high to you and their opposites sound low. The arrow points to the middle of your high side. ' : 'Your high and low notes are scattered, which happens to plenty of people over one short run. ') + `Pressing at random would look this tidy in ${r.p < .01 ? 'fewer than 1' : 'about ' + Math.round(r.p * 100)} of 100 runs.${trouble ? ' ' + trouble : ''}`; }
    sc.cv.setAttribute('aria-label', view === 'all' ? all?.runs ? 'Everyone’s votes. ' + NOTES.map((x, s) => `${x} to ${NOTES[(s + 6) % 12]}: ${Math.round(all.up[s] / all.runs * 100)}% up`).join(', ') : 'Everyone’s votes, not loaded' : 'Your pitch circle. Heard as higher: ' + (NOTES.filter((_, i) => r.share[i] === 1).join(', ') || 'none yet'));
  }
  setPair(); show();
  return { node: [el('div', { class: 'rig' }, st.node, el('div', { class: 'side' }, el('div', { class: 'row' }, playB, undoB), el('div', { class: 'row' }, upB, downB), say, rt.node, el('p', { class: 'note' }, 'Drag the ring to tilt it. If you hear nothing, check that your phone isn’t on silent.'))),
    el('p', {}, 'Each note here is six pure tones stacked in octaves, so you can tell it’s a C but not which C. The two notes in a pair are six semitones apart, halfway round the circle of twelve. Up and down are the same distance, and your ear has to pick one.'),
    el('div', { class: 'rig' }, sc.node, el('div', { class: 'side' }, which.node, found, more, el('div', { class: 'row' }, addB, saveB, againB), consent)),
    el('p', {}, 'The ring isn’t only decoration. Each step around it is one semitone, so the cell straight across is always the tritone, and the two eyes are always true opposites. Leonhard Euler drew notes as a net in 1739. His joined fifths and thirds, and ours joins semitones, fifths and tritones.'),
    ...truth('Which notes sound high to you was set by the speech you grew up hearing.', 'Your own lean is measured here, over one short run. Bruno Repp tested the link to the speaking voice in 1994 and doubted it: how the tones were built changed the answers a lot. Deutsch replied that his groups and voice measurements weren’t comparable with hers. We play two builds of each note to even that out.', '同樣兩個音，有人聽到往上，有人聽到往下，沒有標準答案。這裡會畫出你自己的音高圓環。黛安娜・多伊奇認為這和從小聽到的語言有關，也有研究者對此存疑。', 'Diana Deutsch'),
    el('p', { class: 'note' }, 'Papers: ', el('a', { href: 'https://deutsch.ucsd.edu/psychology/pages.php?i=206' }, 'Deutsch 1986, with her own account'), ', ', el('a', { href: 'https://static1.squarespace.com/static/61509123dbba3159acb3709f/t/615093380580ec0880020ca3/1380900196823/Repp1994re-DeutschTritoneDubious.pdf' }, 'Repp 1994'), ' and ', el('a', { href: 'https://static1.squarespace.com/static/61509123dbba3159acb3709f/t/615093380580ec0880020ca4/1380900274467/Deutsch1994ReplyToReppTritoneParadox.pdf' }, 'Deutsch’s reply'), '.')],
    scopes: [st, sc], leave() { if (turning) settle(); hush(); if (state === 'laying') state = 'ready'; show(); }, step(dt) { if (!turning) return; turning.k = Math.min(1, turning.k + dt / turning.len); dirty = true; if (turning.k >= 1) settle()?.(); },
    state: () => ({ n: votes.length, state, turning: !!turning, top: spin === LEVEL ? 'level' : NOTES[(shift + (spin ? 6 : 0)) % 12], start: votes.length < 12 ? run[votes.length].start : null, circle: T.circle(run, votes), all, view }) };
}
