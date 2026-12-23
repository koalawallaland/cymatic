// dream-sky-node.js — Sky Node · 45F [ph] inside Mall World: a gallery 200 m up, treated as a ship, over a night city.
// Reached from the place menu and the Resonance map (last on both). You arrive inside a lift that counts up to 45; its
// doors open on a dark lobby over the city, then the panel wall, the control room, the orb, the red corridor and the
// window. Inspired by YOSHIROTTEN's BEYOND EARTH at TOKYO NODE; the pieces are our own (sky-node.js and its parts).
// Nothing is built until the first visit.
import * as T from 'three';
import { EYE } from '@mall/world';
import { buildSkyNode, ROOMS, roomAt, ARRIVAL, BOUNDS, FLOORS } from './sky-node.js?v=3';
import { FOG } from './sky-city.js?v=3';

const SX = 12000, SZ = 0;                      // far past every other place: the city's far plane (3.4 km) must not reach any of them
export const SKY_ENTRY = [SX + ARRIVAL[0], SZ + ARRIVAL[1]];
export const SKY_LABEL = 'Sky Node · 45F';   // [ph]
// [ph] the floor card's words, for Astra
const CARD = {
  title: 'Sky Node · 45F',
  lines: mobile => ['A gallery on the forty-fifth floor, two hundred metres over the city, run like a ship. Send a signal from the desk in the control room and wait.',
    mobile ? 'Tap a panel, a key, a ring or the orb. Use the button beside the desk to send. Stand on a blue mark to frame a view.'
      : 'Click a panel, a key, a ring or the orb, or press E beside it. Press E at the TX key to send. Stand on a blue mark and press E to frame a view.'],
  credit: 'Inspired by YOSHIROTTEN’s BEYOND EARTH at TOKYO NODE. The works in this place are our own.',
};
const PLAQUE = 'The desk: a ground station of the kind that sent the first commands up. The photographs are reconstructions.';   // [ph]
const PENTA = [0, 2, 4, 7, 9];

