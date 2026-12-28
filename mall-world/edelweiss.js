// The Council Room: screens, hands, sound and drawing. Rules: edelweiss-game.js. The plates use the site's own Cymatic Field
// formulas (works/cymatic-field/patterns.js), so nothing here copies anyone's paintings. All wording is [ph] for Astra.
import * as G from './edelweiss-game.js?v=2';
import { mountViewing } from './edelweiss-view.js?v=3';
import * as GARDEN from './garden-table.js?v=1';
import { height } from '../works/cymatic-field/patterns.js?v=1';
const kid = document.documentElement.hasAttribute('data-garden') ? GARDEN : null, STORE = kid?.store;   // garden-table.html: same room, plainer words, its own save
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches, TAU = Math.PI * 2;
const GENTLE = kid ? kid.GENTLE : 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ROMAN = ['I', 'II', 'III'];
const HUE = { lilac: '#c9a3ff', mint: '#8affd6', amber: '#ffc56b' }, RGB = { lilac: [201, 163, 255], mint: [138, 255, 214], amber: [255, 197, 107] };
let st = G.load(STORE), mode = 'title', held = false, spd = 0, dir = [0, 0], last = null, cool = 0, flash = null, t0 = performance.now(), clock = 0, upAt = -1;

/* sound ------------------------------------------------------------------- */
let ac = null, out = null, scratch = null;
const wake = () => { if (st.mute) return; if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination); } ac.resume?.(); };
const tone = (hz, { v = .06, d = .3, at = 0, type = 'sine', to } = {}) => { if (!ac || st.mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(hz, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .01); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + .05); };
const buzz = ms => navigator.vibrate?.(ms);
const play = {
  cross: () => tone(2200, { v: .012, d: .025, type: 'square' }),
  letter: () => { tone(659, { v: .07, d: .9 }); tone(988, { v: .04, d: 1.1, at: .02 }); buzz(12); },
  push: () => { tone(110, { v: .14, d: .3, to: 48 }); buzz([20, 30, 20]); },
  word: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * .12, d: 1, v: .05 })),
  blot: () => { tone(80, { v: .12, d: .35, to: 40, type: 'triangle' }); buzz(25); },
  plate: () => [392, 587, 784, 1175, 1568].forEach((f, i) => tone(f, { at: i * .09, d: 1.6, v: .045 })),
};
function scratchOn(on) { // a soft pen-on-paper hiss while the pen moves
  if (!ac || st.mute) on = false;
  if (on && !scratch) { const n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = .8; g.gain.value = 0; g.gain.linearRampToValueAtTime(.025, ac.currentTime + .15); s.connect(f).connect(g).connect(out); s.start(); scratch = { s, g }; }
  if (!on && scratch) { const { s, g } = scratch; g.gain.cancelScheduledValues(ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + .12); s.stop(ac.currentTime + .15); scratch = null; }
}

/* words ------------------------------------------------------------------- */
const put = (n, t) => { if (n.textContent !== t) n.textContent = t; };
function say(t, z, c = '') { put($('say'), kid ? kid.line(t) : t); put($('zh'), z); if ($('say').className !== c) $('say').className = c; }
const shout = (t, z, c = '', s = 1.8) => flash = { t, z, c, until: s };
function banner(t) { const b = $('banner'); b.innerHTML = ''; const s = document.createElement('span'); s.textContent = t; b.append(s); }
function words() {
  if (flash) return say(flash.t, flash.z, flash.c);
  if (st.stage === 'board') {
    if (!held) return st.got ? say('Rest your hand again. It isn’t finished.', '再把手放上去。還沒拼完。') : say('Hold the button to rest your hand on the trolley. Don’t push it.', '按住按鈕，把手放在小車上。不要推。');
    return st.dwell > 0 ? say('It’s stopping…', '它停下來了……') : say('Keep still. Let it roll.', '別動，讓它自己滾。');
  }
  if (st.stage === 'draw') return held ? say('Let it draw. Don’t guide it.', '讓它畫。不要帶它。') : say('Now the notebook. Hold, and let the pen move.', '現在是筆記本。按住，讓筆自己動。');
}
function hud() {
  const t = G.sitting(st), w = $('word'), spelled = G.spelled(st);
  if (w.dataset.k !== t.word + st.got + st.stage) { w.dataset.k = t.word + st.got + st.stage; w.innerHTML = [...t.word].map((c, i) => `<span class="${i === st.got && st.stage === 'board' ? 'next' : ''}">${st.stage === 'draw' || i < spelled.length ? c : ''}</span>`).join(''); }
  const p = st.stage === 'board' ? (st.got + st.dwell / G.DWELL) / t.word.length : st.ink;
  $('hand').style.setProperty('--p', (p * 100).toFixed(1)); $('hand').classList.toggle('on', held);
  put($('handT'), st.stage === 'draw' ? (held ? 'The pen is moving…' : 'Hold the pen. Keep still.') : (held ? 'Holding… keep still' : 'Hold here. Keep still.'));
  put($('goalT'), kid && !st.done ? kid.goal(st.sit + 1, st.stage === 'board') : st.done ? 'The notebook is full' : `Sitting ${ROMAN[st.sit]} of III · ${st.stage === 'board' ? 'the rail' : 'the notebook'}`);
  [...$('dots').children].forEach((d, i) => { d.classList.toggle('on', i < st.pages.length); d.style.setProperty('--c', HUE[G.SITTINGS[i].hue]); });
  $('dots').setAttribute('aria-label', `${st.pages.length} of 3 ${kid ? 'rounds' : 'sittings'} done`);
  const lv = $('level'), n = Math.min(spd * GENTLE / G.PUSH, 1.5); lv.classList.toggle('bad', spd * GENTLE > G.PUSH); lv.style.setProperty('--x', (dir[0] * n * 22).toFixed(1) + 'px'); lv.style.setProperty('--y', (dir[1] * n * 22).toFixed(1) + 'px');
}

