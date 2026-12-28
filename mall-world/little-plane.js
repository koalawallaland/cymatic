// little-plane.js: a small four-seat touring plane, drawn from scratch in code. No model file and no picture files.
// Metres, origin on the ground under the wing, nose toward +z, so the pilot's left is +x. Pass three in as T.
//   const p = makeLittlePlane(T, { night: true }); scene.add(p.root); p.spin(1); each frame: p.update(t, dt)
// Windows, door and stripes are cut into the curved skin itself, so their edges stay sharp at any distance.
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Hull stations, nose to tail: z, half width, belly, widest line, top, lower and upper squareness (2 is an ellipse).
const HULL = [
  [2.13, .13, 1.06, 1.18, 1.30, 2, 2], [2.12, .24, .985, 1.175, 1.355, 2.2, 2.2], [2.06, .345, .905, 1.17, 1.41, 2.4, 2.4], [1.90, .42, .825, 1.17, 1.45, 2.6, 2.5], [1.50, .49, .73, 1.17, 1.495, 2.8, 2.6], [1.03, .54, .66, 1.18, 1.535, 2.8, 2.6],
  [.92, .55, .65, 1.18, 1.56, 2.8, 2.6], [.55, .572, .63, 1.19, 1.80, 2.8, 2.6], [.20, .585, .61, 1.20, 1.975, 2.8, 2.6], [-.15, .59, .605, 1.20, 2.04, 2.8, 2.6], [-.70, .58, .61, 1.20, 2.035, 2.8, 2.6], [-1.25, .54, .64, 1.20, 1.95, 2.7, 2.5], [-1.75, .465, .70, 1.20, 1.815, 2.6, 2.4],
  [-2.50, .345, .85, 1.24, 1.67, 2.4, 2.2], [-3.40, .21, 1.06, 1.31, 1.575, 2.2, 2.1], [-4.10, .105, 1.24, 1.37, 1.52, 2, 2], [-4.42, .045, 1.335, 1.405, 1.475, 2, 2], [-4.47, .004, 1.40, 1.405, 1.41, 2, 2]];
const HUB = [0, 1.18, 2.2];
// A curve through the stations that never overshoots them.
function curve(col) {
  const y = HULL.map(r => r[col]), n = y.length, d = y.slice(1).map((v, i) => v - y[i]), m = y.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return u => { const i = Math.min(n - 2, Math.max(0, Math.floor(u))), k = clamp(u - i), a = k * k, b = a * k; return (2 * b - 3 * a + 1) * y[i] + (b - 2 * a + k) * m[i] + (3 * a - 2 * b) * y[i + 1] + (b - a) * m[i + 1]; };
}
const [hz, hw, hb, hm, ht, hl, hu] = [0, 1, 2, 3, 4, 5, 6].map(curve);
const hullAt = (u, a) => { const c = Math.cos(a), s = Math.sin(a), n = s < 0 ? hl(u) : hu(u), r = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n), m = hm(u); return [hw(u) * r * c, m + (s < 0 ? m - hb(u) : ht(u) - m) * r * s, hz(u)]; };
const hullU = z => { let a = 0, b = HULL.length - 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; hz(m) > z ? a = m : b = m; } return (a + b) / 2; };

// A surface point: place, normal, texture spot. `hold` keeps v inside 0..1 where a skin ends in a sharp edge.
function skin(at, uv, out, hold) {
  const s = (u, v) => { const e = 1e-3, p = at(u, v), va = hold ? Math.max(0, v - e) : v - e, vb = hold ? Math.min(1, v + e) : v + e, ua = u - e, ub = u + e; let n = unit(cross(sub(at(u, vb), at(u, va)), sub(at(ub, v), at(ua, v)))); if (dot(n, out(p, u, v)) < 0) n = n.map(x => -x); return { u, v, p, n, uv: uv(u, v, p) }; }; s.at = at; return s;
}
function sheet(s, us, vs) { const g = us.map(u => vs.map(v => s(u, v))), o = []; for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const a = g[i][j], b = g[i + 1][j], c = g[i + 1][j + 1], d = g[i][j + 1]; (i + j) % 2 ? o.push([a, b, c], [a, c, d]) : o.push([a, b, d], [b, c, d]); } return o; }
// Cuts triangles along f = 0 and slides the new corners onto the true surface. Returns [below zero, the rest].
function cut(tris, f, s) {
  const lo = [], hi = [], seen = new Map(), val = new Map(), F = v => { let x = val.get(v); if (x === undefined) val.set(v, x = f(v.p) || 1e-9); return x; };
  const edge = (a, b) => { if (F(a) > 0) [a, b] = [b, a]; let m = seen.get(a); if (!m) seen.set(a, m = new Map()); if (m.has(b)) return m.get(b); let x = 0, y = 1; for (let i = 0; i < 9; i++) { const k = (x + y) / 2; f(s.at(mix(a.u, b.u, k), mix(a.v, b.v, k))) < 0 ? x = k : y = k; } const k = (x + y) / 2, v = s(mix(a.u, b.u, k), mix(a.v, b.v, k)); m.set(b, v); return v; };
  for (const t of tris) { const n = t.filter(v => F(v) < 0).length; if (n === 0 || n === 3) { (n ? lo : hi).push(t); continue; }
    const i = t.findIndex(v => F(v) < 0 === (n === 1)), a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], p = edge(a, b), q = edge(a, c), [one, two] = n === 1 ? [lo, hi] : [hi, lo];
    // where the line bends inside this triangle, add one more corner on the bend
    const mu = (p.u + q.u) / 2, mv = (p.v + q.v) / 2, fm = f(s.at(mu, mv)); if (Math.abs(fm) < .0012) { one.push([a, p, q]); two.push([p, b, c], [p, c, q]); continue; }
    const [tu, tv] = fm < 0 === (n === 1) ? [(b.u + c.u) / 2, (b.v + c.v) / 2] : [a.u, a.v]; let x = 0, y = 1; for (let i = 0; i < 8; i++) { const k = (x + y) / 2; f(s.at(mix(mu, tu, k), mix(mv, tv, k))) < 0 === fm < 0 ? x = k : y = k; }
    const m = s(mix(mu, tu, x), mix(mv, tv, x)); one.push([a, p, m], [a, m, q]); two.push([p, b, m], [b, c, m], [c, q, m]); }
  return [lo, hi];
}
// Signed distance to a rounded polygon in the side view (z, y). Negative is inside.
function roundPoly(pts, r) {
  const n = pts.length, area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), w = area < 0 ? [...pts].reverse() : pts;
  const E = w.map((p, i) => { const q = w[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l; return [nx, ny, nx * p[0] + ny * p[1] - r]; });
  const V = E.map((e, i) => { const g = E[(i + n - 1) % n], D = g[0] * e[1] - g[1] * e[0]; return [(g[2] * e[1] - g[1] * e[2]) / D, (g[0] * e[2] - g[2] * e[0]) / D]; });
  return (x, y) => { let m = -1e9, d = 1e9; for (let i = 0; i < n; i++) { m = Math.max(m, E[i][0] * x + E[i][1] * y - E[i][2]); const a = V[i], b = V[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1], k = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey)); d = Math.min(d, Math.hypot(x - a[0] - ex * k, y - a[1] - ey * k)); } return (m < 0 ? m : d) - r; };
}
const SCREEN = roundPoly([[1.02, 1.633], [.62, 1.50], [.24, 1.90], [.13, 2.2], [1.02, 2.2]], .06), WIN1 = roundPoly([[.455, 1.485], [-.33, 1.475], [-.33, 1.88], [.10, 1.88]], .10), WIN2 = roundPoly([[-.45, 1.475], [-1.40, 1.49], [-1.08, 1.84], [-.45, 1.88]], .12), DOOR = roundPoly([[.56, .93], [-.41, .93], [-.41, 1.95], [.06, 1.95], [.56, 1.45]], .09);

