// kt-body.js — KT in the maps that have a page of their own (KT, 26 Dec 2026: "third person with me").
// Each map still thinks from her eyes: walking, aiming, what she looks at and who can see her don't change. Only while a
// picture is drawn does the camera step back over her shoulder, then it goes straight back to her eyes.
// V, or the button on the pause card, switches between the two views. Kudos's scenes will be first person (KT, same day).
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dressKT } from './review-engine/kt-look.js?v=night4';
import { mountRig, withoutChains } from './review-engine/kt-springs.js?v=2';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const KEY = 'mw-maps-view', HEIGHT = 1.66, STEP = .12, CLOSE = .95, AIM = 9;
const STRIDE = { walk: 1.38, run: 2.65 };   // metres her planted foot covers in a full stride, as in dream-avatar.js
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// How far back the camera can go before `blocked` says no.
export function reach(blocked, from, dir, far) { for (let d = STEP; d <= far; d += STEP) if (blocked(from.x + dir.x * d, from.y + dir.y * d, from.z + dir.z * d)) return Math.max(0, d - STEP); return far; }
// How much of the run is in her step at this pace, and how much ground one stride covers: longer strides as she speeds up,
// not only quicker feet. The same rules as the main game (dream-avatar.js), so she walks the same way everywhere.
const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const runShare = v => smooth(v, 2, 3.4);
export const strideFor = (v, run) => { const w = STRIDE.walk * Math.pow(Math.max(.55, v / 1.5), .2), r = STRIDE.run * Math.pow(Math.max(.8, v / 4.3), .3); return w + (r - w) * run; };
const PACE = 1.9, ACCEL = 6.5, DECEL = 10, FIDGET_AFTER = 9;   // her walk in metres a second, how she gathers and loses speed, and how long she stands before she shifts about