/* hands ------------------------------------------------------------------- */
function grab(e) { if (mode !== 'play' || st.done) return; wake(); held = true; last = e ? [e.clientX, e.clientY, e.timeStamp] : null; spd = 0; try { e?.target.setPointerCapture?.(e.pointerId); } catch { /* fine */ } }
function lift() { held = false; last = null; scratchOn(false); }
function moved(e) {   // every raw move counts, even when the browser merges several into one event on a slow frame
  if (!held || !last) return; const list = e.getCoalescedEvents?.() ?? []; let path = 0, dx = 0, dy = 0;
  for (const m of list.length ? list : [e]) { const ax = m.clientX - last[0], ay = m.clientY - last[1]; path += Math.hypot(ax, ay); dx += ax; dy += ay; last = [m.clientX, m.clientY, last[2]]; }
  const dt = clamp(e.timeStamp - last[2], 8, 150), d = Math.hypot(dx, dy); /* a hand that jumped between two slow frames still counts */ spd = spd * .65 + path / dt * 1000 * .35; if (d > .5) dir = [dx / d, dy / d]; last = [e.clientX, e.clientY, e.timeStamp]; }
for (const el of [$('hand'), $('stage')]) { el.addEventListener('pointerdown', e => { e.preventDefault(); grab(e); }); el.addEventListener('pointermove', moved); el.addEventListener('pointerup', lift); el.addEventListener('pointercancel', lift); el.addEventListener('lostpointercapture', lift); }
$('hand').addEventListener('click', e => e.preventDefault());
addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'Enter') && mode === 'play' && document.activeElement === $('hand')) { e.preventDefault(); if (!e.repeat) grab(null); } if (e.code === 'Escape') toggleMenu(mode !== 'menu'); });
addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') lift(); });
addEventListener('blur', lift);

