// The people who work nights at Gate 0: the same agents as the mall's (models/guard.glb), dressed by guard-look.js and moving on
// the walk, run and search captured for him. heist-rules.js decides everything they do; this only draws it.
import { dressGuard, closeHand, giveWand, makeScan } from './guard-look.js?v=1';
const WEAR = { black: 'black', camo: 'camo', grey: 'grey', crew: 'navy' };   // the looks heist-rules.js names
// Resolves to makeGuard(look, n), or to null if he can't be fetched; then nobody is on duty (see heist.js).
export async function loadGuards(T, { patch, calm = false, shadow = true } = {}) {
  let gl, clone; try { const [{ GLTFLoader }, S] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]); gl = await new GLTFLoader().loadAsync('./models/guard.glb?v=1'); clone = S.clone; } catch (e) { console.warn('guards could not load', e?.message ?? e); return null; }
  let room = null; gl.scene.updateMatrixWorld(true); gl.scene.traverse(o => { if (!o.isSkinnedMesh) return; o.castShadow = shadow; closeHand(T, o); o.updateWorldMatrix(true, true); o.skeleton.update(); o.computeBoundingSphere(); o.boundingSphere.radius *= 1.35; room = o.boundingSphere; });   // roomy enough for a raised arm or a long stride
  const scan = makeScan(T, calm), S = T.MathUtils.smoothstep;
  return (look, n = 0) => {
    const g = new T.Group(), rig = dressGuard(T, clone(gl.scene), WEAR[look], { patch, lift: .28, rim: .18 }), bone = k => rig.getObjectByName(k), arm = ['RightArm', 'RightForeArm', 'RightHand'].map(bone), head = bone('Head'), skins = []; g.add(rig);
    rig.traverse(o => { if (o.isSkinnedMesh) { o.boundingSphere = room; skins.push(o); } });
    const mixer = new T.AnimationMixer(rig), clips = {}; for (const a of gl.animations) { if (!['Idle', 'Walk', 'Run', 'Search'].includes(a.name)) continue; const c = clips[a.name] = mixer.clipAction(a); c.play(); c.setEffectiveWeight(a.name === 'Idle' ? 1 : 0); if (a.name === 'Idle') c.time = n * 1.3; else c.timeScale = 0; }
    const wand = giveWand(T, arm[2], new T.MeshBasicMaterial({ color: '#c9fff0', toneMapped: false })), w = { Idle: 1 }; let phase = n * .37 % 1, held = 0;
    g.userData.free = () => { mixer.stopAllAction(); for (const s of skins) s.skeleton.dispose(); wand.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); };   // his shape and cloth are shared, so they stay
    g.userData.pose = (s, dt) => {   // s is the guard from heist-rules.js
      const run = S(s.spd, 2, 3.2), go = S(s.spd, .05, .5), creep = s.st === 'search' || s.st === 'look' ? 1 : 0, grab = s.st === 'grab', want = grab ? { Idle: 1, Walk: 0, Search: 0, Run: 0 } : { Idle: 1 - go, Walk: go * (1 - run) * (1 - creep), Search: go * (1 - run) * creep, Run: go * run }; held = grab ? held + dt : 0;
      let sum = 0; for (const k in want) sum += w[k] = (w[k] ?? 0) + (want[k] - (w[k] ?? 0)) * (1 - Math.exp(-(grab ? 16 : 9) * dt)); for (const k in want) clips[k]?.setEffectiveWeight(w[k] / (sum || 1));
      phase = (phase + s.spd * dt / (creep ? .81 : 1.6 + run * .85)) % 1; for (const k of ['Walk', 'Run', 'Search']) if (clips[k]) clips[k].time = phase * clips[k].getClip().duration;
      mixer.update(dt); if (!grab) head?.rotateY(Math.max(-1, Math.min(1, s.look0)) * .9);   // he sees along look0, so that is where his head points
      wand.visible = grab; if (grab) scan(g, arm, held, s.yaw);
    };
    return g;
  };
}
export function rounded(T, w, h, d, r) { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const b = Math.min(r * .7, d * .3), g = new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b * .7, bevelOffset: -b * .7, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -d / 2 + b); return g; }
