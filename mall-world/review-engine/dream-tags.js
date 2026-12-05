import * as T from 'three';

// KT's stencil (5 Dec 2026): her own avatar, koala ears with narutomaki spirals and angel wings,
// cut as a purple spray stencil. Tag any wall; tags stay. Tagging a W4TCHERS camera blinds it:
// in a surveillance state we are all cam girls, so the watched watch back.
const STORE = 'mw-tags-v1', MAX_TAGS = 48, REACH = 2.4, CAM_REACH = 3.8, SIZE = 1.2;
const ASPECT = 462 / 512;
// Street CCTV: [x, z, facing]. Facing +1 looks toward +z (near facades), -1 toward -z (far side).
export const W4TCHER_CAMS = [[852.4, 5.25, 1], [866.8, 5.25, 1], [884.2, 5.25, 1], [857.6, 19.2, -1], [872.4, 19.2, -1], [889.1, 19.2, -1]];
export const CAM_GIRL_LINE = 'In a surveillance state, we are all cam girls.';

const under = (o, root) => { for (let n = o; n; n = n.parent) if (n === root) return true; return false; };
const shown = o => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };

export function mountTags({ scene, camera, player, morning, avatar = null, getActive = () => true }) {
  let saved = { tags: [], blind: [] };
  try { const raw = JSON.parse(localStorage.getItem(STORE) || 'null'); if (raw) saved = { tags: Array.isArray(raw.tags) ? raw.tags.filter(t => Array.isArray(t.p) && Array.isArray(t.n)).slice(-MAX_TAGS) : [], blind: Array.isArray(raw.blind) ? raw.blind.filter(i => Number.isInteger(i) && i >= 0 && i < W4TCHER_CAMS.length) : [] }; } catch {}
  const blind = new Set(saved.blind), tags = [];
  const mine = o => !!avatar?.body && under(o, avatar.body);
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ tags: tags.map(t => t.data), blind: [...blind] })); } catch {} };

  const tex = new T.TextureLoader().load(new URL('../art/kt-stencil.webp?v=tag2', import.meta.url).href);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const geo = new T.PlaneGeometry(SIZE, SIZE * ASPECT);
  const tagMat = () => new T.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: 0 });
  const decals = new T.Group(); decals.name = 'KT stencil tags'; scene.add(decals);
  const tmp = new T.Vector3(), q = new T.Quaternion(), zAxis = new T.Vector3(0, 0, 1);
  function place(data, fade = 0) {
    const m = new T.Mesh(geo, tagMat()); m.name = 'KT stencil tag'; m.userData.tag = true; m.renderOrder = 2;
    const n = tmp.fromArray(data.n).normalize();
    m.quaternion.setFromUnitVectors(zAxis, n).multiply(q.setFromAxisAngle(zAxis, data.r || 0));
    m.position.fromArray(data.p).addScaledVector(n, .012 + tags.length * .0004);
    m.scale.setScalar(data.s || 1);
    m.material.opacity = fade ? 0 : 1; decals.add(m);
    const t = { mesh: m, data, fade }; tags.push(t);
    while (tags.length > MAX_TAGS) { const old = tags.shift(); decals.remove(old.mesh); old.mesh.material.dispose(); }
    return t;
  }
  for (const d of saved.tags) place(d);

  // ---- W4TCHERS: street CCTV that turns to follow you until it is tagged ----
  const M = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .5, metalness: .4, ...extra });
  const cams = W4TCHER_CAMS.map(([x, z, f], i) => {
    const root = new T.Group(); root.name = 'W4TCHERS camera'; root.position.set(x, 4.05, z + f * .2); root.scale.setScalar(1.6); scene.add(root);   // above the door canopies, big enough to read from the street
    const plate = new T.Mesh(new T.BoxGeometry(.18, .26, .04), M('#2b2c31')); plate.position.z = -f * .1; root.add(plate);
    const arm = new T.Mesh(new T.BoxGeometry(.05, .05, .22), M('#3a3b42')); arm.position.set(0, 0, 0); root.add(arm);
    const head = new T.Group(); head.position.set(0, -.04, f * .12); root.add(head);
    const body = new T.Mesh(new T.BoxGeometry(.16, .14, .34), M('#e7e6ea')); body.position.z = f * .12; head.add(body);
    const hood = new T.Mesh(new T.BoxGeometry(.2, .03, .4), M('#cfced4')); hood.position.set(0, .085, f * .14); head.add(hood);
    const lens = new T.Mesh(new T.CylinderGeometry(.045, .05, .04, 18), M('#0d0d12', { metalness: .9, roughness: .15 })); lens.rotation.x = Math.PI / 2; lens.position.z = f * .3; head.add(lens);
    const led = new T.Mesh(new T.SphereGeometry(.014, 8, 6), new T.MeshBasicMaterial({ color: '#ff2b3a' })); led.position.set(.055, .035, f * .3); head.add(led);
    const splat = new T.Mesh(new T.CircleGeometry(.09, 20), new T.MeshStandardMaterial({ color: '#9646c8', roughness: .9 })); splat.position.z = f * .325; if (f < 0) splat.rotation.y = Math.PI; splat.visible = false; head.add(splat);
    const drip = new T.Mesh(new T.BoxGeometry(.018, .12, .01), splat.material); drip.position.set(.02, -.08, f * .322); drip.visible = false; head.add(drip);
    const cam = { i, root, head, led, splat, drip, f, base: f > 0 ? 0 : Math.PI, yaw: 0 };
    head.rotation.y = 0; root.rotation.y = 0;
    return cam;
  });
  const setBlind = c => { c.led.visible = false; c.splat.visible = c.drip.visible = true; c.head.rotation.x = .35; };
  for (const c of cams) if (blind.has(c.i)) setBlind(c);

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
    for (const h of ray.intersectObjects(scene.children, true)) {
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

  function tag(target) {
    const first = tags.length === 0 && blind.size === 0;
    if (target.cam) {
      const c = target.cam; blind.add(c.i); setBlind(c); save(); hiss();
      morning.say(first ? CAM_GIRL_LINE : 'W4TCHER blinded · ' + blind.size + '/' + cams.length + ' · the watched watch back', 6);
      dispatchEvent(new CustomEvent('mallworld:tag', { detail: { cam: c.i, blinded: blind.size } }));
      return;
    }
    const data = { p: target.p, n: target.n, r: +((Math.random() - .5) * .18).toFixed(3), s: +(.92 + Math.random() * .16).toFixed(3) };
    place(data, 1); save(); hiss();
    if (first) morning.say(CAM_GIRL_LINE, 6);
    dispatchEvent(new CustomEvent('mallworld:tag', { detail: { tags: tags.length } }));
  }

  morning.hooks.push(({ active, dt }) => {
    if (!active || !getActive() || player.seat || player.frozen) { aim = null; return null; }
    const now = performance.now(); if (now - aimAt > 160) { aimAt = now; aim = look(); }
    if (!aim) return null;
    const target = aim;
    return target.cam ? { label: 'Tag the W4TCHER', run: () => { tag(target); aim = null; } }
      : { label: 'Tag · stencil', low: true, run: () => { tag(target); aim = null; aimAt = performance.now() + 500; } };
  });

  // Cameras swing to follow you; tags fade in as the paint lands.
  let last = performance.now();
  (function tick() {
    requestAnimationFrame(tick);
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    for (const t of tags) if (t.fade) { t.fade = Math.max(0, t.fade - dt * 1.6); t.mesh.material.opacity = 1 - t.fade; }
    for (const c of cams) {
      if (blind.has(c.i)) continue;
      c.led.visible = (now % 1400) < 700;
      const dx = player.pos.x - c.root.position.x, dz = player.pos.z - c.root.position.z;
      const want = Math.hypot(dx, dz) < 14 ? Math.max(-1.1, Math.min(1.1, Math.atan2(dx, dz * c.f) * c.f)) : Math.sin(now / 2600 + c.i) * .7;
      c.yaw += (want - c.yaw) * Math.min(1, dt * 2.2); c.head.rotation.y = c.yaw;
    }
  })();

  return { get tags() { return tags.length; }, get blinded() { return [...blind]; }, cams, tag, look };
}