/* the room ---------------------------------------------------------------- */
const cv = $('stage'), cx2 = cv.getContext('2d'); let W = 0, H = 0, R = null;
function size() { const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx2.setTransform(dpr, 0, 0, dpr, 0, 0); layout(); }
function layout() {
  const sheet0 = [...document.querySelectorAll('.sheet')].find(s => !s.hidden); view?.fit(sheet0 ? Math.min(sheet0.offsetHeight, H * .55) : 0);
  const sheet = [...document.querySelectorAll('.sheet')].find(s => !s.hidden), low = H - (sheet ? Math.min(sheet.offsetHeight, H * .55) : 0) + 10, top = 64 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0);
  const free = Math.max(160, low - top), rx = Math.min(W * .62, free * .95, 560), cy = top + free * .56;
  R = { cx: W / 2, cy, rx, ry: rx * .55, rt: rx * .62, top, free };
}
addEventListener('resize', size);
const plates = {};   // one picture per sitting, drawn once
function plate(i, S = 128) {
  const key = i + ':' + S; if (plates[key]) return plates[key]; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), t = G.SITTINGS[i], [r, gg, b] = RGB[t.hue];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S * 2 - 1, Y = y / S * 2 - 1, d = Math.hypot(X, Y), k = (y * S + x) * 4; if (d > .98) continue; const u = height('chladni', X, Y, t.mode, 0), line = clamp(1 - Math.abs(u) / .2, 0, 1), fill = u > 0 ? .55 : .08, edge = clamp((.98 - d) * 30, 0, 1);
    im.data[k] = r * (1 - line) + 255 * line; im.data[k + 1] = gg * (1 - line) + 140 * line; im.data[k + 2] = b * (1 - line) + 220 * line; im.data[k + 3] = 255 * Math.max(fill, line) * edge; }
  g.putImageData(im, 0, 0); return plates[key] = c;
}
function arch(ctx, x, y, w, h, hue, a) {   // one tall rounded arch with a curl on top, iridescent glass
  const gr = ctx.createLinearGradient(x - w / 2, y - h, x + w / 2, y); gr.addColorStop(0, `hsla(${hue},95%,72%,${.42 * a})`); gr.addColorStop(.5, `hsla(${hue + 70},95%,70%,${.22 * a})`); gr.addColorStop(1, `hsla(${hue + 140},95%,68%,${.36 * a})`);
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h + w / 2); ctx.arc(x, y - h + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${.55 * a})`; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - h - w * .14, Math.max(2, w * .1), 0, TAU); ctx.fillStyle = `hsla(${hue + 200},95%,78%,${.75 * a})`; ctx.fill();
}
function letterXY(f) { const i = clamp(f, 0, G.LETTERS.length - 1), a = (120 + i * 300 / (G.LETTERS.length - 1)) * Math.PI / 180, rr = R.rt * .84; return [R.cx + Math.cos(a) * rr, R.cy + Math.sin(a) * rr * .55, a]; }
const ink = document.createElement('canvas'); let inkAt = -1, inkSit = -1;
function penAt(sit, u) {   // the pen's path: a hypotrochoid that settles as the drawing finishes
  const [A, B, D] = [[5, 3, 4], [7, 4, 5], [8, 3, 6]][sit], per = TAU * B, th = u * per, k = A - B, wob = .07 * (1 - u) * Math.sin(th * 7.3);
  return [((k * Math.cos(th) + D * Math.cos(k / B * th)) / (k + D)) * (1 + wob), ((k * Math.sin(th) - D * Math.sin(k / B * th)) / (k + D)) * (1 - wob)];
}
function room(t) {
  const c = cx2, { cx, cy, rx, ry } = R; c.clearRect(0, 0, W, H);
  const bg = c.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * .8); bg.addColorStop(0, '#2a1838'); bg.addColorStop(1, '#0d0812'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  const N = 18, sway = still ? 0 : t * 12, AR = i => i / N * TAU + .02;
  const drawArches = front => { for (let i = 0; i < N; i++) { const a = AR(i), s = Math.sin(a); if ((s > .05) !== front) continue; const x = cx + Math.cos(a) * rx, y = cy + s * ry, depth = (s + 1) / 2, w = (TAU * rx / N) * (.22 + .7 * Math.abs(s)) * (.7 + .3 * depth), h = rx * (.5 + .22 * depth); arch(c, x, y, w, h, (i * 20 + sway) % 360, front ? .55 : .9); } };
  // floor: pale glass with spilled colour
  c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.clip(); const fl = c.createRadialGradient(cx, cy - ry * .2, 4, cx, cy, rx); fl.addColorStop(0, '#f3e6ff'); fl.addColorStop(.6, '#cdb6e6'); fl.addColorStop(1, '#6f5a8c'); c.fillStyle = fl; c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + (still ? 0 : t * .05); c.fillStyle = `hsla(${i * 60 + sway},90%,70%,.18)`; c.beginPath(); c.ellipse(cx + Math.cos(a) * rx * .55, cy + Math.sin(a) * ry * .55, rx * .32, ry * .18, a, 0, TAU); c.fill(); } c.restore();
  drawArches(false);
  // the table and its rail
  const rt = R.rt; c.fillStyle = '#00000040'; c.beginPath(); c.ellipse(cx, cy + rt * .1, rt * 1.02, rt * .58, 0, 0, TAU); c.fill();
  c.fillStyle = '#3a2350'; c.beginPath(); c.ellipse(cx, cy, rt, rt * .55, 0, 0, TAU); c.fill(); c.strokeStyle = '#d6a65a'; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.ellipse(cx, cy, rt * .84, rt * .84 * .55, 0, 120 * Math.PI / 180, 420 * Math.PI / 180); c.strokeStyle = '#d6a65a99'; c.lineWidth = 3; c.stroke();
  const fs = clamp(rt * .1, 12, 20), tg = G.target(st); c.font = `600 ${fs}px "Inter Tight",system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  G.LETTERS.forEach((L, i) => { const [x, y] = letterXY(i), on = held && st.stage === 'board' && Math.abs(st.pos - i) < .5; c.fillStyle = on ? '#fff' : '#f1dcae'; c.globalAlpha = on ? 1 : .82; c.fillText(L, x, y); c.globalAlpha = 1; });
  // the plates already written hang over the table
  st.pages.forEach((p, i) => { const a = (-90 + (i - 1) * 34) * Math.PI / 180, x = cx + Math.cos(a) * rt * .38, y = cy + Math.sin(a) * rt * .2 - rt * .1, s = rt * .3; c.globalAlpha = .9; c.drawImage(plate(i), x - s / 2, y - s / 2, s, s); c.globalAlpha = 1; });
  if (st.stage === 'board') {   // the Psychorette: a brass trolley with a hand rest, and its pointer
    let [x, y] = letterXY(st.pos); const [tx, ty] = letterXY(Math.round(st.pos)), j = held && !still ? 1.4 : 0; x += Math.sin(t * 41) * j; y += Math.cos(t * 37) * j;
    const ix = x + (cx - x) * .22, iy = y + (cy - y) * .22, sz = clamp(rt * .13, 14, 26);
    c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ix, iy); c.lineTo(tx, ty); c.stroke();
    if (held) { c.fillStyle = spd > G.PUSH ? '#ff8cc655' : '#8affd640'; c.beginPath(); c.arc(ix, iy, sz * 1.3, 0, TAU); c.fill(); }
    c.fillStyle = '#d6a65a'; c.beginPath(); c.roundRect(ix - sz, iy - sz * .55, sz * 2, sz * 1.1, sz * .35); c.fill(); c.fillStyle = '#f6e7c4'; c.beginPath(); c.ellipse(ix, iy - sz * .1, sz * .62, sz * .34, 0, 0, TAU); c.fill();
    c.fillStyle = '#2a1838'; for (const dx of [-.7, .7]) { c.beginPath(); c.arc(ix + dx * sz, iy + sz * .55, sz * .22, 0, TAU); c.fill(); }
  }
  if (st.stage === 'draw') page(t);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.ellipse(cx, cy, rt * 1.06, rt * .6, 0, 0, TAU); c.clip('evenodd'); drawArches(true); c.restore();   // the near arches never cover the table
}
function page(t) {   // the circle's notebook lies open on the table; the pen draws on its own while you hold still
  const c = cx2, s = Math.min(R.rt * 1.35, R.free * .78), x = R.cx - s / 2, y = R.cy - s / 2 - R.rt * .06;
  if (inkSit !== st.sit || ink.width !== Math.round(s * 2)) { ink.width = ink.height = Math.round(s * 2); inkAt = 0; inkSit = st.sit; }
  const g = ink.getContext('2d'), sc = ink.width * .36, mid = ink.width / 2, to = st.ink;
  if (to < inkAt - .001) { g.fillStyle = '#3a1e3e'; const [bx, by] = penAt(st.sit, inkAt); g.beginPath(); g.arc(mid + bx * sc, mid + by * sc, ink.width * .03, 0, TAU); g.fill(); inkAt = to; }
  if (to > inkAt) { g.strokeStyle = '#3a1e3ecc'; g.lineWidth = ink.width * .006; g.lineCap = 'round'; g.beginPath(); for (let u = inkAt; u <= to; u += .0015) { const [px, py] = penAt(st.sit, u); u === inkAt ? g.moveTo(mid + px * sc, mid + py * sc) : g.lineTo(mid + px * sc, mid + py * sc); } g.stroke(); inkAt = to; }
  c.save(); c.shadowColor = '#0008'; c.shadowBlur = 24; c.fillStyle = '#f4ead8'; c.beginPath(); c.roundRect(x, y, s, s, [4, 14, 14, 4]); c.fill(); c.restore();
  c.fillStyle = '#7d5a92'; c.fillRect(x - 5, y, 5, s);
  if (to > .55) { c.globalAlpha = clamp((to - .55) / .45, 0, 1) * .75; const ps = s * .8; c.drawImage(plate(st.sit), R.cx - ps / 2, y + s / 2 - ps / 2, ps, ps); c.globalAlpha = 1; }
  c.drawImage(ink, x, y, s, s);
  const [px, py] = penAt(st.sit, to); c.fillStyle = held ? '#c9a3ff' : '#7d5a92'; c.beginPath(); c.arc(x + s / 2 + px * s * .36, y + s / 2 + py * s * .36, held && !still ? 5 + Math.sin(t * 30) : 5, 0, TAU); c.fill();
  c.fillStyle = '#6b5a70'; c.font = `600 13px "Inter Tight",system-ui,sans-serif`; c.textAlign = 'left'; c.fillText(`${kid ? `Round ${st.sit + 1}` : `Sitting ${ROMAN[st.sit]}`} · ${G.sitting(st).word}`, x + 12, y + 18);
}
function canopy(t) {   // "Look up": the arches seen from the floor, the three plates in the opening
  const c = cx2, cx = W / 2, cy = R.top + R.free * .5, big = Math.hypot(W, H) * .6, spin = still ? 0 : t * .04, fade = clamp((clock - upAt) / 1.5, 0, 1);
  c.fillStyle = '#0d0812'; c.fillRect(0, 0, W, H); c.globalAlpha = fade;
  for (let ring = 5; ring >= 1; ring--) { const n = 24, r = big * ring / 5; for (let i = 0; i < n; i++) { const a = i / n * TAU + spin * (ring % 2 ? 1 : -1), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, w = TAU * r / n * .7; c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2); arch(c, 0, w * .9, w, w * 1.4, (i * 15 + ring * 40 + t * 10) % 360, .8); c.restore(); } }
  const s = Math.min(W, R.free) * .55; c.globalCompositeOperation = 'screen'; for (let i = 0; i < 3; i++) { c.save(); c.translate(cx, cy); c.rotate(spin * (i + 1) * .7 + i); c.globalAlpha = fade * .85; c.drawImage(plate(i), -s / 2, -s / 2, s, s); c.restore(); }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

