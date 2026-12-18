// Small shared parts: knobs, buttons, scope screens, the ledger, one audio engine and one animation loop.
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'class' ? e.className = v : k.startsWith('on') ? e.addEventListener(k.slice(2), v) : v === true ? e.setAttribute(k, '') : v !== false && v != null && e.setAttribute(k, v); e.append(...kids.flat().filter(k => k != null)); return e; };
export const C = { pink: '#ff9ad5', lilac: '#c9b6ff', cyan: '#9be7ff', mint: '#8affd6', gold: '#ffd98a', dim: '#8d84b3', grid: '#2a2547', ink: '#f3eeff' };
export const tag = k => el('span', { class: 'tag ' + k }, { m: 'Measured', s: 'Model', h: 'Hypothesis' }[k]);
let toastT; export function toast(t) { const n = document.getElementById('toast'); n.textContent = t; n.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('on'), 3800); }
export function knob({ label, min, max, step = 1, value, fmt = v => v, on }) {
  const out = el('output'), input = el('input', { type: 'range', min, max, step, value, 'aria-label': label, oninput: () => { show(); on?.(+input.value); } }), show = () => { out.textContent = fmt(+input.value); input.setAttribute('aria-valuetext', out.textContent); };
  show(); return { node: el('label', { class: 'knob' }, el('span', {}, label, out), input), get v() { return +input.value; }, set(v, quiet) { input.value = v; show(); if (!quiet) on?.(+input.value); }, input };
}
export const btn = (text, onclick, cls) => el('button', { type: 'button', class: cls, onclick }, text);
export function seg(label, opts, on, start = 0) { const bs = opts.map(([t, v], i) => btn(t, () => set(i))), set = (i, quiet) => { bs.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); if (!quiet) on(opts[i][1], i); }; set(start, true); return { node: el('div', { class: 'seg', role: 'group', 'aria-label': label }, bs), set, bs }; }
export function reads(defs) { const m = {}, node = el('dl', { class: 'read' }, defs.map(([k, label]) => el('div', {}, el('dt', {}, label), m[k] = el('dd', {}, '–')))); return { node, set(o) { for (const k in o) if (m[k].textContent !== o[k]) m[k].textContent = o[k]; } }; }
export const screens = new Set();
export function scope(kind, label, draw, h, hm) {
  const cv = el('canvas', { role: 'img', 'aria-label': label }), node = el('div', { class: 'scope' }, cv), g = cv.getContext('2d'); let t = null; if (h) cv.style.setProperty('--h', h + 'px'); if (hm) cv.style.setProperty('--hm', hm + 'px');
  const s = { node, cv, kind(k) { t?.remove(); node.append(t = tag(k)); }, w: 0, h: 0, paint() { const w = cv.clientWidth, hh = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !hh) return; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(hh * d)) { cv.width = Math.round(w * d); cv.height = Math.round(hh * d); } s.w = w; s.h = hh; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, hh); draw(g, w, hh); } };
  s.kind(kind); screens.add(s); return s;
}
export function text(g, s, x, y, { c = C.dim, size = 13, align = 'left', bold } = {}) { g.font = `${bold ? 700 : 400} ${size}px "Inter Tight",system-ui,sans-serif`; g.textAlign = align; g.fillStyle = c; g.fillText(s, x, y); }
export function line(g, pts, c, w = 2) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
export const R = globalThis.CymaticResearch;
export const num = (value, unit, method) => ({ value, unit, method });
export function save(title, kind, metrics, params, note = '') { try { R.capture({ source: 'bentov', kind, title, metrics, params, note }); toast('Saved to your notebook.'); } catch (e) { toast(e.message || 'This browser would not save it.'); } }
// One gentle output for every instrument. Nothing plays until a button asks for it.
let ctx, out; export function audio() { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 1; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 12; out.connect(lim).connect(ctx.destination); } ctx.resume?.(); return { ctx, out }; }
