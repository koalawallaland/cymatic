// KT's own 3D model (Meshy body, rig prepared in Blender) as a live rig for the KT Live stage.
// Same contract as the Mall World rigs: { root, skeleton, headName, update(pose) } plus
// react(name) for visitor taps. The model has no face blendshapes yet (eyes are painted
// on the texture), so face tracking drives her head, neck and upper body, not blinks or mouth.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const MODEL_URL = new URL('./models/kt-3d.glb?v=kt4', import.meta.url).href;
export const REACTIONS = ['wave', 'hop', 'twirl', 'walk', 'run'];

const q = new T.Quaternion(), pq = new T.Quaternion(), e = new T.Euler();
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);

export async function loadKTModel(url = MODEL_URL) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;
  model.traverse(o => {
    if (o.isMesh) {
      o.frustumCulled = false;
      const m = o.material;
      if (m) { m.side = T.FrontSide; if (m.map) m.map.anisotropy = 4; m.roughness = Math.max(.55, m.roughness ?? 1); m.metalness = 0; }
    }
  });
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
    // Talking and smiling have no mouth shapes yet, so show them as a small nod and a lift.
    const talk = (p.jaw || 0) * .15, joy = -(p.smile || 0) * .05;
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

  const skeleton = model.getObjectByProperty('type', 'SkinnedMesh')?.skeleton;
  return { root, skeleton, height, faceY, headName: 'head', update, react, kind: 'kt3d' };
}
