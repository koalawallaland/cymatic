// dream-fountain.js — the Atrium fountain (KT, 15 Dec 2026: "use my Never Alone Again Meshy and make one of my avatar
// crying for a fountain instead"). It stands where a potted plant used to be, east of the runner by the north-east bench.
// The figure is KT's own avatar (models/kt.glb through the `kt` slot), head bowed, cast in the same plaster as her
// "Never Alone Again / Tender Forever" relief in the condo. Her tears are the water. The words on the basin are the two
// lines carved on that relief; nothing else here is written text.
import * as T from 'three';
import { loadSlot } from '@mall/dream-glb';
import { mountRig } from './kt-springs.js?v=1';

export const FOUNTAIN = { x: 9.6, z: 10.9, r: 1.32 };
const WATER_Y = .5, STAND_Y = 1.14, HEIGHT = 1.7, FACING = -Math.PI / 2 + .35;   // she faces the runner, turned a little to the way in
// Bone turns, added to the rest pose. Only the spine and head move: her hair and hands are weighted to several
// bones and stretch if the arms are raised.
const POSE = { Chest: [.14, 0, 0], Head: [.5, 0, .06] };
const EYES = [[-.042, .108, .104], [.042, .108, .104]];   // in the Head bone's space, model units; measured from her blink shape

const lathe = (pts, mat) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 48), mat); m.castShadow = m.receiveShadow = true; return m; };

// Her avatar with the pose baked in: one static mesh, no skeleton to animate, no texture.
function bake(root) {
  const bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
  for (const [name, [x, y, z]] of Object.entries(POSE)) bones[name]?.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(x, y, z)));
  mountRig(root, { calm: () => true })?.update(0);   // her hair falls the way it would with her head bowed
  root.updateMatrixWorld(true);
  const eyes = bones.Head ? EYES.map(e => bones.Head.localToWorld(new T.Vector3(...e))) : [];
  const parts = [], v = new T.Vector3(), n = new T.Vector3();
  root.traverse(o => {
    if (!o.isMesh || o.material?.name === 'M_KT_FaceParts') return;   // lashes and eye layers are flat cards; the sculpted face is under them
    if (o.isSkinnedMesh) o.skeleton.update();
    const src = o.geometry, P = src.attributes.position, N = src.attributes.normal, pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v);   // not getVertexPosition: it would add up 58 resting face shapes per point
      if (N) { n.fromBufferAttribute(P, i).addScaledVector(new T.Vector3().fromBufferAttribute(N, i), .01); if (o.isSkinnedMesh) o.applyBoneTransform(i, n); n.sub(v).applyMatrix3(new T.Matrix3().getNormalMatrix(o.matrixWorld)).normalize(); nor.set([n.x, n.y, n.z], i * 3); }
      v.applyMatrix4(o.matrixWorld); pos.set([v.x, v.y, v.z], i * 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    if (N) g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    if (src.index) g.setIndex(src.index.clone());
    if (!N) g.computeVertexNormals();
    parts.push(g);
  });
  if (!parts.length) throw new Error('avatar has no mesh');
  const box = new T.Box3(); for (const g of parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
  const k = HEIGHT / (box.max.y - box.min.y), cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  const fit = p => new T.Vector3((p.x - cx) * k, (p.y - box.min.y) * k + STAND_Y, (p.z - cz) * k);
  for (const g of parts) { g.translate(-cx, -box.min.y, -cz); g.scale(k, k, k); g.translate(0, STAND_Y, 0); }
  return { parts, eyes: eyes.map(fit) };
}

