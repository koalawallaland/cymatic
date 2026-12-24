// One sky, four readings. Every shape is drawn here from the 1561 sheet's written description.
const cv = document.getElementById('sky'), c = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIEWS = ['1561', 'saucers', 'jung', 'halo'];
const TAU = Math.PI * 2;
let seed = 1561;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const balls = Array.from({ length: 48 }, (_, i) => ({
  i, a: (i / 48) * TAU * 3 + rnd() * .5, r: 13 + (i / 48) * 27 + rnd() * 5, s: .75 + rnd() * .8,
  ph: rnd() * TAU, sp: .6 + rnd() * .8, red: i % 5 > 1, fall: i > 13 && i % 6 === 3
}));
// The sheet's formations: two lines of three, two squares of four. [x, y, group]
const line = (x, y, dx, dy, g) => [-1, 0, 1].map(k => [x + dx * k, y + dy * k, g]);
const square = (x, y, g) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * 2.6, y + b * 2.6, g]);
const form = [...line(-21, -11, 4.6, -2.4, 0), ...line(22, -8, 4.6, 2, 1), ...square(-27, 13, 2), ...square(25, 13, 3)];
form.forEach((f, i) => { balls[i].f = f; balls[i].s = 1.15; balls[i].red = f[2] !== 1; });
const crosses = [[-30, -17], [27, -21], [-13, -27], [15, 21], [-37, 11], [38, 7], [-19, 21]];
const strips = [[-26, -5, -.5], [13, -13, .4], [9, -26, -.2], [-9, 28, .25], [40, -13, .9]];
const rods = [[-40, -14, 1.05], [40, -14, -1.05]];
const spires = [];
for (let x = -4; x < 104; ) { const w = 2 + rnd() * 4; spires.push([x, w, 2 + rnd() * 4, rnd() < .28 ? 5 + rnd() * 6 : rnd() * 3]); x += w; }

let W, H, u, cx, cy, ground, view = 0, t = 0, last = 0, playing = !still, onScreen = true, raf = 0;
const m = [1, 0, 0, 0];

function size() {
  const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
  u = Math.min(W / 104, H / 74); cx = W / 2; cy = H * .43; ground = H - 7 * u; draw();
}
const wx = x => x * (W / u > 130 ? 1.25 : 1);
const mix = f => { let x = 0, y = 0; for (let v = 0; v < 4; v++) if (m[v] > .001) { const p = f(v); x += p[0] * m[v]; y += p[1] * m[v]; } return [x, y]; };
const at = (x, y) => [cx + wx(x) * u, cy + y * u];
const glow = (x, y, r, stops, a = 1) => { if (a <= .002) return; const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, k]) => g.addColorStop(o, k)); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };

function ballAt(b, v) {
  const bx = Math.cos(b.a) * b.r, by = Math.sin(b.a) * b.r * .72;
  if (b.f && v !== 2) { const [x, y, g] = b.f, k = v === 0 ? 1.6 : v === 1 ? 1 : 0; return at(x + Math.sin(t * .45 + g * 2) * k * 1.6, y + Math.cos(t * .6 + g) * k); }
  if (v === 0) {
    const k = .45 + .75 * Math.abs(Math.sin(t * .32 * b.sp + b.ph)), sw = Math.sin(t * .5 * b.sp + b.ph) * .35;
    let x = Math.cos(b.a + sw) * b.r * k, y = Math.sin(b.a + sw) * b.r * .72 * k;
    if (b.fall) { const p = fallP(b); if (p > 0) y += (((ground - cy) / u) - y) * p * p; }
    return at(x, y);
  }
  if (v === 1) return at(bx + Math.sin(t * .4 * b.sp + b.ph) * 2.4, by + Math.cos(t * .7 * b.sp + b.ph) * .9);
  if (v === 2) {
    const n = b.i >> 1, ring = n % 3, q = Math.floor(n / 3) % 4, side = Math.floor(n / 12) ? .2 : -.2;
    const R = 13 + ring * 9 + Math.sin(t * .4 + ring) * .8, a = q * TAU / 4 + side + t * .05 * (ring % 2 ? -1 : 1);
    const o = t * 1.1 + n, d = 1.5 * (b.i % 2 ? 1 : -1);
    return [cx + (Math.cos(a) * R + Math.cos(o) * d) * u, cy + (Math.sin(a) * R * .95 + Math.sin(o) * d) * u];
  }
  return at(bx, by);
}
const fallP = b => Math.max(0, (((t * .07 * b.sp + b.ph / TAU) % 1) - .55) / .45);

