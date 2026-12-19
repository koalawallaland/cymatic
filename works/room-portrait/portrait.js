// Room Portrait: the drawing, the sound and the hands. The sums are in room.js.
// Inspired by Filip Borelli's Unity Point, where low sound shakes threads and a laser draws the room. This drawing is its own thing.
import { FT, ROOMS, clamp, fromHash, loud, note, raise, ratio, reach, swing, toHash, tones, walls } from './room.js?v=1';
import { download, look, paper, picker, ready, trace } from '../../kwl-assets/print-looks.js?v=1';
const $ = k => document.querySelector(`[data-el="${k}"]`), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, TAU = Math.PI * 2, SIDES = ['Length', 'Width', 'Height'];
const VIEWS = { top: [0, 1], side: [0, 2], end: [1, 2] }, cv = $('canvas'), g = cv.getContext('2d');
const first = fromHash(location.hash) ?? { size: ROOMS[0][1].map(v => v * FT), unit: 'ft' };
let { size, unit } = first, at = [.5, .5, .5], view = 'top', long = false, on = new Set(), list = [], live = [], pull = [], scale = 1, t = 0, rate = 1, film = null, W = 0, H = 0, D = 1, box = [0, 0, 1, 1], flat = [false, false], dragging = false, pop = 0, paperId = 'night', proofT = 0;

/* the room -------------------------------------------------------------- */
const show = v => +(unit === 'ft' ? v / FT : v).toFixed(unit === 'ft' ? 1 : 2), long2 = v => `${show(v)} ${unit}`;
function rebuild(keep) { const had = keep && list.length ? [...on] : null; list = tones(size); on = new Set(had ?? list.map((_, i) => i)); chips(); retune(); if (location.hash !== toHash(size, unit)) history.replaceState(null, '', toHash(size, unit)); }
function retune() {
  live = list.filter((_, i) => on.has(i)); pull = live.map(m => reach(m, size, at)); const low = live[0]?.hz ?? list[0].hz; rate = .85 / low; frame(); film = null; facts(); tune(); reproof();
  for (const b of $('tones').children) b.setAttribute('aria-pressed', on.has(+b.dataset.i));
}
// The scale is set by the pearl in the middle, so near a wall you can see it lose its swing. It never draws past a wall.
function frame() {
  const [a, b] = VIEWS[view], pad = Math.min(W, H) * .045, k = Math.min((W - pad * 2) / size[a], (H - pad * 2) / size[b]), w = size[a] * k, h = size[b] * k; box = [(W - w) / 2, (H - h) / 2, w, h];
  const most = q => { let x = 1e-15, y = 1e-15; for (let i = 0; i < 700; i++) { const v = swing(live, q, i * .031 / (live[0]?.hz ?? 1)); x = Math.max(x, Math.abs(v[a])); y = Math.max(y, Math.abs(v[b])); } return [x, y]; }, gap = k => Math.min(at[k], 1 - at[k]) * .9;
  const [mx, my] = most(live.map(m => reach(m, size, [.5, .5, .5]))), [x, y] = most(pull); scale = Math.min(w * .42 / mx, h * .42 / my, w * gap(a) / x, h * gap(b) / y); if (!(scale < 1e13)) scale = 0; flat = live.length ? [x * scale < 1.5, y * scale < 1.5] : [true, true];
}
const spot = p => { const [a, b] = VIEWS[view]; return [box[0] + box[2] * at[a] + p[a] * scale, box[1] + box[3] * (view === 'top' ? at[b] : 1 - at[b]) + p[b] * scale]; };

