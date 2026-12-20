// Real props for the Receiving Level: scanned Poly Haven models (CC0, polyhaven.com), cut down to small GLBs in
// assets/polyhaven/props/. The world builders leave "spots" (where a prop stands, which way it faces, how big); this file
// loads each model once and draws all its copies as instanced meshes, so 300 boxes cost a handful of draw calls.
// Everything here arrives after the first frame: the level is playable while the props stream in.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const PROPS = ['cardboard_box_01', 'plastic_crate_01', 'wooden_crate_01', 'barrel_03', 'propane_tank', 'hand_truck',
  'industrial_storage_cart', 'metal_trash_can', 'trashbag', 'hanging_industrial_lamp', 'utility_box_01', 'utility_box_02',
  'fire_hydrant', 'street_lamp_01', 'covered_car', 'planter_box_01', 'potted_plant_01', 'modular_street_seating',
  'bar_chair_round_01', 'metal_stool_02'];
const SKIP = /_aged$|_rust$|^connector_/;
export const CREDIT = 'Props and surfaces: Poly Haven (CC0)';

const rnd = (seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });

const ring = (x, z, rad, n = 8) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * rad, z + Math.sin(i / n * 6.283) * rad]);

// Spots: { name, parent, x, y, z, ry = 0, s = 1, top = false }. y is the floor (or, with top, the ceiling) the prop meets.
export function propSpots(W, { DIM, DRIVE, RAMP, SPAN, MALL, CLUB, SUSHI, mobile }) {
  const out = [], r = rnd(77), add = (o) => out.push(o);
  // ---- the drive: loading-dock clutter on the platforms, lamps over them. Docks repeat every 12, like the rest.
  const { HW, BACK, PLAT, CEIL } = DIM, ndock = Math.floor(SPAN / DRIVE.dockEvery), D = W.drive, py = DRIVE.y + PLAT;
  for (let i = 0; i < ndock; i++) for (const side of [0, 1]) {
    const k = i % 12, s = side ? 1 : -1, zc = RAMP + DRIVE.dockEvery * (i + .5), rr = rnd(k * 2 + side + 5);
    if ((k + side) % 2 === 0) add({ name: 'hanging_industrial_lamp', parent: D, x: s * (HW + 2), y: DRIVE.y + CEIL, z: zc - 3.6, top: true });
    if (mobile && k % 2) continue;
    const zA = zc - 4.2, zB = zc + 4.0, xb = s * (BACK - .7), xm = s * (HW + 1.6);
    switch ((k + side * 5) % 6) {
      case 0: for (let n = 0; n < 5; n++) add({ name: 'cardboard_box_01', parent: D, x: xb - s * (n % 2) * .55, y: py + (n > 2 ? .42 : 0), z: zA + (n % 3) * .55, ry: rr() * .5 }); add({ name: 'hand_truck', parent: D, x: xm, y: py, z: zB, ry: s * 1.2 }); break;
      case 1: for (let n = 0; n < 2; n++) add({ name: 'plastic_crate_01', parent: D, x: xb, y: py + n * .3, z: zA, ry: rr() * .2 }); add({ name: 'cardboard_box_01', parent: D, x: xb, y: py, z: zA + .7 }); add({ name: 'metal_trash_can', parent: D, x: xb, y: py, z: zB + .6 }); break;
      case 2: add({ name: 'industrial_storage_cart', parent: D, x: xm, y: py, z: zA, ry: rr() * .6 }); add({ name: 'barrel_03', parent: D, x: xb, y: py, z: zB }); add({ name: 'barrel_03', parent: D, x: xb, y: py, z: zB + .7, ry: 1 }); break;
      case 3: for (let n = 0; n < 3; n++) add({ name: 'wooden_crate_01', parent: D, x: xb, y: py + (n === 2 ? .55 : 0), z: zA + (n % 2) * .7, ry: rr() * .3 }); add({ name: 'trashbag', parent: D, x: xb, y: py, z: zB + .5 }); add({ name: 'trashbag', parent: D, x: xb - s * .5, y: py, z: zB + .9, ry: 2 }); break;
      case 4: add({ name: 'propane_tank', parent: D, x: xb, y: py, z: zA }); add({ name: 'propane_tank', parent: D, x: xb, y: py, z: zA + .45 }); add({ name: 'utility_box_02', parent: D, x: s * (BACK - .2), y: py, z: zB + .8, ry: -s * Math.PI / 2 }); break;
      default: add({ name: 'metal_trash_can', parent: D, x: xb, y: py, z: zA }); for (let n = 0; n < 3; n++) add({ name: 'cardboard_box_01', parent: D, x: xb, y: py, z: zB + n * .5, ry: rr() }); break;
    }
  }
  // ---- the mall: plants by the storefront piers, bins by the benches, seating in the court, and stools in the club and sushi bar
  const M = W.mall, L = MALL.len, [c0, c1] = MALL.court;
  for (let z = 14; z < L - 10; z += 22) for (const s of [-1, 1]) { if (z > c0 - 4 && z < c1 + 2) continue;
    add({ name: 'metal_trash_can', parent: M, x: s * 6.6, y: 0, z: z + 11 - 1.9, ry: r() * 6 }); W.mallWalls[0].poly(ring(s * 6.6, z + 9.1, .32), 'bin');
  }
  for (const [x, z, ry] of [[-11, c0 + 3, .3], [11, c0 + 3, -.3], [-11, c1 - 3, 2.8], [11, c1 - 3, -2.8]]) { add({ name: 'modular_street_seating', parent: M, x, y: 0, z, ry }); W.mallWalls[0].poly(ring(x, z, .9), 'seat'); }
  for (const [x, z] of [[-14.5, c0 + 1.2], [14.5, c0 + 1.2], [-14.5, c1 - 1.2], [14.5, c1 - 1.2]]) add({ name: 'potted_plant_01', parent: M, x, y: 0, z, s: 1.3 });
  for (let n = 0; n < 6; n++) add({ name: 'metal_stool_02', parent: M, x: CLUB.x0 + 4.1, y: 0, z: CLUB.z0 + 9 + n * 1.9, ry: r() * 6 });
  for (let n = 0; n < 5; n++) add({ name: 'bar_chair_round_01', parent: M, x: SUSHI.x0 + 3.1, y: 0, z: SUSHI.z0 + 2.2 + n * 1.45, ry: Math.PI / 2 + (r() - .5) * .4 });
  // ---- outside: hydrants and lamps along the real roads, a covered car or two in the lots, planters by the entrance
  // nearest first, capped, so a phone isn't asked to draw a hydrant a kilometre away
  const near = (W.extSpots || []).map(o => ({ o, d: Math.hypot(o.x - W.frame.x, o.z - W.frame.z) })).sort((a, b) => a.d - b.d), cap = { fire_hydrant: 12, street_lamp_01: mobile ? 40 : 70 }, n = {};
  for (const { o } of near) { n[o.name] = (n[o.name] || 0) + 1; if (n[o.name] <= (cap[o.name] || 99)) add({ ...o, parent: W.exterior }); }
  return out;
}

