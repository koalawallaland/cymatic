// Five papers for anything on the site that prints a keepsake: Room Portrait, Sky Reading and the Chapter I keepsake.
// A look is a paper, a few inks and a way of laying down a line. All drawn in code, nothing copied from a template.
const TAU = Math.PI * 2, mod = (a, b) => ((a % b) + b) % b;
export const LOOKS = {
  night: { name: 'Night', paper: '#14101f', title: '#fff4fa', ink: '#eafff6', mark: '#b8f5dc', soft: '#c3b7d1', faint: '#cfeee62e', hues: ['#b8f5dc', '#cfc4ff', '#ffc3e4', '#8fe9ff'] },
  blueprint: { name: 'Blueprint', paper: '#143a72', title: '#ffffff', ink: '#eaf4ff', mark: '#ffe08a', soft: '#c2d8f5', faint: '#dcebff3d', hues: ['#ffffff', '#ffe08a', '#a9d4ff', '#ffc9b0'] },
  banknote: { name: 'Banknote', paper: '#f2ecd8', title: '#173f33', ink: '#1f5546', mark: '#8e2d3c', soft: '#4d5f50', faint: '#1f55463b', hues: ['#1f5546', '#8e2d3c', '#34617d', '#77561c'] },
  opal: { name: 'Opal', paper: '#f4eefb', title: '#33215e', ink: '#43307a', mark: '#a3256f', soft: '#5f5280', faint: '#43307a33', hues: ['#6a3fc0', '#b3277c', '#146f86', '#a8501e'] },
  stars: { name: 'Star map', paper: '#05070f', title: '#fff6e2', ink: '#f6f1ff', mark: '#ffd98a', soft: '#b9bdd6', faint: '#f6f1ff2b', hues: ['#ffffff', '#ffd98a', '#a9c8ff', '#ffb9a3'] },
};
export const look = id => LOOKS[id] ?? LOOKS.night;
// the same scatter every time, so a print of the same thing is the same print
export const scatter = (seed = 7) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// The sheet: w by h in print units, with its border. 1600 by 2000 is the size everything here is tuned for.
export function paper(c, w, h, id) {
  const L = look(id); c.save(); c.fillStyle = L.paper; c.fillRect(0, 0, w, h);
  if (id === 'blueprint') {
    for (const [gap, a] of [[25, .055], [125, .14]]) { c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 1.2; c.beginPath(); for (let x = gap / 2 + (w % gap) / 2; x < w; x += gap) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = gap / 2 + (h % gap) / 2; y < h; y += gap) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke(); }
    c.strokeStyle = '#eaf4ffcc'; c.lineWidth = 3; c.strokeRect(44, 44, w - 88, h - 88);
  } else if (id === 'banknote') {
    // engraver's border: several fine waves woven round the edge
    c.lineWidth = 1.3; for (let k = 0; k < 9; k++) { c.strokeStyle = k % 3 ? '#1f554699' : '#8e2d3c88'; c.beginPath(); const wave = (s, len) => 16 * Math.sin(s / len * TAU * Math.round(len / 92) + k * TAU / 9) + 5 * Math.sin(s / len * TAU * Math.round(len / 31) + k); for (let s = 0; s <= w - 120; s += 3) c.lineTo(60 + s, 60 + wave(s, w - 120)); for (let s = 0; s <= h - 120; s += 3) c.lineTo(w - 60 - wave(s, h - 120), 60 + s); for (let s = 0; s <= w - 120; s += 3) c.lineTo(w - 60 - s, h - 60 - wave(s, w - 120)); for (let s = 0; s <= h - 120; s += 3) c.lineTo(60 + wave(s, h - 120), h - 60 - s); c.closePath(); c.stroke(); }
    for (const [x, y] of [[60, 60], [w - 60, 60], [60, h - 60], [w - 60, h - 60]]) { c.fillStyle = L.paper; c.beginPath(); c.arc(x, y, 43, 0, TAU); c.fill(); for (let k = 0; k < 12; k++) { c.strokeStyle = k % 2 ? '#1f5546aa' : '#8e2d3c99'; c.beginPath(); c.ellipse(x, y, 41, 15, k * Math.PI / 12, 0, TAU); c.stroke(); } }
  } else if (id === 'opal') {
    for (const [x, y, r, col] of [[.12, .1, .75, '#ffc9e6'], [.95, .16, .7, '#b9ecff'], [.5, .5, .62, '#fff7d9'], [.04, .72, .7, '#c9d4ff'], [.96, .86, .75, '#e2c4ff'], [.42, 1, .5, '#c3f7e2']]) { const g = c.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r); g.addColorStop(0, col + 'dd'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.strokeStyle = '#ffffffcc'; c.lineWidth = 10; c.beginPath(); c.roundRect(46, 46, w - 92, h - 92, 46); c.stroke();
  } else if (id === 'stars') {
    const g = c.createRadialGradient(w * .5, h * .38, 0, w * .5, h * .38, w * .95); g.addColorStop(0, '#16204a'); g.addColorStop(.6, '#0a0f24'); g.addColorStop(1, '#05070f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = scatter(19); for (let i = 0; i < 900; i++) { c.globalAlpha = .12 + .5 * r() ** 3; c.fillStyle = r() > .8 ? '#ffe3b0' : '#dfe8ff'; c.beginPath(); c.arc(r() * w, r() * h, .7 + 1.7 * r() ** 4, 0, TAU); c.fill(); } c.globalAlpha = 1;
    c.strokeStyle = '#ffd98a88'; c.lineWidth = 2; c.strokeRect(50, 50, w - 100, h - 100); c.strokeRect(60, 60, w - 120, h - 120);
  } else { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#171126'); g.addColorStop(1, '#0b1518'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  c.restore();
}

// A long wandering line, laid down in the look's own hand. `at(k)` is a point for k from 0 to 1, `n` how many points.
export function trace(c, at, n, id, u = 1) {
  const L = look(id), run = (a, b, dx = 0, dy = 0) => { c.beginPath(); for (let i = a; i <= b; i++) { const p = at(i / n); i === a ? c.moveTo(p[0] + dx, p[1] + dy) : c.lineTo(p[0] + dx, p[1] + dy); } c.stroke(); };
  const parts = 60, cut = f => { for (let i = 0; i < parts; i++) f(i / parts, Math.floor(n * i / parts), Math.floor(n * (i + 1) / parts)); };
  c.save(); c.lineJoin = 'round'; c.lineCap = 'butt';
  if (id === 'stars') { // equal ticks of time, so stars crowd where the line lingers
    c.strokeStyle = '#a9c8ff'; c.globalAlpha = .1; c.lineWidth = .8 * u; cut((k, a, b) => run(a, b)); const r = scatter(5), N = 2600;
    for (let i = 0; i < N; i++) { const p = at(i / N), big = r() ** 9; c.globalAlpha = .35 + .6 * r(); c.fillStyle = L.hues[r() > .72 ? 1 + Math.floor(r() * 3) : 0]; c.beginPath(); c.arc(p[0], p[1], (.75 + 2.6 * big) * u, 0, TAU); c.fill(); if (big > .55) { c.strokeStyle = c.fillStyle; c.globalAlpha = .55; c.lineWidth = .6 * u; const s = 9 * big * u; c.beginPath(); c.moveTo(p[0] - s, p[1]); c.lineTo(p[0] + s, p[1]); c.moveTo(p[0], p[1] - s); c.lineTo(p[0], p[1] + s); c.stroke(); } }
  } else if (id === 'banknote') { // one line cut five times a hair apart
    c.globalAlpha = .34; c.lineWidth = .5 * u; for (let k = 0; k < 5; k++) { c.strokeStyle = k === 2 ? L.mark : L.ink; cut((q, a, b) => run(a, b, (k - 2) * 1.5 * u, (k - 2) * .9 * u)); }
  } else if (id === 'opal') { c.globalCompositeOperation = 'multiply'; cut((k, a, b) => { c.strokeStyle = `hsl(${mod(250 + 150 * k, 360)} 72% 52%)`; for (const [w, o] of [[6, .035], [2.4, .09], [.9, .5]]) { c.globalAlpha = o; c.lineWidth = w * u; run(a, b); } }); }
  else { c.strokeStyle = L.ink; c.globalAlpha = .5; c.lineWidth = .7 * u; cut((k, a, b) => run(a, b)); }
  c.restore();
}

// Words that stay on the sheet: shrinks to fit a width, and wraps to a height. Returns the y under the last line.
export function fitText(c, s, x, y, max, size, font, min = 22) { let z = size; do c.font = font(z); while (c.measureText(s).width > max && (z -= 2) >= min); c.fillText(s, x, y, max); return z; }
export function wrap(c, s, x, y, max, lead, lines = 99, draw = true) {
  const out = []; for (const para of String(s).split('\n')) { let l = ''; const bits = para.match(/[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+|\s+/g) ?? ['']; for (let b of bits) { while (c.measureText(b).width > max && b.length > 1) { let k = b.length; while (k > 1 && c.measureText(l + b.slice(0, k)).width > max) k--; out.push(l + b.slice(0, k)); l = ''; b = b.slice(k); } if (c.measureText(l + b.trimEnd()).width > max) { out.push(l.trimEnd()); l = b.trimStart(); } else l += b; } out.push(l.trimEnd()); }
  const cutOff = out.length > lines, show = out.slice(0, lines); if (cutOff) show[lines - 1] = show[lines - 1].replace(/.{0,2}$/, '…'); if (draw) show.forEach((l, i) => c.fillText(l, x, y + i * lead)); return { y: y + show.length * lead, cut: cutOff };
}
// The biggest size, from `sizes`, at which all the words fit in `room` units of height
export function block(c, s, x, y, max, room, font, sizes = [36, 34, 32, 30, 28, 26, 24]) { for (const z of sizes) { c.font = font(z); const lead = Math.round(z * 1.4), lines = Math.floor(room / lead), last = z === sizes.at(-1); if (last || !wrap(c, s, x, y, max, lead, lines, false).cut) return wrap(c, s, x, y, max, lead, lines); } }
export function fonts(el = document.body) { const s = getComputedStyle(el), v = k => s.getPropertyValue(k).trim() || 'sans-serif'; return { word: z => `700 ${z}px ${v('--kwl-font-word')}`, body: z => `${z}px ${v('--kwl-font-body')}`, bold: z => `700 ${z}px ${v('--kwl-font-body')}`, mono: z => `${z}px ${v('--kwl-font-mono')}` }; }
export const ready = () => Promise.race([Promise.all(['700 40px Syne', '40px "Atkinson Hyperlegible"', '700 40px "Atkinson Hyperlegible"', '40px "Space Mono"'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
export function download(canvas, name) { return new Promise((ok, no) => canvas.toBlob(b => { if (!b) return no(new Error('The picture could not be made.')); const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); ok(); }, 'image/png')); }
// The row of looks, with a swatch of each paper
export function picker(host, get, set) { host.replaceChildren(...Object.entries(LOOKS).map(([id, L]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.look = id; b.setAttribute('aria-pressed', get() === id); const s = document.createElement('i'); s.setAttribute('aria-hidden', 'true'); s.style.cssText = `display:inline-block;width:1.05em;height:1.05em;border-radius:50%;margin-right:.5em;vertical-align:-.16em;background:${L.paper};border:2px solid ${L.mark}`; b.append(s, L.name); b.onclick = () => { set(id); for (const x of host.children) x.setAttribute('aria-pressed', x === b); }; return b; })); }