/* drawing --------------------------------------------------------------- */
const round = (c, [x, y, w, h], r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 3, h / 3)); };
function room(c, b, u) { // the walls, and the loud and quiet places when one tone plays alone
  const [x, y, w, h] = b; c.save(); round(c, b, 14 * u); const f = c.createLinearGradient(x, y, x + w, y + h); f.addColorStop(0, '#0d1a1c'); f.addColorStop(1, '#120d22'); c.fillStyle = f; c.fill(); c.clip();
  if (live.length === 1) { const [a, d] = VIEWS[view], m = live[0], N = 64, o = Object.assign(document.createElement('canvas'), { width: N, height: N }), q = o.getContext('2d'), im = q.createImageData(N, N); for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k += 4) { const v = Math.cos(m.n[a] * Math.PI * (i + .5) / N) * Math.cos(m.n[d] * Math.PI * (j + .5) / N); im.data.set([255, 122, 200, v * v * 105], k); } q.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(o, x, y, w, h); }
  c.restore(); round(c, b, 14 * u); c.strokeStyle = '#cfeee6aa'; c.lineWidth = 1.6 * u; c.stroke();
}
const path = (c, t0, t1, n, put) => { c.beginPath(); for (let i = 0; i <= n; i++) { const p = put(swing(live, pull, t0 + (t1 - t0) * i / n)); i ? c.lineTo(...p) : c.moveTo(...p); } };
function glow(c, w, s, a) { c.globalAlpha = a * .16; c.lineWidth = w * 7; c.strokeStyle = s; c.stroke(); c.globalAlpha = a; c.lineWidth = w; c.stroke(); }
// Everything the pearl would draw in about ninety swings, laid down at once.
function expose(c, put, u) { if (!live.length) return; const T = 90 / live[0].hz, parts = 60, n = Math.ceil(26 * Math.min(6, live.at(-1).hz / live[0].hz)); c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'butt'; for (let i = 0; i < parts; i++) { path(c, T * i / parts, T * (i + 1) / parts, Math.ceil(n * (u > 1 ? 7 : 2)), put); const k = i / parts, hue = `hsl(${152 + 70 * k} 85% ${60 + 8 * k}%)`; if (u > 1) { c.strokeStyle = hue; for (const [w, a] of [[13, .008], [9, .011], [6, .016], [3.6, .022], [2, .04], [.9, .2]]) { c.globalAlpha = a; c.lineWidth = w * u; c.stroke(); } } else glow(c, 1.15 * u, hue, .34); } c.restore(); }
function paint() {
  g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); room(g, box, 1); g.save(); round(g, box, 14); g.clip();
  if (long) { if (!film) { film = Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }); const c = film.getContext('2d'); c.setTransform(D, 0, 0, D, 0, 0); expose(c, spot, 1); } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(film, 0, 0); g.restore(); }
  else if (live.length) { g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.lineCap = 'butt'; const span = 7.5 * rate, bands = 34, n = Math.ceil(7.5 * .85 * 30 * Math.min(6, live.at(-1).hz / live[0].hz) / bands); for (let i = 0; i < bands; i++) { const k = (i + 1) / bands; path(g, t - span * (1 - i / bands), t - span * (1 - k), n, spot); glow(g, 1 + 1.5 * k, k > .93 ? '#e6dcff' : `hsl(${158 + 12 * k} ${70 + 20 * k}% ${38 + 30 * k}%)`, k ** 1.6); } g.globalCompositeOperation = 'source-over'; }
  const [hx, hy] = spot([0, 0, 0]), [x, y] = spot(live.length ? swing(live, pull, t) : [0, 0, 0]); g.globalAlpha = .5; g.strokeStyle = '#fff'; g.lineWidth = 1; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx - 6, hy); g.lineTo(hx + 6, hy); g.moveTo(hx, hy - 6); g.lineTo(hx, hy + 6); g.stroke(); g.globalAlpha = 1;
  const r = dragging ? 13 : 9 + pop * 5, p = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); p.addColorStop(0, '#fff'); p.addColorStop(.5, '#e9dcff'); p.addColorStop(.8, '#b7f3dd'); p.addColorStop(1, '#8f7bd0'); g.shadowColor = '#b9ffe4'; g.shadowBlur = 18; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = p; g.fill(); g.shadowBlur = 0; g.restore();
}
function fit() { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h || (w === W && h === H && d === D)) return; W = w; H = h; D = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); frame(); film = null; }

