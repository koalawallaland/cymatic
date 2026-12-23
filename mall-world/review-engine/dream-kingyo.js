// dream-kingyo.js — Kingyo Hall · 8F [ph] inside Mall World: a department-store goldfish gallery after closing,
// reached from the place menu and the Resonance map. Inspired by Art Aquarium Museum GINZA (Hidetomo Kimura); the
// pieces are our own (kingyo-hall.js). Nothing is built until the first visit.
// Tap a tank (or press E beside it) to feed it; tap a bowl to change its light; stand on a gold mark to frame a shot.
import * as T from 'three';
import { EYE } from '@mall/world';
import { buildKingyoHall, ROOMS, roomAt, ARRIVAL, BOUNDS } from './kingyo-hall.js?v=7';

const GX = 2200, GZ = 0;                       // the hall's origin in the world, far past every other place
export const KINGYO_ENTRY = [GX + ARRIVAL[0], GZ + ARRIVAL[1]];
export const KINGYO_LABEL = 'Kingyo Hall · 8F';   // [ph]
// [ph] the floor card's words, for Astra
const CARD = {
  title: 'Kingyo Hall · 8F',
  lines: mobile => ['Five rooms of goldfish, flowers and light, on the eighth floor, after the store has closed.',
    mobile ? 'Tap a tank to feed the fish, or use the button beside it. Tap a bowl to change its light. Stand on a gold mark to frame a shot.'
      : 'Click a tank, or press E beside it, to feed the fish. Click a bowl to change its light. Stand on a gold mark and press E to frame a shot.'],
  credit: 'Inspired by Art Aquarium Museum GINZA, Hidetomo Kimura. The pieces in this hall are our own.',
};

