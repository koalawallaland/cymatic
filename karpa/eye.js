// The big shoujo eye from the Spooky Action page (fieldnotes/spooky-action/), sized for the patch:
// same lids, lashes, iris, star and heart, without the crease line, which smudges at this size. eyeSVG() is a plain function so tools/karpa-patch can draw it too.
const lerp = (a, b, o) => a + (b - a) * o, F = v => v.map(n => n.toFixed(1)).join(',');
const starD = (x, y, s) => `M${x} ${y - s}Q${x + s * .16} ${y - s * .16} ${x + s} ${y}Q${x + s * .16} ${y + s * .16} ${x} ${y + s}Q${x - s * .16} ${y + s * .16} ${x - s} ${y}Q${x - s * .16} ${y - s * .16} ${x} ${y - s}Z`;
const heartD = (x, y, s) => `M${x} ${y + s * .9}C${x - s * 1.4} ${y - s * .1} ${x - s * .6} ${y - s * 1.1} ${x} ${y - s * .35}C${x + s * .6} ${y - s * 1.1} ${x + s * 1.4} ${y - s * .1} ${x} ${y + s * .9}Z`;
const INK = '#241030', EDGE = '#ffe9f8', OPEN = 'M22 40C70 8 140-2 182 26C198 70 186 140 116 168C66 178 30 156 22 124C14 98 14 66 22 40Z';
const IRIS = [[250, 62, 27], [248, 100, 68], [266, 100, 80], [320, 100, 91]];
export const BOX = '-28 -52 280 252', REACH = [17, 10];
export const irisColors = off => IRIS.map(([h, s, l]) => `hsl(${((h + off) % 360).toFixed(0)}, ${s}%, ${l}%)`);
export const eyeDefs = (off = 60) => `<radialGradient id="keGlow"><stop offset="0" stop-color="#fff6fd" stop-opacity=".95"/><stop offset=".55" stop-color="#ffb8ee" stop-opacity=".6"/><stop offset="1" stop-color="#ffb8ee" stop-opacity="0"/></radialGradient>
<linearGradient id="keIris" x1="0" y1="0" x2="0" y2="1">${irisColors(off).map((c, i) => `<stop offset="${[0, .45, .8, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
<linearGradient id="keWhite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb8ff"/><stop offset=".45" stop-color="#fff"/></linearGradient>
<radialGradient id="kePupil" cx=".4" cy=".35"><stop offset="0" stop-color="#5a3a8a"/><stop offset="1" stop-color="#160b2a"/></radialGradient>
<filter id="keBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter><clipPath id="keOpen"><path d="${OPEN}"/></clipPath>`;