function draw() {
  if (!W) return;
  const skies = [['#4a2438', '#b3664b', '#f0b878'], ['#0b0a1c', '#24185a', '#7f4fb0'], ['#1a1236', '#7a3f7c', '#ffc787'], ['#0d1c36', '#3c6b96', '#f1d3b4']];
  skies.forEach((s, v) => { if (m[v] < .002) return; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, s[0]); g.addColorStop(.6, s[1]); g.addColorStop(1, s[2]); let below = 0; for (let k = 0; k <= v; k++) below += m[k]; c.globalAlpha = m[v] / below; c.fillStyle = g; c.fillRect(0, 0, W, H); });
  c.globalAlpha = 1;

  // the sun
  glow(cx, cy, 34 * u, [[0, 'rgba(255,226,170,.75)'], [.3, 'rgba(255,170,110,.3)'], [1, 'rgba(255,150,110,0)']], .55 + .45 * (1 - m[1]));
  c.fillStyle = '#ffeec4'; c.beginPath(); c.arc(cx, cy, 6.2 * u, 0, TAU); c.fill();

  // ice halo: ring, false suns, the cross through the sun, tangent arc
  if (m[3] > .002) {
    const R = 24 * u; c.save(); c.globalCompositeOperation = 'lighter';
    [[-.55, '255,120,90'], [0, '255,225,160'], [.6, '150,205,255']].forEach(([d, k]) => {
      c.strokeStyle = `rgba(${k},.5)`; c.lineWidth = .9 * u; c.globalAlpha = m[3];
      c.beginPath(); c.arc(cx, cy, R + d * u, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(cx - 13 * u, cy - R - (5 + d) * u); c.quadraticCurveTo(cx, cy - R + (4 - d) * u, cx + 13 * u, cy - R - (5 + d) * u); c.stroke();
    });
    c.globalAlpha = m[3]; let g = c.createLinearGradient(cx - 48 * u, 0, cx + 48 * u, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,250,235,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(cx - 48 * u, cy - .5 * u, 96 * u, u);
    g = c.createLinearGradient(0, cy - 21 * u, 0, cy + 21 * u); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(.5, 'rgba(255,240,210,.8)'); g.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = g; c.fillRect(cx - .8 * u, cy - 21 * u, 1.6 * u, 42 * u); c.restore();
    for (const s of [-1, 1]) { const x = cx + s * 25 * u; glow(x + s * 1.6 * u, cy, 6 * u, [[0, 'rgba(190,225,255,.9)'], [1, 'rgba(190,225,255,0)']], m[3]); glow(x - s * .8 * u, cy, 4.6 * u, [[0, 'rgba(255,245,220,1)'], [.4, 'rgba(255,170,110,.8)'], [1, 'rgba(255,110,90,0)']], m[3]); }
  }
  // the two arcs in the sun
  c.strokeStyle = '#a3132a'; c.lineWidth = 1.3 * u; c.lineCap = 'round'; c.globalAlpha = 1 - .75 * m[3];
  c.beginPath(); c.arc(cx - .6 * u, cy, 4.3 * u, TAU * .3, TAU * .7); c.stroke(); c.beginPath(); c.arc(cx + .6 * u, cy, 4.3 * u, -TAU * .2, TAU * .2); c.stroke();
  c.globalAlpha = 1;
  const ghost = f => { if (m[3] < .002) return; c.globalAlpha = m[3] * .6; c.strokeStyle = '#eaf4ff'; c.lineWidth = Math.max(1, .18 * u); c.setLineDash([.7 * u, .7 * u]); f(); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; };
  const solid = 1 - m[3];

  for (const [x, y, r] of strips) { // strips: thick behind, whippy in front
    const [px, py] = at(x, y); c.save(); c.translate(px, py); c.rotate(r + (m[0] + m[2]) * Math.sin(t * .6 + x) * .15);
    const p = () => { c.beginPath(); c.moveTo(-5 * u, -.6 * u); c.quadraticCurveTo(0, .4 * u, 6 * u, Math.sin(t + x) * .8 * u); c.quadraticCurveTo(0, 1.3 * u, -5 * u, .6 * u); c.closePath(); };
    c.globalAlpha = m[0] + m[2] * .5; c.fillStyle = '#a3132a'; p(); c.fill(); c.strokeStyle = '#ffe6c4'; c.lineWidth = .28 * u; c.stroke();
    c.globalAlpha = m[1] * .7; c.fillStyle = '#8fe9ff'; p(); c.fill(); ghost(p); c.restore();
  }
  crosses.forEach(([x, y], i) => {
    const [px, py] = mix(v => v === 2 ? [cx + Math.cos(i * TAU / 7 + t * .04) * 36 * u, cy + Math.sin(i * TAU / 7 + t * .04) * 29 * u] : at(x, y + (v === 0 ? Math.sin(t * .7 + i) * 1.2 : 0)));
    c.save(); c.translate(px, py); c.rotate(m[0] * Math.sin(t * .5 + i) * .25);
    const p = () => { const a = .55 * u, b = 2.5 * u; c.beginPath(); c.rect(-a, -b, 2 * a, 2 * b); c.rect(-b, -a, 2 * b, 2 * a); };
    c.globalAlpha = solid; c.fillStyle = m[2] > .5 ? '#ffe0a0' : m[1] > .5 ? '#ff7ab8' : '#a3132a'; p(); if (m[0] > .5) { c.strokeStyle = '#ffe6c4'; c.lineWidth = .7 * u; c.stroke(); } c.fill(); ghost(p); c.restore();
  });
  for (const [x, y, r] of rods) {
    const [px, py] = at(x, y + m[1] * Math.sin(t * .3 + x) * 1.2); c.save(); c.translate(px, py); c.rotate(r * (1 - .85 * m[1]));
    const L = 11 * u, h = 2.5 * u, p = () => { c.beginPath(); c.roundRect(-L, -h, 2 * L, 2 * h, h * (.35 + .65 * m[1])); };
    c.globalAlpha = Math.max(m[0], m[2] * .45); c.fillStyle = '#41607c'; p(); c.fill(); c.fillStyle = '#d9b48c'; for (let k = -3; k <= 3; k += 2) { c.beginPath(); c.arc(k * 2.8 * u, 0, 1.45 * u, 0, TAU); c.fill(); }
    if (m[1] > .002) { const g = c.createLinearGradient(-L, -h, L, h); ['#ff7ac8', '#f4eaff', '#b9a6ff', '#e9fbff', '#6ff3ff'].forEach((k, i) => g.addColorStop(i / 4, k)); c.globalAlpha = m[1]; c.shadowColor = '#b9a6ff'; c.shadowBlur = 3 * u; c.fillStyle = g; p(); c.fill(); c.shadowBlur = 0; c.fillStyle = '#2b1650'; for (let k = -3; k <= 3; k++) { c.beginPath(); c.arc(k * 2.5 * u, 0, .55 * u, 0, TAU); c.fill(); } }
    ghost(p); c.restore();
  }
  for (const b of balls) {
    const [x, y] = mix(v => ballAt(b, v)), r = 1.35 * b.s * u, p = b.fall ? fallP(b) : 0;
    if (m[0] > .002) {
      if (p > .82) { const q = (p - .82) / .18; for (let k = 0; k < 4; k++) glow(x + Math.sin(k * 2 + b.ph) * 2 * u, ground - q * (3 + 3 * k) * u, (2 + 3 * q + k) * u, [[0, 'rgba(60,48,58,.75)'], [1, 'rgba(60,48,58,0)']], m[0] * (1 - q * .7)); }
      if (p > .1 && p < .95) glow(x, y - r, 3.4 * r, [[0, 'rgba(255,190,90,.9)'], [1, 'rgba(255,80,40,0)']], m[0]);
      c.globalAlpha = m[0] * (p > .95 ? 0 : 1); c.fillStyle = b.red ? '#a3132a' : b.i % 2 ? '#1d1920' : '#5a6068'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = b.red ? '#ffe6c4' : 'rgba(25,12,18,.8)'; c.lineWidth = .28 * u; c.stroke();
    }
    if (m[1] > .002) { c.globalAlpha = m[1]; c.fillStyle = '#e8dfff'; c.beginPath(); c.ellipse(x, y, r * 1.75, r * .55, 0, 0, TAU); c.fill(); c.fillStyle = b.red ? '#ff7ab8' : '#8fe9ff'; c.beginPath(); c.ellipse(x, y - r * .35, r * .75, r * .6, 0, Math.PI, TAU); c.fill(); glow(x, y + r * .4, r * 2.2, [[0, 'rgba(143,233,255,.55)'], [1, 'rgba(143,233,255,0)']], m[1]); }
    if (m[2] > .002) { const f = .55 + .4 * Math.sin(t * 9 * b.sp + b.ph); c.save(); c.translate(x, y); c.rotate(Math.atan2(y - cy, x - cx) + Math.PI / 2); c.globalAlpha = m[2] * .6; c.fillStyle = '#fff3dc'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 1.05, -r * .1, r * 1.15 * f + r * .2, r * .55, s * -.45, 0, TAU); c.fill(); } c.globalAlpha = m[2]; c.fillStyle = b.i % 2 ? '#ffd27a' : '#5b1f56'; c.beginPath(); c.ellipse(0, 0, r * .42, r, 0, 0, TAU); c.fill(); c.restore(); }
    ghost(() => { c.beginPath(); c.arc(x, y, r, 0, TAU); });
  }
  // the spear: point to the west
  const sy = Math.min(cy + 34 * u, ground - 7 * u), sp = () => { c.beginPath(); c.moveTo(cx - 45 * u, sy); c.lineTo(cx + 8 * u, sy - 3.4 * u); c.lineTo(cx + 10 * u, sy - 1.3 * u); c.lineTo(cx + 40 * u, sy - 1.6 * u); c.lineTo(cx + 40 * u, sy + 1.6 * u); c.lineTo(cx + 10 * u, sy + 1.3 * u); c.lineTo(cx + 8 * u, sy + 3.4 * u); c.closePath(); };
  c.globalAlpha = m[0] + (m[1] + m[2]) * .7; c.fillStyle = '#0e0a10'; sp(); c.fill(); ghost(sp);
  // rooftops
  c.globalAlpha = 1; c.fillStyle = '#130d18'; c.beginPath(); c.moveTo(0, H);
  for (const [x, w, h, s] of spires) { const a = x / 100 * W, b = (x + w) / 100 * W, y = ground + 4 * u - h * u * .6; c.lineTo(a, y); if (s > 4) { c.lineTo(a + (b - a) * .3, y); c.lineTo((a + b) / 2, y - s * u * .7); c.lineTo(a + (b - a) * .7, y); } else c.lineTo((a + b) / 2, y - s * u * .5); c.lineTo(b, y); }
  c.lineTo(W, H); c.closePath(); c.fill();
}

