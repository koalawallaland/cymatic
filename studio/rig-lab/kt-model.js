// KT's own 3D model (Meshy body, rig prepared in Blender) as a live rig for the KT Live stage.
// Same contract as the Mall World rigs: { root, skeleton, headName, update(pose) } plus
// react(name) for visitor taps. Her face has the 52 ARKit shapes plus the visemes aa/ih/ou/ee/oh
// (built in Blender: movable irises, sliding lids, a mouth that opens), so face tracking and her
// voice drive blinks, gaze, brows, smiles and a talking mouth as well as her head and body.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createDeskSet, loadGripHands, makeController, makeMic, makeCuff, CM, WRIST, WRIST_END } from './desk-set.js?v=desk3';

export const MODEL_URL = new URL('./models/kt-3d.glb?v=kt6', import.meta.url).href;
export const REACTIONS = ['wave', 'hop', 'twirl', 'walk', 'run'];

const q = new T.Quaternion(), pq = new T.Quaternion(), e = new T.Euler();
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const TWIST = 1;   // radians her forearm turns in a wave
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v || 0;

// Face: every mesh that carries morph targets (a two-material mesh loads as two meshes that
// share one dictionary). Returns null when the model has no face shapes.
export function makeFace(model) {
  const meshes = [];
  model.traverse(o => { if (o.isMesh && o.morphTargetDictionary && o.morphTargetInfluences) meshes.push(o); });
  if (!meshes.length || meshes[0].morphTargetDictionary.jawOpen === undefined) return null;
  const names = Object.keys(meshes[0].morphTargetDictionary);
  const want = Object.fromEntries(names.map(n => [n, 0]));
  let blinkT = 2 + Math.random() * 3, blinkK = 0, talkPhase = 0, lastJaw = 0;
  function set(name, v) { if (name in want) want[name] = Math.max(want[name], c01(v)); }
  // pose: the face-solver keys (0..1, brows and gaze -1..1). dt in seconds.
  function update(p, dt) {
    for (const n of names) want[n] = 0;
    // Idle blink every few seconds, on top of tracked blinks.
    blinkT -= dt; if (blinkT < 0) { blinkK = .16; blinkT = 2.5 + Math.random() * 4; }
    const idle = blinkK > 0 ? Math.sin(Math.PI * (1 - (blinkK -= dt) / .16)) : 0;
    const smileL = p.mouthL ?? p.smile ?? 0, smileR = p.mouthR ?? p.smile ?? 0;
    set('eyeBlinkLeft', Math.max(p.blinkL || 0, idle)); set('eyeBlinkRight', Math.max(p.blinkR || 0, idle));
    // Anime smile: the eyes smile too (lashes come down, cheeks lift).
    set('eyeBlinkLeft', smileL * .2); set('eyeBlinkRight', smileR * .2);
    const grin = Math.min(smileL, smileR);
    set('aa', grin * .28); set('mouthStretchLeft', grin * .25); set('mouthStretchRight', grin * .25);
    set('cheekSquintLeft', smileL * .6); set('cheekSquintRight', smileR * .6);
    set('mouthSmileLeft', smileL); set('mouthSmileRight', smileR);
    const gx = p.gazeX || 0, gy = p.gazeY || 0;
    // gazeX > 0: looking to her left (ARKit: left eye out, right eye in).
    set('eyeLookOutLeft', gx); set('eyeLookInRight', gx); set('eyeLookInLeft', -gx); set('eyeLookOutRight', -gx);
    set('eyeLookUpLeft', gy); set('eyeLookUpRight', gy); set('eyeLookDownLeft', -gy); set('eyeLookDownRight', -gy);
    const bl = p.browL ?? p.brow ?? 0, br = p.browR ?? p.brow ?? 0;
    set('browInnerUp', (bl + br) / 2); set('browOuterUpLeft', bl); set('browOuterUpRight', br);
    set('browDownLeft', -bl); set('browDownRight', -br);
    set('eyeWideLeft', bl * .4); set('eyeWideRight', br * .4);
    set('mouthPucker', p.pucker); set('mouthFunnel', (p.pucker || 0) * .5);
    set('mouthStretchLeft', p.wide); set('mouthStretchRight', p.wide);
    // Talking. Open the jaw, and when nothing says which vowel (voice only), wander through
    // vowel shapes at speech pace so the mouth reads as words, not a flap.
    const jaw = c01(p.jaw);
    const shaped = Math.max(p.pucker || 0, p.wide || 0) > .2;
    if (jaw > .04 && !shaped) {
      talkPhase += dt * (5 + Math.abs(jaw - lastJaw) * 60);
      const k = (Math.sin(talkPhase) + 1) / 2, k2 = (Math.sin(talkPhase * .61 + 1.7) + 1) / 2;
      set('jawOpen', jaw * .35);
      set('aa', jaw * k * .9); set('oh', jaw * (1 - k) * k2 * .8); set('ee', jaw * (1 - k) * (1 - k2) * .7);
      set('ih', jaw * .25);
    } else set('jawOpen', jaw);
    lastJaw = jaw;
    // Ease toward the targets so tracking noise doesn't make her twitch (blinks stay fast).
    const dict = meshes[0].morphTargetDictionary, inf = meshes[0].morphTargetInfluences;
    for (const n of names) {
      const i = dict[n], fast = n.startsWith('eyeBlink') ? .6 : .35;
      inf[i] += (want[n] - inf[i]) * Math.min(1, fast * dt * 60);
    }
    for (let m = 1; m < meshes.length; m++) {
      const d = meshes[m].morphTargetDictionary, f = meshes[m].morphTargetInfluences;
      for (const n of names) if (d[n] !== undefined) f[d[n]] = inf[dict[n]];
    }
  }
  return { names, update, meshes };
}


