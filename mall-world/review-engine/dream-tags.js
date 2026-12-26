import * as T from 'three';
import { physics } from '@mall/physics';
import { stencilFromPhoto } from '@mall/ai';

// KT's stencil (5 Dec 2026): her own avatar, koala ears with narutomaki spirals and angel wings,
// cut as a spray stencil (two layers for the portrait: a pale base and a bright top). Tag any wall; tags stay. Tagging a W4TCHERS camera blinds it:
// in a surveillance state we are all cam girls, so the watched watch back.
const STORE = 'mw-tags-v1', MAX_TAGS = 48, REACH = 2.4, CAM_REACH = 3.8, SIZE = 1.2;
// The stencils in KT's kit: her portrait, plus three text pieces she asked for on 5 Dec 2026.
export const STENCILS = [
  { id: 'kt', name: 'KT', file: 'kt-stencil.webp?v=paint1', base: 'kt-stencil-base.webp?v=paint1', w: SIZE, aspect: 462 / 512 },
  { id: 'camgirls', name: 'We are all cam girls', file: 'stencil-camgirls.webp?v=paint1', w: 1.6, aspect: 412 / 768 },
  { id: 'perception', name: 'Perception collapses superposition', file: 'stencil-perception.webp?v=super1', w: 1.6, aspect: 411 / 768 },
  { id: 'ekoalat', name: 'eKoala-T for all', file: 'stencil-ekoalat.webp?v=paint1', w: 1.5, aspect: 254 / 768 },
  { id: 'joey', name: 'Joey · wildstyle', file: 'stencil-joey.webp?v=joey1', w: 1.7, aspect: 434 / 768 },   // Joey's piece, used with KT's yes (5 Dec 2026)
];
// "Your photo": a stencil cut in the browser from the player's own picture (see dream-ai.js), kept in localStorage.
const MINE_KEY = 'mw-tags-v1-mine';
const loadMine = () => { try { const m = JSON.parse(localStorage.getItem(MINE_KEY) || 'null'); if (m?.dataURL?.startsWith('data:image/png')) return { id: 'mine', name: 'Your photo', file: m.dataURL, w: 1.2, aspect: Math.min(3, Math.max(.2, +m.aspect || 1)) }; } catch {} return null; };
const MINE_SLOT = { id: 'mine-new', name: '+ Your photo', file: null, w: 1.2, aspect: 1 };
let myPhoto = loadMine();
const kitList = () => [...STENCILS, ...(myPhoto ? [myPhoto] : []), MINE_SLOT];
const byId = id => kitList().find(s => s.id === id && s.file) ?? STENCILS[0];
// Paints: the top colour, and the pale under-layer the portrait's base is cut in.
export const PAINTS = [
  { id: 'hotpink', name: 'Hot pink', top: '#ff1493', base: '#ffb3d6' },
  { id: 'chartreuse', name: 'Chartreuse', top: '#a6e000', base: '#e8ff94' },
  { id: 'lilac', name: 'Lilac', top: '#a77bd6', base: '#e6d4f7' },
];
const paintOf = id => PAINTS.find(p => p.id === id) ?? PAINTS[0];
// Street CCTV: [x, z, facing, mount]. Facing +1 looks toward +z (near side), -1 toward -z (far side).
// Only the condo block (863–877) meets the sidewalk in the morning street; the rest are houses behind lawns,
// so those cameras stand on their own poles at the back of the sidewalk.
export const W4TCHER_CAMS = [[852.4, 5.75, 1, 'pole'], [866.8, 5.25, 1, 'wall'], [874.0, 5.25, 1, 'wall'], [885.0, 5.75, 1, 'pole'], [857.6, 18.7, -1, 'pole'], [872.4, 18.7, -1, 'pole'], [889.1, 18.7, -1, 'pole']];
export const CAM_GIRL_LINE = 'In a surveillance state, we are all cam girls.';

const under = (o, root) => { for (let n = o; n; n = n.parent) if (n === root) return true; return false; };
const shown = o => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };

export function mountTags({ scene, camera, player, morning, avatar = null, getActive = () => true, storySpot = () => false }) {
  let saved = { tags: [], blind: [] };
  try { const raw = JSON.parse(localStorage.getItem(STORE) || 'null'); if (raw) saved = { tags: Array.isArray(raw.tags) ? raw.tags.filter(t => Array.isArray(t.p) && Array.isArray(t.n)).slice(-MAX_TAGS) : [], blind: Array.isArray(raw.blind) ? raw.blind.filter(i => Number.isInteger(i) && i >= 0 && i < W4TCHER_CAMS.length) : [], blindPaint: raw.blindPaint && typeof raw.blindPaint === 'object' ? raw.blindPaint : {} }; } catch {}
  const blind = new Set(saved.blind), tags = [];
  const mine = o => !!avatar?.body && under(o, avatar.body);
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ tags: tags.map(t => t.data), blind: [...blind], blindPaint })); } catch {} };

  const texs = {}, geos = {};
  const texOf = file => texs[file] ??= (() => { const t = new T.TextureLoader().load(file.startsWith('data:') ? file : new URL('../art/' + file, import.meta.url).href); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const geoOf = st => geos[st.id] ??= new T.PlaneGeometry(st.w, st.w * st.aspect);
  const tagMat = (file, color) => new T.MeshStandardMaterial({ map: texOf(file), color, transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: 0 });
  const decals = new T.Group(); decals.name = 'KT stencil tags'; scene.add(decals);
  const tmp = new T.Vector3(), q = new T.Quaternion(), zAxis = new T.Vector3(0, 0, 1);
  function place(data, fade = 0) {
    const st = byId(data.k), paint = paintOf(data.c), m = new T.Group(); m.name = 'KT stencil tag'; m.userData.tag = true;
    const layers = [...(st.base ? [[st.base, paint.base]] : []), [st.file, paint.top]].map(([file, color], i) => { const l = new T.Mesh(geoOf(st), tagMat(file, color)); l.userData.tag = true; l.renderOrder = 2 + i; l.position.z = i * .002; m.add(l); return l; });
    const n = tmp.fromArray(data.n).normalize();
    m.quaternion.setFromUnitVectors(zAxis, n).multiply(q.setFromAxisAngle(zAxis, data.r || 0));
    m.position.fromArray(data.p).addScaledVector(n, .012 + tags.length * .0004);
    m.scale.setScalar(data.s || 1);
    for (const l of layers) l.material.opacity = fade ? 0 : 1; decals.add(m);
    const t = { mesh: m, layers, data, fade }; tags.push(t);
    while (tags.length > MAX_TAGS) { const old = tags.shift(); decals.remove(old.mesh); for (const l of old.layers) l.material.dispose(); }
    return t;
  }
  for (const d of saved.tags) place(d);
  const pref = k => { try { return localStorage.getItem(STORE + k); } catch { return null; } };
  let paint = paintOf(pref('-paint'));
  let current = byId((() => { try { return localStorage.getItem(STORE + '-pick'); } catch { return null; } })());
  const kit = document.createElement('div'); kit.id = 'tag-kit'; kit.hidden = true; document.body.append(kit);
  const pick = document.createElement('button'); pick.id = 'tag-pick'; const can = document.createElement('button'); can.id = 'tag-paint'; kit.append(pick, can);
  const pickCss = document.createElement('style'); pickCss.textContent = `#tag-kit{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));display:flex;gap:6px}@media (pointer:coarse) and (orientation:portrait){#tag-kit{bottom:calc(112px + env(safe-area-inset-bottom))}}#tag-kit[hidden]{display:none}#tag-kit button{border:1px solid #b98ee0;border-radius:999px;background:#2a2136e8;color:#f3e4ff;font:12px system-ui;padding:7px 12px;touch-action:manipulation}#tag-kit i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;box-shadow:0 0 0 2px var(--b)}#tag-kit kbd{font:11px ui-monospace,monospace;border:1px solid #9f86b8;border-radius:4px;padding:0 4px;margin-left:6px}`; document.head.append(pickCss);
  const showPick = () => { pick.replaceChildren('Stencil · ' + current.name + ' ▸'); if (!matchMedia('(pointer:coarse)').matches) { const k = document.createElement('kbd'); k.textContent = 'B'; pick.append(k); } pick.setAttribute('aria-label', 'Change stencil, now ' + current.name); };
  const photoInput = Object.assign(document.createElement('input'), { id: 'tag-photo', type: 'file', accept: 'image/*', hidden: true }); document.body.append(photoInput);
  photoInput.onchange = async () => {
    const f = photoInput.files?.[0]; photoInput.value = ''; if (!f) return;
    morning.say('Cutting your stencil…', 4);
    try {
      const r = await stencilFromPhoto(f);
      try { localStorage.setItem(MINE_KEY, JSON.stringify({ dataURL: r.dataURL, aspect: r.aspect })); } catch { morning.say('That photo is too big to keep; try a smaller one.', 4); }
      myPhoto = loadMine() ?? { id: 'mine', name: 'Your photo', file: r.dataURL, w: 1.2, aspect: r.aspect };
      delete texs[myPhoto.file]; delete geos.mine; current = myPhoto; try { localStorage.setItem(STORE + '-pick', 'mine'); } catch {}
      showPick(); morning.say(r.ai ? 'Stencil cut. The AI found your subject.' : 'Stencil cut from the whole photo.', 4);
    } catch (e) { console.warn(e); morning.say('Could not cut a stencil from that photo.', 4); }
  };
  const nextStencil = () => {
    const list = kitList(); let next = list[(list.findIndex(s => s.id === current.id) + 1) % list.length];
    if (next === MINE_SLOT) { photoInput.click(); next = list[0]; }
    current = next; try { localStorage.setItem(STORE + '-pick', current.id); } catch {} showPick(); texOf(current.file); if (current.base) texOf(current.base);
  };
  const showPaint = () => { const dot = document.createElement('i'); dot.style.background = paint.top; dot.style.setProperty('--b', paint.base); can.replaceChildren(dot, paint.name + ' ▸'); if (!matchMedia('(pointer:coarse)').matches) { const k = document.createElement('kbd'); k.textContent = 'N'; can.append(k); } can.setAttribute('aria-label', 'Change paint, now ' + paint.name); };
  const nextPaint = () => { paint = PAINTS[(PAINTS.indexOf(paint) + 1) % PAINTS.length]; try { localStorage.setItem(STORE + '-paint', paint.id); } catch {} showPaint(); };
  pick.onclick = nextStencil; can.onclick = nextPaint; showPick(); showPaint();
  addEventListener('keydown', e => { if (e.code === 'KeyN' && !e.repeat && !kit.hidden && !e.target.matches?.('input,textarea,select')) nextPaint(); });
  addEventListener('keydown', e => { if (e.code === 'KeyB' && !e.repeat && !kit.hidden && !e.target.matches?.('input,textarea,select')) nextStencil(); });

  // ---- W4TCHERS: street CCTV that turns to follow you until it is tagged ----
  const M = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .5, metalness: .4, ...extra });
  const poleMat = M('#1d1e22');
  const cams = W4TCHER_CAMS.map(([x, z, f, mount], i) => {
    if (mount === 'pole') { const pole = new T.Mesh(new T.CylinderGeometry(.045, .06, 4.3, 10), poleMat); pole.name = 'W4TCHERS pole'; pole.position.set(x, .16 + 2.15, z - f * .05); scene.add(pole); }
    const root = new T.Group(); root.name = 'W4TCHERS camera'; root.position.set(x, 4.05, z + f * .2); root.scale.setScalar(1.6); scene.add(root);   // above the door canopies, big enough to read from the street
    const plate = new T.Mesh(new T.BoxGeometry(.18, .26, .04), M('#2b2c31')); plate.position.z = -f * .1; root.add(plate);
    const arm = new T.Mesh(new T.BoxGeometry(.05, .05, .22), M('#3a3b42')); arm.position.set(0, 0, 0); root.add(arm);
    const head = new T.Group(); head.position.set(0, -.04, f * .12); root.add(head);
    const body = new T.Mesh(new T.BoxGeometry(.16, .14, .34), M('#e7e6ea')); body.position.z = f * .12; head.add(body);
    const hood = new T.Mesh(new T.BoxGeometry(.2, .03, .4), M('#cfced4')); hood.position.set(0, .085, f * .14); head.add(hood);
    const lens = new T.Mesh(new T.CylinderGeometry(.045, .05, .04, 18), M('#0d0d12', { metalness: .9, roughness: .15 })); lens.rotation.x = Math.PI / 2; lens.position.z = f * .3; head.add(lens);
    const led = new T.Mesh(new T.SphereGeometry(.014, 8, 6), new T.MeshBasicMaterial({ color: '#ff2b3a' })); led.position.set(.055, .035, f * .3); head.add(led);
    const splat = new T.Mesh(new T.CircleGeometry(.09, 20), new T.MeshStandardMaterial({ color: '#ff1493', roughness: .9 })); splat.position.z = f * .325; if (f < 0) splat.rotation.y = Math.PI; splat.visible = false; head.add(splat);
    const drip = new T.Mesh(new T.BoxGeometry(.018, .12, .01), splat.material); drip.position.set(.02, -.08, f * .322); drip.visible = false; head.add(drip);
    const cam = { i, root, head, hood, led, splat, drip, f, base: f > 0 ? 0 : Math.PI, yaw: 0 };
    head.rotation.y = 0; root.rotation.y = 0;
    return cam;
  });
  const blindPaint = saved.blindPaint || {};
  const setBlind = c => { c.splat.material.color.set(paintOf(blindPaint[c.i]).top); c.led.visible = false; c.splat.visible = c.drip.visible = true; c.head.rotation.x = .35; };
  for (const c of cams) if (blind.has(c.i)) { setBlind(c); c.hood.visible = false; }   // it fell off when you tagged it

  // ---- Spray sound: a short hiss of filtered noise ----
  function hiss() {
    const ac = morning.sound?.ctx; if (!ac) return;
    const len = Math.floor(ac.sampleRate * .7), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = .7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .05); g.gain.setValueAtTime(.05, t + .5); g.gain.linearRampToValueAtTime(0, t + .7);
    src.buffer = buf; src.connect(bp).connect(g).connect(ac.destination); src.start(t); src.stop(t + .72);
    morning.sound.tone(1320, t + .02, .05, .012, 'square');   // the rattle of the ball in the can
  }

  // ---- Aim: what is in front of you that can take a tag ----
  const ray = new T.Raycaster(), fwd = new T.Vector3(), nrm = new T.Vector3(), nm = new T.Matrix3();
  ray.near = .2; ray.far = REACH;
  let aim = null, aimAt = 0;
  // What the spray can could land on, worked out once a second instead of ray-testing the whole world six times a second.
  // People and animals are left out before the ray, not after: testing a skinned body means posing every one of its
  // vertices on the processor, which was three quarters of the game's script time (26 Dec 2026, KT's phone).
  const near = [], ball = new T.Sphere(); let nearAt = 0, nearX = 1e9, nearZ = 1e9;
  function walls(now) {
    if (now - nearAt < 1000 && Math.hypot(player.pos.x - nearX, player.pos.z - nearZ) < 2) return near;
    nearAt = now; nearX = player.pos.x; nearZ = player.pos.z; near.length = 0;
    const visit = o => { if (!o.visible) return;
      if (o.isMesh && !o.isSkinnedMesh && !o.userData.tag && o.geometry?.attributes?.position) {
        if (o.isInstancedMesh ? !o.boundingSphere : !o.geometry.boundingSphere) (o.isInstancedMesh ? o : o.geometry).computeBoundingSphere();
        ball.copy(o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        if (ball.center.distanceTo(player.pos) - ball.radius < REACH + 3.5 && !mine(o)) near.push(o);
      }
      for (const c of o.children) visit(c); };
    visit(scene); return near;
  }
  function look() {
    camera.getWorldDirection(fwd); tmp.copy(player.pos);   // from KT's own eyes, so third person reaches the same walls
    // A W4TCHER in view and in reach comes first.
    let best = null, bd = 1e9;
    for (const c of cams) {
      if (blind.has(c.i) || !shown(c.root)) continue;
      const p = c.head.getWorldPosition(new T.Vector3()), to = p.clone().sub(tmp), d = to.length();
      if (d > CAM_REACH || to.normalize().dot(fwd) < .82) continue;
      if (d < bd) { bd = d; best = c; }
    }
    if (best) return { cam: best };
    ray.set(tmp, fwd);
    for (const h of ray.intersectObjects(walls(performance.now()), false)) {
      if (!h.face || !h.object.isMesh || h.object.userData.tag || !shown(h.object) || mine(h.object)) continue;
      const mat = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material;
      if (mat?.transparent && mat.opacity < .5) continue;
      nrm.copy(h.face.normal).applyMatrix3(nm.getNormalMatrix(h.object.matrixWorld)).normalize();
      if (nrm.dot(fwd) > 0) nrm.negate();
      if (Math.abs(nrm.y) > .4 || h.point.y < .35) return null;   // floors, ceilings and kerbs don't take the stencil
      return { p: h.point.toArray().map(v => +v.toFixed(3)), n: nrm.toArray().map(v => +v.toFixed(3)) };
    }
    return null;
  }

  // A tag only goes where the wall is under all four corners, so nothing hangs off a corner into the air.
  const probe = new T.Raycaster(), cp = new T.Vector3(), cn = new T.Vector3(), right = new T.Vector3(), upv = new T.Vector3();
  function fits(target, st, scale) {
    cn.fromArray(target.n); right.set(0, 1, 0).cross(cn).normalize(); if (right.lengthSq() < .5) return true;
    upv.copy(cn).cross(right).normalize();
    const hw = st.w * scale * .46, hh = st.w * st.aspect * scale * .46;
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      cp.fromArray(target.p).addScaledVector(right, a * hw).addScaledVector(upv, b * hh).addScaledVector(cn, .3);
      probe.set(cp, cn.clone().negate()); probe.far = .45;
      const h = probe.intersectObjects(walls(performance.now()), false).find(h => h.object.isMesh && !h.object.userData.tag && shown(h.object) && !mine(h.object));
      if (!h || Math.abs(h.distance - .3) > .16) return false;
    }
    return true;
  }
  function tag(target) {
    const first = tags.length === 0 && blind.size === 0;
    if (target.cam) {
      const c = target.cam; blind.add(c.i); blindPaint[c.i] = paint.id; setBlind(c); save(); hiss();
      physics().then(p => p && p.drop(c.hood, scene, { y: .16, push: [(Math.random() - .5) * 1.2, 1.4, c.f * 1.6], spin: [3 * Math.random(), 4 * (Math.random() - .5), 2] }));   // Rapier: the hood clatters to the sidewalk
      morning.say(first ? CAM_GIRL_LINE : 'W4TCHER blinded · ' + blind.size + '/' + cams.length + ' · the watched watch back', 6);
      dispatchEvent(new CustomEvent('mallworld:tag', { detail: { cam: c.i, blinded: blind.size } }));
      return;
    }
    const scale = [1, .75, .55].find(k => fits(target, current, k));
    if (!scale) { morning.say('Not enough wall here for ' + current.name + '.', 3); return; }
    const data = { k: current.id, c: paint.id, p: target.p, n: target.n, r: +((Math.random() - .5) * .18).toFixed(3), s: +(scale * (.94 + Math.random() * .1)).toFixed(3) };
    place(data, 1); save(); hiss();
    if (first) morning.say(CAM_GIRL_LINE, 6);
    dispatchEvent(new CustomEvent('mallworld:tag', { detail: { tags: tags.length } }));
  }

  morning.hooks.push(({ active, dt }) => {
    if (!active || !getActive() || player.seat || player.frozen) { aim = null; kit.hidden = true; return null; }
    const now = performance.now(); if (now - aimAt > 160) { aimAt = now; aim = look(); }
    if (aim && !aim.cam && storySpot()) aim = null;   // walls by the lift, the front door and the payphone don't offer a tag; cameras still do
    kit.hidden = !aim || !!aim.cam;
    if (!aim) return null;
    const target = aim;
    return target.cam ? { label: 'Tag the W4TCHER', run: () => { tag(target); aim = null; } }
      : { label: 'Tag · ' + current.name, low: true, run: () => { tag(target); aim = null; aimAt = performance.now() + 500; } };
  });

  // Cameras swing to follow you; tags fade in as the paint lands.
  let last = performance.now();
  (function tick() {
    requestAnimationFrame(tick);
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    for (const t of tags) if (t.fade) { t.fade = Math.max(0, t.fade - dt * 1.6); for (const l of t.layers) l.material.opacity = 1 - t.fade; }
    for (const c of cams) {
      if (blind.has(c.i)) continue;
      c.led.visible = (now % 1400) < 700;
      const dx = player.pos.x - c.root.position.x, dz = player.pos.z - c.root.position.z;
      const want = Math.hypot(dx, dz) < 14 ? Math.max(-1.1, Math.min(1.1, Math.atan2(dx, dz * c.f) * c.f)) : Math.sin(now / 2600 + c.i) * .7;
      c.yaw += (want - c.yaw) * Math.min(1, dt * 2.2); c.head.rotation.y = c.yaw;
    }
  })();

  // The Reaper on KT's team can blind one too (dream-reaper-ally.js).
  function blindCam(i) { const c = cams.find(c => c.i === i); if (!c || blind.has(i)) return false; blind.add(i); setBlind(c); c.hood.visible = false; save(); dispatchEvent(new CustomEvent('mallworld:tag', { detail: { cam: i, blinded: blind.size } })); return true; }
  return { blindCam, get stencil() { return current.id; }, get paint() { return paint.id; }, nextStencil, nextPaint, get tags() { return tags.length; }, get blinded() { return [...blind]; }, cams, tag, look };
}
