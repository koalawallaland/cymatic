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
  // KT's own street, 5 Dec 2026: the green city cart by the hedge and the plush giraffe someone left slumped against it.
  { name: 'cart', height: 1.12, x: 884.7, z: 5.75, yaw: Math.PI * .02 },
  { name: 'giraffe', height: .78, x: 883.75, z: 5.7, yaw: Math.PI * .15 },
];

// Beverly Hills hydrants are silver (KT, 5 Dec 2026), with the kerb beside them painted red. Built in code so there
// can be one every few doors without adding a model: a wet-barrel body, a collar, one big pumper outlet facing the
// road and two hose outlets, each with a hex nut.
const HYDRANTS = [[853.5, 7.8, 0], [866.2, 7.8, 0], [879.4, 7.8, 0], [890.2, 7.8, 0], [851.2, 16.6, Math.PI], [862.8, 16.6, Math.PI], [874.6, 16.6, Math.PI], [887.9, 16.6, Math.PI]];
function hydrant(silver, dark) {
  const g = new T.Group(), add = (geo, m, x, y, z, rx = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new T.CylinderGeometry(.16, .18, .06, 16), silver, 0, .03, 0);           // flange at the ground
  add(new T.CylinderGeometry(.12, .13, .5, 16), silver, 0, .31, 0);            // lower barrel
  add(new T.CylinderGeometry(.15, .15, .06, 16), silver, 0, .58, 0);           // collar band
  add(new T.CylinderGeometry(.115, .12, .26, 16), silver, 0, .74, 0);          // upper barrel
  add(new T.CylinderGeometry(.1, .115, .05, 16), silver, 0, .89, 0);           // cap
  add(new T.CylinderGeometry(.035, .035, .05, 6), silver, 0, .935, 0);          // top nut
  add(new T.CylinderGeometry(.075, .075, .13, 16), silver, 0, .72, .14, Math.PI / 2);   // pumper outlet, toward the road (+z)
  add(new T.CylinderGeometry(.088, .088, .03, 16), dark, 0, .72, .215, Math.PI / 2);
  add(new T.CylinderGeometry(.03, .03, .05, 6), silver, 0, .72, .245, Math.PI / 2);
  for (const sx of [-1, 1]) {
    add(new T.CylinderGeometry(.045, .045, .11, 14), silver, sx * .14, .72, 0, 0, Math.PI / 2);
    add(new T.CylinderGeometry(.026, .026, .05, 6), silver, sx * .215, .72, 0, 0, Math.PI / 2);
    add(new T.CylinderGeometry(.04, .04, .09, 14), silver, sx * .12, .4, .04, 0, Math.PI / 2);
  }
  return g;
}
export function mountHydrants(scene) {
  const root = new T.Group(); root.name = 'Silver hydrants'; scene.add(root);
  const silver = new T.MeshStandardMaterial({ color: '#c9ccd1', metalness: .75, roughness: .38 }), dark = new T.MeshStandardMaterial({ color: '#2b2d31', metalness: .5, roughness: .6 });
  const red = new T.MeshStandardMaterial({ color: '#b8322c', roughness: .85 });
  for (const [x, z, yaw] of HYDRANTS) {
    const h = hydrant(silver, dark); h.position.set(x, WALK_Y, z); h.rotation.y = yaw; root.add(h);
    // red paint over the kerb either side of the hydrant (kerbs: dream-street.js, z 8.2 near side and 16.2 far side)
    const curb = new T.Mesh(new T.BoxGeometry(4.2, .172, .2), red); curb.position.set(x, .086, yaw ? 16.2 - .09 : 8.2 + .09); curb.receiveShadow = true; root.add(curb);
  }
  return root;
}
// The sidewalks' surface is 16 cm above the road (dream-street.js), so anything standing on them starts there.
export const WALK_Y = .16;
export function mountStreetProps(scene) {
  const root = new T.Group(); root.name = 'Wilshire props (Meshy)'; scene.add(root);
  for (const p of STREET_PROPS) prop(root, p.name, { ...p, y: p.y ?? WALK_Y });
  return root;
}