/* the loop ---------------------------------------------------------------- */
function heard(ev) {
  for (const e of ev) {
    if (e.e === 'cross') play.cross();
    if (e.e === 'push') { play.push(); cool = .7; shout('Your hand pushed it. Hold still and it comes back.', '你的手推動了它。別動，它會回來。', 'bad'); }
    if (e.e === 'letter') { play.letter(); shout(`“${e.ch}”`, '', 'good', 1.1); G.save(st, STORE); }
    if (e.e === 'word') { play.word(); lift(); banner(e.word); shout(`It spelled ${e.word}. Now the notebook.`, `它拼出了「${G.sitting(st).zh}」。現在是筆記本。`, 'good', 2.6); G.save(st, STORE); layout(); }
    if (e.e === 'blot') { play.blot(); cool = .7; shout('A blot. You steered it. Still hands.', '墨點。你帶了它。手別動。', 'bad'); }
    if (e.e === 'plate') { play.plate(); lift(); G.save(st, STORE); banner(kid ? 'Beautiful!' : `Plate ${ROMAN[e.sit]}`); if (e.done) { upAt = clock; setTimeout(() => show('end'), 1400); } else shout(`The page is written. Sitting ${ROMAN[st.sit]}.`, `這頁寫好了。第${['一', '二', '三'][st.sit]}次。`, 'good', 2.4); }
  }
}
function frame(now) {
  const dt = Math.min(.05, (now - t0) / 1000); t0 = now; clock += dt;
  if (!document.hidden && R) {
    if (mode === 'play' && !st.done) { if (!held) spd = 0; spd *= Math.exp(-dt * 5); cool = Math.max(0, cool - dt); const [n, ev] = G.step(st, dt, { held, push: cool > 0 ? 0 : spd * GENTLE }); st = n; heard(ev); scratchOn(held && st.stage === 'draw' && spd * GENTLE <= G.PUSH); }
    if (flash && (flash.until -= dt) <= 0) flash = null;
    if (mode === 'play' || mode === 'menu') { words(); hud(); }
    if (view) { view.frame(dt, { st, held, push: spd * GENTLE > G.PUSH, mode, up: st.done && upAt >= 0 }); cx2.clearRect(0, 0, W, H); if (st.stage === 'draw' && mode === 'play') page(clock); }
    else st.done && upAt >= 0 ? canopy(clock) : room(clock);
  }
  requestAnimationFrame(frame);
}

