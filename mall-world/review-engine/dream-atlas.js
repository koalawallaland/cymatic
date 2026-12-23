// dream-atlas.js — the map is a Chladni plate. Every place has a pitch and a sand figure;
// tune the tone until the sand settles into a place's figure, then go there.
// Sound and picture always agree, so the map works muted (by eye) or unsighted (by ear + labels).
//
// Neon pass (22 Dec 2026, KT: "Love the way this map looks can we make ours like this"; the in-game map, keep the sand).
// The look is inspired by @city_solved's isochrone city maps ("Where should 4 friends meet?", Osaka): a near-black
// ground, the street network in thin dark amber, water in navy, a gold rim, and a hot-pink travel-time area with a
// white-hot edge. Our own drawing and data; nothing of theirs is copied.
// The real districts' streets come from OpenStreetMap (ODbL), pre-baked by tools/atlas_streets.py into
// ../atlas-streets.json and loaded the first time the map opens. As the tone nears a real district the sand leaves the
// nodal lines and flows onto its streets; in tune the streets are drawn and a pink reach spreads out from the centre
// along them (a shortest-path time per street, computed at build time), growing with the lock meter.
// Ideas looked at first (ideas only, no code taken), via awesome-gpt-6.3-astra: @abhagsain's OpenStreetMap racing game
// and @talkaboutdesign's OpenStreetMap + OpenFreeMap map piece (bake the map data once, draw it cheaply), and
// @VeknQAQ's sand comparison (sand that reads as sand: small, many, with trails).
import { keyLabel } from './key-label.js?v=1';

const MODES = [];
for (let n = 2; n <= 8; n++) for (let m = 1; m < n; m++) MODES.push([m, n]);
MODES.sort((a, b) => (a[0] ** 2 + a[1] ** 2) - (b[0] ** 2 + b[1] ** 2));
// Two modes can share m² + n² (and so a pitch). Keep one per pitch so every place is unambiguous by ear.
for (let i = MODES.length - 1; i > 0; i--) if (MODES[i][0] ** 2 + MODES[i][1] ** 2 === MODES[i - 1][0] ** 2 + MODES[i - 1][1] ** 2) MODES.splice(i, 1);
// Places added later take the next modes up, appended so that no existing place changes pitch.
{ const used = new Set(MODES.map(([m, n]) => m * m + n * n)); for (let n = 9; n <= 11; n++) for (let m = 1; m < n; m++) if (!used.has(m * m + n * n)) { used.add(m * m + n * n); MODES.push([m, n]); } }
// More places than modes (the 23 real districts, 19 Dec, took the menu to 52) grows the table the same way, a row
// of n at a time, so the map never runs out of pitches and no existing place changes pitch.
let nextN = 12;
const grow = () => { const used = new Set(MODES.map(([m, n]) => m * m + n * n)); for (let m = 1; m < nextN; m++) if (!used.has(m * m + nextN * nextN)) { used.add(m * m + nextN * nextN); MODES.push([m, nextN]); } nextN++; };
export const modeAt = i => { while (MODES.length <= i) grow(); return MODES[i]; };
// Every place rings at a whole multiple of the Schumann fundamental (7.83 Hz). Plate modes rise with m² + n²;
// the lowest one lands on the 14th multiple, 110 Hz.
export const FIELD_HZ = 7.83;
const multipleOf = ([m, n]) => m * m + n * n + 9;
const hzOf = mode => Math.round(FIELD_HZ * multipleOf(mode));
const figure = (m, n, x, y) => Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);

// The neon palette. Amber streets, navy water, gold rim, pink reach with a white-hot edge.
const INK = '#06070b', PINK = '#ff3ea5', HOT = '#fff1f8', GOLD = '#e8b44c', TEAL = '#36e0c8', CORAL = '#ff8a5c', VIOLET = '#b48cff';
const ROAD = [['#d08a36', 1.8, 1], ['#b0712c', 1.25, .95], ['#86561f', .9, .85]];   // colour, width, alpha per road class
const REACH = .45;                                               // at a full lock the reach covers the nearest 45% of a district's street length, so amber stays round it
const STREETS_URL = new URL('../atlas-streets.json?v=neon1', import.meta.url);
// A district place in the menu is "page:district.html?a=<id>"; its id names its streets.
export const osmIdOf = key => /[?&]a=([\w-]+)/.exec(String(key))?.[1] ?? null;
const shortName = label => label.replace(/^(Real|Elsewhere) · /, '');
const chipName = label => { const s = shortName(label); return /^Real · /.test(label) ? s.split(' · ').pop() : s.length > 26 ? s.slice(0, 25) + '…' : s; };

