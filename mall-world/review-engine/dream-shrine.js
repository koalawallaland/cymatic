// dream-shrine.js — the Pink Shrine inside Mall World (KT, 22 Dec 2026): a pink tahoto in cherry blossom, a permanent
// spring afternoon and a refuge. Reached from Jiufen ("Follow the pink lanterns") and the place menu, as before.
// Inspired by the pink tahoto of Tsubosaka-dera (Minami-Hokke-ji) in Takatori, Nara; the buildings are our own
// (shrine-place.js). Nothing is built until the first visit. Words on screen are Claude's placeholders [ph] for Astra.
import * as T from 'three';
import { EYE } from '@mall/world';
import { buildPinkShrine, ARRIVAL, BOUNDS, ZONES, zoneAt, PAGODA } from './shrine-place.js?v=13';

const NX = -9000, NZ = 0;                      // far from every other place, so its sky and fog never reach them
export const SHRINE_ENTRY = [NX + ARRIVAL[0], NZ + ARRIVAL[1]];
export const SHRINE_AT = [NX + PAGODA[0], NZ + PAGODA[1]];
const CARD = {   // [ph] words for Astra
  title: 'Pink Shrine',
  lines: mobile => ['A pink pagoda in cherry blossom, where it is always a spring afternoon. Nothing follows you here.',
    mobile ? 'Tap the water to wash your hands, the rope to ring the bell, a deer to bow. Stand on the pink ring to look up.'
      : 'Press E by the water to wash your hands, by the rope to ring the bell, by a deer to bow. Stand on the pink ring to look up.'],
  credit: 'Inspired by the pink tahōtō of Tsubosaka-dera (Minami-Hokke-ji) in Takatori, Nara, seen through cherry blossoms. The buildings here are our own. Deer model made with Meshy.',
};
const FOG = { color: new T.Color('#f3dfe8'), near: 40, far: 260 };