export function mountFountain({ scene, world }) {
  const { x, z, r } = FOUNTAIN;
  const root = new T.Group(); root.name = 'Atrium fountain'; root.position.set(x, 0, z); scene.add(root);
  const stone = new T.MeshStandardMaterial({ color: '#e6dccf', roughness: .85, side: T.DoubleSide });
  const plaster = new T.MeshStandardMaterial({ color: '#cfc4b8', roughness: .9 });
  root.add(lathe([[0, 0], [r, 0], [r, .1], [r - .08, .14], [r - .08, .46], [r - .01, .5], [r - .01, .58], [r - .2, .58], [r - .2, .2], [0, .2]], stone));
  root.add(lathe([[0, .2], [.5, .2], [.5, .3], [.4, .36], [.38, 1.0], [.48, 1.06], [.48, STAND_Y], [0, STAND_Y]], stone));
  const water = new T.Mesh(new T.CircleGeometry(r - .2, 48), new T.MeshStandardMaterial({ color: '#8fcfe0', transparent: true, opacity: .82, roughness: .08, metalness: .1, emissive: '#3d8fa8', emissiveIntensity: .35 }));
  water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; root.add(water);
  // The two lines from her relief, carved round the basin wall.
  { const c = document.createElement('canvas'); c.width = 2048; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = 'rgba(110,96,88,.78)'; g.font = '700 58px Georgia, "Times New Roman", serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
    const words = ['NEVER ALONE AGAIN', 'TENDER FOREVER', 'NEVER ALONE AGAIN', 'TENDER FOREVER'];
    words.forEach((w, i) => { g.fillText(w, (i + .5) * 512, 50, 440); g.fillText('✦', i * 512, 50); });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = T.RepeatWrapping; tex.anisotropy = 4;
    const band = new T.Mesh(new T.CylinderGeometry(r - .075, r - .075, .22, 64, 1, true), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .9, depthWrite: false }));
    band.position.y = .3; root.add(band); }
  const glow = new T.PointLight('#dff3ff', 1.6, 6, 1.6); glow.position.set(0, .9, .9); root.add(glow);
  world.colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });

  const figure = new T.Group(); figure.rotation.y = FACING; root.add(figure);
  let streams = [], rings = [], flow = null;
  (async () => { try {
    const kt = await loadSlot('kt'); if (!kt) throw new Error('no avatar model');
    const { parts, eyes } = bake(kt.scene);
    for (const g of parts) { const m = new T.Mesh(g, plaster); m.name = 'KT, weeping (plaster)'; m.castShadow = m.receiveShadow = true; figure.add(m); }
    // Tears: each falls from an eye in a shallow arc, clear of her jacket and skirt, into the basin.
    const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d');
    for (let i = 0; i < 64; i++) { g.fillStyle = `rgba(255,255,255,${.45 + .55 * Math.abs(Math.sin(i * .39) * Math.sin(i * .17 + 1))})`; g.fillRect(i, 0, 1, 4); }
    flow = new T.CanvasTexture(c); flow.wrapS = flow.wrapT = T.RepeatWrapping; flow.repeat.set(3, 1);
    const wet = new T.MeshBasicMaterial({ color: '#aee4ff', map: flow, transparent: true, opacity: .85, depthWrite: false });
    const ringMat = () => new T.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
    eyes.forEach((e, side) => {
      const fall = e.y - WATER_Y, tEnd = Math.sqrt(fall / 4.9), pts = [];
      for (let i = 0; i <= 12; i++) { const t = tEnd * i / 12; pts.push(new T.Vector3(e.x + (side ? .06 : -.06) * t, e.y - 4.9 * t * t, e.z + .62 * t)); }
      const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, .009, 6), wet); figure.add(tube); streams.push(tube);
      const land = pts.at(-1);
      for (let j = 0; j < 2; j++) { const ring = new T.Mesh(new T.RingGeometry(.86, 1, 28), ringMat()); ring.rotation.x = -Math.PI / 2; ring.position.set(land.x, WATER_Y + .004, land.z); ring.userData.phase = j / 2 + side * .23; figure.add(ring); rings.push(ring); }
    });
  } catch (e) { console.warn('Atrium fountain: the figure did not load', e?.message ?? e); } })();

  return {
    root,
    update(dt, t, quiet) {
      if (!flow) return;
      if (!quiet) flow.offset.x -= dt * 1.6;
      for (const ring of rings) { const p = quiet ? .5 : (t * .7 + ring.userData.phase) % 1; ring.scale.setScalar(.04 + p * .3); ring.material.opacity = .55 * (1 - p); }
    },
  };
}