/* screens ----------------------------------------------------------------- */
const CARDS = ['book', 'real', 'menu', 'view'];
const viewing = mountViewing($('viewBody'), { kid, store: STORE, onClose: () => card('view', false), sound: k => { wake(); play[k]?.(); } });
function show(m) { mode = m; $('title').hidden = m !== 'title'; $('hud').hidden = m !== 'play'; $('end').hidden = m !== 'end'; $('goal').hidden = m === 'title'; lift(); layout(); if (m === 'play') $('hand').focus({ preventScroll: true }); }
function card(id, on) { $(id).hidden = !on; if (on) { lift(); if (id === 'book') pages(); if (id === 'view') viewing.open(); $(id).querySelector('button.go')?.focus(); } }
function toggleMenu(on) { if (on) { card('menu', true); $('menuView').hidden = !st.done; put($('mute'), st.mute ? 'Sound: off' : 'Sound: on'); } else { CARDS.forEach(c => card(c, false)); } }
function pages() {
  const box = $('pages'); box.innerHTML = '';
  G.SITTINGS.forEach((t, i) => { const p = document.createElement('div'), done = i < st.pages.length; p.className = 'page' + (done ? '' : ' blank');
    if (done) { const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(plate(i), 0, 0); p.append(c); } else p.append(document.createElement('canvas'));
    const d = document.createElement('div'); d.innerHTML = kid ? `<b>${done ? t.word : `Word ${i + 1}`}</b><p>${done ? kid.PAGES[i] : 'Not yet!'}</p>` : done ? `<b>${ROMAN[i]} · ${t.word}</b> <span class="zh" lang="zh-Hant">${t.zh}</span><p>${t.page}</p><p class="zh" lang="zh-Hant">${t.pageZh}</p>` : `<b>${ROMAN[i]}</b><p>Not written yet.</p><p class="zh" lang="zh-Hant">還沒寫。</p>`; p.append(d); box.append(p); });
}
$('sit').onclick = () => { wake(); if (st.done) { upAt = clock - 2; show('end'); } else show('play'); };
$('realBtn').onclick = () => card('real', true); $('endReal').onclick = () => card('real', true); $('menuReal').onclick = () => { card('menu', false); card('real', true); };
$('realClose').onclick = () => card('real', false); $('bookBtn').onclick = () => card('book', true); $('endBook').onclick = () => card('book', true); $('bookClose').onclick = () => card('book', false);
$('menuBtn').onclick = () => toggleMenu(true); $('endView').onclick = () => card('view', true); $('menuView').onclick = () => { card('menu', false); card('view', true); }; $('resume').onclick = () => toggleMenu(false);
$('mute').onclick = () => { st = { ...st, mute: !st.mute }; G.save(st, STORE); if (st.mute) scratchOn(false); else wake(); put($('mute'), st.mute ? 'Sound: off' : 'Sound: on'); };
$('restart').onclick = () => { st = { ...G.start(), mute: st.mute }; G.save(st, STORE); inkSit = -1; upAt = -1; toggleMenu(false); show('play'); };
addEventListener('pagehide', () => G.save(st, STORE));
if (st.done) put($('sit'), 'Look up again');
let view = null;   // the 3D room; until it loads, or where WebGL can't run, the flat drawing stands in
size(); show('title'); requestAnimationFrame(frame);
(async () => { try { const T = await import('three'); view = await (await import('./edelweiss-scene.js?v=look10')).buildScene(T, $('room3d'), { still, dusk: !!kid, letters: G.LETTERS, plate, words: G.SITTINGS.map(s => s.word.length) }); layout(); } catch (e) { console.warn('3D unavailable, drawing the room flat', e); view = null; } })();

// ?debug lets the headless tests play by the clock instead of by hand.
if (new URLSearchParams(location.search).has('debug')) window.__ew = { state: () => st, mode: () => mode, three: () => !!view, hand: () => ({ held, spd: Math.round(spd), cool }), sit: () => $('sit').click(),
  run(sec, { push = 0, hold = true } = {}) { const evs = []; for (let i = 0; i < sec * 30; i++) { const [n, ev] = G.step(st, 1 / 30, { held: hold, push }); st = n; heard(ev); evs.push(...ev.map(e => e.e)); } return evs; } };