// Three tones with soft edges, sampled by light: shadow, half, lit.
let ramp = null;
function celRamp() {
  if (ramp) return ramp;
  const n = 64, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1), s1 = ease((x - .26) / .08), s2 = ease((x - .58) / .1);
    const v = Math.round(255 * (.74 + .16 * s1 + .10 * s2));
    d.set([v, v, v, 255], i * 4);
  }
  ramp = new T.DataTexture(d, n, 1); ramp.minFilter = ramp.magFilter = T.LinearFilter; ramp.needsUpdate = true;
  return ramp;
}
function outlineMaterial() {
  const m = new T.MeshBasicMaterial({ color: 0x4a2a2e, side: T.BackSide });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <morphtarget_vertex>',
      // No line across the front of the face (it pokes through the moving lips); keep the jaw line.
      '#include <morphtarget_vertex>\n  vec3 on = normalize(objectNormal);\n' +
      '  float face = step(.02, position.z) * step(1.5, position.y) * step(position.y, 1.84) * (1. - smoothstep(.07, .11, abs(position.x))) * smoothstep(.3, .6, on.z);\n' +
      '  transformed += on * 0.0011 * (1. - face);');
  };
  return m;
}

// ---- Sitting at the desk with the controller ----
const SIT_DROP = .42, LED_ON = new T.Color('#b6ffe0');
const micLift = B => { const v = new T.Vector3(); B.head?.getWorldPosition(v); return B.head ? v.y - 1.64 : 0; };
const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), vd = new T.Vector3(), m4 = new T.Matrix4();

// The controller floats in front of her lap, face tipped toward the viewer; the hands follow it.
function holdController(pad, { sit, spin, scoot, cheer, yaw, roll, lift, t, playing }) {
  const busy = playing ? 1 : .4, tip = .7 + cheer * .35 + Math.sin(t * 1.3) * .02;
  pad.visible = sit > .35;
  va.set(-1, 0, 0); vb.set(0, -Math.sin(tip), Math.cos(tip)); vc.set(0, Math.cos(tip), Math.sin(tip));
  pad.quaternion.setFromRotationMatrix(m4.makeBasis(va, vb, vc));
  q.setFromEuler(e.set(0, yaw * .12 + spin, roll * .25 + Math.sin(t * 2.1) * .05 * busy, 'YXZ')); pad.quaternion.premultiply(q);
  pad.position.set(Math.sin(t * .9) * .006 * busy, .925 + lift + cheer * .13 + Math.sin(t * 1.7) * .004 - (1 - sit) * .4, .345);
  pad.position.applyAxisAngle(vd.set(0, 1, 0), spin); pad.position.z += scoot;
  const { sticks, buttons, top } = pad.userData;
  // sticks[0] is under her left thumb, sticks[1] under her right; each thumb moves with its stick.
  [[3.1, 2.3, 0, 'l'], [2.2, 3.7, 1, 'r']].forEach(([a, b, o, k], i) => {
    const x = Math.sin(t * a + o) * .26 * busy, y = Math.sin(t * b) * .3 * busy; sticks[i].rotation.set(x, y, 0);
    const inf = pad.userData.hands[k].morphTargetInfluences; inf[0] = Math.sin(y) * 1.4; inf[1] = -Math.sin(x) * 1.4;
  });
  buttons.forEach((b, i) => { b.position.z = top + .05 - (Math.sin(t * 7 + i * 1.9) > .93 - busy * .1 ? .16 : 0); });
}