// Wings and tail: one aerofoil routine. st(s) gives the leading edge, chord, thickness and the way "up" points.
const foilAt = (st, camber = 0) => (s, v) => { const { le, c, t, up } = st(s), th = v * 2 * PI, x = (1 + Math.cos(th)) / 2, y = 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4) * (th < PI ? 1 : -1) + camber * 4 * x * (1 - x); return [le[0] + up[0] * y * c, le[1] + up[1] * y * c, le[2] - x * c]; };
const SPAN = 4.55, DIH = Math.tan(6.2 * PI / 180);
const wingAt = side => foilAt(s => { const x = mix(.3, SPAN, s), g = smooth(1.05, .42, x), e = Math.sqrt(clamp(1 - ((x - SPAN + .13) / .13) ** 2 * (x > SPAN - .13))); return { le: [side * x, .735 + (x - .5) * DIH, .78 + g * .22 - (1 - e) * .05], c: 1.6 + g * .22 - (1 - e) * .08, t: .145 * mix(.04, 1, e) + g * .01, up: unit([-side * DIH, 1, 0]) }; }, .018);
const foilV = (x, under) => { const v = Math.acos(clamp(x * 2 - 1, -1, 1)) / (2 * PI); return under ? 1 - v : v; };
const tailAt = side => foilAt(s => { const x = mix(.02, 1.52, s), e = Math.sqrt(clamp(1 - ((x - 1.45) / .07) ** 2 * (x > 1.45))); return { le: [side * x, 1.415, -3.70 - x * .05 - (1 - e) * .04], c: .76 - x * .06 - (1 - e) * .06, t: .10 * mix(.05, 1, e), up: [0, 1, 0] }; });
const finAt = foilAt(s => { const y = mix(1.40, 2.36, s), k = smooth(1.86, 1.42, y), e = Math.sqrt(clamp(1 - ((y - 2.29) / .07) ** 2 * (y > 2.29))), z = -3.22 - (y - 1.45) * .86 + k * k * .5 - (1 - e) * .06, te = -4.33 - (y - 1.45) * .22; return { le: [0, y, z], c: z - te - (1 - e) * .02, t: .095 * mix(.05, 1, e) * mix(1, .7, k), up: [1, 0, 0] }; });

