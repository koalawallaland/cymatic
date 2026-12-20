// dream-atlas.js — the map is a Chladni plate. Every place has a pitch and a sand figure;
// tune the tone until the sand settles into a place's figure, then go there.
// Sound and picture always agree, so the map works muted (by eye) or unsighted (by ear + labels).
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

export function mountAtlas({ places, travel, room, pause, enter, getAmount = () => 0 }) {
  const stations = places.map(([key, label], i) => ({ key, label, mode: modeAt(i), hz: hzOf(modeAt(i)) }));
  const LO = 100, HI = Math.max(...stations.map(s => s.hz)) + 60;

  const dlg = document.createElement('dialog');
  dlg.id = 'atlas'; dlg.setAttribute('aria-labelledby', 'atlas-title');
  dlg.innerHTML = `<style>
    #atlas{width:min(96vw,760px);max-height:92dvh;overflow:auto;color:#f8e5ed;background:linear-gradient(150deg,#2c2438,#141a22);border:1px solid #c9aec6;border-radius:22px;padding:clamp(12px,3vw,22px)}
    #atlas::backdrop{background:#0d0b15c4}
    #atlas canvas{position:static;inset:auto}
    #atlas h2{font:26px Georgia;margin:0}#atlas header{display:flex;justify-content:space-between;align-items:center;gap:8px}
    #atlas .top{display:grid;grid-template-columns:minmax(0,300px) 1fr;gap:16px;align-items:start;margin-top:10px}
    #atlas canvas#plate{width:100%;aspect-ratio:1;border-radius:10px;background:#0f0d16;border:1px solid #6c5a74;touch-action:none;cursor:ew-resize}
    #atlas{background-image:radial-gradient(#ffffff0d 1px,transparent 1.3px),linear-gradient(150deg,#2c2438,#141a22);background-size:4px 4px,auto}
    #atlas .read{font:12px/1.7 monospace;letter-spacing:.12em;color:#fff;min-height:1.4em}#atlas .read span{background:#1b2be0;padding:2px 8px;box-decoration-break:clone;-webkit-box-decoration-break:clone;text-shadow:1px 0 #ff2d6f,-1px 0 #36e0ff}
    #atlas h2 small{font:11px monospace;letter-spacing:.12em;color:#cfe3b0;margin-left:10px}
    #atlas .big{font:34px Georgia;margin:2px 0}#atlas .big small{font:13px monospace;color:#c9b9cf}
    #atlas input[type=range]{width:100%;accent-color:#e7a5d4}
    #atlas .lock{height:8px;border-radius:5px;background:#3a3144;overflow:hidden}#atlas .lock i{display:block;height:100%;width:0;background:#c5d29b}
    #atlas .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
    #atlas #go{background:#c5d29b;color:#292633;border:0;padding:12px 22px}#atlas #go:disabled{opacity:.45}
    #atlas .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:12px}
    #atlas .grid button{display:grid;grid-template-columns:36px 1fr;gap:8px;align-items:center;text-align:left;padding:5px 8px;border-radius:12px;font-size:12px;line-height:1.25}
    #atlas .grid button[aria-current=true]{border-color:#c5d29b}#atlas .grid button[data-near=true]{background:#4a2f4d}
    #atlas .grid canvas{width:36px;height:36px;border-radius:5px;background:#0f0d16}
    #atlas .grid b{display:block;font:10px monospace;color:#cfe3b0;letter-spacing:.08em}
    #atlas button:focus-visible,#atlas input:focus-visible{outline:2px solid #ffcbf0;outline-offset:2px}
    @media(max-width:560px){#atlas .top{grid-template-columns:1fr}#atlas canvas#plate{max-width:280px;margin:auto;display:block}}
  </style>
  <header><h2 id="atlas-title">Resonance map <small>FIELD 7.83 HZ</small></h2><button id="atlas-close" aria-label="Close map">Close</button></header>
  <div class="top"><canvas id="plate" width="300" height="300" aria-hidden="true"></canvas>
  <div><p class="read" role="status"><span id="atlas-state"></span></p><p class="big"><span id="atlas-hz">—</span> <small>Hz</small></p>
  <label>Tune <input id="atlas-tune" type="range" min="${LO}" max="${HI}" step="1" aria-describedby="atlas-help"></label>
  <div class="lock" aria-hidden="true"><i id="atlas-lock"></i></div>
  <div class="row"><button id="go" disabled>Go</button><label><input type="checkbox" id="atlas-sound" checked> Sound</label></div>
  <p id="atlas-help" style="font-size:12px;line-height:1.5;color:#cdbfd2">Drag across the plate or use ← → to change the pitch. When the sand settles into a figure, that place is in tune. Enter to go. Each place's figure is drawn beside its name.</p></div></div>
  <div class="grid" id="atlas-grid"></div>`;
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s);
  const plate = $('#plate'), ctx = plate.getContext('2d'), tune = $('#atlas-tune'), go = $('#go');

  // Station buttons, each with its own static figure: the visual twin of its pitch.
  for (const s of stations) {
    const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 36;
    const g = c.getContext('2d'), [m, n] = s.mode; g.fillStyle = '#ead1cc';
    for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) if (Math.abs(figure(m, n, x / 35, y / 35)) < .11) g.fillRect(x, y, 1, 1);
    const t = document.createElement('span'); t.innerHTML = `${s.label}<b>${s.hz} HZ · ×${multipleOf(s.mode)}</b>`;
    b.append(c, t); b.onclick = () => { setHz(s.hz); }; s.button = b; $('#atlas-grid').append(b);
  }

  const N = 2400, px = new Float32Array(N), py = new Float32Array(N);
  for (let i = 0; i < N; i++) { px[i] = Math.random(); py[i] = Math.random(); }
  let hz = stations[0].hz, near = stations[0], q = 0, held = 0, raf = 0, last = 0, audio = null, osc = null, osc2 = null, gain = null, opened = false;

  // A place that isn't there. It only shows up when Insanity is high, and it never takes you anywhere.
  const phantom = { key: null, label: '— — —', mode: modeAt(stations.length + 2), hz: hzOf(modeAt(stations.length + 2)), phantom: true };
  { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 36; const g = c.getContext('2d'), [m, n] = phantom.mode; g.fillStyle = '#c9a0d8';
    for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) if (Math.abs(figure(m, n, x / 35, y / 35)) < .11) g.fillRect(x, y, 1, 1);
    const t = document.createElement('span'); t.innerHTML = `${phantom.label}<b>${phantom.hz} HZ</b>`; b.append(c, t); b.hidden = true; b.onclick = () => setHz(phantom.hz); phantom.button = b; $('#atlas-grid').append(b); }
  let amount = 0, heard = hz, ghost = 0, lastState = '', lastGo = '';
  const say = (el, text) => { if (el.textContent !== text) el.textContent = text; };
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
  function draw(now) {
    raf = requestAnimationFrame(draw); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const still = document.getElementById('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
    resolve(now); const [m, n] = near.mode, W = plate.width, [gm, gn] = MODES[(MODES.indexOf(near.mode) + 5) % MODES.length], warp = amount >= .9 ? .05 : 0;
    ctx.fillStyle = still ? '#0f0d16' : 'rgba(15,13,22,.32)'; ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = near.phantom && q > .5 ? '#c9a0d8' : q > .9 ? '#d8e6ab' : '#ead1cc';
    if (still) {                                              // no motion: draw the figure itself, faint when out of tune
      ctx.globalAlpha = .15 + .85 * q;
      for (let y = 0; y < W; y += 2) for (let x = 0; x < W; x += 2) if (Math.abs(figure(m, n, x / W, y / W)) < .07) ctx.fillRect(x, y, 2, 2);
      ctx.globalAlpha = 1;
    } else for (let i = 0; i < N; i++) {
      // Sand hops hard where the plate moves and rests on the still lines. Out of tune, everything shakes.
      const wx = px[i] + warp * Math.sin(py[i] * 9 + now / 900), wy = py[i] + warp * Math.sin(px[i] * 7 - now / 1100);   // impossible geometry at the top of the meter
      const fig = Math.abs(figure(m, n, wx, wy)) * (1 - ghost) + Math.abs(figure(gm, gn, px[i], py[i])) * ghost;         // a second figure bleeding through
      const a = q * fig + (1 - q) * .55, step = a * .035;
      px[i] += (Math.random() - .5) * step; py[i] += (Math.random() - .5) * step;
      if (px[i] < 0 || px[i] > 1) px[i] = Math.random(); if (py[i] < 0 || py[i] > 1) py[i] = Math.random();
      ctx.fillRect(px[i] * W, py[i] * W, 1.6, 1.6);
    }
    if (!still && q < .97) {                                    // out of tune the picture splits into its colours, like a bad signal; in tune it comes together
      const d = 1 + 5 * (1 - q); ctx.globalAlpha = .55; ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#ff2d6f'; for (let i = 0; i < N; i += 2) ctx.fillRect(px[i] * W - d, py[i] * W, 1.6, 1.6);
      ctx.fillStyle = '#2d7bff'; for (let i = 1; i < N; i += 2) ctx.fillRect(px[i] * W + d, py[i] * W, 1.6, 1.6);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    held = q > .9 ? Math.min(1, held + dt / .8) : 0;           // a short hold confirms the lock
    $('#atlas-lock').style.width = (q > .9 ? held : q * .6) * 100 + '%';
  }
  function open() {
    if (dlg.open) return; opened = true; pause(); document.getElementById('intro').hidden = true;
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
    if (e.code === 'Enter' && q > .9) { e.preventDefault(); depart(); }
    else if (e.code === 'KeyM') { e.preventDefault(); close(); }
    else if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && e.target !== tune) { e.preventDefault(); setHz(hz + (e.code === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10 : 1)); }
  });
  addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !document.querySelector('dialog[open]') && document.getElementById('intro').hidden) open(); });
  const btn = document.createElement('button'); btn.id = 'atlas-open'; btn.textContent = keyLabel('Map · M'); btn.onclick = open; document.querySelector('#hud').append(btn);
  return { open, close, get state() { return { amount, heard, near: near.label, q, phantom: !phantom.button.hidden }; }, get stations() { return stations.map(s => ({ key: s.key, hz: s.hz, mode: s.mode })); }, get isOpen() { return dlg.open; }, get opened() { return opened; } };
}