function frame(now) {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  let moving = false;
  for (let v = 0; v < 4; v++) { const g = v === view ? 1 : 0, d = g - m[v]; if (Math.abs(d) > .004) { m[v] += d * Math.min(1, dt * 4.5); moving = true; } else m[v] = g; }
  const s = m[0] + m[1] + m[2] + m[3]; for (let v = 0; v < 4; v++) m[v] /= s;
  if (playing) t += dt; draw(); if (onScreen && (playing || moving)) go();
}
const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
const wake = () => { last = performance.now(); go(); };

const tabs = [...document.querySelectorAll('[data-view]')], notes = [...document.querySelectorAll('[data-note]')];
function show(v, jump) {
  view = v; tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === v)); notes.forEach((n, i) => { n.hidden = i !== v; });
  if (jump || still) { m.fill(0); m[v] = 1; draw(); }
  wake();
}
tabs.forEach((b, i) => b.addEventListener('click', () => show(i)));
const pause = document.getElementById('pause');
const label = () => { pause.dataset.paused = !playing; };
pause.addEventListener('click', () => { playing = !playing; label(); wake(); });
label();

const root = document.documentElement, q = new URLSearchParams(location.search);
const names = { en: ['One sky, four readings', 'Language', 'A drawing of the sky over Nuremberg: a rising sun with balls, crosses, two tubes and a long black spear. The text below describes each reading.'], zh: ['同一片天空，四種讀法', '語言', '紐倫堡天空的繪圖：旭日周圍有圓球、十字、兩根管子和一支長長的黑色長矛。下方文字說明每一種讀法。'] };
function lang(l, save) {
  ['.viewer', '.langs', '#sky'].forEach((s, i) => document.querySelector(s).setAttribute('aria-label', names[l][i]));
  root.dataset.lang = l; root.lang = l === 'zh' ? 'zh-Hant-TW' : 'en';
  document.title = l === 'zh' ? '太陽裡的一場大戰：紐倫堡，1561 — koalawallaland' : 'A battle in the sun: Nuremberg, 1561 — koalawallaland';
  document.querySelectorAll('[data-lang-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.langSet === l));
  if (save) { const p = new URL(location); p.searchParams.set('lang', l); history.replaceState(null, '', p); }
  if (save) try { localStorage.setItem('nuremberg-lang', l); } catch {}
}
let saved; try { saved = localStorage.getItem('nuremberg-lang'); } catch {}
lang(['en', 'zh'].includes(q.get('lang')) ? q.get('lang') : saved || (/^zh/i.test(navigator.language) ? 'zh' : 'en'));
document.querySelectorAll('[data-lang-set]').forEach(b => b.addEventListener('click', () => lang(b.dataset.langSet, true)));

t = 3; new ResizeObserver(size).observe(cv); size();
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(cv);
show(Math.max(0, VIEWS.indexOf(q.get('view'))), true);