// No lamp may light her past her own colours, however close she stands to it: she'd turn into a lamp herself.
const capped = m => { const cel = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { cel.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'vec3 ktL = outgoingLight / max(diffuseColor.rgb, vec3(.004)); outgoingLight *= min(1., 1.1 / max(max(ktL.r, max(ktL.g, ktL.b)), .001));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => key + '|kt-capped'; m.needsUpdate = true; };

// at():      { x, y (floor), z, yaw, pitch, show, sit, scene, dim, rise } for this moment; rise lifts the camera; dim turns the light on her down (or up) where a room's lamps are strong (or weak)
// blocked(): is there a wall at this point? top(): the highest the camera may go here
export function mountKT({ cam, at, blocked, top = () => 1e9, zh = false, menuRow = null, tone, dist = 2.7 }) {
  const root = new T.Group(), inner = new T.Group(); root.add(inner); root.visible = false;
  const c = document.createElement('canvas'); c.width = c.height = 64; { const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(8,4,14,.75)'); r.addColorStop(1, 'rgba(8,4,14,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const shade = new T.Mesh(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false })); shade.rotation.x = -Math.PI / 2; shade.position.y = .02; root.add(shade);
  let rig = null, third = true, ready = false, due = 0, d = 0, v = 0, phase = 0, gait = 0, runAmt = 0, lean = 0, bank = 0, idle = 0, fidget = 0, foot = false, asked = false, eyeY = 0, posed = [], face = null, mixer = null, clips = {}, bones = {}, sit = 0, wasShown = false, floor = null, placed = false, side = 1, lift = 0, dim = 1; const skins = [];
  try { third = localStorage.getItem(KEY) !== 'eyes'; } catch {}
  const vel = { x: 0, z: 0, speed: 0 }, follow = new T.Vector3(1e9, 0, 0), last = new T.Vector3(1e9, 0, 0), eye = new T.Vector3(), q = new T.Quaternion(), dir = new T.Vector3(), pivot = new T.Vector3(), back = new T.Vector3(), aim = new T.Vector3();
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'ktView';
  const label = () => { btn.textContent = zh ? (third ? '視角：看見 KT' : '視角：KT 的眼睛') : (third ? 'View: KT' : 'View: her eyes'); };
  const set = on => { third = on; d = 0; label(); try { localStorage.setItem(KEY, on ? 'kt' : 'eyes'); } catch {} };
  btn.onclick = () => set(!third); label(); menuRow?.append(btn);
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches?.('input,textarea,select')) set(!third); });

  const loaded = new GLTFLoader().loadAsync(new URL('./models/kt.glb?v=rig4', import.meta.url).href).then(m => {
    const g = m.scene, b = new T.Box3().setFromObject(g), k = HEIGHT / (b.max.y - b.min.y), mid = b.getCenter(new T.Vector3());
    face = dressKT(g, { patch: true, ...(tone ? { tone } : {}) }); g.scale.setScalar(k); g.position.set(-mid.x * k, -b.min.y * k, -mid.z * k); inner.add(g);
    g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material.color) capped(o.material), skins.push([o.material.color, o.material.color.clone()]); } if (o.isBone || o.name) bones[o.name] ||= o; });
    mixer = new T.AnimationMixer(g); rig = mountRig(g, { phone: matchMedia('(pointer: coarse)').matches, calm: () => still.matches }); for (let a of m.animations) { if (rig) a = withoutChains(a.clone(), rig); const n = a.name.toLowerCase(); if (['idle', 'walk', 'run', 'fidget'].includes(n)) clips[n] = mixer.clipAction(a).play().setEffectiveWeight(n === 'idle' ? 1 : 0); if (n === 'walk' || n === 'run') clips[n].timeScale = 0; }
    g.traverse(o => { if (o.isBone) posed.push({ b: o, q: o.quaternion.clone(), p: o.position.clone() }); });
    ready = true; return true;
  }).catch(e => { console.warn('KT could not load, so this map stays in first person', e); return false; });

  function pose(p, dt) {
    const gone = Math.hypot(p.x - last.x, p.z - last.z), jump = gone > 1.5 || !dt; if (floor === null || jump) floor = p.y; floor += (p.y - floor) * Math.min(1, dt * 16);
    if (jump) { if (gone > 1.5 || !placed) { placed = true; root.rotation.y = p.yaw + Math.PI; v = vel.x = vel.z = lean = bank = 0; } }
    else {
      const now = p.speed ?? gone / dt, was = v, k = r => 1 - Math.exp(-r * dt); v += (now - v) * k(16); const from = root.rotation.y;
      if (now > .1 && gone > 1e-4 && !p.sit) root.rotation.y += turn(root.rotation.y, Math.atan2(p.x - last.x, p.z - last.z)) * k(v > 3 ? 9 : 7.5); if (p.sit) root.rotation.y = p.sit === true ? p.yaw + Math.PI : p.sit;
      // She leans into a start and a turn, and rocks back a little on a stop.
      lean += (clamp((v - was) / dt / 18, -1, 1) - lean) * k(12); bank += (clamp(turn(from, root.rotation.y) / dt * v / 16, -1, 1) - bank) * k(6);
    }
    last.set(p.x, 0, p.z); root.position.set(p.x, floor, p.z);
    // Every clip runs at once and only its share changes, so standing melts into walking into running. Walk and run share one
    // stride, starting on the left heel, and it moves on with the ground she covers.
    const ease = (a, want, r) => a + (want - a) * (1 - Math.exp(-r * dt)), pace = p.sit ? 0 : v, moving = pace > .12; gait = ease(gait, moving ? 1 : 0, moving ? 11 : 8); runAmt = ease(runAmt, runShare(pace), 9);
    const half = Math.floor(phase * 2); phase = (phase + pace * dt / strideFor(pace, runAmt)) % 1; if (moving && Math.floor(phase * 2) !== half) foot = true;
    idle = moving || p.sit ? 0 : idle + dt; const f = clips.fidget, fl = f?.getClip().duration, fAt = idle - FIDGET_AFTER; if (f && fAt < 0) f.time = 0; if (f && fAt > fl) idle = 0; fidget = ease(fidget, f && fAt > 0 ? smooth(fAt, 0, 1.2) * (1 - smooth(fAt, fl - 1.4, fl - .1)) : 0, 9);
    clips.walk?.setEffectiveWeight(gait * (1 - runAmt)); clips.run?.setEffectiveWeight(gait * runAmt); clips.idle?.setEffectiveWeight((1 - gait) * (1 - fidget)); f?.setEffectiveWeight((1 - gait) * fidget);
    for (const n of ['walk', 'run']) if (clips[n]) clips[n].time = phase * clips[n].getClip().duration;
    sit += ((p.sit ? 1 : 0) - sit) * Math.min(1, dt * 8 || 1);
    // Every bone goes back to the clips' own last pose first: the mixer only writes what changed, so a pose laid over a still bone would pile up.
    for (const o of posed) { o.b.quaternion.copy(o.q); o.b.position.copy(o.p); } mixer.update(dt); for (const o of posed) { o.q.copy(o.b.quaternion); o.p.copy(o.b.position); }
    inner.rotation.x = .1 * runAmt * gait + .06 * lean; inner.rotation.z = -.13 * bank;
    if (sit > .01) { for (const s of ['L', 'R']) { bones['Hip' + s]?.rotateX(-1.45 * sit); bones['Knee' + s]?.rotateX(1.5 * sit); } } inner.position.y = -.42 * sit; shade.visible = sit < .5;
    const want = p.dim ?? 1; if (Math.abs(want - dim) > .004) { dim += (want - dim) * (jump ? 1 : Math.min(1, dt * 4)); for (const [c, base] of skins) c.copy(base).multiplyScalar(dim); }
    face?.update?.({ smile: .12 }, dt);
    if (rig) { const run = .5 * runAmt * gait; rig.arms(); rig.hands.set('R', 'fist', run); rig.hands.set('L', 'fist', run); rig.update(dt); }   // last, on the finished pose: shoulders, hands, hair and skirt
  }
  // Over her right shoulder; if something is there, over her left; if that's no good either, from higher up.
  const SPOTS = [[1, 0], [-1, 0], [1, .75], [-1, .75], [1, 1.7]];
  // Where the camera goes: behind her, never through a wall, floor or ceiling, looking where she looks.
  function shift(p, dt) {
    eye.copy(cam.position); q.copy(cam.quaternion); cam.getWorldDirection(dir); const tall = cam.aspect < 1, off = tall ? .3 : .5, far = tall ? dist + .5 : dist;
    // The camera trails her a little and catches up, and doesn't nod with the steps of the first-person view.
    if (Math.hypot(follow.x - p.x, follow.z - p.z) > 1.5) { follow.set(p.x, 0, p.z); eyeY = eye.y; } else { const k = 1 - Math.exp(-9 * dt); follow.x += (p.x - follow.x) * k; follow.z += (p.z - follow.z) * k; eyeY += (eye.y - eyeY) * (1 - Math.exp(-7 * dt)); }
    pivot.set(follow.x, eyeY - .08, follow.z); aim.set(follow.x, eyeY, follow.z).addScaledVector(dir, AIM); aim.y -= lift * 1.5 + (tall ? 0 : .5);
    const swing = (s, up) => { back.set(-dir.x * far + Math.cos(p.yaw) * off * s, -dir.y * far * .8 + .12 + up + (p.rise || 0), -dir.z * far - Math.sin(p.yaw) * off * s); const len = back.length(); back.divideScalar(len); return reach(blocked, pivot, back, len); };
    let best = SPOTS[0], most = -1; for (const s of SPOTS) { const r = swing(...s); if (r > most + .5) { most = r; best = s; } if (r > far * .8) break; }
    const ease = d < CLOSE ? 1 : Math.min(1, dt * 5); side += (best[0] - side) * ease; lift += (best[1] - lift) * ease; const room = swing(side, lift); d = room < d ? room : d + (room - d) * Math.min(1, dt * 4);
    if (d < CLOSE) return false;   // no room behind her: her own eyes, for as long as that lasts
    cam.position.copy(pivot).addScaledVector(back, d); cam.position.y = clamp(cam.position.y, p.y + .3, Math.max(p.y + 1, top(cam.position.x, cam.position.z))); cam.lookAt(aim); cam.updateMatrixWorld(); return true;
  }
  // Leaves right in front of the camera dissolve while you're behind her, so a big plant never hides her.
  const part = { value: 0 }, parts = m => { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.ktPart = part; s.fragmentShader = 'uniform float ktPart;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif (ktPart > .5 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > smoothstep(ktPart - .3, ktPart + .1, length(vViewPosition))) discard;'); }; m.customProgramCacheKey = () => key + '|kt-part'; m.needsUpdate = true; };
  const dot = document.getElementById('dot'), mark = on => { if (dot) dot.style.visibility = on ? '' : 'hidden'; };   // the aiming dot belongs to her eyes
  return {
    loaded, root, parts, get third() { return third && ready; }, set, get dist() { return d; }, get speed() { return v; }, get shown() { return wasShown; },
    tick(dt) { due = Math.min(.25, due + dt); if (!asked) vel.x = vel.z = vel.speed = 0; asked = false; },
    // The map says how fast it wants to go (x, z in metres a second, `walk` its own walking speed); this gives back how fast she
    // is really going: her own pace, gathered and lost like someone with weight. Through her eyes the map keeps its own speed.
    glide(x, z, dt, walk, pace = PACE) {
      asked = true; const want = Math.hypot(x, z); if (!(third && ready)) { vel.x = x; vel.z = z; vel.speed = want; return vel; }
      if (want <= walk + .01) { x *= pace / walk; z *= pace / walk; } const k = 1 - Math.exp(-(want > .01 ? ACCEL : DECEL) * dt); vel.x += (x - vel.x) * k; vel.z += (z - vel.z) * k; vel.speed = Math.hypot(vel.x, vel.z); if (want < .01 && vel.speed < .04) vel.x = vel.z = vel.speed = 0; return vel;
    },
    // Has a foot come down since you last asked? Null when you're looking through her eyes, so the map can count its own steps.
    footfall() { if (!wasShown) return null; const f = foot; foot = false; return f; },
    // Draw the picture from behind her, then hand the camera back to her eyes.
    draw(render) {
      const p = at(), dt = due; due = 0; wasShown = false; if (!ready || !p.show || !third) { root.visible = false; if (!p.show) d = 0; last.x = p.x; last.z = p.z; mark(true); part.value = 0; return render(); }
      if (p.scene && root.parent !== p.scene) p.scene.add(root); pose(p, dt); wasShown = root.visible = shift(p, dt); mark(!wasShown); part.value = wasShown ? d : 0; render();
      if (wasShown) { cam.position.copy(eye); cam.quaternion.copy(q); cam.updateMatrixWorld(); }
    },
  };
}
