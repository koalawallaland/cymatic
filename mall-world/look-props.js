// look-props.js — the two layers of the finish that live in the scene itself (look.js has the rest):
// scanned surface textures laid over a plain material, and repeated props drawn as instances.
import * as T from 'three';
const loader = new T.TextureLoader(), files = new Map();
const file = (path, k, [rx, ry]) => { const key = path + k + rx + ',' + ry; if (!files.has(key)) files.set(key, loader.loadAsync(new URL(`./assets/${path}/${k}.jpg`, import.meta.url).href).then(t => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; if (k === 'diff') t.colorSpace = T.SRGBColorSpace; return t; })); return files.get(key); };
// Lay a CC0 scan over a material: its relief and its worn shine, and its colour only if asked. The material stays as it was until
// the pictures arrive, and for good if they don't. roughness is the material's own once the scan multiplies it.
export function scan(m, name, { repeat = [1, 1], relief = .5, rough = true, color = false, roughness = null, then = null } = {}) {
  const path = name.startsWith('rock') ? 'ambientcg/' + name : 'polyhaven/tex/' + name;
  Promise.all([file(path, 'nor', repeat), rough ? file(path, 'rough', repeat) : null, color ? file(path, 'diff', repeat) : null]).then(([n, r, d]) => {
    m.normalMap = n; m.normalScale.set(relief, relief); if (r) m.roughnessMap = r; if (d) m.map = d; if (roughness !== null) m.roughness = roughness; m.needsUpdate = true; then?.({ n, r, d });
  }).catch(() => {}); return m;
}
// Draw meshes that share a geometry and a material as one InstancedMesh. Call it once the group is built. With live, the originals
// stay in the graph (unseen) and update() copies where they are now, for props that move.
export function gather(root, { min = 3, live = false, only = null } = {}) {
  root.updateWorldMatrix(true, true); const inv = new T.Matrix4(), m = new T.Matrix4(), by = new Map(), made = [];
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.children.length || !o.visible || o.matrixWorld.determinant() < 0 || (only && !only(o))) return; const k = [o.geometry.uuid, o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join(); by.get(k)?.push(o) ?? by.set(k, [o]); });
  const place = () => { inv.copy(root.matrixWorld).invert(); for (const { mesh, from } of made) { from.forEach((o, i) => mesh.setMatrixAt(i, m.multiplyMatrices(inv, o.matrixWorld))); mesh.instanceMatrix.needsUpdate = true; } };
  for (const from of by.values()) { if (from.length < min) continue; const [a] = from, mesh = new T.InstancedMesh(a.geometry, a.material, from.length); mesh.castShadow = a.castShadow; mesh.receiveShadow = a.receiveShadow; mesh.renderOrder = a.renderOrder; mesh.name = 'look-instances'; if (live) { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); } made.push({ mesh, from }); }
  place(); for (const { mesh, from } of made) { root.add(mesh); for (const o of from) live ? o.visible = false : o.removeFromParent(); }
  return { meshes: made.map(q => q.mesh), update: place };
}
