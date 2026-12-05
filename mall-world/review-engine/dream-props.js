// dream-props.js — KT's Meshy props (5 Dec 2026): a scout drone, its launch pad, a relay mast, the three salvage
// trays, and street furniture for Wilshire (vending machine, payphone, hanging sign). KT approved the concepts,
// Meshy made each one, then each was textured as a low-poly mesh (3–19k faces) and its textures cut to 1024 px WebP.
// Each prop is fitted to a real size and sits on its footing. If a file fails, the scene simply goes without it.
import * as T from 'three';

const BASE = new URL('../models/props/', import.meta.url).href;
let loader = null;
const files = new Map();
const load = (name) => {
  if (!files.has(name)) files.set(name, (async () => {
    if (!loader) { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); loader = new GLTFLoader(); }
    return loader.loadAsync(`${BASE}${name}.glb?v=meshy1`);
  })());
  return files.get(name);
};

// size: { height } or { length } (longest ground side), in metres. Returns the holder group, or null.
export async function prop(parent, name, { height, length, x = 0, y = 0, z = 0, yaw = 0, shadow = true } = {}) {
  try {
    const gltf = await load(name);
    const model = gltf.scene.clone(true);
    model.rotation.y = yaw; model.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(model), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
    const k = height ? height / size.y : length / Math.max(size.x, size.z);
    if (!isFinite(k) || k <= 0) throw new Error('no size');
    model.position.set(-c.x, -box.min.y, -c.z);
    const holder = new T.Group(); holder.name = 'prop:' + name; holder.add(model); holder.scale.setScalar(k); holder.position.set(x, y, z);
    model.traverse(o => { if (o.isMesh) { o.castShadow = shadow; o.receiveShadow = true; if (o.material?.map) o.material.map.colorSpace = T.SRGBColorSpace; } });
    parent.add(holder);
    return holder;
  } catch (e) { console.warn(`prop "${name}" was not added:`, e?.message ?? e); return null; }
}

// Wilshire, outside KT's door (dream-street.js: the block runs x 847–893; the near sidewalk is z 5.25–8.2, the
// far one z 16.2–19.2). Kept off the walk line at z≈6.4–7 and clear of the three salvage trays at z 6.85.
export const STREET_PROPS = [
  { name: 'vending', height: 1.85, x: 858.2, z: 5.75, yaw: 0 },
  { name: 'sign', height: 1.0, x: 874.6, y: 2.45, z: 5.62, yaw: Math.PI / 2 },
  { name: 'payphone', height: 2.0, x: 879.5, z: 17.0, yaw: Math.PI },
  { name: 'mast', height: 6.5, x: 890.6, z: 18.0, yaw: Math.PI * .8 },
  { name: 'pad', length: .95, x: 868.6, z: 5.85, yaw: 0 },
];
export function mountStreetProps(scene) {
  const root = new T.Group(); root.name = 'Wilshire props (Meshy)'; scene.add(root);
  for (const p of STREET_PROPS) prop(root, p.name, p);
  return root;
}