// Load each model once and draw every copy as instances. Returns a promise that resolves to how many copies were drawn.
export async function placeProps(T, spots, { base = new URL('./assets/polyhaven/props/', import.meta.url).href, onModel } = {}) {
  const loader = new GLTFLoader(), byName = new Map();
  for (const sp of spots) (byName.get(sp.name) || byName.set(sp.name, []).get(sp.name)).push(sp);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  let drawn = 0;
  await Promise.all([...byName].map(async ([name, list]) => {
    let gltf; try { gltf = await loader.loadAsync(`${base}${name}.glb`); } catch (e) { console.warn('prop', name, e); return; }
    const root = gltf.scene; root.updateMatrixWorld(true);
    // Some scans hold a second, worn variant beside the first (an aged hydrant, a rusty can) or spare kit parts. Leave those
    // out, and centre what is left, so a spot stands where it says.
    const meshes = []; for (const top of root.children) if (!SKIP.test(top.name)) top.traverse(o => { if (o.isMesh) meshes.push(o); });
    const box = new T.Box3(); for (const m of meshes) box.expandByObject(m); const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    // one plain, single-sided standard material per model so every prop shares the same compiled shader
    for (const m of meshes) { const o = m.material; m.material = new T.MeshStandardMaterial({ map: o.map, normalMap: o.normalMap, roughnessMap: o.roughnessMap, metalnessMap: o.metalnessMap,
      color: o.color, roughness: o.roughness, metalness: o.metalness, emissive: o.emissive, emissiveMap: o.emissiveMap, emissiveIntensity: o.emissiveIntensity ?? 1 }); o.dispose(); }
    const off = new T.Matrix4().makeTranslation(-cx, 0, -cz);
    // group copies by the object they hang in and by 30 m cell, so each batch is small enough to be culled off-screen
    const byCell = new Map(); for (const sp of list) { const k = `${sp.parent?.uuid}:${Math.floor(sp.x / 30)}:${Math.floor(sp.z / 30)}`; (byCell.get(k) || byCell.set(k, []).get(k)).push(sp); }
    for (const sps of byCell.values()) { const parent = sps[0].parent;
      if (!parent) continue;
      for (const mesh of meshes) {
        const im = new T.InstancedMesh(mesh.geometry, mesh.material, sps.length); im.name = name;
        sps.forEach((sp, i) => {
          const s = sp.s || 1, lift = sp.top ? sp.y - box.max.y * s : sp.y - box.min.y * s;
          q.setFromAxisAngle(up, sp.ry || 0); m4.compose(v.set(sp.x, lift, sp.z), q, sc.set(s, s, s)); m4.multiply(off).multiply(mesh.matrixWorld); im.setMatrixAt(i, m4);
        });
        im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); parent.add(im);
      }
      drawn += sps.length;
    }
    onModel?.(name, list.length);
  }));
  return drawn;
}
