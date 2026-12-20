// The Chapter I keepsake: one sheet, drawn from your save. The numbers come from keepsake-run.js, the papers from print-looks.js.
import { SAMPLE, readRun, reading, rings, total } from './keepsake-run.js?v=1';
import { LOOKS, block, download, fitText, fonts, look, paper, picker, ready } from '../kwl-assets/print-looks.js?v=1';
const $ = k => document.querySelector(`[data-el="${k}"]`), TAU = Math.PI * 2, W = 1600, H = 2000;
let mine = { any: false }; try { mine = readRun(localStorage); } catch {} let sample = !mine.any, id = 'night', name = '';
const run = () => sample ? SAMPLE : mine;

// The flower in the middle: one petal for each kind of thing you did, each as long as how much of it you did.
function heart(c, x, y, R, r, L) {
  const all = rings(r), N = 720; c.save(); c.translate(x, y); c.lineJoin = 'round';
  for (let k = 0; k < 14; k++) { const z = 1 - k / 15; c.beginPath(); for (let i = 0; i <= N; i++) { const a = i / N * TAU, at = a / TAU * all.length, j = Math.floor(at + .5) % all.length, d = at + .5 - Math.floor(at + .5) - .5, p = all[j], len = .22 + .78 * p.got / p.of, q = R * z * (.16 + (len - .16) * Math.cos(d * Math.PI) ** 2 + .035 * Math.sin(a * 24 + k * .7) * k / 14); i ? c.lineTo(Math.sin(a) * q, -Math.cos(a) * q) : c.moveTo(Math.sin(a) * q, -Math.cos(a) * q); } c.closePath(); c.strokeStyle = k % 4 === 0 ? L.mark : L.ink; c.globalAlpha = .3 + .5 * z; c.lineWidth = k ? 1.5 : 3; c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = L.mark; c.beginPath(); c.arc(0, 0, R * .035, 0, TAU); c.fill(); c.restore();
}
function dial(c, x, y, R, r, L) {
  const all = rings(r), step = R * .071; c.save(); c.translate(x, y); c.lineCap = 'butt';
  c.strokeStyle = L.ink; c.lineWidth = 1.6; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, l = i % 10 ? .012 : .028; c.globalAlpha = i % 10 ? .4 : .8; c.beginPath(); c.moveTo(Math.cos(a) * R, Math.sin(a) * R); c.lineTo(Math.cos(a) * R * (1 - l), Math.sin(a) * R * (1 - l)); c.stroke(); } c.globalAlpha = 1;
  all.forEach((g, i) => { const q = R * .94 - i * step, gap = 13 / q; for (let k = 0; k < g.of; k++) { const a = -Math.PI / 2 + k / g.of * TAU + gap / 2, b = a + TAU / g.of - gap, on = k < g.got; c.beginPath(); c.arc(0, 0, q, a, b); c.strokeStyle = on ? L.hues[i % L.hues.length] : L.ink; c.globalAlpha = on ? 1 : .34; c.lineWidth = on ? 15 : 1.6; c.stroke(); } c.globalAlpha = 1; });
  c.restore(); heart(c, x, y, R * .36, r, L);
}
export function picture(k = 1) {
  const c = Object.assign(document.createElement('canvas'), { width: W * k, height: H * k }), q = c.getContext('2d'), L = look(id), F = fonts(), r = run(); q.scale(k, k); paper(q, W, H, id);
  dial(q, 800, 600, 470, r, L); q.textAlign = 'center'; q.fillStyle = L.title; fitText(q, name.trim() ? `After Closing, ${name.trim()}` : 'After Closing', 800, 1180, 1300, 78, F.word, 34); q.fillStyle = L.mark; q.font = F.mono(30); q.fillText(sample ? 'A SAMPLE, NOT A REAL RUN' : `CHAPTER I · ${r.ended ? 'COMPLETE' : 'STILL OPEN'}`, 800, 1234, 1300);
  // the key: every ring by name, with its real count
  q.textAlign = 'left'; rings(r).forEach((g, i) => { const x = i % 2 ? 830 : 130, y = 1312 + (i >> 1) * 52; q.fillStyle = L.hues[i % L.hues.length]; q.globalAlpha = g.got ? 1 : .35; q.fillRect(x, y - 21, 30, 14); q.globalAlpha = 1; q.fillStyle = L.title; q.font = F.bold(31); const t = g.real > g.of ? `${g.real}` : `${g.got}/${g.of}`; q.fillText(t, x + 48, y); const w = q.measureText(t).width; q.fillStyle = L.soft; q.font = F.body(31); q.fillText(g.label, x + 60 + w, y, 590 - w); });
  q.fillStyle = L.title; block(q, reading(r).join(' '), 130, 1560, 1340, 305, F.body);
  q.fillStyle = L.soft; q.font = F.body(28); q.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), 130, 1908); q.textAlign = 'right'; q.fillText('Mall World · koalawallaland', 1470, 1908); return c;
}
const view = $('sheet'); view.width = W * .75; view.height = H * .75;
function show() {
  view.getContext('2d').drawImage(picture(.75), 0, 0); const r = run();
  $('state').textContent = sample ? mine.any ? 'This is the sample. Switch back to see your own.' : 'No run is saved on this device yet, so this is a sample. Play Chapter I here and come back.' : r.ended ? 'Your Chapter I, from the save on this device.' : 'Chapter I isn’t finished, so this is where you are so far.';
  $('words').replaceChildren(...reading(r).map(t => Object.assign(document.createElement('p'), { textContent: t }))); $('counts').replaceChildren(...rings(r).map(g => Object.assign(document.createElement('li'), { textContent: `${g.real > g.of ? g.real : g.got + ' of ' + g.of} ${g.label}` })));
  $('swap').hidden = !mine.any; $('swap').textContent = sample ? 'Show my run' : 'Show the sample'; $('play').hidden = mine.any;
}
picker($('looks'), () => id, v => { id = v; show(); }); $('swap').onclick = () => { sample = !sample; show(); }; $('name').oninput = e => { name = e.target.value; show(); };
$('save').onclick = async () => { try { await ready(); await download(picture(), `after-closing-${sample ? 'sample' : 'chapter-one'}-${id}.png`); $('said').textContent = 'Saved.'; } catch { $('said').textContent = 'This browser couldn’t make the picture.'; } };
show(); ready().then(show); if (new URLSearchParams(location.search).has('test')) window.__keep = { picture, get run() { return run(); }, get sample() { return sample; }, get total() { return total(run()); }, looks: Object.keys(LOOKS) };