/* words ----------------------------------------------------------------- */
const put = (k, s) => { const e = $(k); if (e.textContent !== s) e.textContent = s; };
function facts() {
  const [a, b] = VIEWS[view], r = ratio(size[a], size[b]), low = live[0] ?? list[0], simple = live.length && live.every(m => m.n.filter(Boolean).length === 1);
  put('low', `${Math.round(low.hz)} Hz, about ${note(low.hz)}`); put('slow', `${Math.round(1 / rate)}× slower`); put('sides', r ? `${r[0]} to ${r[1]}` : `${(size[a] / size[b]).toFixed(2)} to 1`);
  put('verdict', !live.length ? 'No tones are on, so the pearl hangs still.' : live.length === 1 ? live[0].n[a] + live[0].n[b] ? 'One tone. Pink is where it’s loud, dark is where it’s quiet.' : `This tone runs along the ${['length', 'width', 'height'][live[0].n.findIndex(Boolean)]}, so you can’t see it from here. Look from another side.` : flat[0] && flat[1] ? 'The air hardly moves at this spot, so neither does the pearl.' : flat[0] || flat[1] ? 'From here the pearl only slides back and forth. The lowest tones all run the same way.' : simple && r ? `These sides are ${r[0]} to ${r[1]}, so the line meets its own tail and draws the same loop forever.` : simple ? 'These sides don’t fit a simple ratio, so the line never quite meets its own tail. It weaves.' : r ? 'The simple tones would close into a loop here. The diagonal ones keep it moving.' : 'No simple ratio and some diagonal tones, so it never draws the same line twice.');
}
function chips() {
  $('tones').replaceChildren(...list.map((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.innerHTML = `<strong>${Math.round(m.hz)}<small> Hz</small></strong><span>${walls(m.n)}</span>`; b.setAttribute('aria-label', `${Math.round(m.hz)} hertz, ${walls(m.n)}`); b.onclick = () => { on.has(i) ? on.delete(i) : on.add(i); retune(); }; return b; }));
}
const only = f => { on = new Set(list.map((_, i) => i).filter(i => f(list[i], i))); retune(); };

/* sound: what you would hear standing where the pearl hangs ------------- */
let ctx = null, out = null, voices = [], real = false;
function tune() {
  if (!ctx || !out) return; const up = real ? 0 : raise(list[0].hz), now = ctx.currentTime, total = Math.sqrt(live.length || 1); let heard = 0;
  voices.forEach((v, i) => { const m = list[i], l = m && on.has(i) ? Math.abs(loud(m, at)) : 0; heard += l; if (m) v.o.frequency.setTargetAtTime(m.hz * 2 ** up, now, .04); v.g.gain.setTargetAtTime(l * .22 / total, now, .06); });
  say(heard < .05 ? 'Nothing to hear at this spot. The air moves most exactly where the sound is quietest. Drag the pearl toward a wall.' : real ? 'Playing the room’s true pitch. A phone can’t reach this low, so use a big speaker. Start quiet.' : `Playing, raised ${up === 1 ? 'one octave' : up + ' octaves'} so a phone can play it. Drag the pearl and listen.`);
}
function sound() {
  if (out) { const o = out, vs = voices; out = null; voices = []; o.gain.setTargetAtTime(0, ctx.currentTime, .05); setTimeout(() => { vs.forEach(v => v.o.stop()); o.disconnect(); }, 400); $('play').setAttribute('aria-pressed', false); put('playTxt', 'Hear the room'); say(''); return; }
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.(); } catch { say('This browser can’t play sound.'); return; }
  out = ctx.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(.8, ctx.currentTime, .12); const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination);
  voices = list.map(m => { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = m.hz * 2 ** (real ? 0 : raise(list[0].hz)); v.gain.value = 0; o.connect(v).connect(out); o.start(); return { o, g: v }; }); $('play').setAttribute('aria-pressed', true); put('playTxt', 'Stop'); tune();
}
const say = s => put('say', s);

/* hands ----------------------------------------------------------------- */
const LOW = .9, HIGH = 50, toU = v => Math.log(v / LOW) / Math.log(HIGH / LOW) * 1000, fromU = u => LOW * (HIGH / LOW) ** (u / 1000), inputs = [];
SIDES.forEach((name, i) => { const id = 'side-' + i, l = document.createElement('div'); l.className = 'side'; l.innerHTML = `<label for="${id}">${name}</label><input id="${id}" type="number" inputmode="decimal" step="any"><span></span><input type="range" min="0" max="1000" step="1" aria-label="${name} slider">`; const [num, range] = l.querySelectorAll('input'), u = l.querySelector('span');
  num.onchange = () => { const v = parseFloat(num.value) * (unit === 'ft' ? FT : 1); if (v > 0) size[i] = clamp(v, LOW, HIGH); sync(); rebuild(true); }; range.oninput = () => { const s = unit === 'ft' ? FT / 2 : .1; size[i] = clamp(Math.round(fromU(+range.value) / s) * s, LOW, HIGH); sync(range); rebuild(true); };
  inputs.push({ num, range, u }); $('sizes').append(l); });