export function mountSkyNode({ scene, world, player, camera, renderer, morning, hemi, light, pause, enter, travel, getActive, mobile }) {
  if (window.MallWorldPreview) return { inside: false, label: '', contains: () => false, update() {}, look() {} };
  const $ = id => document.getElementById(id);
  let hall = null, inside = false, framing = null, cardOpen = false, rodeThisVisit = false, looking = false;
  const local = new T.Vector3(), quiet = () => $('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const contains = p => p.x - SX > BOUNDS.minX && p.x - SX < BOUNDS.maxX && p.z - SZ > BOUNDS.minZ && p.z - SZ < BOUNDS.maxZ;
  let saved = null;
  const navy = new T.Color('#06060f');

  // First arrival: a dark 45F card covers the build and the shader compile, then fades.
  let building = false, ready = false;
  function build() {
    const t0 = performance.now();
    hall = buildSkyNode({ renderer, q: mobile ? .4 : 1 });
    hall.group.position.set(SX, 0, SZ); hall.group.visible = false; scene.add(hall.group);
    for (const l of hall.lights) scene.add(l);   // a fixed pool, kept for good once built: the light count never changes again
    hall.placeLights(local.set(player.pos.x - SX, EYE, player.pos.z - SZ), 1);
    const done = () => { if (ready) return; ready = true; veil.classList.remove('on'); };
    try {
      const rt = new T.WebGLRenderTarget(1, 1), prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt);
      hall.group.visible = true;
      const job = renderer.compileAsync ? renderer.compileAsync(hall.group, camera, scene) : null; renderer.setRenderTarget(prev);
      (job ?? Promise.resolve()).then(done, done).finally(() => rt.dispose());
    } catch { done(); }
    setTimeout(done, 7000);
    hall.buildMs = Math.round(performance.now() - t0);
    for (const c of hall.colliders) { const w = { minX: c.minX + SX, maxX: c.maxX + SX, minZ: c.minZ + SZ, maxZ: c.maxZ + SZ }; world.colliders.push(w); c.world = w; }
    // the lift doors: the one moving collider, kept in step with the hall's copy
    hall.doorWorld = hall.doorCollider.world;
    const C = hall.control;
    C.sound.tx = () => { glide(220, 880, 2.8, .05, 'sine'); glide(330, 1320, 2.8, .018, 'sine'); for (let i = 0; i < 9; i++) blip(i * .3, .012, 1600 + i * 120); };
    C.sound.rx = () => { for (const [i, f] of [[0, 1318], [1, 988], [2, 659]]) { tone(f, i * .42, 1.4, .016, 'triangle'); tone(f, i * .42 + .33, 1.2, .006, 'triangle'); } if (inside) morning.say?.('Something answers.', 3); };   // [ph]
    C.sound.click = (c, n = 1) => { for (let i = 0; i < Math.min(n, 6); i++) blip(i * .05, .02, c ? 900 + c.r * 700 + c.b * 300 : 1400); };
    C.sound.tune = () => { [110, 165, 220, 275, 330].forEach((f, i) => tone(f, i * .12, 3.6, .022, 'sine')); };
    C.sound.sat = () => { tone(523, 0, 1.6, .02, 'sine'); tone(1046, .02, 1.2, .008, 'sine'); };
    hall.lift.onFloor = f => blip(0, .006, 1800 + f * 8);
    hall.lift.onChime = () => { tone(784, 0, 1.3, .03, 'sine'); tone(1047, .32, 1.6, .03, 'sine'); };
    hall.lift.onArrive = () => morning.say?.('45F.', 2);   // [ph]
  }

  // ---- sound: a low ship's hum, room by room; tones only after the first touch or key ----
  let armed = false, ac = null, bed = null;
  const arm = () => { armed = true; };
  addEventListener('pointerdown', arm, { once: true, capture: true }); addEventListener('keydown', arm, { once: true, capture: true });
  const ctx = () => { if (!armed) return null; try { ac ??= morning.sound?.ctx ?? null; } catch { ac = null; } return ac; };
  function startBed() {
    const a = ctx(); if (!a || bed) return;
    const g = a.createGain(); g.gain.value = 0; const low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 380;
    const oscs = [[55, 'sawtooth', .5], [55.4, 'sawtooth', .5], [110.2, 'sine', .4], [82.5, 'triangle', .3]].map(([f, type, v]) => { const o = a.createOscillator(), og = a.createGain(); o.type = type; o.frequency.value = f; og.gain.value = v; o.connect(og).connect(low); o.start(); return o; });
    low.connect(g).connect(a.destination); bed = { g, low, oscs };
  }
  const bedTo = (v, cut = 380) => { if (bed && ac) { bed.g.gain.setTargetAtTime(v, ac.currentTime, .6); bed.low.frequency.setTargetAtTime(cut, ac.currentTime, .8); } };
  const stopBed = () => { if (!bed || !ac) return; const b = bed; bed = null; b.g.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => { try { for (const o of b.oscs) { o.stop(); o.disconnect(); } b.g.disconnect(); } catch {} }, 800); };
  function tone(hz, when = 0, dur = 1, vol = .02, type = 'sine') { const a = ctx(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05); }
  function glide(f0, f1, dur, vol, type) { const a = ctx(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .2); g.gain.setValueAtTime(vol, t + dur * .8); g.gain.exponentialRampToValueAtTime(.0001, t + dur + .6); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .7); }
  function blip(when = 0, vol = .015, hz = 1400) { const a = ctx(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .05); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .07); }
  const panelHz = p => 110 * Math.pow(2, (PENTA[p.c % 5] + 12 * (1 + (p.r >> 1))) / 12);

  // ---- the floor card, the veil, the frame ----
  const dlg = document.createElement('dialog'); dlg.id = 'sky-card'; dlg.setAttribute('aria-labelledby', 'sky-card-title');
  dlg.innerHTML = `<header><small>45F · AFTER CLOSING</small><button type="button" id="sky-card-close">Back to the floor ×</button></header><h2 id="sky-card-title"></h2>${CARD.lines(mobile).map(l => `<p>${l}</p>`).join('')}<p class="credit"></p>`;
  dlg.querySelector('h2').textContent = CARD.title; dlg.querySelector('.credit').textContent = CARD.credit;
  const css = document.createElement('style');
  css.textContent = `#sky-card{box-sizing:border-box;width:min(92vw,420px);padding:18px;border:1px solid #4a5cff;border-radius:12px;background:linear-gradient(160deg,#0c0d1c,#05050b);color:#e6eaff;font:14px/1.55 system-ui;box-shadow:0 18px 80px #000a}
  #sky-card::backdrop{background:#03030aa8}#sky-card header{display:flex;justify-content:space-between;align-items:center;gap:8px}#sky-card small{font:10px/1.4 ui-monospace,monospace;letter-spacing:.14em;color:#8fa6ff}
  #sky-card h2{font:300 30px Helvetica,Arial,sans-serif;letter-spacing:.04em;margin:14px 0 8px;color:#fff}#sky-card p{margin:6px 0 10px;color:#cdd4f2}#sky-card .credit{font-size:12px;color:#9fb0ff;border-top:1px solid #23284a;padding-top:10px}
  #sky-card button{background:#11142c;color:#e6eaff;border:1px solid #4a5cff;border-radius:7px;min-height:44px;min-width:44px;padding:8px 12px;font:13px system-ui}
  #sky-veil{position:fixed;inset:0;z-index:3;display:grid;place-items:center;background:#04040a;color:#eef2ff;font:200 72px Helvetica,Arial,sans-serif;letter-spacing:.08em;opacity:0;pointer-events:none;transition:opacity .9s}#sky-veil.on{opacity:1;transition:none}#sky-veil small{display:block;font:12px ui-monospace,monospace;letter-spacing:.24em;color:#8fa6ff;text-align:center;margin-top:8px}
  #sky-frame{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .35s}#sky-frame.on{opacity:1}
  #sky-frame::before,#sky-frame::after{content:'';position:absolute;left:0;right:0;height:7vh;background:#000}#sky-frame::before{top:0}#sky-frame::after{bottom:0}
  #sky-frame i{position:absolute;width:42px;height:42px;border:2px solid #a9c0ff}#sky-frame i:nth-child(1){left:6vw;top:calc(7vh + 14px);border-right:0;border-bottom:0}#sky-frame i:nth-child(2){right:6vw;top:calc(7vh + 14px);border-left:0;border-bottom:0}
  #sky-frame i:nth-child(3){left:6vw;bottom:calc(7vh + 14px);border-right:0;border-top:0}#sky-frame i:nth-child(4){right:6vw;bottom:calc(7vh + 14px);border-left:0;border-top:0}
  #sky-frame b{position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .5s}#sky-frame b.flash{opacity:.5;transition:none}
  body.sky-riding #objective{display:none!important}`;
  document.head.append(css); document.body.append(dlg);
  const veil = document.createElement('div'); veil.id = 'sky-veil'; veil.setAttribute('aria-hidden', 'true'); veil.innerHTML = '<div>45F<small>SKY NODE</small></div>'; document.body.append(veil);   // [ph]
  const frameEl = document.createElement('div'); frameEl.id = 'sky-frame'; frameEl.setAttribute('aria-hidden', 'true'); frameEl.innerHTML = '<i></i><i></i><i></i><i></i><b></b>'; document.body.append(frameEl);
  function openCard() { if (dlg.open) return; cardOpen = true; pause(); $('intro').hidden = true; dlg.showModal(); tone(659, 0, 1.2, .02); }
  function closeCard() { if (!dlg.open) return; dlg.close(); cardOpen = false; enter(); }
  dlg.querySelector('#sky-card-close').onclick = closeCard; dlg.addEventListener('cancel', e => { e.preventDefault(); closeCard(); });

  // ---- what each thing does ----
  const stats = { panels: 0, keys: 0, auras: 0 };
  const inCar = () => Math.abs(player.pos.x - SX) < 1.1 && player.pos.z - SZ > 2.15;
  function act(item, hit) {
    if (!hall) return;
    const C = hall.control;
    switch (item.kind) {
      case 'panel': { const p = hall.panels.tap(item.panel); if (p) { stats.panels++; const f = panelHz(p); tone(f, 0, 2.2, .022); tone(f * 2, .01, 1.2, .006); } break; }
      case 'key': { C.pressKey(item.index); stats.keys++; break; }
      case 'send': if (C.send()) morning.say?.('Signal away.', 2.5); else morning.say?.('Listening…', 1.5); break;   // [ph]
      case 'desk': C.flipDesk(item.seg); break;
      case 'tune': case 'ring': if (C.tune()) morning.say?.('The orbits line up.', 2.5); break;   // [ph]
      case 'satellite': C.turnSat(); break;
      case 'plaque': morning.say?.(PLAQUE, 6); break;
      case 'orb': { const v = hit ? Math.max(0, Math.min(1, (hit.y - hall.orb.orb.position.y) / 3.5 * .5 + .5)) : .5; hall.orb.pulse(v); tone(55, 0, 3, .035, 'sine'); tone(110, .05, 2.6, .02, 'sine'); tone(440 * (1 + v), .1, 2, .006, 'sine'); break; }
      case 'aura': { hall.auras.tap(item.aura); stats.auras++; tone(330, 0, 2.4, .014, 'sine'); tone(495, .08, 2.2, .01, 'sine'); break; }
      case 'spot': frame(item.spot); break;
      case 'card': openCard(); break;
      case 'ride': if (hall.lift.state === 'open') hall.closeAndGo(() => { if (inCar()) travel('tokyo'); else hall.reopen(); }); break;   // stepped out while the doors shut: they open again
    }
  }
  function frame(spot) {
    const dx = spot.look[0] - spot.x, dy = spot.look[1] - EYE, dz = spot.look[2] - spot.z;
    let yaw = Math.atan2(-dx, -dz); while (yaw - player.yaw > Math.PI) yaw -= Math.PI * 2; while (player.yaw - yaw > Math.PI) yaw += Math.PI * 2;
    player.keys.clear(); player.touchInput = null; player.vel.set(0, 0, 0); player.pos.x = SX + spot.x; player.pos.z = SZ + spot.z;
    framing = { t: 0, from: [player.yaw, player.pitch], to: [yaw, Math.max(-1.2, Math.atan2(dy, Math.hypot(dx, dz)))], shot: false };
    frameEl.classList.add('on');
  }
  morning.hooks.push(({ dist }) => {
    if (!inside || !hall || !ready) return null;
    const lift = hall.lift.state;
    let best = null, bd = 1e9;
    for (const it of hall.interact) {
      if (it.kind === 'ride' && lift !== 'open') continue;
      const d = dist(SX + it.x, SZ + it.z), r = d / it.reach; if (d < it.reach && (it.kind === 'spot' ? r - 1 : r) < bd) { bd = it.kind === 'spot' ? r - 1 : r; best = it; }
    }
    if (!best) return null;
    const C = hall.control, busy = best.kind === 'send' && (C.st.send || C.st.wait || C.st.reply);
    return { label: busy ? 'Listening…' : best.label, run: () => act(best) };   // [ph]
  });

  // ---- taps: on a panel, a key, a ring, the orb, an aura, the card (the centre of the screen while the mouse is captured) ----
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  let down = null;
  const onDown = e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; };
  const onUp = e => {
    if (!down || down.id !== e.pointerId) return; const d = down; down = null;
    if (!inside || !hall || !ready || !getActive() || document.querySelector('dialog[open]') || framing) return;
    if (performance.now() - d.t > 400 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    tapAt(document.pointerLockElement ? innerWidth / 2 : e.clientX, document.pointerLockElement ? innerHeight / 2 : e.clientY);
  };
  function tapAt(x, y) {
    if (!hall) return null;
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 16;
    hall.group.updateMatrixWorld();
    const C = hall.control, targets = [...hall.proxies, hall.panels.mesh, C.keyMesh, hall.auras.mesh];
    const hit = ray.intersectObjects(targets, false)[0];
    if (!hit) return null;
    const o = hit.object, p = hit.point.clone().sub(hall.group.position);
    let item = null;
    if (o === hall.panels.mesh) item = { kind: 'panel', panel: hit.instanceId, id: 'panel' + hit.instanceId };
    else if (o === C.keyMesh) item = { kind: 'key', index: hit.instanceId, id: 'key' + hit.instanceId };
    else if (o === hall.auras.mesh) item = { kind: 'aura', aura: hit.instanceId, id: 'aura' + hit.instanceId };
    else item = o.userData.item;
    if (!item) return null;
    act(item, p); return item.id;
  }
  renderer.domElement.addEventListener('pointerdown', onDown); renderer.domElement.addEventListener('pointerup', onUp);
  const look = $('look'); if (look) { look.addEventListener('pointerdown', onDown); look.addEventListener('pointerup', onUp); }

  // ---- where a thing sits on screen, for the tests ----
  const tv = new T.Vector3(), tm = new T.Matrix4();
  function worldOf(id) {
    if (!hall) return null; const C = hall.control;
    let m;
    if ((m = /^panel:(\d+)$/.exec(id))) { hall.panels.mesh.getMatrixAt(+m[1], tm); return tv.setFromMatrixPosition(tm).add(hall.group.position); }
    if ((m = /^key:(\d+)$/.exec(id))) { C.keyMesh.getMatrixAt(+m[1], tm); return tv.setFromMatrixPosition(tm).add(hall.group.position); }
    if ((m = /^ring:(\d+)$/.exec(id))) { const d = C.ringDefs[+m[1]]; return d?.proxy ? tv.copy(d.proxy.position).add(hall.group.position) : null; }
    if (id === 'orb') return tv.copy(hall.orb.orb.position).add(hall.group.position);
    if (id === 'send') return tv.setFromMatrixPosition(C.tx.matrix).add(hall.group.position);
    const it = hall.interact.find(i => i.id === id); if (!it) return null;
    if (it.proxy) { it.proxy.geometry.computeBoundingSphere(); return tv.copy(it.proxy.geometry.boundingSphere.center).applyMatrix4(it.proxy.matrixWorld); }
    return tv.set(SX + it.x, it.y ?? .5, SZ + it.z);
  }

  let lastRoom = -1, labelNow = 'SKY NODE · 01F · LIFT';   // [ph]
  return {
    get inside() { return inside; }, get built() { return !!hall; }, get ready() { return ready; }, get hall() { return hall; }, get label() { return labelNow; },
    get riding() { return !!hall && inside && hall.lift.state !== 'open'; }, get stats() { return stats; },
    contains, tapAt, act: id => { const it = hall?.interact.find(i => i.id === id); if (it) act(it); return !!it; }, card: { open: openCard, close: closeCard, get shown() { return cardOpen; } },
    // The lift's floor display on screen, for the tests: its rectangle, and whether all of it is in front of the camera.
    displayRect() {
      if (!hall) return null; const d = hall.display; d.updateMatrixWorld(); const pts = [[-.26, -.16], [.26, -.16], [-.26, .16], [.26, .16]].map(([x, y]) => new T.Vector3(x, y, 0).applyMatrix4(d.matrixWorld).project(camera));
      if (pts.some(p => p.z > 1 || p.z < -1)) return null;
      const xs = pts.map(p => (p.x + 1) / 2 * innerWidth), ys = pts.map(p => (1 - p.y) / 2 * innerHeight);
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    },
    where(id) { const p = worldOf(id); if (!p) return null; p.project(camera); if (p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return null; return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }; },
    // Renderer counts for one plain frame (no post), against the budget.
    renderStats() {
      if (!hall) return null;
      const info = renderer.info, auto = info.autoReset; info.autoReset = false; info.reset(); renderer.render(scene, camera);
      const out = { calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, lights: hall.lights.length, towers: hall.city.count, keys: hall.control.keys.length, panels: hall.panels.list.length, room: ROOMS[roomAt(player.pos.z - SZ, player.pos.x - SX)].name, buildMs: hall.buildMs };
      info.autoReset = auto; info.reset(); return out;
    },
    // The night outside, set after every other module has had its turn with the fog and the sky light (main.js calls
    // this last; update() runs early, so the zone label and the lift display agree on the same frame).
    look() {
      if (!looking || !inside) return;
      scene.background = navy; scene.fog.color.copy(FOG.color); scene.fog.near = FOG.near; scene.fog.far = FOG.far;
      if (camera.far !== 3400) { camera.far = 3400; camera.updateProjectionMatrix(); }
      if (hemi) { hemi.intensity = .24; hemi.color.set('#767894'); hemi.groundColor.set('#24090e'); }
      if (light) { light.intensity = .35; light.color.set('#dfe4ff'); }
    },
    update(dt, t, active) {
      const was = inside; inside = contains(player.pos);
      if (inside && !hall && !building) { building = true; veil.classList.add('on'); setTimeout(build, 60); }   // let the card paint first
      if (!hall) return;
      hall.group.visible = inside && ready;
      if (!inside) {
        if (was) {
          document.body.classList.remove('sky-riding');
          stopBed(); frameEl.classList.remove('on'); framing = null; rodeThisVisit = false;
          if (saved) { scene.background = saved.bg; scene.fog.color.copy(saved.fog); camera.far = saved.far; camera.updateProjectionMatrix(); if (hemi) { hemi.color.copy(saved.hemiC); hemi.groundColor.copy(saved.hemiG); } if (light) { light.intensity = saved.light; light.color.copy(saved.lightC); } saved = null; }
          if (hall.lift.state !== 'open') hall.lift.state = 'closed';
        }
        for (const l of hall.lights) l.intensity = 0;
        return;
      }
      if (!saved) saved = { bg: scene.background, fog: scene.fog.color.clone(), far: camera.far, hemiC: hemi?.color.clone(), hemiG: hemi?.groundColor.clone(), light: light?.intensity ?? 12, lightC: light?.color.clone() };
      if (!ready) return;
      const qt = quiet();
      looking = false;
      local.set(player.pos.x - SX, EYE, player.pos.z - SZ);
      // the ride up: inside the lift with the doors shut, the first time each visit
      if (!rodeThisVisit) {
        rodeThisVisit = true;
        if (Math.abs(local.x) < 1.15 && local.z > 2.1) { hall.ride(); player.yaw = 0; player.pitch = .22; dispatchEvent(new CustomEvent('mallworld:sky-ride')); } else hall.openNow();   // face the doors and the floor display
      }
      if (hall.doorWorld) { hall.doorWorld.minX = hall.doorCollider.minX + SX; hall.doorWorld.maxX = hall.doorCollider.maxX + SX; }
      hall.update(dt, t, { player: local, speed: active ? Math.hypot(player.vel.x, player.vel.z) : 0, quiet: qt, cam: camera });
      // the label after the update, so it shows the floor the display shows
      const r = roomAt(local.z, local.x); if (r !== lastRoom) { lastRoom = r; labelNow = `SKY NODE · 45F · ${ROOMS[r].name}`; }
      if (r === 0 && hall.lift.state !== 'open') labelNow = `SKY NODE · ${String(hall.lift.floor).padStart(2, '0')}F · LIFT`;
      else if (r === 0) labelNow = `SKY NODE · 45F · ${ROOMS[0].name}`;
      // the objective banner stays away from the ride and the open doors until you step out of the car
      document.body.classList.toggle('sky-riding', hall.lift.state === 'up' || hall.lift.state === 'opening' || r === 0);
      looking = true;   // the night outside is set in look(), after every other module
      if (framing) {
        framing.t += dt; const k = Math.min(1, framing.t / .9), e = k * k * (3 - 2 * k);
        player.yaw = framing.from[0] + (framing.to[0] - framing.from[0]) * e; player.pitch = framing.from[1] + (framing.to[1] - framing.from[1]) * e;
        if (k >= 1 && !framing.shot) { framing.shot = true; const b = frameEl.querySelector('b'); b.classList.add('flash'); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.remove('flash'))); blip(0, .02, 3000); morning.say?.('Framed.', 2); }   // [ph]
        if (framing.t > 2.6) { framing = null; frameEl.classList.remove('on'); }
      }
      // sound: the hum, louder by the desk and the orb; the orb pulls it up as you near
      if (active && !document.hidden) {
        startBed();
        const near = hall.orb.st.near, base = [.016, .012, .016, .026, .02 + near * .02, .016, .01][r] ?? .012;
        bedTo((qt ? .5 : 1) * base, 300 + near * 500 + (hall.control.st.send ? 400 : 0));
      } else bedTo(0);
    },
  };
}
