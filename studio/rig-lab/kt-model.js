// KT's own 3D model (Meshy body, rig prepared in Blender) as a live rig for the KT Live stage.
// Same contract as the Mall World rigs: { root, skeleton, headName, update(pose) } plus
// react(name) for visitor taps. Her face has the 52 ARKit shapes plus the visemes aa/ih/ou/ee/oh
// (built in Blender: movable irises, sliding lids, a mouth that opens), so face tracking and her
// voice drive blinks, gaze, brows, smiles and a talking mouth as well as her head and body.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const MODEL_URL = new URL('./models/kt-3d.glb?v=kt6', import.meta.url).href;
export const REACTIONS = ['wave', 'hop', 'twirl', 'walk', 'run'];

const q = new T.Quaternion(), pq = new T.Quaternion(), e = new T.Euler();
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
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
    armR: bone('upperarm_r'), foreR: bone('lowerarm_r'), handR: bone('hand_r'), armL: bone('upperarm_l')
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

  let current = 'idle', reaction = null, last = performance.now();
  function play(name, fade = .3) {
    const next = actions[name]; if (!next || name === current) return;
    next.reset().fadeIn(fade).play(); actions[current]?.fadeOut(fade); current = name;
  }
  function react(name) {
    if (!REACTIONS.includes(name)) name = REACTIONS[Math.floor(Math.random() * 3)];
    const length = { wave: 2.2, hop: .9, twirl: 1.4, walk: 4.2, run: 2.6 }[name];
    reaction = { name, t: 0, length };
    if (name === 'walk' || name === 'run') play(name);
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
    const p = pose || {};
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
    let lift = 0;
    if (reaction) {
      const r = reaction; r.t += dt; const k = r.t / r.length;
      if (r.name === 'wave') {
        const up = ease(Math.min(1, r.t / .35)) * ease(Math.min(1, (r.length - r.t) / .35));
        // Raise the right arm out to the side and swing the forearm.
        // Upper arm out to shoulder height, forearm up, hand swinging from the elbow.
        // Kept modest: a long hair strand carries some upper-arm weight and stretches past this.
        addRot(B.armR, 0, 0, -1.25 * up);
        addRot(B.foreR, 0, 0, (-1.1 + Math.sin(r.t * 9) * .35) * up);
        addRot(B.head, 0, 0, -.12 * up);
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
    model.position.y = -box.min.y + lift;
  }

  const face = makeFace(model);
  const skeleton = model.getObjectByProperty('type', 'SkinnedMesh')?.skeleton;
  return { root, skeleton, height, faceY, headName: 'head', update, react, face, kind: 'kt3d' };
}