function sync(skip) { inputs.forEach(({ num, range, u }, i) => { num.value = show(size[i]); u.textContent = unit; if (range !== skip) range.value = toU(size[i]); range.setAttribute('aria-valuetext', long2(size[i])); }); for (const b of $('unit').children) b.setAttribute('aria-pressed', b.dataset.unit === unit); for (const b of $('rooms').children) { const r = ROOMS[b.dataset.i]; b.setAttribute('aria-pressed', r[1].every((v, i) => Math.abs(v * (r[2] === 'ft' ? FT : 1) - size[i]) < .005)); } }
ROOMS.forEach((r, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.textContent = r[0]; b.onclick = () => { size = r[1].map(v => v * (r[2] === 'ft' ? FT : 1)); at = [.5, .5, .5]; pop = 1; sync(); rebuild(); }; $('rooms').append(b); });
for (const b of $('unit').children) b.onclick = () => { unit = b.dataset.unit; sync(); rebuild(true); };
const press = (box, b) => { for (const x of box.children) x.setAttribute('aria-pressed', x === b); };
for (const b of $('view').children) b.onclick = () => { view = b.dataset.view; press($('view'), b); frame(); film = null; facts(); reproof(); };
for (const b of $('light').children) b.onclick = () => { long = b.dataset.light === 'long'; press($('light'), b); };
for (const b of $('hang').children) b.onclick = () => { at = b.dataset.at.split(',').map(Number); pop = 1; retune(); };
$('all').onclick = () => only(() => true); $('three').onclick = () => { const seen = new Set(); only(m => { if (m.n.filter(Boolean).length !== 1 || Math.max(...m.n) !== 1) return false; return !seen.has(m.n + '') && seen.add(m.n + ''); }); };
$('play').onclick = sound; $('real').onchange = e => { real = e.target.checked; if (out) tune(); };
const drag = e => { const r = cv.getBoundingClientRect(), [a, b] = VIEWS[view]; at[a] = clamp((e.clientX - r.left - box[0]) / box[2], .02, .98); const v = clamp((e.clientY - r.top - box[1]) / box[3], .02, .98); at[b] = view === 'top' ? v : 1 - v; for (const k of [a, b]) if (Math.abs(at[k] - .5) < .025) at[k] = .5; pull = live.map(m => reach(m, size, at)); frame(); film = null; facts(); tune(); reproof(); };
cv.onpointerdown = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (x < box[0] || x > box[0] + box[2] || y < box[1] || y > box[1] + box[3]) return; dragging = true; cv.setPointerCapture(e.pointerId); drag(e); }; cv.onpointermove = e => dragging && drag(e); cv.onpointerup = cv.onpointercancel = () => dragging = false;
cv.onkeydown = e => { const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, -1], ArrowDown: [1, 1] }[e.key]; if (!d) return; e.preventDefault(); const k = VIEWS[view][d[0]], s = d[0] && view !== 'top' ? -d[1] : d[1]; at[k] = clamp(Math.round((at[k] + s * .05) * 20) / 20, .02, .98); retune(); };