// Two-bone arm reach: her cuffs follow the gripping hands wherever the controller goes. While a
// hand holds the controller, the model's own (rigid) hand is tucked up inside its cuff.
function makeHands(model, B) {
  let mesh = null; model.traverse(o => { if (!mesh && o.isSkinnedMesh && o.material?.name !== 'M_KT_FaceParts' && o.morphTargetInfluences) mesh = o; });
  model.updateMatrixWorld(true);
  const side = { r: { arm: B.armR, fore: B.foreR, hand: B.handR, x: -1 }, l: { arm: B.armL, fore: B.foreL, hand: B.handL, x: 1 } };
  for (const [k, h] of Object.entries(side)) {
    const grip = model.getObjectByName('hand_grip_' + k);
    const at = o => o.getWorldPosition(new T.Vector3());
    const f = at(grip).sub(at(h.hand)).normalize(), th = new T.Vector3(0, 0, 1).addScaledVector(f, -f.z).normalize();
    h.basis0 = new T.Matrix4().makeBasis(f, th, new T.Vector3().crossVectors(f, th)).invert();
    h.q0 = h.hand.getWorldQuaternion(new T.Quaternion());
    // The cuff's middle sits off the wrist joint: a little to the thumb side and the palm side.
    h.off = new T.Vector3(0, 1.5 * CM, (h.x > 0 ? 1 : -1) * 1.1 * CM); h.mid = new T.Vector3().addScaledVector(th, h.off.y).addScaledVector(new T.Vector3().crossVectors(f, th), h.off.z);
    h.morph = mesh ? tuck(mesh, h, f, th) : -1;
  }
  function tuck(mesh, h, f, th) {
    const g = mesh.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight;
    const bi = mesh.skeleton.bones.indexOf(h.hand), d = new Float32Array(P.count * 3);
    const wrist = new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[bi].clone().invert()), v = new T.Vector3();
    const to = h.mid.clone().addScaledVector(f, -.012);
    for (let i = 0; i < P.count; i++) {
      let w = 0; for (let k = 0; k < 4; k++) if (J.getComponent(i, k) === bi) w += W.getComponent(i, k);
      if (w < .25) continue;
      v.fromBufferAttribute(P, i).sub(wrist); if (v.length() > .25) continue;
      if (v.dot(f) > 1.9 * CM) v.subVectors(to, v).toArray(d, i * 3);
      // Pull the pink lining in from the ribbed cuff, so it doesn't poke through when the wrist bends.
      else { const ax = h.mid.clone().addScaledVector(f, v.dot(f) - h.mid.dot(f)); ax.sub(v).multiplyScalar(.42 * ease((w - .25) / .5)).toArray(d, i * 3); }
    }
    const at = g.morphAttributes.position.length; g.morphAttributes.position.push(new T.BufferAttribute(d, 3)); mesh.morphTargetInfluences.push(0);
    return at;
  }
  const worldTurn = (b, from, to) => { q.setFromUnitVectors(from, to); b.parent.getWorldQuaternion(pq); q.premultiply(pq.clone().invert()).multiply(pq); b.quaternion.premultiply(q); b.updateMatrixWorld(true); };
  const S = new T.Vector3(), E = new T.Vector3(), H = new T.Vector3(), G = new T.Vector3(), pole = new T.Vector3(), F = new T.Vector3(), Th = new T.Vector3(), N = new T.Vector3(), elbow = new T.Vector3(), kept = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
  const JW = new T.Vector3(), tip = new T.Vector3();
  function reachFor(h, pad, grip, w) {
    const bones = [h.arm, h.fore, h.hand], own = bones.map((b, i) => kept[i].copy(b.quaternion)), sx = -h.x;
    pad.localToWorld(JW.set(sx * WRIST[0], WRIST[1], WRIST[2])); pad.getWorldQuaternion(pq); Th.set(...grip.thumb).applyQuaternion(pq);
    h.arm.getWorldPosition(S); h.fore.getWorldPosition(E); h.hand.getWorldPosition(H);
    const a = S.distanceTo(E), b = E.distanceTo(H);
    // The forearm's direction decides where the cuff sits, and the cuff decides the reach: settle both.
    h.dir ??= new T.Vector3(0, .3, 1).normalize();
    for (let i = 0; i < 3; i++) {
      F.copy(h.dir); vc.copy(Th).addScaledVector(F, -Th.dot(F)).normalize(); N.crossVectors(F, vc);
      G.copy(JW).addScaledVector(F, -2.7 * CM).addScaledVector(vc, -h.off.y).addScaledVector(N, -h.off.z);
      const to = va.copy(G).sub(S), d = Math.min(to.length(), (a + b) * .995); to.normalize();
      // Elbows hang down and a little out.
      pole.set(h.x * .55, -1, -.35).applyQuaternion(h.arm.parent.getWorldQuaternion(pq)); pole.addScaledVector(to, -pole.dot(to)).normalize();
      const c = (a * a + d * d - b * b) / (2 * a * d); elbow.copy(S).addScaledVector(to, a * c).addScaledVector(pole, a * Math.sqrt(Math.max(0, 1 - c * c)));
      h.dir.copy(G).sub(elbow).normalize();
    }
    worldTurn(h.arm, va.copy(E).sub(S).normalize(), vb.copy(elbow).sub(S).normalize());
    h.fore.getWorldPosition(E); h.hand.getWorldPosition(H);
    worldTurn(h.fore, va.copy(H).sub(E).normalize(), vb.copy(G).sub(E).normalize());
    F.copy(h.dir); vc.copy(Th).addScaledVector(F, -Th.dot(F)).normalize(); N.crossVectors(F, vc);
    q.setFromRotationMatrix(m4.makeBasis(F, vc, N).multiply(h.basis0)).multiply(h.q0);
    h.hand.parent.getWorldQuaternion(pq); h.hand.quaternion.copy(pq.invert().multiply(q));
    // Bend the gripping hand's wrist so it runs up the middle of the sleeve.
    pad.worldToLocal(tip.copy(JW).addScaledVector(F, -5.2 * CM));
    const inf = pad.userData.hands[sx > 0 ? 'r' : 'l'].morphTargetInfluences; inf[2] = tip.x - sx * WRIST_END[0]; inf[3] = tip.y - WRIST_END[1]; inf[4] = tip.z - WRIST_END[2];
    pad.userData.cuffs[sx > 0 ? 'r' : 'l'].userData.lay(tip.sub(JW.set(sx * WRIST[0], WRIST[1], WRIST[2])).normalize());
    bones.forEach((b, i) => b.quaternion.slerp(own[i], 1 - w));
  }
  const U = new T.Vector3(), L = new T.Vector3(), vq = new T.Quaternion();
  return {
    // A small wave with her right hand: the elbow stays by her side and the forearm comes up, palm to the
    // visitor. Lifting the upper arm instead drags the side of her jacket and her hair out like a wing.
    wave(w, wag) {
      const h = side.r, bones = [h.arm, h.fore, h.hand], own = bones.map((b, i) => kept[i].copy(b.quaternion));
      model.updateMatrixWorld(true);
      U.set(-.45, -1, .22).normalize(); L.set(-.27 + wag * .16, 1, .42).normalize();
      h.arm.getWorldPosition(S); h.fore.getWorldPosition(E); worldTurn(h.arm, va.copy(E).sub(S).normalize(), U);
      h.fore.getWorldPosition(E); h.hand.getWorldPosition(H);
      // Bend forward and then up, like an elbow; straight from down to up can fold the sleeve inside out.
      vb.set(L.x, .05, 1).normalize(); worldTurn(h.fore, va.copy(H).sub(E).normalize(), vb);
      worldTurn(h.fore, va.copy(vb), L);
      // Turn the forearm part of the way toward palm-out, so the cuff doesn't take all of the twist.
      h.fore.parent.getWorldQuaternion(pq); q.setFromAxisAngle(L, TWIST).premultiply(vq.copy(pq).invert()).multiply(pq); h.fore.quaternion.premultiply(q); h.fore.updateMatrixWorld(true);
      F.set(-.06 + wag * .42, 1, .08).normalize(); Th.set(1, 0, 0); Th.addScaledVector(F, -Th.dot(F)).normalize(); N.crossVectors(F, Th);
      q.setFromRotationMatrix(m4.makeBasis(F, Th, N).multiply(h.basis0)).multiply(h.q0);
      h.hand.parent.getWorldQuaternion(pq); h.hand.quaternion.copy(pq.invert().multiply(q));
      bones.forEach((b, i) => b.quaternion.slerp(own[i], 1 - w));
    },
    hold(pad, right, left) {
      const grips = pad.userData.hands; grips.r.visible = right > .97; grips.l.visible = left > .97;
      if (right <= 0 && left <= 0) { if (mesh) for (const h of Object.values(side)) mesh.morphTargetInfluences[h.morph] = 0; return; }
      model.updateMatrixWorld(true); pad.updateMatrixWorld(true);
      if (right > 0) reachFor(side.r, pad, pad.userData.grip.r, right);
      if (left > 0) reachFor(side.l, pad, pad.userData.grip.l, left);
      if (mesh) { mesh.morphTargetInfluences[side.r.morph] = grips.r.visible ? 1 : 0; mesh.morphTargetInfluences[side.l.morph] = grips.l.visible ? 1 : 0; }
    }
  };
}