export function mountPinkShrine({ scene, world, player, camera, renderer, morning, hemi, light, pause, enter, getActive, mobile }) {
  if (window.MallWorldPreview) return { inside: false, label: '', contains: () => false, update() {}, look() {} };
  const $ = id => document.getElementById(id);
  let place = null, inside = false, building = false, ready = false, framing = null, cardOpen = false, looking = false, saved = null, seen = false, firstDone = false;
  try { seen = localStorage.getItem('mw-shrine-seen') === '1'; } catch {}
  const local = new T.Vector3(), quiet = () => $('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const contains = p => p.x - NX > BOUNDS.minX - 1 && p.x - NX < BOUNDS.maxX + 1 && p.z - NZ > BOUNDS.minZ - 1 && p.z - NZ < BOUNDS.maxZ + 1;

  function build() {
    const t0 = performance.now();
    place = buildPinkShrine({ renderer, q: mobile ? .4 : 1 });
    place.group.position.set(NX, 0, NZ); place.group.visible = false; scene.add(place.group);
    for (const l of place.lights) { l.position.x += NX; l.position.z += NZ; if (l.isLight) l.userData.on = l.intensity; scene.add(l); }   // a fixed pool: only intensity changes after this, so no shader recompiles
    const done = () => { if (ready) return; ready = true; veil.classList.remove('on'); if (!seen) setTimeout(openCard, 500); };
    // wait for the deer, then compile everything behind the veil, so nothing hitches on the first step
    place.deerReady.then(() => {
      const rt = new T.WebGLRenderTarget(1, 1), prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt);
      const was = place.group.visible; place.group.visible = true;
      const job = renderer.compileAsync ? renderer.compileAsync(place.group, camera, scene) : Promise.resolve();
      place.group.visible = was; renderer.setRenderTarget(prev); return job.finally(() => rt.dispose());
    }).then(done, done);
    setTimeout(done, 7000);
    place.buildMs = Math.round(performance.now() - t0);
    for (const c of place.colliders) world.colliders.push({ minX: c.minX + NX, maxX: c.maxX + NX, minZ: c.minZ + NZ, maxZ: c.maxZ + NZ });
  }

  // ---- sound: wind in the trees, birds now and then, the bells at the corners; through the game's own volume ----
  let armed = false, bed = null, birdT = 3;
  const arm = () => { armed = true; };
  addEventListener('pointerdown', arm, { once: true, capture: true }); addEventListener('keydown', arm, { once: true, capture: true });
  const ctx = () => { if (!armed) return null; try { return morning.sound?.ctx ?? null; } catch { return null; } };
  const out = a => { try { return morning.sound?.bus ?? a.destination; } catch { return a.destination; } };
  function startBed() {
    const a = ctx(); if (!a || bed) return;
    const len = a.sampleRate * 3, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = .6; const g = a.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(out(a)); src.start(); bed = { src, f, g };
  }
  const bedTo = (v, hz = 600) => { const a = ctx(); if (bed && a) { bed.g.gain.setTargetAtTime(v, a.currentTime, .8); bed.f.frequency.setTargetAtTime(hz, a.currentTime, 1.2); } };
  const stopBed = () => { const a = ctx(); if (!bed || !a) return; const b = bed; bed = null; b.g.gain.setTargetAtTime(0, a.currentTime, .2); setTimeout(() => { try { b.src.stop(); b.src.disconnect(); } catch {} }, 900); };
  function tone(hz, when = 0, dur = 1, vol = .02, type = 'sine') {
    const a = ctx(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out(a)); o.start(t); o.stop(t + dur + .05);
  }
  function chirp(when = 0) {
    const a = ctx(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(), f0 = 2600 + Math.random() * 1400;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (1.3 + Math.random() * .4), t + .07); o.frequency.exponentialRampToValueAtTime(f0 * .9, t + .13);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.006, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .15); o.connect(g).connect(out(a)); o.start(t); o.stop(t + .2);
  }
  const bell = () => { tone(1568, 0, 2.6, .02, 'sine'); tone(2093, .02, 2.2, .012, 'sine'); tone(3136, .04, 1.4, .005, 'sine'); for (let i = 0; i < 6; i++) tone(2637 + Math.random() * 700, .15 + i * .11, .5, .004, 'triangle'); };
  const water = () => { for (let i = 0; i < 10; i++) tone(900 + Math.random() * 900, i * .06, .12, .006, 'sine'); };

  // ---- the floor card and the veil ----
  const dlg = document.createElement('dialog'); dlg.id = 'shrine-card'; dlg.setAttribute('aria-labelledby', 'shrine-card-title');
  dlg.innerHTML = `<header><small>PINK SHRINE · SPRING</small><button type="button" id="shrine-card-close">Into the blossom ×</button></header><h2 id="shrine-card-title"></h2>${CARD.lines(mobile).map(l => `<p>${l}</p>`).join('')}<p class="credit"></p>`;
  dlg.querySelector('h2').textContent = CARD.title; dlg.querySelector('.credit').textContent = CARD.credit;
  const css = document.createElement('style');
  css.textContent = `@font-face{font-family:'Fraunces';font-style:italic;font-weight:500;font-display:swap;src:url(fonts/files/fraunces-latin-500-italic.woff2) format('woff2')}
  #shrine-card{box-sizing:border-box;width:min(92vw,420px);padding:18px;border:1px solid #ffc6de;border-radius:18px;background:linear-gradient(160deg,#3a1d52f2,#2a2256f2 60%,#1d3550f2);color:#fff3fa;font:14px/1.55 system-ui;box-shadow:0 0 40px #ff8fdc55}
  #shrine-card::backdrop{background:#2a12306b;backdrop-filter:blur(2px)}#shrine-card header{display:flex;justify-content:space-between;align-items:center;gap:8px}#shrine-card small{font:11px/1.4 ui-monospace,monospace;letter-spacing:.16em;color:#ffd9f4}
  #shrine-card h2{font:500 italic 38px/1.05 'Fraunces',Georgia,serif;margin:14px 0 8px;color:#fff;text-shadow:0 0 14px #ff7fd6aa}#shrine-card p{margin:6px 0 10px;color:#f6e6f1}#shrine-card .credit{font-size:12px;color:#ffd9f4;border-top:1px solid #ffffff2a;padding-top:10px}
  #shrine-card button{white-space:nowrap;background:#2a1838;color:#fff3fa;border:1px solid #ffc6de;border-radius:999px;min-height:44px;min-width:44px;padding:8px 14px;font:13px system-ui}
  body.shrine-here #objective{display:none}
  #shrine-veil{position:fixed;inset:0;z-index:3;display:grid;place-items:center;background:linear-gradient(180deg,#bcd6f5,#f8dbe6);color:#fff;font:500 italic 64px 'Fraunces',Georgia,serif;text-shadow:0 0 18px #ff7fd6;opacity:0;pointer-events:none;transition:opacity 1s}#shrine-veil.on{opacity:1}
  #shrine-frame{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .4s}#shrine-frame.on{opacity:1}
  #shrine-frame::before,#shrine-frame::after{content:'';position:absolute;left:0;right:0;height:8vh;background:#1a0f1e}#shrine-frame::before{top:0}#shrine-frame::after{bottom:0}`;
  document.head.append(css); document.body.append(dlg);
  const veil = document.createElement('div'); veil.id = 'shrine-veil'; veil.setAttribute('aria-hidden', 'true'); veil.textContent = 'Pink Shrine'; document.body.append(veil);
  const frameEl = document.createElement('div'); frameEl.id = 'shrine-frame'; frameEl.setAttribute('aria-hidden', 'true'); document.body.append(frameEl);
  function openCard() { if (dlg.open || !inside) return; cardOpen = true; pause(); $('intro').hidden = true; dlg.showModal(); tone(1318, 0, 1.6, .015); }
  function closeCard() {
    if (!dlg.open) return; dlg.close(); cardOpen = false; enter();
    if (!seen) { seen = true; try { localStorage.setItem('mw-shrine-seen', '1'); } catch {} }
    if (!firstDone) { firstDone = true; dispatchEvent(new CustomEvent('mallworld:shrine-first')); }
  }
  dlg.querySelector('#shrine-card-close').onclick = closeCard; dlg.addEventListener('cancel', e => { e.preventDefault(); closeCard(); });

  // ---- what each thing does ----
  const stats = { washed: 0, rang: 0, bows: 0, framed: 0 };
  let clock = 0;
  function act(item) {
    if (!place) return;
    switch (item.kind) {
      case 'wash': place.wash(); stats.washed++; water(); morning.say?.('Cold water. Left hand, right hand, then the ladle back where it was.', 4); break;   // [ph]
      case 'bell': place.ring(clock); stats.rang++; bell(); morning.say?.('The bell carries. Petals let go all at once.', 3.5); break;   // [ph]
      case 'deer': if (place.bowDeer(item.deer)) { stats.bows++; tone(523, .5, .6, .008); morning.say?.('You bow. The deer bows back.', 3); } break;   // [ph]
      case 'spot': frame(item.spot); break;
    }
  }
  function frame(spot) {
    const dx = spot.look[0] - spot.x, dy = spot.look[1] - EYE, dz = spot.look[2] - spot.z;
    let yaw = Math.atan2(-dx, -dz); while (yaw - player.yaw > Math.PI) yaw -= Math.PI * 2; while (player.yaw - yaw > Math.PI) yaw += Math.PI * 2;
    player.keys.clear(); player.touchInput = null; player.vel.set(0, 0, 0); player.pos.x = NX + spot.x; player.pos.z = NZ + spot.z;
    framing = { t: 0, from: [player.yaw, player.pitch], to: [yaw, Math.min(1.1, Math.atan2(dy, Math.hypot(dx, dz)))] };
    frameEl.classList.add('on'); stats.framed++;
  }
  morning.hooks.push(({ dist }) => {
    if (!inside || !place || !ready) return null;
    let best = null, bd = 1e9;
    for (const it of place.interact) { const d = dist(NX + it.x, NZ + it.z), r = d / it.reach; if (d < it.reach && r < bd) { bd = r; best = it; } }
    return best ? { label: best.label, run: () => act(best) } : null;
  });

  // ---- taps: on the water, the rope or a deer (the centre of the screen while the mouse is captured) ----
  const ray = new T.Raycaster(), ndc = new T.Vector2(); let down = null;
  const onDown = e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; };
  const onUp = e => {
    if (!down || down.id !== e.pointerId) return; const d = down; down = null;
    if (!inside || !place || !ready || !getActive() || document.querySelector('dialog[open]') || framing) return;
    if (performance.now() - d.t > 400 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    tapAt(document.pointerLockElement ? innerWidth / 2 : e.clientX, document.pointerLockElement ? innerHeight / 2 : e.clientY);
  };
  function tapAt(x, y) {
    if (!place) return null; ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 9;
    place.group.updateMatrixWorld(); const hit = ray.intersectObjects(place.proxies, false)[0]; const item = hit?.object.userData.item;
    if (!item) return null; act(item); return item.id;
  }
  renderer.domElement.addEventListener('pointerdown', onDown); renderer.domElement.addEventListener('pointerup', onUp);
  const look = $('look'); if (look) { look.addEventListener('pointerdown', onDown); look.addEventListener('pointerup', onUp); }

  let labelNow = 'PINK SHRINE';
  return {
    get inside() { return inside; }, get built() { return !!place; }, get ready() { return ready; }, get place() { return place; }, get label() { return labelNow; }, get stats() { return stats; },
    contains, tapAt, act: id => { const it = place?.interact.find(i => i.id === id); if (it) act(it); return !!it; }, card: { open: openCard, close: closeCard, get shown() { return cardOpen; } },
    renderStats() {
      if (!place) return null; const info = renderer.info, auto = info.autoReset; info.autoReset = false; info.reset(); renderer.render(scene, camera);
      const r = { calls: info.render.calls, triangles: info.render.triangles, ...place.counts }; info.autoReset = auto; info.reset(); return r;
    },
    // spring light and pale fog, set after every other module (main.js calls this last)
    look() {
      if (!looking || !inside) return;
      scene.background = FOG.color; scene.fog.color.copy(FOG.color); scene.fog.near = FOG.near; scene.fog.far = FOG.far;
      if (camera.far < 900) { camera.far = 900; camera.updateProjectionMatrix(); }
      if (hemi) { hemi.intensity = 1.05; hemi.color.set('#e6ecff'); hemi.groundColor.set('#f0cfd6'); }
      if (light) { light.intensity = .4; light.color.set('#fff0e6'); }
    },
    update(dt, t, active) {
      clock = t;
      const was = inside; inside = contains(player.pos); if (inside !== was) document.body.classList.toggle('shrine-here', inside);   // a refuge: no chapter nudges
      if (inside && !place && !building) { building = true; veil.classList.add('on'); setTimeout(build, 60); }
      if (!place) return;
      place.group.visible = inside && ready;
      if (!inside) {
        if (was) {
          stopBed(); frameEl.classList.remove('on'); framing = null;
          if (saved) { scene.background = saved.bg; scene.fog.color.copy(saved.fog); scene.fog.near = saved.near; scene.fog.far = saved.fogFar; camera.far = saved.far; camera.updateProjectionMatrix(); if (hemi) { hemi.color.copy(saved.hemiC); hemi.groundColor.copy(saved.hemiG); hemi.intensity = saved.hemiI; } if (light) { light.intensity = saved.light; light.color.copy(saved.lightC); } saved = null; }
        }
        for (const l of place.lights) if (l.isLight) l.intensity = 0;
        return;
      }
      for (const l of place.lights) if (l.isLight) l.intensity = l.userData.on;
      if (!saved) saved = { bg: scene.background, fog: scene.fog.color.clone(), near: scene.fog.near, fogFar: scene.fog.far, far: camera.far, hemiC: hemi?.color.clone(), hemiG: hemi?.groundColor.clone(), hemiI: hemi?.intensity ?? 1, light: light?.intensity ?? 12, lightC: light?.color.clone() };
      if (!ready) return;
      const qt = quiet();
      local.set(player.pos.x - NX, EYE, player.pos.z - NZ);
      place.sky.position.set(camera.position.x - NX, camera.position.y, camera.position.z - NZ);
      place.update(dt, t, { player: local, quiet: qt });
      { let zi = zoneAt(local.z); if (zi === 1 && local.x > -3) zi = local.z > -34 ? 0 : 2; labelNow = 'PINK SHRINE · ' + ZONES[zi].name; }   // THE WATER only by the water
      looking = true;
      if (framing) {
        framing.t += dt; const k = Math.min(1, framing.t / 1.1), e = k * k * (3 - 2 * k);
        player.yaw = framing.from[0] + (framing.to[0] - framing.from[0]) * e; player.pitch = framing.from[1] + (framing.to[1] - framing.from[1]) * e;
        if (framing.t > 3.2 || (framing.t > .4 && (player.keys.size || player.touchInput))) { framing = null; frameEl.classList.remove('on'); }   // any move hands the camera back early
      }
      if (active && !document.hidden) {
        startBed(); bedTo((qt ? .4 : 1) * (.012 + place.st.gust * .02), 500 + place.st.gust * 500);
        birdT -= dt; if (birdT <= 0) { birdT = 2.5 + Math.random() * 6; const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) chirp(i * .18); }
        if (place.st.gust > .3 && Math.random() < dt * 2) tone(2400 + Math.random() * 1200, 0, .8, .003, 'sine');
      } else bedTo(0);
    },
  };
}