/* keep it --------------------------------------------------------------- */
const W1 = 1600, H1 = 2000;
function picture(id = paperId, k1 = 1) { // a print: the long exposure in a frame the shape of the room, with its sizes and tones
  const w = W1, h = H1, c = Object.assign(document.createElement('canvas'), { width: w * k1, height: h * k1 }), q = c.getContext('2d'), [a, b] = VIEWS[view], L = look(id); q.scale(k1, k1); paper(q, w, h, id);
  const plan = id === 'blueprint', most = plan ? 1230 : 1360, k = Math.min(most / size[a], most / size[b]), bw = size[a] * k, bh = size[b] * k, bx = [(w - bw) / 2, 130 + (1360 - bh) / 2, bw, bh], s = scale * k / (box[2] / size[a]), U = 2.2, spotAt = p => [bx[0] + bw * at[a] + p[a] * s, bx[1] + bh * (view === 'top' ? at[b] : 1 - at[b]) + p[b] * s];
  if (id === 'night') room(q, bx, U); else { q.strokeStyle = L.ink; q.lineWidth = plan ? 7 : 3; round(q, bx, plan ? 0 : 14 * U); if (id === 'opal') { q.fillStyle = '#ffffff66'; q.fill(); } q.stroke(); }
  q.save(); round(q, bx, 14 * U); q.clip(); if (id === 'night') expose(q, spotAt, U); else { const T = 90 / live[0].hz, n = Math.min(16000, Math.ceil(90 * 26 * Math.min(6, live.at(-1).hz / live[0].hz))); trace(q, x => spotAt(swing(live, pull, x * T)), n, id, U); } q.restore();
  const css = getComputedStyle(document.body), word = css.getPropertyValue('--kwl-font-word') || 'sans-serif', body = css.getPropertyValue('--kwl-font-body') || 'sans-serif';
  if (plan) { // an architect's dimension lines: the two sides you are looking at
    q.strokeStyle = q.fillStyle = L.mark; q.lineWidth = 2.5; q.font = `700 34px ${body}`; q.textAlign = 'center'; q.textBaseline = 'middle';
    const dim = (len, label) => { q.beginPath(); q.moveTo(0, 0); q.lineTo(len, 0); for (const x of [0, len]) { q.moveTo(x, -16); q.lineTo(x, 16); q.moveTo(x - 9, 9); q.lineTo(x + 9, -9); } q.stroke(); const tw = q.measureText(label).width + 26; if (tw < len - 30) { q.fillStyle = L.paper; q.fillRect(len / 2 - tw / 2, -22, tw, 44); q.fillStyle = L.mark; q.fillText(label, len / 2, 2); } else q.fillText(label, len / 2, -36); };
    q.save(); q.translate(bx[0], bx[1] - 40); dim(bw, long2(size[a])); q.restore(); q.save(); q.translate(bx[0] - 40, bx[1] + bh); q.rotate(-Math.PI / 2); dim(bh, long2(size[b])); q.restore(); q.textBaseline = 'alphabetic';
  }
  q.textAlign = 'left'; q.fillStyle = L.title; q.font = `700 74px ${word}`; q.fillText(size.map(show).join(' × ') + ' ' + unit, 120, 1650, 1360); q.fillStyle = L.mark; q.font = `44px ${body}`; q.fillText(live.slice(0, 8).map(m => Math.round(m.hz)).join(' · ') + ' Hz', 120, 1732, 1360); q.fillStyle = L.soft; q.font = `38px ${body}`; q.fillText({ top: 'Seen from above', side: 'Seen from the long side', end: 'Seen from the end' }[view], 120, 1796); q.fillText('Room Portrait · Cymatic Studio · koalawallaland', 120, 1880); return c;
}
// The proof: a small copy of the print, made again once your hands are still
const proof = $('proof'), PK = .45; proof.width = W1 * PK; proof.height = H1 * PK;
function reproof() { clearTimeout(proofT); proof.style.opacity = .45; proofT = setTimeout(() => { if (dragging) return reproof(); proof.hidden = !live.length; if (live.length) { proof.getContext('2d').drawImage(picture(paperId, PK), 0, 0); proof.dataset.look = paperId; } proof.style.opacity = 1; }, 350); }
picker($('looks'), () => paperId, id => { paperId = id; reproof(); }); ready().then(reproof);
$('save').onclick = async () => { if (!live.length) { say('Turn on a tone first.'); return; } try { await ready(); await download(picture(), `room-portrait-${size.map(show).join('x')}${unit}${paperId === 'night' ? '' : '-' + paperId}.png`); say('Saved your room’s portrait.'); } catch { say('This browser couldn’t make the picture.'); } };
$('link').onclick = async () => { const u = location.href; try { await navigator.clipboard.writeText(u); say('Link copied. It opens on this exact room.'); } catch { say(u); } };
addEventListener('hashchange', () => { const r = fromHash(location.hash); if (r) { ({ size, unit } = r); sync(); rebuild(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && out) sound(); });

sync(); fit(); rebuild(); new ResizeObserver(fit).observe(cv);
let last = performance.now(); function tick(now) { requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!calm || dragging) t += dt * rate * (calm ? 0 : 1); pop = Math.max(0, pop - dt * 2.5); paint(); } requestAnimationFrame(tick);
if (new URLSearchParams(location.search).has('test')) window.__room = { get live() { return live; }, get list() { return list; }, get at() { return at; }, get size() { return size; }, get voices() { return voices; }, get paper() { return paperId; }, picture };