export async function loadKTModel(url = MODEL_URL, opts = {}) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;
  const toon = opts.toon !== false;
  const outlines = [];
  model.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const m = o.material;
    if (!m) return;
    if (m.map) m.map.anisotropy = 4;
    if (!toon) { m.side = T.FrontSide; m.roughness = Math.max(.55, m.roughness ?? 1); m.metalness = 0; return; }
    // Anime (cel) shading like a VTuber model: flat colour, one soft shadow step, no gloss.
    const parts = m.name === 'M_KT_FaceParts';
    o.material = new T.MeshToonMaterial({
      name: m.name, map: m.map, gradientMap: celRamp(), side: T.FrontSide,
      alphaTest: parts ? .5 : 0, color: new T.Color(.6, .6, .6)
    });
    m.dispose();
    if (o.isSkinnedMesh && !parts) outlines.push(o);
  });
  // Ink line: an inverted hull pushed out along the normal, drawn back faces only.
  for (const o of outlines) {
    const line = new T.SkinnedMesh(o.geometry, outlineMaterial());
    line.name = o.name + '_outline'; line.frustumCulled = false;
    line.bind(o.skeleton, o.bindMatrix);
    if (o.morphTargetInfluences) { line.morphTargetInfluences = o.morphTargetInfluences; line.morphTargetDictionary = o.morphTargetDictionary; }
    o.parent.add(line);
  }
  const root = new T.Group(); root.name = 'KT-3D'; root.add(model);
  const bone = n => model.getObjectByName(n);
  const B = {
    pelvis: bone('pelvis'), spine1: bone('spine_01'), spine2: bone('spine_02'), neck: bone('neck_01'), head: bone('head'),
    armR: bone('upperarm_r'), foreR: bone('lowerarm_r'), handR: bone('hand_r'),
    armL: bone('upperarm_l'), foreL: bone('lowerarm_l'), handL: bone('hand_l'),
    thighR: bone('thigh_r'), thighL: bone('thigh_l'), calfR: bone('calf_r'), calfL: bone('calf_l')
  };
  // Bones we pose by hand go back to rest every frame first: the web export drops
  // animation tracks that never change, so the mixer would not reset those bones.
  const rest = Object.values(B).filter(Boolean).map(b => [b, b.quaternion.clone()]);
  const mixer = new T.AnimationMixer(model);
  const clip = n => gltf.animations.find(a => a.name.toLowerCase() === n);
  const actions = {};
  for (const n of ['idle', 'walk', 'run']) {
    const c = clip(n); if (!c) continue;
    // Keep her on the spot: drop pelvis translation so walk/run play in place.
    const inPlace = c.clone(); inPlace.tracks = inPlace.tracks.filter(t => !/pelvis\.position/i.test(t.name));
    actions[n] = mixer.clipAction(inPlace);
  }
  actions.idle?.play();

  // Ground her and face the camera (+Z). Measure the posed, skinned body once.
  root.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(model, true);
  model.position.y -= box.min.y;
  const height = box.max.y - box.min.y;
  root.updateMatrixWorld(true);
  const headPos = new T.Vector3(); B.head?.getWorldPosition(headPos);
  // Face height: a bit above the head bone joint, which sits at the base of the skull.
  const faceY = (B.head ? headPos.y : height * .9) + height * .045;

  // Headset mic on her silver ear: built in standing coordinates, then carried by the head bone.
  const mic = makeMic(celRamp()); mic.position.y = micLift(B); root.add(mic); root.updateMatrixWorld(true); B.head?.attach(mic);
  // Her desk, chair and controller. seat: 1 sitting at the desk, 0 standing on the open stage.
  const desk = opts.desk === false ? null : createDeskSet(celRamp());
  const pad = desk && makeController(celRamp());
  if (desk) {
    root.add(desk.root, pad);
    const grips = await loadGripHands(celRamp()); pad.add(grips.r, grips.l); pad.userData.hands = grips;
    pad.userData.cuffs = { r: makeCuff(celRamp(), 'r'), l: makeCuff(celRamp(), 'l') }; grips.r.add(pad.userData.cuffs.r); grips.l.add(pad.userData.cuffs.l);
  }
  const hands = makeHands(model, B);
  let seat = desk ? 1 : 0, standUntil = 0, playing = false, padT = 0;

  let current = 'idle', reaction = null, last = performance.now();
  function play(name, fade = .3) {
    const next = actions[name]; if (!next || name === current) return;
    next.reset().fadeIn(fade).play(); actions[current]?.fadeOut(fade); current = name;
  }
  function react(name) {
    if (!REACTIONS.includes(name)) name = REACTIONS[Math.floor(Math.random() * 3)];
    const length = { wave: 2.2, hop: .9, twirl: 1.4, walk: 4.2, run: 2.6 }[name];
    reaction = { name, t: 0, length, seated: !!desk };
    // Walking and running need the floor: the desk drops away, then comes back.
    if (name === 'walk' || name === 'run') { reaction.seated = false; reaction.t = desk ? -.55 : 0; standUntil = performance.now() + (length + .55) * 1000; play(name); }
    return name;
  }
  // Rotate a bone about world axes (X right, Y up, Z toward the camera), whatever the
  // animation has done to its local frame: delta in parent space = P⁻¹ · D · P.
  function addRot(b, x, y, z) {
    if (!b) return;
    q.setFromEuler(e.set(x, y, z, 'YXZ'));
    b.parent.getWorldQuaternion(pq);
    q.premultiply(pq.clone().invert()).multiply(pq);
    b.quaternion.premultiply(q);
  }

  function update(pose) {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    for (const [b, r0] of rest) b.quaternion.copy(r0);
    mixer.update(dt);
    let p = pose || {};
    if (desk) { const to = now < standUntil ? 0 : 1; seat += Math.max(-dt / .5, Math.min(dt / .5, to - seat)); }
    const sit = ease(seat), cheer = reaction?.seated && reaction.name === 'hop' ? Math.sin(Math.PI * c01(reaction.t / reaction.length)) : 0;
    const hello = reaction?.name === 'wave' ? Math.sin(Math.PI * c01(reaction.t / reaction.length)) : 0;
    if (hello) p = { ...p, smile: Math.max(p.smile || 0, hello * .7), mouthL: Math.max(p.mouthL || 0, hello * .7), mouthR: Math.max(p.mouthR || 0, hello * .7), browL: Math.max(p.browL || 0, hello * .35), browR: Math.max(p.browR || 0, hello * .35) };
    if (cheer) p = { ...p, smile: Math.max(p.smile || 0, cheer * .8) };
    // Sitting: thighs forward, shins down (under the desk).
    addRot(B.thighR, -1.12 * sit, 0, 0); addRot(B.thighL, -1.12 * sit, 0, 0);
    addRot(B.calfR, 1.12 * sit, 0, 0); addRot(B.calfL, 1.12 * sit, 0, 0);
    // Head turn is split across neck and head so it bends naturally; lean drives the spine.
    // Same sign convention as the Mall World rigs: rotation (-pitch, yaw, -roll).
    const clampA = (v, m) => Math.max(-m, Math.min(m, v || 0));
    const yaw = clampA(p.yaw, .7), pitch = -clampA(p.pitch, .55), roll = -clampA(p.roll, .6);
    addRot(B.spine2, pitch * .1 - (p.leanY || 0) * .08, yaw * .15, roll * .12 - (p.leanX || 0) * .1);
    addRot(B.neck, pitch * .4, yaw * .38, roll * .35);
    // With face shapes the mouth does the talking; keep only a hint of nod. Without, nod more.
    const talk = (p.jaw || 0) * (face ? .04 : .15), joy = -(p.smile || 0) * (face ? .02 : .05);
    face?.update(p, dt);
    addRot(B.head, pitch * .55 + talk - joy, yaw * .5, roll * .55);
    model.position.x = 0; model.position.z = 0; model.rotation.y = 0;
    let lift = 0, waveUp = 0, spin = 0, scoot = 0;
    if (reaction) {
      const r = reaction; r.t += dt; const k = Math.max(0, r.t / r.length);
      if (r.t < 0) { /* standing up first */ }
      else if (r.name === 'wave') {
        const up = ease(Math.min(1, r.t / .45)) * ease(Math.min(1, (r.length - r.t) / .45));
        hands.wave(up, Math.sin((r.t - .3) * 11) * ease((r.t - .25) / .25));
        addRot(B.head, 0, 0, -.12 * up); waveUp = up;
      } else if (r.seated && r.name === 'hop') {
        lift = cheer * .012;                                  // a bounce in the chair, controller up
      } else if (r.seated && r.name === 'twirl') {
        model.rotation.y = spin = ease(k) * Math.PI * 2;      // the chair scoots back and swivels
        scoot = -.34 * ease(Math.min(1, k * 5)) * ease(Math.min(1, (1 - k) * 5)); model.position.z = scoot;
      } else if (r.name === 'hop') {
        lift = Math.sin(Math.PI * Math.min(1, k)) * .14 * height / 1.9;
        addRot(B.armR, 0, 0, -.6 * Math.sin(Math.PI * k)); addRot(B.armL, 0, 0, .6 * Math.sin(Math.PI * k));
      } else if (r.name === 'twirl') {
        model.rotation.y = ease(k) * Math.PI * 2;
      } else if (r.name === 'walk' || r.name === 'run') {
        // A small loop on the stage, facing the way she goes, ending back where she started.
        const R = (r.name === 'run' ? .42 : .3) * height / 1.9, a = ease(Math.min(1, k)) * Math.PI * 2;
        const turn = ease(Math.min(1, k * 7)) * ease(Math.min(1, (1 - k) * 7));
        model.position.x = Math.sin(a) * R; model.position.z = (Math.cos(a) - 1) * R;
        model.rotation.y = a + Math.PI / 2 * turn;
      }
      if (r.t >= r.length) { reaction = null; play('idle'); }
    }
    model.position.y = -box.min.y + lift - SIT_DROP * sit;
    if (desk) {
      desk.place(sit); desk.chair.rotation.y = spin; desk.chair.position.z = scoot;
      padT += dt * (playing ? 1 : .45);
      holdController(pad, { sit, spin, scoot, cheer, yaw, roll, lift, t: padT, playing });
      hands.hold(pad, sit * (1 - waveUp), sit);
    }
    const led = mic.userData.led; led.color.set('#5d8f85').lerp(LED_ON, c01((p.jaw || 0) * 2.5));
  }

  const face = makeFace(model);
  const skeleton = model.getObjectByProperty('type', 'SkinnedMesh')?.skeleton;
  return {
    root, skeleton, height, faceY, headName: 'head', update, react, face, kind: 'kt3d', desk, pad, mic,
    get seat() { return ease(seat); }, seatedFaceY: faceY - SIT_DROP, setPlaying(on) { playing = !!on; }
  };
}
