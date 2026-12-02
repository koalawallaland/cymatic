// dream-glb.js — slots for real 3D models. Each slot has a built-in version made in code. If models/manifest.json
// names a .glb for the slot, that file is loaded, fitted to the size and footing of the built-in version, and shown
// in its place. If the file is missing or fails, the built-in version stays. The loader is only fetched when needed.
import * as T from 'three';

const mixers = [];
let manifest = null;
const files = new Map();   // each model file is fetched and decoded once, however many places show it
const loadFile = async file => { if (!files.has(file)) files.set(file, (async () => { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); return new GLTFLoader().loadAsync(`./models/${file}`); })()); return files.get(file); };
const readManifest = () => manifest ??= fetch('./models/manifest.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));

// fit: 'height' matches the built-in's height (characters); 'length' matches its longest ground dimension (vehicles).
export async function modelSlot(root, slot, { fit = 'height', yaw = 0 } = {}) {
  const file = (await readManifest())[slot];
  if (!file || typeof file !== 'string') return false;
  try {
    const gltf = await loadFile(file);
    const model = gltf.scene.clone(true);
    // Measure the built-in version in its own space, before anything is hidden.
    const keep = { p: root.position.clone(), q: root.quaternion.clone(), s: root.scale.clone() };
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1); root.updateMatrixWorld(true);
    const was = new T.Box3(); root.traverse(o => { if (o.isMesh && o.visible) was.expandByObject(o); });
    root.position.copy(keep.p); root.quaternion.copy(keep.q); root.scale.copy(keep.s);
    const wasSize = was.getSize(new T.Vector3());
    model.rotation.y = yaw; model.updateMatrixWorld(true);
    const now = new T.Box3().setFromObject(model), nowSize = now.getSize(new T.Vector3());
    const k = fit === 'length' ? Math.max(wasSize.x, wasSize.z) / Math.max(nowSize.x, nowSize.z) : wasSize.y / nowSize.y;
    if (!isFinite(k) || k <= 0) throw new Error('model has no size');
    const holder = new T.Group(); holder.name = `model:${slot}`; holder.add(model); holder.scale.setScalar(k);
    const c = now.getCenter(new T.Vector3()), wc = was.getCenter(new T.Vector3());
    holder.position.set(wc.x - c.x * k, was.min.y - now.min.y * k, wc.z - c.z * k);   // same footing, same centre
    model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material?.map) o.material.map.colorSpace = T.SRGBColorSpace; } });
    // Put the built-in parts in a hidden group, so nothing that animates them can show them again. Lights stay where they are.
    const builtin = new T.Group(); builtin.name = 'builtin'; builtin.visible = false;
    for (const child of [...root.children]) { let hasLight = false; child.traverse(o => { if (o.isLight) hasLight = true; });
      if (hasLight) child.traverse(o => { if (o.isMesh) o.visible = false; }); else builtin.add(child); }
    root.add(builtin, holder);
    if (gltf.animations?.length) { const m = new T.AnimationMixer(model); m.clipAction(gltf.animations[0]).play(); mixers.push(m); }
    return true;
  } catch (e) { console.warn(`model slot "${slot}" kept its built-in version:`, e?.message ?? e); return false; }
}
// A fresh copy of a slot's model for something that moves (the player's own body). null if the slot is empty.
export async function loadSlot(slot) {
  const file = (await readManifest())[slot];
  if (!file || typeof file !== 'string') return null;
  try { const gltf = await loadFile(file); let skinned = false; gltf.scene.traverse(o => { if (o.isSkinnedMesh) skinned = true; });
    // A static model can share its geometry and textures between copies. A rigged one needs its own skeleton, so it gets a second load.
    const scene = skinned ? (await new (await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader().loadAsync(`./models/${file}`)).scene : gltf.scene.clone(true);
    scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return { scene, animations: gltf.animations ?? [] };
  } catch (e) { console.warn(`model slot "${slot}" could not load:`, e?.message ?? e); return null; }
}
export function updateModels(dt, quiet) { if (!quiet) for (const m of mixers) m.update(dt); }