// Decode one district of atlas-streets.json (delta-coded plate points; see tools/atlas_streets.py).
function decodeDistrict(raw) {
  const run = (a, from, k) => { const out = []; let x = 0, y = 0, t = 0; for (let i = from; i + k - 1 < a.length; i += k) { x += a[i]; y += a[i + 1]; if (k === 3) t += a[i + 2]; out.push(k === 3 ? [x, y, t] : [x, y]); } return out; };
  const roads = raw.r.map(r => ({ cls: r[0], pts: run(r, 1, 3) }));
  const segs = [];
  for (const r of roads) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; segs.push([a[0], a[1], b[0], b[1], Math.max(a[2], b[2]), r.cls]); }
  segs.sort((a, b) => a[4] - b[4]);
  const lens = segs.map(g => Math.hypot(g[2] - g[0], g[3] - g[1])), total = lens.reduce((a, b) => a + b, 0);
  let acc = 0, k = 0; while (k < segs.length && acc < total * REACH) acc += lens[k++];
  const reachT = Math.max(1, segs[Math.max(0, k - 1)]?.[4] ?? 99);   // the reach time that covers REACH of the streets
  return { name: raw.n, c: raw.c, reachT, roads, segs, water: raw.w.map(w => run(w, 0, 2)), rivers: raw.l.map(l => run(l, 0, 2)), outline: raw.o.map(o => run(o, 0, 2)) };
}
const path = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); };
// The district drawn once, in the reel's colours: water, the street network, the gold rim. s scales plate units to pixels.
function paintDistrict(g, d, s, thin = 1) {
  g.save(); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#0a1a46'; g.strokeStyle = '#1b3b8f'; g.lineWidth = 1.2 * thin / s;
  for (const w of d.water) { path(g, w, true); g.fill(); g.stroke(); }
  g.strokeStyle = '#1f43a8'; g.lineWidth = 3 * thin / Math.sqrt(s);
  for (const l of d.rivers) { path(g, l); g.stroke(); }
  for (const cls of [2, 1, 0]) {
    const [col, w, a] = ROAD[cls]; g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w * thin / Math.sqrt(s); g.beginPath();
    for (const r of d.roads) if (r.cls === cls) r.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.stroke();
  }
  g.globalAlpha = 1;
  for (const o of d.outline) {
    g.strokeStyle = GOLD; g.lineWidth = 2.2 * thin / Math.sqrt(s); g.shadowColor = GOLD; g.shadowBlur = 10 * s * thin; path(g, o, true); g.stroke();
    g.shadowBlur = 0; g.globalAlpha = .5; g.lineWidth = .8 * thin / Math.sqrt(s); g.strokeStyle = '#fff0c8'; g.stroke(); g.globalAlpha = 1;
  }
  g.restore();
}
// A dream place's figure in the same neon language: pink lines with a white-hot fringe, a soft pink halo, on black.
function paintFigure(g, m, n, size, hue = [255, 62, 165]) {
  const img = g.createImageData(size, size), px = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = Math.abs(figure(m, n, x / (size - 1), y / (size - 1))), i = (y * size + x) * 4;
    let r = 0, gg = 0, b = 0, a = 0;
    if (v < .034) { [r, gg, b] = hue; a = 255; }
    else if (v < .056) { r = 255; gg = 241; b = 248; a = 255 * (1 - (v - .034) / .044); }                // the white-hot edge of each line
    else if (v < .16) { [r, gg, b] = hue; a = 90 * (1 - (v - .056) / .104) ** 2; }                          // its glow
    px[i] = r; px[i + 1] = gg; px[i + 2] = b; px[i + 3] = a;
  }
  g.putImageData(img, 0, 0);
}
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export function mountAtlas({ places, travel, room, pause, enter, getAmount = () => 0 }) {
  const stations = places.map(([key, label], i) => ({ key, label, mode: modeAt(i), hz: hzOf(modeAt(i)), osm: osmIdOf(key) }));
  const LO = 100, HI = Math.max(...stations.map(s => s.hz)) + 60;

  const dlg = document.createElement('dialog');
  dlg.id = 'atlas'; dlg.setAttribute('aria-labelledby', 'atlas-title');
  dlg.dataset.you = 'plate';
  // New words in this pass: the "You" chip (marked [ph] below) and the "· · ·" under the plate between places, both
  // placeholders for Astra. "© OpenStreetMap contributors" (on the plate, and "Street maps © ..." under the grid) is the
  // licence's credit line (ODbL), so it stays as is.
  dlg.innerHTML = `<style>
    #atlas{width:min(96vw,780px);max-height:92dvh;overflow:auto;color:#f1ebf4;background:${INK};border:1px solid #b8913f;border-radius:20px;padding:clamp(12px,3vw,22px);box-shadow:0 0 0 1px #e8b44c22,0 0 60px #ff3ea514,inset 0 0 80px #10121c}
    #atlas::backdrop{background:#030307d9}
    #atlas canvas{position:static;inset:auto}
    #atlas h2{font:26px Georgia;margin:0}#atlas header{display:flex;justify-content:space-between;align-items:center;gap:8px}
    #atlas h2 .glow{color:${VIOLET}}
    @supports ((background-clip:text) or (-webkit-background-clip:text)){#atlas h2 .glow{background:linear-gradient(90deg,#5ff4ff,${VIOLET});-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px #7a6cff55)}}
    #atlas h2 small{font:11px monospace;letter-spacing:.14em;color:#e8c27a;margin-left:10px;white-space:nowrap}
    #atlas button{background:#10111a;color:#f4eef7;border:1px solid #5a4824;border-radius:10px;padding:8px 14px;font:inherit}
    #atlas .top{display:grid;grid-template-columns:minmax(0,320px) 1fr;gap:18px;align-items:start;margin-top:12px}
    #atlas figure{margin:0}#atlas .plate{position:relative}
    #atlas canvas#plate{display:block;width:100%;aspect-ratio:1;border-radius:12px;background:${INK};border:1px solid #c9a24a;box-shadow:0 0 18px #e8b44c1f;touch-action:none;cursor:ew-resize}
    #atlas .osm{position:absolute;right:6px;bottom:6px;font:11px/1.3 system-ui,sans-serif;color:#e6dcc4;background:#06070bd9;padding:0 7px;border-radius:7px}
    #atlas .osm a{all:unset;display:inline-block;padding:7px 0;color:#f0c870;text-decoration:underline;cursor:pointer}
    #atlas .city{margin:10px 0 0;text-align:center;font:600 13px/1.4 system-ui,sans-serif;letter-spacing:.42em;text-indent:.42em;text-transform:uppercase;color:#f1e3c2;height:1.4em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #atlas .you{display:flex;justify-content:center;align-items:center;gap:7px;margin:6px 0 0;min-height:24px;font:600 12px/1.3 system-ui,sans-serif;color:#f4eef7}#atlas .you[data-on=false]{visibility:hidden}
    #atlas .you i{width:12px;height:12px;border-radius:50%;border:2px solid ${TEAL};box-shadow:0 0 8px ${TEAL}}
    #atlas .credit{margin:8px 0 0;font:11px/1.4 system-ui,sans-serif;color:#cfc6b0}#atlas .credit a{color:#f0c870}
    #atlas .read{font:12px/1.7 monospace;letter-spacing:.12em;color:#fff;min-height:1.4em}#atlas .read span{background:#151729;padding:2px 8px;box-decoration-break:clone;-webkit-box-decoration-break:clone;text-shadow:1px 0 #ff2d6f,-1px 0 #36e0ff}
    #atlas .big{font:34px Georgia;margin:2px 0;color:#f6f0e4}#atlas .big small{font:13px monospace;color:#c9bfcf}
    #atlas input[type=range]{width:100%;accent-color:${PINK}}
    #atlas .lock{height:8px;border-radius:5px;background:#1a1b26;overflow:hidden;box-shadow:inset 0 0 0 1px #3a3020}#atlas .lock i{display:block;height:100%;width:0;background:linear-gradient(90deg,${GOLD},${PINK});box-shadow:0 0 10px ${PINK}}
    #atlas .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
    #atlas #go{background:${PINK};color:${INK};border:0;padding:12px 22px;font-weight:700;box-shadow:0 0 18px #ff3ea566}#atlas #go:disabled{opacity:.45;box-shadow:none}
    #atlas .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:14px}
    #atlas .grid button{display:grid;grid-template-columns:36px 1fr;gap:8px;align-items:center;text-align:left;padding:5px 8px;border-radius:12px;font-size:12px;line-height:1.25;background:#0c0d15;border:1px solid #2c2618}
    #atlas .grid button[aria-current=true]{border-color:${TEAL}}#atlas .grid button[data-near=true]{background:#250d1f;border-color:${PINK}}
    #atlas .grid canvas{width:36px;height:36px;border-radius:6px;background:${INK};box-shadow:inset 0 0 0 1px #3a3020}
    #atlas .grid b{display:block;font:10px monospace;color:#e8c27a;letter-spacing:.08em}
    #atlas #atlas-help{font-size:12px;line-height:1.5;color:#bdb6c8}
    #atlas button:focus-visible,#atlas input:focus-visible,#atlas a:focus-visible{outline:2px solid #ffcbf0;outline-offset:2px}
    @media(max-width:560px){#atlas h2{font-size:23px}#atlas h2 small{display:block;margin:2px 0 0}#atlas .top{grid-template-columns:1fr;gap:10px}#atlas figure{max-width:280px;margin:auto}#atlas .city{letter-spacing:.3em;text-indent:.3em;font-size:12px}}
  </style>
  <header><h2 id="atlas-title"><span class="glow">Resonance map</span> <small>FIELD 7.83 HZ</small></h2><button id="atlas-close" aria-label="Close map">Close</button></header>
  <div class="top"><figure><div class="plate"><canvas id="plate" width="600" height="600" aria-hidden="true"></canvas>
  <small class="osm" id="atlas-osm" hidden>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</small></div>
  <figcaption class="city" id="atlas-place" aria-hidden="true"></figcaption><p class="you" id="atlas-you" data-on="false"><i></i><span></span></p></figure>
  <div><p class="read" role="status"><span id="atlas-state"></span></p><p class="big"><span id="atlas-hz">—</span> <small>Hz</small></p>
  <label>Tune <input id="atlas-tune" type="range" min="${LO}" max="${HI}" step="1" aria-describedby="atlas-help"></label>
  <div class="lock" aria-hidden="true"><i id="atlas-lock"></i></div>
  <div class="row"><button id="go" disabled>Go</button><label><input type="checkbox" id="atlas-sound" checked> Sound</label></div>
  <p id="atlas-help">Drag across the plate or use ← → to change the pitch. When the sand settles into a figure, that place is in tune. Enter to go. Each place's figure is drawn beside its name.</p></div></div>
  <div class="grid" id="atlas-grid"></div>
  <p class="credit" id="atlas-credit" hidden>Street maps © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</p>`;
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s);
  const phone = matchMedia('(max-width:560px)');
  const plate = $('#plate'), ctx = plate.getContext('2d'), tune = $('#atlas-tune'), go = $('#go'), W = plate.width, K = W / 300;

  // Station buttons, each with its own static figure: the visual twin of its pitch. Real districts swap theirs for a
  // little street map once the streets have loaded.
  const thumb = (c, s, hue) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); paintFigure(g, s.mode[0], s.mode[1], c.width, hue); };
  for (const s of stations) {
    const b = document.createElement('button'), c = canvas(72);
    thumb(c, s);
    const t = document.createElement('span'); t.innerHTML = `${s.label}<b>${s.hz} HZ · ×${multipleOf(s.mode)}</b>`;
    b.append(c, t); b.onclick = () => { setHz(s.hz); }; s.button = b; s.thumb = c; $('#atlas-grid').append(b);
  }

  const N = 2400, px = new Float32Array(N), py = new Float32Array(N);
  for (let i = 0; i < N; i++) { px[i] = Math.random(); py[i] = Math.random(); }
  let hz = stations[0].hz, near = stations[0], q = 0, held = 0, raf = 0, last = 0, audio = null, osc = null, osc2 = null, gain = null, opened = false;

  // A place that isn't there. It only shows up when Insanity is high, and it never takes you anywhere.
  const phantom = { key: null, label: '— — —', mode: modeAt(stations.length + 2), hz: hzOf(modeAt(stations.length + 2)), phantom: true };
  { const b = document.createElement('button'), c = canvas(72); thumb(c, phantom, [180, 140, 255]);
    const t = document.createElement('span'); t.innerHTML = `${phantom.label}<b>${phantom.hz} HZ</b>`; b.append(c, t); b.hidden = true; b.onclick = () => setHz(phantom.hz); phantom.button = b; $('#atlas-grid').append(b); }
  let amount = 0, heard = hz, ghost = 0;
  const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  // ---- the streets: loaded once, the first time the map opens; each place drawn once to its own canvas ----
  let streets = null, loading = null;
  const districts = new Map();                                     // id -> decoded district
  function loadStreets() {
    loading ??= fetch(STREETS_URL).then(r => r.ok ? r.json() : null).then(data => {
      if (!data?.d) return; streets = data;
      for (const s of stations) if (s.osm && data.d[s.osm]) {
        const d = decodeDistrict(data.d[s.osm]); districts.set(s.osm, d); s.district = d;
        const g = s.thumb.getContext('2d'); g.fillStyle = INK; g.fillRect(0, 0, 72, 72); paintDistrict(g, d, 72 / data.q, .9);
        g.fillStyle = PINK; g.shadowColor = PINK; g.shadowBlur = 6; g.beginPath(); g.arc(d.c[0] * 72 / data.q, d.c[1] * 72 / data.q, 3, 0, 7); g.fill(); g.shadowBlur = 0;
      }
      $('#atlas-credit').hidden = !districts.size; dlg.dataset.streets = 'loaded';
    }).catch(() => { dlg.dataset.streets = 'failed'; });
    return loading;
  }
  // Pre-rendered layers, a few kept at a time (a phone has little canvas memory to spare).
  const layers = new Map();
  function layer(key, make) {
    let v = layers.get(key);
    if (v) { layers.delete(key); layers.set(key, v); return v; }
    v = make(); layers.set(key, v);
    if (layers.size > 8) layers.delete(layers.keys().next().value);
    return v;
  }
  const figureLayer = st => layer('f' + st.mode, () => { const c = canvas(300); paintFigure(c.getContext('2d'), st.mode[0], st.mode[1], 300, st.phantom ? [180, 140, 255] : undefined); return { c }; });
  // A district: its picture, and N sand targets spread along its streets (bigger roads get more sand).
  const districtLayer = st => layer('d' + st.osm, () => {
    const d = st.district, s = W / streets.q, c = canvas(W); paintDistrict(c.getContext('2d'), d, s);
    const lens = d.segs.map(g => Math.hypot(g[2] - g[0], g[3] - g[1]) * (g[5] === 0 ? 1.8 : g[5] === 1 ? 1.2 : 1));
    const total = lens.reduce((a, b) => a + b, 0), tx = new Float32Array(N), ty = new Float32Array(N), tt = new Uint8Array(N);
    let acc = 0, k = 0;
    for (let i = 0; i < N; i++) {
      const want = (i + Math.random()) / N * total;
      while (k < d.segs.length - 1 && acc + lens[k] < want) acc += lens[k++];
      const g = d.segs[k], f = Math.min(1, Math.max(0, (want - acc) / (lens[k] || 1))), j = (Math.random() - .5) * 1.2;
      tx[i] = (g[0] + (g[2] - g[0]) * f + j) / streets.q; ty[i] = (g[1] + (g[3] - g[1]) * f + j) / streets.q; tt[i] = g[4];
    }
    // Shuffle the targets so neighbouring grains don't all head for the same street.
    for (let i = N - 1; i > 0; i--) { const r = Math.random() * (i + 1) | 0; [tx[i], tx[r]] = [tx[r], tx[i]]; [ty[i], ty[r]] = [ty[r], ty[i]]; [tt[i], tt[r]] = [tt[r], tt[i]]; }
    return { c, d, tx, ty, tt };
  });
  // The reach: the streets within a travel time of the centre, in pink, with a white-hot fringe where it is spreading.
  // Redrawn only when the reach moves a step, into one canvas.
  const reachCanvas = canvas(W), rg = reachCanvas.getContext('2d'); let reachKey = '';
  function drawReach(st, T) {
    const key = st.osm + ':' + Math.round(T * 64); if (key === reachKey) return; reachKey = key;
    const d = st.district, s = W / streets.q, lim = T * d.reachT, edge = Math.max(4, d.reachT * .16);
    rg.clearRect(0, 0, W, W); if (T <= 0) return;
    const glow = rg.createRadialGradient(d.c[0] * s, d.c[1] * s, 0, d.c[0] * s, d.c[1] * s, (40 + T * 380) * s);
    glow.addColorStop(0, '#ff3ea533'); glow.addColorStop(.7, '#ff3ea514'); glow.addColorStop(1, '#ff3ea500');
    rg.fillStyle = glow; rg.fillRect(0, 0, W, W);
    rg.save(); rg.scale(s, s); rg.lineCap = rg.lineJoin = 'round';
    let end = 0; while (end < d.segs.length && d.segs[end][4] <= lim) end++;
    const stroke = (from, to, col, w, a) => { rg.strokeStyle = col; rg.lineWidth = w / s; rg.globalAlpha = a; rg.beginPath(); for (let i = from; i < to; i++) { const g = d.segs[i]; rg.moveTo(g[0], g[1]); rg.lineTo(g[2], g[3]); } rg.stroke(); };
    stroke(0, end, PINK, 5, .22); stroke(0, end, PINK, 1.8, 1);
    let start = end; while (start > 0 && d.segs[start - 1][4] > lim - edge) start--;
    stroke(start, end, '#ff8fd0', 12, .42); stroke(start, end, '#ffd9ee', 5.5, .7); stroke(start, end, HOT, 2.8, 1);   // the white-hot edge
    rg.restore(); rg.globalAlpha = 1;
  }
  // Sand lives on its own canvas so it can leave short trails over the pictures.
  const sand = canvas(W), sg = sand.getContext('2d');

  // ---- pins and chips (round rings with a generic person, like the reel's friends, but ours) ----
  function pin(x, y, col, text) {
    const g = ctx, r = 9 * K;
    g.save(); g.shadowColor = col; g.shadowBlur = 12 * K; g.fillStyle = INK; g.strokeStyle = col; g.lineWidth = 2.2 * K;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
    g.beginPath(); g.arc(x, y, r - 1.6 * K, 0, 7); g.clip();
    g.fillStyle = col; g.beginPath(); g.arc(x, y - 2.4 * K, 2.8 * K, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x, y + 7.2 * K, 5.6 * K, 5 * K, 0, Math.PI, 0); g.fill(); g.restore();
    g.save(); g.font = `600 ${12 * K}px system-ui,sans-serif`;
    const w = g.measureText(text).width + 15 * K, h = 21 * K;
    let cx = Math.max(w / 2 + 4 * K, Math.min(W - w / 2 - 4 * K, x)), cy = y - r - h / 2 - 6 * K;
    if (cy - h / 2 < 4 * K) cy = y + r + h / 2 + 6 * K;
    g.fillStyle = '#0b0c14f2'; g.strokeStyle = col; g.lineWidth = 1.4 * K;
    g.beginPath(); if (g.roundRect) g.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); else g.rect(cx - w / 2, cy - h / 2, w, h); g.fill(); g.stroke();
    g.fillStyle = '#fbf4fa'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cx, cy + .5 * K); g.restore();
  }

  // Insanity bends what the plate shows and sounds like. The places' true pitches never move.
  function resolve(now) {
    const still = document.getElementById('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
    amount = still ? 0 : Math.max(0, Math.min(1, getAmount()));
    const drift = amount >= .75 ? 9 : amount >= .5 ? 5 : amount >= .25 ? 2 : 0;
    heard = hz + drift * Math.sin(now / 1300) * Math.sin(now / 3700 + 1);
    ghost = amount >= .5 ? Math.max(0, Math.sin(now / 2100)) ** 3 * .5 : 0;
    const haunted = amount >= .75; phantom.button.hidden = !haunted;
    const pool = haunted ? [...stations, phantom] : stations;
    near = pool.reduce((a, b) => Math.abs(b.hz - heard) < Math.abs(a.hz - heard) ? b : a);
    q = Math.exp(-(((heard - near.hz) / 5) ** 2));
    if (osc) osc.frequency.setTargetAtTime(heard, audio.currentTime, .03), osc2.frequency.setTargetAtTime(heard * 2.76, audio.currentTime, .03);
    for (const s of pool) s.button.dataset.near = String(s === near && q > .5);
    const name = near.phantom ? 'A PLACE THAT ISN\'T ON THE MAP' : near.label.toUpperCase();
    say($('#atlas-state'), (q > .9 ? 'IN TUNE · ' + name : q > .3 ? 'NEAR · ' + name : 'BETWEEN PLACES') + (amount >= .9 ? ' · SOMETHING ELSE IS RINGING' : drift ? ' · THE PLATE IS DRIFTING' : ''));
    say($('#atlas-place'), q > .3 ? (near.phantom ? '— — —' : chipName(near.label)) : '· · ·');   // [ph] between-places mark
    const can = q > .9 && !near.phantom; if (go.disabled === can) go.disabled = !can;
    say(go, q > .9 ? (near.phantom ? 'It isn\'t there' : 'Go · ' + near.label) : 'Go');
  }
  function setHz(v) {
    hz = Math.max(LO, Math.min(HI, Math.round(v))); tune.value = hz; $('#atlas-hz').textContent = hz; resolve(performance.now());
  }
  function sound(on) {
    if (on && !audio) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audio = new AC(); gain = audio.createGain(); gain.gain.value = 0; gain.connect(audio.destination);
      osc = audio.createOscillator(); osc.type = 'sine'; osc2 = audio.createOscillator(); osc2.type = 'sine';
      const g2 = audio.createGain(); g2.gain.value = .18; osc.connect(gain); osc2.connect(g2).connect(gain); osc.start(); osc2.start(); setHz(hz);
    }
    if (audio) { if (on) audio.resume(); gain.gain.setTargetAtTime(on ? .06 : 0, audio.currentTime, .08); }
  }
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let drawnOsm = false, reach = 0;
  function draw(now) {
    raf = requestAnimationFrame(draw); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const still = document.getElementById('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
    resolve(now); const [m, n] = near.mode, [gm, gn] = MODES[(MODES.indexOf(near.mode) + 5) % MODES.length], warp = amount >= .9 ? .05 : 0;
    held = q > .9 ? Math.min(1, held + dt / .8) : 0;           // a short hold confirms the lock
    const meter = q > .9 ? held : q * .6;
    $('#atlas-lock').style.width = meter * 100 + '%';
    const real = !!(near.district && streets), city = real ? districtLayer(near) : null;
    const s = real ? smooth(.3, .92, q) : 0;                   // how far the sand has left the nodal lines for the streets
    reach = real ? meter : 0;

    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, W);
    // The settled figure under the sand (faint until in tune), fading out as a real district's streets fade in.
    const figA = (still ? .15 + .85 * q : .15 + .75 * q * q) * (1 - s);
    if (figA > .01) { ctx.globalAlpha = figA; ctx.imageSmoothingEnabled = true; ctx.drawImage(figureLayer(near).c, 0, 0, W, W); }
    if (city && s > .01) {
      ctx.globalAlpha = s; ctx.drawImage(city.c, 0, 0);
      drawReach(near, reach); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(reachCanvas, 0, 0); ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
    drawnOsm = !!city && s > .05;
    const osm = $('#atlas-osm'); if (osm.hidden === drawnOsm) osm.hidden = !drawnOsm;
    const osmId = drawnOsm ? near.osm : ''; if (dlg.dataset.osm !== osmId) dlg.dataset.osm = osmId;

    if (!still) {
      sg.globalCompositeOperation = 'destination-out'; sg.fillStyle = 'rgba(0,0,0,.42)'; sg.fillRect(0, 0, W, W); sg.globalCompositeOperation = 'source-over';
      const lim = reach * (city ? city.d.reachT : 99), pull = Math.min(1, dt * 7 * s), sz = 1.6 * K;
      for (let i = 0; i < N; i++) {
        // Sand hops hard where the plate moves and rests on the still lines. Out of tune, everything shakes.
        const wx = px[i] + warp * Math.sin(py[i] * 9 + now / 900), wy = py[i] + warp * Math.sin(px[i] * 7 - now / 1100);   // impossible geometry at the top of the meter
        const fig = Math.abs(figure(m, n, wx, wy)) * (1 - ghost) + Math.abs(figure(gm, gn, px[i], py[i])) * ghost;         // a second figure bleeding through
        const a = (q * fig + (1 - q) * .55) * (1 - s) ** 3 + .012 * s, step = a * .035;
        px[i] += (Math.random() - .5) * step; py[i] += (Math.random() - .5) * step;
        if (city) { px[i] += (city.tx[i] - px[i]) * pull; py[i] += (city.ty[i] - py[i]) * pull; }   // near a real place, the sand flows onto its streets
        if (px[i] < 0 || px[i] > 1) px[i] = Math.random(); if (py[i] < 0 || py[i] > 1) py[i] = Math.random();
      }
      // Two passes, one colour each: on a real district the grains inside the reach glow pink, the rest amber.
      const pinkSand = near.phantom ? VIOLET : q > .9 ? '#ffd2ea' : PINK;
      if (city && s > .2) {
        const settle = smooth(.86, .97, q), small = sz * (1 - .4 * settle);   // in tune the streets read first and the sand only glints on them
        sg.globalAlpha = 1 - .65 * settle; sg.fillStyle = '#ffb347'; for (let i = 0; i < N; i++) if (city.tt[i] > lim) sg.fillRect(px[i] * W, py[i] * W, small, small);
        sg.globalAlpha = 1 - .35 * settle; sg.fillStyle = '#ff6cbf'; for (let i = 0; i < N; i++) if (city.tt[i] <= lim) sg.fillRect(px[i] * W, py[i] * W, small, small);
        sg.globalAlpha = 1;
      } else { sg.fillStyle = pinkSand; for (let i = 0; i < N; i++) sg.fillRect(px[i] * W, py[i] * W, sz, sz); }
      ctx.drawImage(sand, 0, 0);
      if (q < .97) {                                    // out of tune the picture splits into its colours, like a bad signal; in tune it comes together
        const d = (1 + 5 * (1 - q)) * K; ctx.globalAlpha = .5; ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#ff2d6f'; for (let i = 0; i < N; i += 2) ctx.fillRect(px[i] * W - d, py[i] * W, sz, sz);
        ctx.fillStyle = '#2d9bff'; for (let i = 1; i < N; i += 2) ctx.fillRect(px[i] * W + d, py[i] * W, sz, sz);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    }
    // Pins: you (teal), and the place you are tuning (coral when near, pink in tune). No one else is placed.
    const here = stations.find(st => st.key === room());
    const youText = 'You · ' + (here ? chipName(here.label) : '—');   // [ph] chip words, for Astra ("You" alone on a phone's plate)
    const centre = city ? [near.district.c[0] * W / streets.q, near.district.c[1] * W / streets.q] : [W / 2, W / 2];
    // On a real district's streets a pin would read as an address, so there "You" sits under the plate instead.
    const youBelow = drawnOsm, you = $('#atlas-you');
    if (you.dataset.on !== String(youBelow)) { you.dataset.on = String(youBelow); dlg.dataset.you = youBelow ? 'below' : 'plate'; }
    say(you.querySelector('span'), youText);
    if (q > .3 && near === here && !youBelow) pin(centre[0], centre[1], q > .9 ? PINK : TEAL, phone.matches ? 'You' : youText);
    else {
      if (!youBelow) pin(42 * K, W - 36 * K, TEAL, phone.matches ? 'You' : youText);
      if (q > .3) pin(centre[0], centre[1], near.phantom ? VIOLET : q > .9 ? PINK : CORAL, near.phantom ? '— — —' : chipName(near.label));
    }
  }
  function open() {
    if (dlg.open) return; opened = true; pause(); document.getElementById('intro').hidden = true; loadStreets();
    const here = room(); for (const s of stations) s.button.setAttribute('aria-current', String(s.key === here));
    dlg.showModal(); setHz((stations.find(s => s.key === here) ?? stations[0]).hz + 14);   // start slightly off, so you tune in
    sound($('#atlas-sound').checked); last = performance.now(); raf = requestAnimationFrame(draw); tune.focus();
  }
  function close(resume = true) { if (!dlg.open) return; cancelAnimationFrame(raf); sound(false); dlg.close(); if (resume) enter(); }
  function depart() { if (q <= .9 || near.phantom) return; const key = near.key; close(false); travel(key); enter(); }

  tune.oninput = () => setHz(+tune.value); go.onclick = depart; $('#atlas-close').onclick = () => close();
  $('#atlas-sound').onchange = e => sound(e.target.checked);
  let drag = null;
  plate.onpointerdown = e => { drag = { x: e.clientX, hz }; plate.setPointerCapture(e.pointerId); };
  plate.onpointermove = e => { if (drag) setHz(drag.hz + (e.clientX - drag.x) * (HI - LO) / (plate.clientWidth * 2.2)); };
  plate.onpointerup = plate.onpointercancel = () => drag = null;
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dlg.addEventListener('keydown', e => {
    if (e.code === 'Enter' && q > .9 && !e.target.closest?.('a,#atlas-close,#go') && !(e.target.closest?.('.grid button') && e.target.dataset.near !== 'true')) { e.preventDefault(); depart(); }   // links, Close and Go do their own thing; a station's button goes only once that station is the one in tune
    else if (e.code === 'KeyM') { e.preventDefault(); close(); }
    // The slider too: the game's movement keys cancel the slider's own arrow handling, so the map tunes it here.
    else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && !e.target.closest?.('a')) { e.preventDefault(); setHz(hz + (e.code === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1)); }
  });
  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !document.querySelector('dialog[open]') && document.getElementById('intro').hidden) open(); });
  const btn = document.createElement('button'); btn.id = 'atlas-open'; btn.textContent = keyLabel('Map · M'); btn.onclick = open; document.querySelector('#hud').append(btn);
  return { open, close, get state() { return { amount, heard, near: near.label, q, phantom: !phantom.button.hidden, osm: drawnOsm, reach }; }, get stations() { return stations.map(s => ({ key: s.key, hz: s.hz, mode: s.mode })); }, get isOpen() { return dlg.open; }, get opened() { return opened; } };
}