// o: 1 open, 0 shut. gx, gy: where the iris sits.
export function eyeSVG(o = 1, gx = 0, gy = 0) {
  const LO = [[22, 40], [70, 8], [140, -2], [182, 26]], LC = [[24, 132], [66, 174], [140, 172], [184, 118]];
  const lid = LO.map((p, i) => [lerp(LC[i][0], p[0], o), lerp(LC[i][1], p[1], o)]);
  const P = t => { const m = 1 - t; return [0, 1].map(i => m * m * m * lid[0][i] + 3 * m * m * t * lid[1][i] + 3 * m * t * t * lid[2][i] + t * t * t * lid[3][i]); };
  const D = t => { const a = P(Math.max(0, t - .01)), b = P(Math.min(1, t + .01)), x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
  const up = (t, w) => { const p = P(t), d = D(t); return [p[0] + d[1] * w, p[1] - d[0] * w]; };
  const th = t => 14 * (t < .12 ? .25 + t / .16 : 1) + 10 * t;
  const lidP = `M${F(lid[0])}C${F(lid[1])} ${F(lid[2])} ${F(lid[3])}`, T = [...Array(29)].map((_, i) => i / 28);
  const band = `M${T.map(t => F(P(t))).join('L')}L${T.map(t => F(up(t, th(t)))).reverse().join('L')}Z`;
  const strand = (b, dir, len, wid, curl) => {
    const n = [-dir[1], dir[0]], tip = [b[0] + dir[0] * len, b[1] + dir[1] * len], c = [b[0] + dir[0] * len * .5 + n[0] * len * curl, b[1] + dir[1] * len * .5 + n[1] * len * curl];
    return `<path d="M${F([b[0] - n[0] * wid / 2, b[1] - n[1] * wid / 2])}Q${F(c)} ${F(tip)}Q${F([c[0] + n[0] * wid * .35, c[1] + n[1] * wid * .35])} ${F([b[0] + n[0] * wid / 2, b[1] + n[1] * wid / 2])}Z" fill="${INK}"/>`;
  };
  const lashes = [[1, .2, 38, 14], [1, .72, 31, 12.5], [.86, 1.2, 23, 10]].map(([t, a, len, wid]) => {
    const d = D(t), v = [d[0] * Math.cos(a) + d[1] * Math.sin(a), d[1] * Math.cos(a) - d[0] * Math.sin(a)];
    return strand(up(t, th(t) * .5), v, len * (.55 + .45 * o), wid, -.24);
  }).join('');
  const low = `<path d="M184 104C178 136 156 160 126 168" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round" opacity=".9"/>${strand([183, 112], [.85, .52], 15, 6, .2)}${strand([176, 134], [.7, .72], 12, 5, .2)}`;
  const iris = `<g class="iris" transform="translate(${gx.toFixed(1)} ${gy.toFixed(1)})"><ellipse cx="100" cy="98" rx="60" ry="74" fill="url(#keIris)"/>
<g clip-path="url(#keRound)" filter="url(#keBlur)"><ellipse cx="78" cy="92" rx="18" ry="26" fill="#ff8fcf" opacity=".6"/><ellipse cx="122" cy="124" rx="20" ry="16" fill="#8af0cf" opacity=".55"/><ellipse cx="100" cy="144" rx="30" ry="14" fill="#fff3b0" opacity=".75"/></g>
<ellipse cx="100" cy="102" rx="40" ry="52" fill="none" stroke="#fff" stroke-width="2" opacity=".22"/><ellipse cx="100" cy="100" rx="17" ry="26" fill="url(#kePupil)"/><ellipse cx="100" cy="98" rx="59" ry="73" fill="none" stroke="#1e1250" stroke-width="3.5" opacity=".7"/>
<ellipse cx="130" cy="138" rx="22" ry="9" transform="rotate(-25 130 138)" fill="#fff" opacity=".32"/><ellipse cx="76" cy="70" rx="15" ry="22" transform="rotate(-18 76 70)" fill="#fff"/><circle cx="124" cy="64" r="8" fill="#fff"/><path d="${starD(112, 122, 14)}" fill="#fff" stroke="#ff9b4a" stroke-width="2.2" stroke-linejoin="round"/><circle cx="72" cy="128" r="4" fill="#fff"/><path d="${heartD(130, 90, 6)}" fill="#fff" opacity=".9"/></g>`;
  return `<defs><clipPath id="keLid"><path d="${lidP}L240 ${lid[3][1].toFixed(1)}V260H-40V${lid[0][1].toFixed(1)}Z"/></clipPath><clipPath id="keRound"><ellipse cx="100" cy="98" rx="60" ry="74"/></clipPath></defs><ellipse cx="106" cy="78" rx="126" ry="112" fill="url(#keGlow)" opacity=".6"/>
<g fill="${EDGE}" stroke="${EDGE}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="${OPEN}"/><path d="${band}"/>${(low + lashes).replace(/ (fill|stroke|stroke-width|stroke-linecap|opacity)="[^"]*"/g, "")}</g>
<g clip-path="url(#keOpen)"><g clip-path="url(#keLid)"><path d="${OPEN}" fill="url(#keWhite)"/>${iris}<path d="${lidP}" fill="none" stroke="#5b3fb0" stroke-width="30" opacity=".22"/></g></g>
<path d="M182 26C198 70 186 140 116 168C66 178 30 156 22 124C14 98 14 66 22 40" fill="none" stroke="${INK}" stroke-width="2" opacity="${(.15 + .3 * o).toFixed(2)}"/>${low}<path d="${band}" fill="${INK}"/>${lashes}`;
}

// Puts the eye in an <svg>: it eases toward the pointer or last tap, blinks by itself and when pressed.
export function watch(svg) {
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  svg.setAttribute('viewBox', BOX); svg.innerHTML = `<defs>${eyeDefs()}</defs><g></g>`;
  const body = svg.lastElementChild, stops = svg.querySelectorAll('#keIris stop');
  let o = 1, x = 0, y = 0, tx = 0, ty = 0, busy = false, going = false, seen = true;
  const draw = () => { body.innerHTML = eyeSVG(o, x, y); };
  const step = () => {
    x += (tx - x) * .22; y += (ty - y) * .22; going = Math.hypot(tx - x, ty - y) > .15;
    if (!going) { x = tx; y = ty; }
    if (busy) { if (going) requestAnimationFrame(step); return; } // the blink is drawing this frame
    draw(); if (going) requestAnimationFrame(step);
  };
  const look = e => {
    if (still.matches || !seen) return;
    const b = svg.getBoundingClientRect(), dx = e.clientX - (b.left + b.width * .46), dy = e.clientY - (b.top + b.height * .6), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200);
    tx = dx / d * REACH[0] * k; ty = dy / d * REACH[1] * k;
    if (!going) { going = true; requestAnimationFrame(step); }
  };
  const blink = twice => {
    if (busy || still.matches) return; busy = true; const t0 = performance.now();
    const f = now => { const p = Math.max(0, now - t0) / 170; o = p < .5 ? 1 - p * 2 : Math.min(1, (p - .5) * 2); draw(); if (p < 1) requestAnimationFrame(f); else { busy = false; if (twice) setTimeout(blink, 120); } };
    requestAnimationFrame(f);
  };
  draw();
  addEventListener('pointermove', look, { passive: true }); addEventListener('pointerdown', look, { passive: true });
  svg.addEventListener('click', () => blink()); svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) blink(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(r => { seen = r.at(-1).isIntersecting; }).observe(svg);
  setInterval(() => { if (seen && !document.hidden && Math.random() < .16) blink(Math.random() < .2); }, 700);
  setInterval(() => { if (seen && !document.hidden && !still.matches) irisColors(24 + 44 * Math.cos(performance.now() / 5000)).forEach((c, i) => stops[i].setAttribute('stop-color', c)); }, 100);
  return { blink, get gaze() { return [x, y]; }, get open() { return o; } };
}