export function mountKingyo({ scene, world, player, camera, renderer, morning, hemi, light, pause, enter, travel, getActive, mobile, lanternTide = () => null }) {
  if (window.MallWorldPreview) return { inside: false, label: '', contains: () => false, update() {} };
  const $ = id => document.getElementById(id);
  let hall = null, inside = false, mirror = null, framing = null, cardOpen = false;
  const local = new T.Vector3(), quiet = () => $('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const contains = p => p.x - GX > BOUNDS.minX && p.x - GX < BOUNDS.maxX && p.z - GZ > BOUNDS.minZ && p.z - GZ < BOUNDS.maxZ;
  const saved = { light: light?.intensity ?? 12, lightColor: light?.color.clone() };

  // First arrival: a dark 8F card covers the build and the shader compile, then fades.
  let building = false, ready = false;
  function build() {
    const q = mobile ? .4 : 1, t0 = performance.now();
    hall = buildKingyoHall({ renderer, q, reduced: quiet });
    hall.group.position.set(GX, 0, GZ); hall.group.visible = false; scene.add(hall.group);
    for (const l of hall.lights) scene.add(l);   // a fixed pool, kept for good once built: the light count never changes again
    hall.placeLights(local.set(player.pos.x - GX, EYE, player.pos.z - GZ), 1);
    // Compile every material ahead, for the render-target pass the game draws through, without blocking the page.
    const done = () => { if (ready) return; ready = true; veil.classList.remove('on'); };
    try {
      const rt = new T.WebGLRenderTarget(1, 1), prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt);
      const job = renderer.compileAsync ? renderer.compileAsync(hall.group, camera, scene) : null; renderer.setRenderTarget(prev);
      (job ?? Promise.resolve()).then(done, done).finally(() => rt.dispose());
    } catch { done(); }
    setTimeout(done, 6000);
    hall.buildMs = Math.round(performance.now() - t0);
    for (const c of hall.colliders) world.colliders.push({ minX: c.minX + GX, maxX: c.maxX + GX, minZ: c.minZ + GZ, maxZ: c.maxZ + GZ });
    hall.fish.onPop = () => pop(1);
    // On computers the black floor is a real mirror at half resolution, laid over the lacquer at a third.
    if (!mobile && new URLSearchParams(location.search).get('mirror') !== '0') import('three/addons/objects/Reflector.js').then(({ Reflector }) => {
      const RS = Reflector.ReflectorShader, k = Math.min(devicePixelRatio, 2) * .5;
      const shader = { name: 'KingyoFloor', uniforms: { ...T.UniformsUtils.clone(RS.uniforms), alpha: { value: .26 } }, vertexShader: RS.vertexShader,
        fragmentShader: RS.fragmentShader.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float alpha;').replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', 'gl_FragColor = vec4( base.rgb * color, alpha );') };
      mirror = new Reflector(new T.PlaneGeometry(18, 123), { textureWidth: innerWidth * k | 0, textureHeight: innerHeight * k | 0, color: 0xb8b0b0, clipBias: .003, shader });
      mirror.material.transparent = true; mirror.material.depthWrite = false; mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, .003, -50.5); mirror.renderOrder = 1; mirror.name = 'kingyo-mirror';
      // The mirror's slanted camera culls almost nothing, so it would draw the whole of Mall World from in here.
      // It reflects only the hall: everything else is hidden for its pass (lights stay, so no shader changes).
      const reflect = mirror.onBeforeRender, off = [];
      const far = new T.Vector3(), sph = new T.Sphere();
      // ... and of the hall, only what is near you (the rooms beyond the doors are hidden in the reflection), and not the
      // 3D flowers, whose painted canopy reflects in their place, nor fish and bamboo from rooms the main view isn't drawing either (same rule, so nothing jumps at a door).
      mirror.onBeforeRender = function (r, s, c) { off.length = 0; const here = roomAt(c.position.z - GZ); for (const o of s.children) if (o !== hall.group && !o.isLight && o.visible) { o.visible = false; off.push(o); }
        for (const o of hall.group.children) { const g = o.geometry; if (!o.visible || o === mirror || !g) continue; if (o.userData.noMirror || (o.userData.room !== undefined && Math.abs(o.userData.room - here) > 1)) { o.visible = false; off.push(o); continue; } const b = o.boundingSphere ?? (g.boundingSphere || g.computeBoundingSphere(), g.boundingSphere); if (!b) continue; sph.copy(b).applyMatrix4(o.matrixWorld); if (sph.center.distanceTo(c.position) - sph.radius > 24) { o.visible = false; off.push(o); } }
        try { reflect.call(this, r, s, c); } finally { for (const o of off) o.visible = true; } };
      hall.group.add(mirror);
    }).catch(() => {});
  }

  // ---- sound: soft water, room tone, a bubble now and then, pops when fed ----
  let armed = false, ac = null, bed = null, nextBubble = 0;
  const arm = () => { armed = true; };
  addEventListener('pointerdown', arm, { once: true, capture: true }); addEventListener('keydown', arm, { once: true, capture: true });
  const ctx = () => { if (!armed) return null; try { ac ??= morning.sound?.ctx ?? null; } catch { ac = null; } return ac; };
  function startBed() {
    const a = ctx(); if (!a || bed) return;
    const len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
    const low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 520;
    const trickle = a.createBiquadFilter(); trickle.type = 'bandpass'; trickle.frequency.value = 1700; trickle.Q.value = 1.4;
    const g = a.createGain(), gt = a.createGain(); g.gain.value = 0; gt.gain.value = .25;
    src.connect(low).connect(g); src.connect(trickle).connect(gt).connect(g); g.connect(a.destination); src.start();
    bed = { src, g };
  }
  const bedTo = v => { if (bed && ac) bed.g.gain.setTargetAtTime(v, ac.currentTime, .6); };
  const stopBed = () => { if (!bed || !ac) return; const b = bed; bed = null; b.g.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => { try { b.src.stop(); b.src.disconnect(); b.g.disconnect(); } catch {} }, 800); };
  const blip = (when = 0, vol = .02) => { const a = ctx(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; const f = 320 + Math.random() * 380; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.6, t + .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .12); };
  let popAt = 0; function pop(n = 6) { const now = performance.now(); if (n === 1 && now - popAt < 90) return; popAt = now; for (let i = 0; i < n; i++) blip(i * .05 + Math.random() * .04, .028); }
  const chime = hz => { const a = ctx(); if (!a) return; const t = a.currentTime; for (const [m, v] of [[1, .03], [2.01, .012], [3, .006]]) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = hz * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.7); } };
  const shutter = () => { const a = ctx(); if (!a) return; const t = a.currentTime, b = a.createBuffer(1, a.sampleRate * .06 | 0, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = .12; s.connect(g).connect(a.destination); s.start(t); };

  // ---- the floor card ----
  const dlg = document.createElement('dialog'); dlg.id = 'kingyo-card'; dlg.setAttribute('aria-labelledby', 'kingyo-card-title');
  dlg.innerHTML = `<header><small>8F · AFTER CLOSING</small><button type="button" id="kingyo-card-close">Back to the hall ×</button></header><h2 id="kingyo-card-title"></h2>${CARD.lines(mobile).map(l => `<p>${l}</p>`).join('')}<p class="credit"></p>`;
  dlg.querySelector('h2').textContent = CARD.title; dlg.querySelector('.credit').textContent = CARD.credit;
  const css = document.createElement('style');
  css.textContent = `#kingyo-card{box-sizing:border-box;width:min(92vw,420px);padding:18px;border:1px solid #b98a3e;border-radius:12px;background:linear-gradient(160deg,#1b0d0e,#0b0607);color:#f3e2c4;font:14px/1.55 system-ui;box-shadow:0 18px 80px #000a}
  #kingyo-card::backdrop{background:#0a0405a8}#kingyo-card header{display:flex;justify-content:space-between;align-items:center;gap:8px}#kingyo-card small{font:10px/1.4 ui-monospace,monospace;letter-spacing:.14em;color:#d8a85a}
  #kingyo-card h2{font:400 30px Georgia,serif;margin:14px 0 8px;color:#f0c879}#kingyo-card p{margin:6px 0 10px;color:#e3cfb2}#kingyo-card .credit{font-size:12px;color:#c9a46a;border-top:1px solid #4a2a1c;padding-top:10px}
  #kingyo-card button{background:#2a1212;color:#f3e2c4;border:1px solid #b98a3e;border-radius:7px;min-height:44px;min-width:44px;padding:8px 12px;font:13px system-ui}
  #kingyo-veil{position:fixed;inset:0;z-index:3;display:grid;place-items:center;background:#070405;color:#f0c879;font:600 64px Georgia,serif;letter-spacing:.06em;opacity:0;pointer-events:none;transition:opacity .9s}#kingyo-veil.on{opacity:1;transition:none}#kingyo-veil small{display:block;font:12px ui-monospace,monospace;letter-spacing:.2em;color:#c99a50;text-align:center;margin-top:8px}
  #kingyo-frame{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .35s}#kingyo-frame.on{opacity:1}
  #kingyo-frame::before,#kingyo-frame::after{content:'';position:absolute;left:0;right:0;height:7vh;background:#000}#kingyo-frame::before{top:0}#kingyo-frame::after{bottom:0}
  #kingyo-frame i{position:absolute;width:42px;height:42px;border:2px solid #f0c879}#kingyo-frame i:nth-child(1){left:6vw;top:calc(7vh + 14px);border-right:0;border-bottom:0}#kingyo-frame i:nth-child(2){right:6vw;top:calc(7vh + 14px);border-left:0;border-bottom:0}
  #kingyo-frame i:nth-child(3){left:6vw;bottom:calc(7vh + 14px);border-right:0;border-top:0}#kingyo-frame i:nth-child(4){right:6vw;bottom:calc(7vh + 14px);border-left:0;border-top:0}
  #kingyo-frame b{position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .5s}#kingyo-frame b.flash{opacity:.55;transition:none}`;
  document.head.append(css); document.body.append(dlg);
  const veil = document.createElement('div'); veil.id = 'kingyo-veil'; veil.setAttribute('aria-hidden', 'true'); veil.innerHTML = '<div>8F<small>KINGYO HALL</small></div>'; document.body.append(veil);   // [ph]
  const frameEl = document.createElement('div'); frameEl.id = 'kingyo-frame'; frameEl.setAttribute('aria-hidden', 'true'); frameEl.innerHTML = '<i></i><i></i><i></i><i></i><b></b>'; document.body.append(frameEl);
  function openCard() { if (dlg.open) return; cardOpen = true; pause(); $('intro').hidden = true; dlg.showModal(); chime(523); }
  function closeCard() { if (!dlg.open) return; dlg.close(); cardOpen = false; enter(); }
  dlg.querySelector('#kingyo-card-close').onclick = closeCard; dlg.addEventListener('cancel', e => { e.preventDefault(); closeCard(); });

  // ---- what each thing does ----
  function act(item, hit) {
    if (!hall) return;
    if (item.kind === 'tank') { if (hall.feed(item, hit)) { pop(6); morning.say?.('The fish rush up to the food.', 2.5); } }   // [ph]
    else if (item.kind === 'bowl') { const name = hall.cycle(item); chime(392 + item.index * 66); morning.say?.(`The bowl glows ${name}.`, 2.5); }   // [ph]
    else if (item.kind === 'spot') frame(item.spot);
    else if (item.kind === 'card') openCard();
    else if (item.kind === 'exit') travel('tokyo');
    else if (item.kind === 'tide') { if (!lanternTide()?.enter?.()) morning.say?.('The door won’t open just now.', 2); }   // down to Lantern Tide; its own exit brings you back here   [ph]
  }
  function frame(spot) {
    const dx = spot.look[0] - spot.x, dy = spot.look[1] - EYE, dz = spot.look[2] - spot.z;
    let yaw = Math.atan2(-dx, -dz); while (yaw - player.yaw > Math.PI) yaw -= Math.PI * 2; while (player.yaw - yaw > Math.PI) yaw += Math.PI * 2;
    player.keys.clear(); player.touchInput = null; player.vel.set(0, 0, 0); player.pos.x = GX + spot.x; player.pos.z = GZ + spot.z;
    framing = { t: 0, from: [player.yaw, player.pitch], to: [yaw, Math.atan2(dy, Math.hypot(dx, dz))], shot: false };
    frameEl.classList.add('on');
  }
  morning.hooks.push(({ dist }) => {
    if (!inside || !hall) return null;
    let best = null, bd = 1e9;
    for (const it of hall.interact) { const d = dist(GX + it.x, GZ + it.z), r = d / it.reach; if (d < it.reach && (it.kind === 'spot' ? r - 1 : r) < bd) { bd = it.kind === 'spot' ? r - 1 : r; best = it; } }
    return best ? { label: best.label, run: () => act(best) } : null;
  });

  // ---- taps: on the glass of a tank or a bowl (the centre of the screen while the mouse is captured) ----
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  let down = null;
  const onDown = e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; };
  const onUp = e => {
    if (!down || down.id !== e.pointerId) return; const d = down; down = null;
    if (!inside || !hall || !getActive() || document.querySelector('dialog[open]') || framing) return;
    if (performance.now() - d.t > 400 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    tapAt(document.pointerLockElement ? innerWidth / 2 : e.clientX, document.pointerLockElement ? innerHeight / 2 : e.clientY);
  };
  function tapAt(x, y) {
    if (!hall) return null;
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 9;
    hall.group.updateMatrixWorld();
    const hit = ray.intersectObjects(hall.proxies, false).find(h => h.object.userData.item);
    if (!hit) return null;
    const item = hit.object.userData.item, p = hit.point.clone().sub(hall.group.position);
    act(item, p); return item.id;
  }
  renderer.domElement.addEventListener('pointerdown', onDown); renderer.domElement.addEventListener('pointerup', onUp);
  const look = $('look'); if (look) { look.addEventListener('pointerdown', onDown); look.addEventListener('pointerup', onUp); }

  // ---- the frame ----
  let lastRoom = -1, labelNow = KINGYO_LABEL;
  return {
    get inside() { return inside; }, get built() { return !!hall; }, get ready() { return ready; }, get hall() { return hall; }, get label() { return labelNow; }, get mirror() { return !!mirror; },
    contains, tapAt, act: id => { const it = hall?.interact.find(i => i.id === id); if (it) act(it); return !!it; }, card: { open: openCard, close: closeCard, get shown() { return cardOpen; } },
    // Where an item sits on screen, for the tests.
    where(id) {
      const it = hall?.interact.find(i => i.id === id); if (!it) return null;
      const p = new T.Vector3(); if (it.proxy) { it.proxy.geometry.computeBoundingSphere(); p.copy(it.proxy.geometry.boundingSphere.center).applyMatrix4(it.proxy.matrixWorld); } else p.set(GX + it.x, .5, GZ + it.z);
      p.project(camera); if (p.z > 1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1) return null;
      return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
    },
    // Renderer counts for one plain frame of the hall (no post), against the budget.
    stats() {
      if (!hall) return null;
      const info = renderer.info, auto = info.autoReset; info.autoReset = false; info.reset(); renderer.render(scene, camera);
      const out = { calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, lights: hall.lights.length, fish: hall.fish.count, pellets: hall.fish.pellets.length, bubbles: hall.fish.bubbles.length, eaten: hall.fish.eaten, mirror: !!mirror, room: ROOMS[roomAt(player.pos.z - GZ)].name };
      info.autoReset = auto; info.reset(); return out;
    },
    update(dt, t, active) {
      const was = inside; inside = contains(player.pos);
      if (inside && !hall && !building) { building = true; veil.classList.add('on'); setTimeout(build, 60); }   // let the card paint first
      if (!hall) return;
      hall.group.visible = inside && ready;
      if (!inside) {
        if (was) { stopBed(); if (light) { light.intensity = saved.light; light.color.copy(saved.lightColor); } frameEl.classList.remove('on'); framing = null; }
        if (hall) for (const l of hall.lights) l.intensity = 0;
        return;
      }
      const qt = quiet();
      local.set(player.pos.x - GX, EYE, player.pos.z - GZ);
      const r = roomAt(local.z); if (r !== lastRoom) { lastRoom = r; labelNow = `KINGYO HALL · 8F · ${ROOMS[r].name}`; }
      hall.update(dt, t, { player: local, speed: active ? Math.hypot(player.vel.x, player.vel.z) : 0, quiet: qt });
      // the hall's own dark: warm-black fog, the sky light down, a soft gold light carried with you
      scene.fog.color.set('#0b0607'); scene.fog.near = 12; scene.fog.far = 46;
      if (hemi) hemi.intensity = .32;
      if (light) { light.intensity = .6; light.color.set('#ffd49a'); }   // the light carried with you, kept low so the black floor doesn't flare
      if (framing) {
        framing.t += dt; const k = Math.min(1, framing.t / .8), e = k * k * (3 - 2 * k);
        player.yaw = framing.from[0] + (framing.to[0] - framing.from[0]) * e; player.pitch = framing.from[1] + (framing.to[1] - framing.from[1]) * e;
        if (k >= 1 && !framing.shot) { framing.shot = true; shutter(); const b = frameEl.querySelector('b'); b.classList.add('flash'); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.remove('flash'))); morning.say?.('Framed.', 2); }   // [ph]
        if (framing.t > 2.4) { framing = null; frameEl.classList.remove('on'); }
      }
      // sound
      if (active && !document.hidden) { startBed(); bedTo(qt ? .02 : .035); if (t > nextBubble) { nextBubble = t + 1.2 + Math.random() * 3; blip(0, .012); } } else bedTo(0);
    },
  };
}
