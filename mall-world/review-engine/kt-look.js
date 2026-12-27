// kt-look.js — KT looks the same everywhere. Her model, anime shading and face shapes are the ones on Talk to KT
// (studio/rig-lab/kt-model.js); this puts them on her in the game and decides what her face is doing there
// (KT, 23 Dec: "her face should look like the KT that's in the Talk to KT").
import * as T from 'three';
import { makeFace, celRamp } from '../../studio/rig-lab/kt-model.js?v=night3';

// tone: Talk to KT has its own bright studio lights. The mall is dimmer and pinker, so she takes a little more of it, warmer.
// Talk to KT's ink line is left off here: it is about a millimetre, thinner than a pixel at game distances, and it broke
// up into black specks along her curls and skirt.
export function dressKT(model, { tone = [.765, .735, .70], patch = false } = {}) {
  if (patch) sewPatch(model, tone);   // KT only: Sonny is built on her model and doesn't wear it
  model.traverse(o => {
    if (!o.isMesh || !o.material || o.material.isMeshToonMaterial) return;
    const m = o.material, parts = m.name === 'M_KT_FaceParts'; if (m.map) m.map.anisotropy = 4;
    o.material = new T.MeshToonMaterial({ name: m.name, map: m.map, gradientMap: celRamp(), side: patch && !parts ? T.DoubleSide : T.FrontSide, shadowSide: patch && !parts ? T.BackSide : null, alphaTest: parts ? .5 : 0, color: new T.Color(...tone) }); m.dispose?.();
  });
  return makeFace(model, null);   // no comic marks: the story is played straight
}

// Faces for the story, as amounts of the same shapes her expression sheet uses. Quieter than the ones for chat.
export const STORY_FACES = {
  calm: { browL: .02, browR: .02 },
  brave: { browL: -.32, browR: -.32 },
  wary: { browL: .3, browR: .3 },
  shock: { browL: 1, browR: 1, jaw: .24, pucker: .1 },
};

// The KARPA patch on the back of her jacket (KT, 25 Dec 2026: "yes"). Nobody in the story explains it.
// It is cut from the jacket's own surface, so it folds and moves with the cloth.
const PATCH = { y: 1.153, r: .124 };
let patchMap = null;
export function sewPatch(model, tone = [1, 1, 1]) {
  let body = null; model.traverse(o => { if (o.isSkinnedMesh && o.material?.name === 'Material_0' && (!body || o.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = o; });
  if (!body?.geometry.index || model.getObjectByName('KARPA patch')) return null;
  const { position: P, normal: N, skinIndex: J, skinWeight: W } = body.geometry.attributes, I = body.geometry.index, { y: cy, r } = PATCH, R = r * 1.9, G = 40;
  const inside = i => Math.abs(P.getX(i)) < R && Math.abs(P.getY(i) - cy) < R && P.getZ(i) < 0;
  const cell = i => Math.floor((P.getX(i) / R + 1) * G / 2) * G + Math.floor(((P.getY(i) - cy) / R + 1) * G / 2), back = new Map();
  for (let i = 0; i < P.count; i++) if (inside(i)) { const c = cell(i), z = P.getZ(i); if (!(back.get(c) <= z)) back.set(c, z); }
  const outer = i => inside(i) && N.getZ(i) < -.15 && P.getZ(i) < back.get(cell(i)) + .02;   // the jacket, not the dress under it
  const near = (...v) => Math.min(...v.map(i => Math.abs(P.getX(i)))) < r && Math.min(...v.map(i => Math.abs(P.getY(i) - cy))) < r;
  const at = new Map(), pos = [], nor = [], uv = [], sk = [], we = [], idx = [];
  const add = i => { if (!at.has(i)) { at.set(i, at.size); const x = P.getX(i), y = P.getY(i), n = [N.getX(i), N.getY(i), N.getZ(i)];
    pos.push(x + n[0] * .002, y + n[1] * .002, P.getZ(i) + n[2] * .002); nor.push(...n); uv.push(.5 - x / (2 * r), .5 + (y - cy) / (2 * r));
    for (let k = 0; k < 4; k++) { sk.push(J.getComponent(i, k)); we.push(W.getComponent(i, k)); } } return at.get(i); };
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (outer(a) && outer(b) && outer(c) && near(a, b, c)) idx.push(add(a), add(b), add(c)); }
  if (!idx.length) return null;
  const g = new T.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(sk, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(we, 4));
  if (!patchMap) { patchMap = new T.TextureLoader().load(new URL('../art/karpa-patch.webp?v=1', import.meta.url).href); patchMap.colorSpace = T.SRGBColorSpace; patchMap.anisotropy = 8; }
  const mesh = new T.SkinnedMesh(g, new T.MeshToonMaterial({ name: 'KARPA patch', map: patchMap, gradientMap: celRamp(), alphaTest: .5, color: new T.Color(...tone), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.name = 'KARPA patch'; mesh.frustumCulled = false; mesh.position.copy(body.position); mesh.quaternion.copy(body.quaternion); mesh.scale.copy(body.scale);
  body.parent.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(body.skeleton, body.bindMatrix); return mesh;
}