// Panel lines and rivets, used as tint and as relief. Rows: hull 0..0.5, wing top 0.5..0.7, wing underside 0.7..0.9, tail 0.9..1.
const hullUV = (u, a, p) => { let k = (a + PI / 2) / PI; k = k > 1 ? 2 - k : k; return [(p[2] + 4.6) / 7.2, .01 + k * .48]; };
const wingUV = (s, v) => { const x = (1 + Math.cos(v * 2 * PI)) / 2; return [mix(.3, SPAN, s) / 4.7, (v < .5 ? .51 : .71) + x * .18]; }, tailUV = (s, v) => [.02 + s * .9, .91 + (1 + Math.cos(v * 2 * PI)) / 2 * .08];
const finUV = (s, v) => [.02 + s * .9, .91 + .08 * clamp(1 - (finAt(s, v)[2] - finAt(s, 0)[2]) / .86)];
function panelTexture(T) {
  if (typeof document === 'undefined') return null;
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const line = (x0, y0, x1, y1, a = .42, w = 2.2) => { g.strokeStyle = `rgba(74,66,96,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x0 * W, y0 * H); g.lineTo(x1 * W, y1 * H); g.stroke(); };
  const rivets = (x0, y0, x1, y1, step = 13) => { const dx = (x1 - x0) * W, dy = (y1 - y0) * H, n = Math.floor(Math.hypot(dx, dy) / step); g.fillStyle = 'rgba(88,80,112,.34)'; for (let i = 1; i < n; i++) { g.beginPath(); g.arc(x0 * W + dx * i / n, y0 * H + dy * i / n, 1.5, 0, 7); g.fill(); } };
  const seam = (x0, y0, x1, y1) => { line(x0, y0, x1, y1); const v = x0 === x1, o = v ? 6 / W : 6 / H; rivets(x0 + (v ? o : 0), y0 + (v ? 0 : o), x1 + (v ? o : 0), y1 + (v ? 0 : o)); };
  const Z = z => (z + 4.6) / 7.2;
  for (const z of [1.88, 1.0]) line(Z(z), 0, Z(z), .5, .5); line(Z(1.0), .335, Z(1.88), .335, .5); for (const z of [1.12, 1.44, 1.76]) { g.fillStyle = 'rgba(74,66,96,.5)'; g.fillRect(Z(z) * W - 6, .335 * H - 4, 12, 8); }
  for (const z of [-1.52, -2.2, -2.9, -3.55, -4.05]) seam(Z(z), .0, Z(z), .5); seam(Z(-4.05), .13, Z(1.0), .13); seam(Z(-4.05), .40, Z(-1.52), .40); rivets(Z(-1.5), .02, Z(1), .02);
  line(Z(-1.62), .20, Z(-2.0), .20, .5); line(Z(-1.62), .27, Z(-2.0), .27, .5); line(Z(-1.62), .20, Z(-1.62), .27, .5); line(Z(-2.0), .20, Z(-2.0), .27, .5);
  for (const y of [.51, .71]) { for (let x = .75; x < 4.5; x += .62) rivets(x / 4.7, y + .004, x / 4.7, y + .13, 11); for (const x of [1.35, 2.6, 4.42]) seam(x / 4.7, y, x / 4.7, y + .135); seam(.1, y + .055, .96, y + .055);
    line(.62 / 4.7, y + .137, 4.36 / 4.7, y + .137, .8, 2.6); for (const x of [.62, 2.58, 4.36]) line(x / 4.7, y + .137, x / 4.7, y + .19, .8, 2.6); for (let x = .8; x < 4.3; x += .2) line(x / 4.7, y + .143, x / 4.7, y + .19, .16, 3); }
  g.strokeStyle = 'rgba(74,66,96,.6)'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(1.75 / 4.7 * W, .545 * H, 12, 8, 0, 0, 7); g.stroke();
  line(0, .967, 1, .967, .75, 1.6); for (let x = .14; x < .9; x += .15) rivets(x, .912, x, .965, 9);
  const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t;
}
// Six round dials, 3 across and 2 down: airspeed, horizon, height, turn, compass, climb. Made-up faces, no maker's marks.
function dialTexture(T) {
  if (typeof document === 'undefined') return null;
  const S = 192, c = document.createElement('canvas'); c.width = S * 3; c.height = S * 2; const g = c.getContext('2d'); g.fillStyle = '#0d0b16'; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 6; i++) { g.save(); g.translate((i % 3 + .5) * S, (Math.floor(i / 3) + .5) * S); g.beginPath(); g.arc(0, 0, S * .49, 0, 7); g.clip(); const R = S * .44, ink = '#eafff6';
    if (i === 1) { g.save(); g.rotate(-.12); g.fillStyle = '#8f8bff'; g.fillRect(-S, -S, S * 2, S + 6); g.fillStyle = '#7a4668'; g.fillRect(-S, 6, S * 2, S); g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(-S, 6); g.lineTo(S, 6); for (const y of [-26, -12, 24]) { g.moveTo(-14, y); g.lineTo(14, y); } g.stroke(); g.restore(); g.strokeStyle = '#ffd27a'; g.lineWidth = 6; g.beginPath(); g.moveTo(-46, 6); g.lineTo(-16, 6); g.lineTo(0, 18); g.lineTo(16, 6); g.lineTo(46, 6); g.stroke(); g.restore(); continue; }
    const n = [12, 0, 10, 2, 12, 8][i]; for (let k = 0; k < n * 5; k++) { const a = k / (n * 5) * 2 * PI, m = k % 5 === 0; g.strokeStyle = ink; g.globalAlpha = m ? 1 : .5; g.lineWidth = m ? 4 : 2; g.beginPath(); g.moveTo(Math.sin(a) * R, -Math.cos(a) * R); g.lineTo(Math.sin(a) * R * (m ? .84 : .91), -Math.cos(a) * R * (m ? .84 : .91)); g.stroke(); } g.globalAlpha = 1;
    if (i === 0) for (const [a, b, q] of [[.6, 2.9, '#8affd6'], [2.9, 3.9, '#ffd27a'], [3.9, 4.1, '#ff4f7a']]) { g.strokeStyle = q; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, R * .78, a - PI / 2, b - PI / 2); g.stroke(); }
    if (i === 3) { g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-44, 6); g.lineTo(44, -6); g.moveTo(0, 0); g.lineTo(-2, -20); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 8, 48, .7, PI - .7); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(0, 56, 7, 0, 7); g.fill(); g.restore(); continue; }
    g.fillStyle = ink; g.font = '700 25px system-ui,sans-serif'; const words = i === 4 ? ['N', 'E', 'S', 'W'] : i === 2 ? ['0', '2', '4', '6', '8'] : i === 5 ? ['1', '2', '1', '2'] : ['4', '8', '12', '16']; words.forEach((w, k) => { const a = k / words.length * 2 * PI; g.fillText(w, Math.sin(a) * R * .62, -Math.cos(a) * R * .62); });
    const hand = (a, l, w, q = ink) => { g.save(); g.rotate(a); g.fillStyle = q; g.beginPath(); g.moveTo(-w, 10); g.lineTo(0, -l); g.lineTo(w, 10); g.fill(); g.restore(); }; hand([.5, 0, 1.1, 0, .6, -PI / 2][i], R * .86, 5, i === 4 ? '#ff8fc4' : ink); if (i === 2) hand(3.4, R * .52, 8); g.fillStyle = '#2a2440'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Collects triangles for one material and turns them into one mesh.
class Bin {
  constructor(T) { this.T = T; this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  // colour is a hex string or a function of the point; move shifts a vertex to [place, normal].
  tris(list, colour, move) {
    const T = this.T, fix = typeof colour === 'string' ? new T.Color(colour) : null, id = new Map();
    const vert = v => { let k = id.get(v); if (k !== undefined) return k; const [p, n] = move ? move(v) : [v.p, v.n], c = fix ?? colour(v.p); k = this.p.length / 3; this.p.push(...p); this.n.push(...n); this.uv.push(...v.uv); this.c.push(c.r, c.g, c.b); id.set(v, k); return k; };
    const P = this.p, N = this.n; for (const t of list) { const a = vert(t[0]), b = vert(t[1]), c = vert(t[2]), i = a * 3, j = b * 3, k = c * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z < 1e-16) continue; x * (N[i] + N[j] + N[k]) + y * (N[i + 1] + N[j + 1] + N[k + 1]) + z * (N[i + 2] + N[j + 2] + N[k + 2]) < 0 ? this.i.push(a, c, b) : this.i.push(a, b, c); }
    return this;
  }
  add(geo, colour, m) { const T = this.T, g = m ? geo.applyMatrix4(m) : geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, o = this.p.length / 3, c = new T.Color(colour), flip = m && m.determinant() < 0; for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.uv.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0); this.c.push(c.r, c.g, c.b); } const I = g.index ? Array.from(g.index.array) : [...Array(P.count).keys()]; for (let k = 0; k < I.length; k += 3) flip ? this.i.push(o + I[k], o + I[k + 2], o + I[k + 1]) : this.i.push(o + I[k], o + I[k + 1], o + I[k + 2]); geo.dispose(); return this; }
  mesh(mat, name, shadow = true) { const T = this.T, g = new T.BufferGeometry(), f = (a, n) => new T.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('color', f(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.name = name; m.castShadow = shadow; m.receiveShadow = shadow; return m; }
}

export function makeLittlePlane(T, { stripe, night = false } = {}) {
  const [PINK, LILAC, MINT] = Array.isArray(stripe) ? [stripe[0] ?? '#ff3f94', stripe[1] ?? stripe[0] ?? '#b79bff', stripe[2] ?? '#7cf2cd'] : [stripe ?? '#ff3f94', stripe ?? '#b79bff', '#7cf2cd'];
  const WHITE = '#fbf5ee', DARK = '#2b2836', RUBBER = '#1d1b22', HIDE = '#cdbfe6', HIDE2 = '#b7a5da', LINING = '#d9d0dd', STEEL = '#c9cad4';
  const bin = {}; for (const k of ['paint', 'glass', 'trim', 'metal', 'dials', 'doorPaint', 'doorGlass', 'doorTrim', 'prop', 'yoke']) bin[k] = new Bin(T);
  const M4 = () => new T.Matrix4(), V = (x, y, z) => new T.Vector3(x, y, z), at = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => M4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(...s));
  const rod = (b, a, c, r, col, seg = 8, r2 = r) => { const p = V(...a), q = V(...c), d = q.clone().sub(p); b.add(new T.CylinderGeometry(r2, r, d.length(), seg), col, M4().compose(p.add(q).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); };
  const tube = (b, pts, r, col, n = 14, seg = 6) => b.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, seg), col);
  const puff = (w, h, d, r, k = 3) => { const g = new T.BoxGeometry(w, h, d, k, k, k), P = g.attributes.position, N = g.attributes.normal, v = V(0, 0, 0), q = V(0, 0, 0); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const [a, l] of [['x', w], ['y', h], ['z', d]]) { const s = Math.round((v[a] / l + .5) * k); v[a] = s === 0 ? -l / 2 : s === k ? l / 2 : (s === 1 ? -1 : 1) * (l / 2 - r); if (k > 3) v[a] = clamp(v[a], -l / 2, l / 2); } q.set(clamp(v.x, r - w / 2, w / 2 - r), clamp(v.y, r - h / 2, h / 2 - r), clamp(v.z, r - d / 2, d / 2 - r)); v.sub(q); if (v.lengthSq() < 1e-12) v.fromBufferAttribute(N, i); v.normalize(); N.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, r); P.setXYZ(i, q.x, q.y, q.z); } return g; };

  // ---- hull
  const hull = skin(hullAt, hullUV, (p, u) => [p[0], p[1] - hm(clamp(u, 0, HULL.length - 1)), u < 1.6 ? .3 : 0]);
  const us = [...new Set([0, .5, 1, 1.35, 1.7, 2, 2.4, 2.8, ...[1.7, 1.45, 1.2, 1.0, .92].map(hullU), ...Array.from({ length: 25 }, (_, i) => hullU(.85 - i * .1)), ...[-1.75, -2.05, -2.4, -2.8, -3.2, -3.6, -3.95, -4.2, -4.35, -4.42].map(hullU), HULL.length - 1])].sort((a, b) => a - b), half = [-90, -70, -52, -36, -22, -10, 0, 8, 16, 23, 30, 37, 44, 51, 58, 66, 74, 82, 90].map(d => d / 180 * PI), as = [...half, ...half.slice(0, -1).reverse().map(a => PI - a)];
  let body = sheet(hull, us, as), bit;
  // air intakes in the nose
  const intake = p => p[2] < 1.98 ? 1 : Math.min(Math.hypot((Math.abs(p[0]) - .235) / 1.25, p[1] - 1.215) - .062, Math.hypot(Math.max(0, Math.abs(p[0]) - .07), p[1] - .975) - .036);
  [bit, body] = cut(body, intake, hull); bin.trim.tris(bit, '#15131a', v => [[v.p[0], v.p[1], v.p[2] - .012], v.n]); [bit, body] = cut(body, p => intake(p) - .011, hull); bin.metal.tris(bit, STEEL);
  const PANES = [SCREEN, WIN1, WIN2], panes = p => Math.min(...PANES.map(f => f(p[2], p[1]))), dz = p => p[0] > 0 ? 1 : DOOR(p[2], p[1]);
  let glass = [], seal = [], gap; for (const f of PANES) { let g, e; [g, body] = cut(body, p => f(p[2], p[1]), hull); glass.push(...g); [e, body] = cut(body, p => f(p[2], p[1]) - .016, hull); seal.push(...e); }
  const parts = l => cut(l, dz, hull);
  let [gIn, gOut] = parts(glass); bin.doorGlass.tris(gIn, '#ffffff'); bin.glass.tris(gOut, '#ffffff');
  let [sIn, sOut] = parts(seal); bin.doorTrim.tris(sIn, DARK); bin.trim.tris(sOut, DARK);
  // stripes: pink fading to lilac, a gap of white, then a thin mint line; both taper toward the tail
  const waist = z => 1.255 + smooth(1.2, 2.1, z) * -.02 + smooth(-1.2, -4.4, z) * .165, fat = z => mix(.105, .035, smooth(-.6, -4.2, z)) * mix(.8, 1, smooth(2.1, 1.2, z)), pink = new T.Color(PINK), lilac = new T.Color(LILAC), fade = p => pink.clone().lerp(lilac, smooth(1.7, -3.4, p[2]));
  const lines = [[p => waist(p[2]) - fat(p[2]) * .5 - .030, WHITE], [p => waist(p[2]) - fat(p[2]) * .5 - .014, MINT], [p => waist(p[2]) - fat(p[2]) * .5, WHITE], [p => waist(p[2]) + fat(p[2]) * .5, fade], [null, WHITE]];
  const near = t => t.every(v => v.p[2] < .93 && v.p[2] > -1.56 && v.p[1] > .70), lin = parts(body.filter(near));
  for (const [level, col] of lines) { let part = body; if (level) [part, body] = cut(body, p => p[1] - level(p), hull);
    let [inn, out] = parts(part); bin.doorPaint.tris(inn, col); [gap, out] = cut(out, p => dz(p) - .007, hull); bin.trim.tris(gap, DARK); bin.paint.tris(out, col); }
  // the lining sits 28 mm inside the skin and turns out to meet the glass, so no daylight shows between them
  const inside = v => { const k = .028 * clamp(panes(v.p) / .016, .1, 1); return [v.p.map((x, i) => x - v.n[i] * k), v.n.map(x => -x)]; };
  for (const [b, l, e] of [[bin.doorTrim, lin[0], sIn], [bin.trim, lin[1], sOut]]) { const [lo, hi] = cut(l, p => p[1] - 1.40, hull); b.tris(lo, HIDE2, inside).tris(hi, LINING, inside).tris(e, DARK, inside); }

  // ---- wings, tail, fin
  const spanS = [0, .06, .13, .2, .4, .62, .82, .955, .968, .978, .987, .994, .998, 1], ring = n => Array.from({ length: n + 1 }, (_, i) => i / n), facing = (p, s, v) => [0, Math.abs(v - .5) < .12 ? 0 : v < .5 ? 1 : -1, Math.abs(v - .5) < .12 ? 1 : 0];
  for (const side of [1, -1]) { const s = skin(wingAt(side), wingUV, facing, true); let w = sheet(s, spanS, ring(24));
    if (side < 0) { const f = roundPoly([[.40, .56], [.98, .56], [.98, -.50], [.40, -.50]], .06), walk = p => p[1] < .735 + (-p[0] - .5) * DIH + .02 ? 1 : f(-p[0], p[2]); let pad; [pad, w] = cut(w, walk, s); bin.trim.tris(pad, '#4a4656'); }
    bin.paint.tris(w, WHITE); const h = skin(tailAt(side), tailUV, facing, true); bin.paint.tris(sheet(h, [0, .3, .65, .95, .97, .985, .995, 1], ring(16)), WHITE); }
  const fin = skin(finAt, finUV, (p, s, v) => { const f = facing(p, s, v); return [f[1], 0, f[2]]; }, true); let f = sheet(fin, [0, .06, .12, .2, .3, .42, .6, .8, .925, .945, .965, .98, .993, 1], ring(18));
  const lean = p => p[1] - (p[2] + 4) * .30; for (const [l, c] of [[1.905, WHITE], [1.922, MINT], [1.94, WHITE], [2.10, p => pink.clone().lerp(lilac, smooth(-3.7, -4.5, p[2]))]]) { let a; [a, f] = cut(f, p => lean(p) - l, fin); bin.paint.tris(a, c); } bin.paint.tris(f, WHITE);

  // ---- landing gear: small wheels on oleo legs
  const wheel = (x, z, r, w) => { const P = [[r * .52, -w * .42], [r * .72, -w * .5], [r * .92, -w * .44], [r, -w * .2], [r, w * .2], [r * .92, w * .44], [r * .72, w * .5], [r * .52, w * .42]].map(q => new T.Vector2(...q)); bin.trim.add(new T.LatheGeometry(P, 22), RUBBER, at(x, r, z, 0, 0, PI / 2)); for (const s of [1, -1]) { bin.metal.add(new T.CylinderGeometry(r * .3, r * .54, w * .12, 16), '#e9e6ee', at(x + s * w * .36, r, z, 0, 0, -s * PI / 2)); bin.metal.add(new T.CylinderGeometry(r * .13, r * .15, w * .14, 8), '#8d8a98', at(x + s * w * .45, r, z, 0, 0, -s * PI / 2)); } };
  for (const s of [1, -1]) { const x = s * 1.55; wheel(x, -.22, .205, .15); const o = x - s * .135; rod(bin.paint, [o, .80, -.16], [o, .50, -.18], .048, WHITE, 12, .042); rod(bin.metal, [o, .52, -.18], [o, .20, -.22], .027, STEEL, 10); rod(bin.metal, [o, .205, -.22], [x, .205, -.22], .024, '#8d8a98'); rod(bin.metal, [o, .50, -.23], [o, .36, -.31], .011, '#8d8a98', 6); rod(bin.metal, [o, .36, -.31], [o, .23, -.25], .011, '#8d8a98', 6); bin.metal.add(new T.CylinderGeometry(.075, .075, .02, 14), '#77747f', at(o + s * .035, .205, -.22, 0, 0, PI / 2)); tube(bin.trim, [[o + s * .02, .56, -.14], [o + s * .06, .40, -.10], [o + s * .035, .25, -.17]], .006, RUBBER, 8, 4); }
  wheel(0, 1.52, .18, .13); rod(bin.metal, [0, .80, 1.44], [0, .44, 1.49], .034, STEEL, 12); for (const s of [1, -1]) rod(bin.metal, [s * .083, .42, 1.49], [s * .083, .18, 1.52], .017, '#e9e6ee', 8); bin.metal.add(puff(.21, .05, .07, .02), '#e9e6ee', at(0, .43, 1.49)); rod(bin.metal, [-.1, .18, 1.52], [.1, .18, 1.52], .014, '#8d8a98', 8); rod(bin.metal, [0, .62, 1.42], [0, .5, 1.35], .01, '#8d8a98', 6); rod(bin.metal, [0, .5, 1.35], [0, .42, 1.45], .01, '#8d8a98', 6);

  // ---- small outside parts
  rod(bin.metal, [.2, .80, 1.35], [.2, .60, 1.24], .032, '#9b8f90', 12); rod(bin.trim, [.2, .61, 1.245], [.2, .597, 1.238], .026, '#17151b', 12);
  rod(bin.paint, [2.35, .87, .1], [2.35, .775, .06], .012, WHITE, 8); rod(bin.metal, [2.35, .775, .02], [2.35, .775, .24], .009, STEEL, 8);
  const vane = (x, y, z, h, l) => bin.paint.add(new T.CylinderGeometry(.012, .03, h, 8), WHITE, at(x, y + h / 2, z, -.35, 0, 0, [.5, 1, l])); vane(0, 2.025, -.62, .2, 2); vane(0, 1.77, -1.88, .13, 2);
  rod(bin.metal, [-.585, 1.33, -.30], [-.585, 1.33, -.17], .011, STEEL, 8); bin.metal.add(new T.CylinderGeometry(.022, .022, .012, 12), STEEL, at(.578, 1.33, -.3, 0, 0, PI / 2));
  tube(bin.metal, [[-.46, .66, -1.02], [-.56, .5, -1.04], [-.72, .47, -1.05], [-.8, .48, -1.05]], .012, STEEL, 8, 6); rod(bin.metal, [0, 1.32, -4.2], [0, 1.24, -4.24], .01, STEEL, 6);
  // lamp glasses: red on the left tip, green on the right, clear at the tail, red beacon on the fin, landing lamp under the spinner
  const lampAt = [[1, '#ff2b3f'], [-1, '#22e27a']].map(([s, c]) => { const x = s * (SPAN - .035), y = .735 + (SPAN - .5) * DIH + .02; bin.metal.add(new T.SphereGeometry(.05, 10, 6), STEEL, at(x - s * .012, y, .60, 0, 0, 0, [.7, .6, 1.5])); bin.trim.add(new T.SphereGeometry(.044, 12, 8), c, at(x + s * .018, y, .625, 0, 0, 0, [.8, .7, 1.3])); return [[x + s * .05, y, .65], c, .5]; });
  bin.trim.add(new T.SphereGeometry(.028, 10, 8), '#fff6e6', at(0, 1.405, -4.475)); bin.trim.add(new T.SphereGeometry(.034, 10, 8), '#ff4650', at(0, 2.375, -4.36, 0, 0, 0, [.8, 1.1, 1])); lampAt.push([[0, 1.405, -4.52], '#fff0d8', .36], [[0, 2.40, -4.36], '#ff3a4a', .6]);

  // ---- cabin
  const disc = (z, y0, scale, col, dir) => { const u = hullU(z), P = Array.from({ length: 32 }, (_, i) => { const p = hullAt(u, i / 32 * 2 * PI); return { p: [p[0] * scale, Math.max(y0, mix(1.25, p[1], scale)), z], n: [0, 0, dir], uv: [0, 0] }; }), c = { p: [0, 1.25, z], n: [0, 0, dir], uv: [0, 0] }; bin.trim.tris(P.map((p, i) => [c, p, P[(i + 1) % 32]]), col); };
  disc(-1.54, .76, .95, HIDE2, 1); disc(.90, .76, .965, '#3a3548', -1);
  const plate = (y, z0, z1, n, col) => { const P = Array.from({ length: n + 1 }, (_, i) => { const z = mix(z0, z1, i / n), u = hullU(z); const d = y > hm(u) ? 1 : -1; let w = .02; for (let k = 90; k >= 0; k--) { const q = hullAt(u, d * k / 180 * PI); if ((q[1] - y) * d < 0) break; w = q[0]; } return [-1, 1].map(s => ({ p: [s * (w - .012), y, z], n: [0, 1, 0], uv: [0, 0] })); }); bin.trim.tris(P.slice(1).flatMap((b, i) => [[P[i][0], P[i][1], b[0]], [P[i][1], b[1], b[0]]]), col); return P[n][1].p[0]; };
  plate(.79, .9, -1.54, 10, '#7d70a0'); const lip = plate(1.498, .86, .57, 6, DARK);
  const PZ = .60; bin.trim.add(puff(lip * 2 - .03, .30, .05, .02), '#575070', at(0, 1.33, PZ + .035)); bin.trim.add(puff(lip * 2 - .01, .022, .04, .01), DARK, at(0, 1.489, .582)); bin.trim.add(puff(.2, .24, .03, .012), '#25222f', at(-.09, 1.33, PZ + .008));
  for (let i = 0; i < 3; i++) { bin.trim.add(puff(.17, .05, .02, .006), '#4a4560', at(-.09, 1.41 - i * .066, PZ - .008)); for (const s of [1, -1]) bin.metal.add(new T.CylinderGeometry(.011, .011, .018, 8), STEEL, at(-.09 + s * .065, 1.41 - i * .066, PZ - .024, PI / 2)); }
  bin.trim.add(puff(.2, .12, .02, .008), '#554d6c', at(-.32, 1.36, PZ + .006)); for (const [x, c] of [[-.04, '#16141c'], [0, PINK], [.04, '#e0454f']]) { rod(bin.metal, [x - .02, 1.185, PZ + .02], [x - .02, 1.18, PZ - .07], .006, STEEL, 6); bin.trim.add(new T.SphereGeometry(.016, 8, 6), c, at(x - .02, 1.18, PZ - .078)); }
  for (let i = 0; i < 6; i++) { const cx = .375 - (i % 3) * .125, cy = 1.40 - Math.floor(i / 3) * .125, g = new T.CircleGeometry(.053, 24), U = g.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, (i % 3 + U.getX(k)) / 3, (1 - Math.floor(i / 3) + U.getY(k)) / 2); bin.dials.add(g, '#ffffff', at(cx, cy, PZ + .001, 0, PI)); bin.trim.add(new T.TorusGeometry(.056, .007, 4, 18), '#15131b', at(cx, cy, PZ)); }
  for (const x of [.26, -.26]) {
    bin.trim.add(puff(.44, .15, .47, .055), HIDE, at(x, .985, -.10, -.08)); bin.trim.add(puff(.38, .10, .40, .02), '#554b70', at(x, .87, -.12)); bin.trim.add(puff(.43, .60, .13, .055), HIDE, at(x, 1.31, -.385, -.17)); bin.trim.add(puff(.26, .46, .05, .024), HIDE2, at(x, 1.32, -.322, -.17)); bin.trim.add(puff(.26, .04, .32, .018), HIDE2, at(x, 1.052, -.09, -.08)); for (const s of [1, -1]) rod(bin.metal, [x + s * .16, .79, .1], [x + s * .16, .79, -.34], .012, STEEL, 6);
  }
  { const b = bin.yoke; rod(b, [0, -.005, .19], [0, .005, 0], .013, STEEL, 8); tube(b, [[-.125, .095, -.015], [-.14, .04, -.015], [-.10, -.005, -.01], [0, 0, -.005], [.10, -.005, -.01], [.14, .04, -.015], [.125, .095, -.015]], .0135, '#1b1922', 18, 6); b.add(puff(.07, .055, .03, .012), '#1b1922', at(0, 0, -.01)); }
  bin.trim.add(puff(.98, .15, .44, .055), HIDE, at(0, .97, -1.05, -.06)); bin.trim.add(puff(.96, .55, .13, .055), HIDE, at(0, 1.27, -1.33, -.2)); bin.trim.add(puff(.03, .40, .05, .012), HIDE2, at(0, 1.28, -1.27, -.2));
  bin.doorTrim.add(puff(.03, .05, .34, .014), HIDE, at(-.535, 1.24, -.02)); rod(bin.doorTrim, [-.53, 1.36, .16], [-.53, 1.36, .28], .01, '#efeaf2', 6);

  // ---- propeller: two twisted blades, and the pointed spinner
  const R = .93, blade = side => (s, v) => { const r = mix(.08, R, s), th = v * 2 * PI, c = (.042 + .040 * Math.sin(PI * clamp(s * .92 + .10)) ** .8) * Math.sqrt(clamp(1 - Math.max(0, s - .93) ** 2 / .0052)) + .001, a = mix(1.05, .26, Math.sqrt(Math.max(0, s))), x = Math.cos(th) * c, y = Math.sin(th) * c * mix(.34, .10, smooth(0, .4, s)); return [side * (x * Math.cos(a) + y * Math.sin(a)), side * r, HUB[2] - .01 + (x * -Math.sin(a) + y * Math.cos(a))]; };
  for (const s of [1, -1]) { const at = blade(s), b = skin(at, () => [0, 0], (p, u, v) => { const c = at(u, .25), d = at(u, .75), m = c.map((x, i) => (x + d[i]) / 2); return sub(p, m); }), l = sheet(b, [0, .12, .25, .4, .55, .7, .84, .87, .93, .965, .985, .998], ring(10)); const tip = l.filter(t => t.some(v => v.u > .871)), rest = l.filter(t => !t.some(v => v.u > .871)); bin.prop.tris(rest, '#85839a'); bin.prop.tris(tip, PINK); }
  const nose = [[.001, .345], [.022, .325], [.052, .27], [.085, .19], [.113, .10], [.128, .02], [.13, -.03], [.122, -.055]].map(q => new T.Vector2(...q)).reverse(); bin.metal.add(new T.LatheGeometry(nose, 28), '#e9e6ee', at(0, HUB[1], HUB[2], PI / 2)); bin.metal.add(new T.CylinderGeometry(.1315, .1315, .012, 28, 1, true), PINK, at(0, HUB[1], HUB[2] - .025, PI / 2));

  // ---- materials
  const panel = panelTexture(T), dialMap = dialTexture(T), std = o => new T.MeshStandardMaterial({ vertexColors: true, ...o });
  const paint = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .38, metalness: 0, clearcoat: .7, clearcoatRoughness: .12, iridescence: .22, iridescenceIOR: 1.35, iridescenceThicknessRange: [220, 380], map: panel, bumpMap: panel, bumpScale: 1.2 });
  const trim = std({ roughness: .72 }), metal = std({ roughness: .3, metalness: .45 }), sky = { value: new T.Color() };
  // The glass carries its own faint sky so it still reads as glass in a room with no reflections set up.
  const pane = new T.MeshStandardMaterial({ color: '#c9b8ee', roughness: .06, metalness: 0, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide }); pane.onBeforeCompile = s => { s.uniforms.uSky = sky; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uSky;\nvoid main() {').replace('#include <opaque_fragment>', 'float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.5); outgoingLight += uSky * (.25 + rim); diffuseColor.a = mix(.2, .72, rim);\n#include <opaque_fragment>'); }; pane.customProgramCacheKey = () => 'little-plane-glass';
  const dial = new T.MeshStandardMaterial({ map: dialMap, emissiveMap: dialMap, emissive: '#c8ffe9', emissiveIntensity: 0, roughness: .35 }); if (!dialMap) dial.color.set('#0d0b16');
  const bladeMat = std({ roughness: .4, metalness: .3, transparent: true });
  const root = new T.Group(); root.name = 'little-plane'; const add = (m, to = root) => (to.add(m), m);
  add(bin.paint.mesh(paint, 'plane-paint')); add(bin.trim.mesh(trim, 'plane-trim')); add(bin.metal.mesh(metal, 'plane-metal')); add(bin.dials.mesh(dial, 'plane-dials', false)); add(bin.glass.mesh(pane, 'plane-glass', false)).renderOrder = 2;
  // two yokes on one shape; controls() turns them and bends the wing and tail edges to match
  const yokes = [.26, -.26].map((x, i) => { const g = new T.Group(); g.name = i ? 'plane-yoke-right' : 'plane-yoke-left'; g.position.set(x, 1.25, PZ - .17); add(g); return g; }), yokeA = add(bin.yoke.mesh(trim, 'plane-yokes'), yokes[0]); add(new T.Mesh(yokeA.geometry, trim), yokes[1]).castShadow = true;
  const ctl = { value: new T.Vector2() };
  paint.onBeforeCompile = s => { s.uniforms.uCtl = ctl; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uCtl;').replace('#include <begin_vertex>', `#include <begin_vertex>
    float sx = abs(position.x), wing = smoothstep(2.35, 2.75, sx) * (1. - smoothstep(4.2, 4.42, sx)) * step(-1.2, position.z), tail = smoothstep(.06, .2, sx) * step(position.z, -3.6) * step(position.y, 1.5) * step(1.35, position.y);
    transformed.y += wing * max(0., -.40 - position.z) * -uCtl.x * sign(position.x) * .42 + tail * max(0., -4.12 - position.z) * uCtl.y * .5;`); }; paint.customProgramCacheKey = () => 'little-plane-paint';
  // door: hung on its front edge
  const hinge = new T.Group(), H = [-.555, 1.2, .575]; hinge.name = 'plane-door'; hinge.position.set(...H); add(hinge); for (const [k, m, s] of [['doorPaint', paint, true], ['doorTrim', trim, true], ['doorGlass', pane, false]]) { const d = add(bin[k].mesh(m, 'plane-' + k, s), hinge); d.position.set(-H[0], -H[1], -H[2]); if (!s) d.renderOrder = 2; }
  const prop = new T.Group(); prop.position.set(...HUB); add(prop); const blades = add(bin.prop.mesh(bladeMat, 'plane-prop'), prop); blades.position.set(0, 0, -HUB[2]);
  // the blur: a thin disc, brighter where the blades were, with a pink edge from the painted tips
  const ringN = 48, rr = [.1, .3, .6, .80, .83, .92, .935], dp = [], dc = [], di = [], grey = new T.Color('#a59fbe'); rr.forEach((r, i) => { for (let j = 0; j <= ringN; j++) { const a = j / ringN * 2 * PI, c = i > 3 ? pink : grey, k = [.0, .26, .20, .12, .13, .09, 0][i] * (.72 + .28 * Math.cos(a * 2)); dp.push(Math.cos(a) * r, Math.sin(a) * r, 0); dc.push(c.r, c.g, c.b, k); if (i && j) { const q = i * (ringN + 1) + j; di.push(q, q - 1, q - ringN - 1, q - 1, q - ringN - 2, q - ringN - 1); } } });
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); dg.setAttribute('color', new T.Float32BufferAttribute(dc, 4)); dg.setIndex(di); const blur = add(new T.Mesh(dg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, opacity: 0 })), prop); blur.name = 'plane-blur'; blur.visible = false; blur.renderOrder = 3;
  // soft glows that always face the camera; drawn only while the lights are on
  const gp = [], gc = [], gq = [], gi = []; lampAt.forEach(([p, c, s], i) => { const q = new T.Color(c); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { gp.push(...p); gc.push(q.r, q.g, q.b); gq.push(x, y, s, i === 3 ? 1 : 0); } const o = i * 4; gi.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setAttribute('tint', new T.Float32BufferAttribute(gc, 3)); gg.setAttribute('corner', new T.Float32BufferAttribute(gq, 4)); gg.setIndex(gi); const pulse = { value: 1 }, power = { value: 1 };
  const glow = add(new T.Mesh(gg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { pulse, power }, vertexShader: 'attribute vec3 tint; attribute vec4 corner; uniform float pulse; varying vec3 vT; varying vec2 vC; void main(){ vT = tint * mix(1., pulse, corner.w); vC = corner.xy; vec4 p = modelViewMatrix * vec4(position, 1.); p.xy += corner.xy * corner.z * .5; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vT; varying vec2 vC; uniform float power; void main(){ float d = length(vC), g = max(0., 1. - d); gl_FragColor = vec4((vT * g * g * .8 + vec3(smoothstep(.16, .04, d)) * dot(vT, vec3(.5))) * power, 1.); #include <colorspace_fragment>\n}'.replace(' #include', '\n#include') }))); glow.name = 'plane-lights'; glow.renderOrder = 4;

  let want = 0, turn = 0;
  const blurIt = () => { const b = smooth(.3, .75, turn); blur.material.opacity = b; blur.visible = b > .01; bladeMat.opacity = 1 - b; blades.visible = b < .99; blades.castShadow = b < .5; };
  const api = { root, yokes, hub: HUB,
    // the plane's own skin, for anything that has to grow along it: hull by length and angle, wing and tail by span (0-1) and depth from the front edge (0-1)
    skin: { hull: (z, a) => hullAt(hullU(z), a), wing: (side, s, x, under) => wingAt(side)(s, foilV(x, under)), tail: (side, s, x) => tailAt(side)(s, foilV(x)), fin: (s, x, right) => finAt(s, foilV(x, right)) },
    update(t, dt = 0) { turn += (want - turn) * (1 - Math.exp(-dt * 1.6)); if (Math.abs(want - turn) < .002) turn = want; prop.rotation.z = (prop.rotation.z - turn * turn * 55 * dt - turn * 5 * dt) % (2 * PI); blurIt(); const k = (t % 1.3) / 1.3; pulse.value = .12 + 1.1 * Math.exp(-((k - .5) ** 2) * 60); },
    spin(v) { want = clamp(+v || 0); return api; },
    lights(on) { glow.visible = !!on; dial.emissiveIntensity = on ? night ? 1.5 : .5 : 0; return api; },
    // roll +1 lifts the pilot's left wing, pitch +1 lifts the nose; both -1 to 1
    controls(roll = 0, pitch = 0) { ctl.value.set(clamp(roll, -1, 1), clamp(pitch, -1, 1)); for (const y of yokes) { y.rotation.z = ctl.value.x * .95; y.position.z = PZ - .17 - ctl.value.y * .055; } return api; },
    door(v) { hinge.rotation.y = clamp(+v || 0) * 1.12; return api; },
    dispose() { root.removeFromParent(); const s = new Set(); root.traverse(o => { if (o.isMesh) { s.add(o.geometry); s.add(o.material); } }); for (const x of s) x.dispose(); panel?.dispose(); dialMap?.dispose(); root.clear(); } };
  sky.value.set(night ? '#3b3170' : '#cfd4ff'); power.value = night ? 1 : .6; prop.rotation.z = .5; api.lights(night); return api;
}
