// guard-look.js: one look for the MILAB agents (models/guard.glb) wherever they appear. Plain battle dress in four kinds and no
// insignia. The cloth is recoloured in the shader from his own texture, so four outfits cost one program and no new images.
// His visor, helmet, gloves, knee pads and boots stay dark in all of them.
export const OUTFITS = {
  black: { cloth: '#2d2f36', vest: '#23252b', size: 1.03 },
  navy: { cloth: '#222b3e', vest: '#20232c', size: .98 },
  grey: { cloth: '#5b5d62', vest: '#3c3f45', size: 1.05 },
  camo: { cloth: '#4d4d3a', vest: '#35362a', camo: 1, size: 1.02 },
};
const FRAG_TOP = `varying vec3 vRest; uniform vec3 gCloth, gVest, gRimC; uniform float gCamo, gLift, gRim; float gGlass, gHard;
float gHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(gHash(i), gHash(i + vec3(1, 0, 0)), f.x), mix(gHash(i + vec3(0, 1, 0)), gHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(gHash(i + vec3(0, 0, 1)), gHash(i + vec3(1, 0, 1)), f.x), mix(gHash(i + vec3(0, 1, 1)), gHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
// The roughness and metal maps already say what each part is made of (glass, shell, leather, cloth); where he was standing when
// he was modelled says which part of him it is. vRest is that pose, in metres, so the camouflage never slides on him.
const FRAG_PARTS = `{
  float rx = abs(vRest.x), ry = vRest.y; gGlass = 1. - smoothstep(.13, .24, roughnessFactor); gHard = smoothstep(.12, .3, metalnessFactor) * (1. - gGlass);
  float leather = (1. - smoothstep(.6, .64, roughnessFactor)) * (1. - gHard) * (1. - gGlass);
  float head = smoothstep(1.555, 1.57, ry) + smoothstep(1.49, 1.5, ry) * (1. - smoothstep(.062, .075, rx)), boots = 1. - smoothstep(.235, .25, ry), hands = smoothstep(.385, .4, rx) * (1. - smoothstep(1.01, 1.03, ry)), belt = smoothstep(.985, .995, ry) * (1. - smoothstep(1.045, 1.055, ry)) * (1. - smoothstep(.2, .22, rx));
  float vest = smoothstep(1.05, 1.06, ry) * (1. - smoothstep(-.006, .006, rx - mix(.18, .142, smoothstep(1.36, 1.46, ry)))), kit = clamp(max(max(head, boots), max(hands, max(leather, belt))), 0., 1.);
  float grain = clamp(pow(dot(diffuseColor.rgb, vec3(.333)) / .0235, 1.05), .45, 1.55);
  vec3 cloth = gCloth;
  if (gCamo > .5) { vec3 q = vRest * vec3(9., 7.5, 9.); q += (gNoise(q * 1.7 + 4.) - .5) * 1.1; cloth = mix(cloth, vec3(.125, .105, .066), smoothstep(.55, .62, gNoise(q + 11.))); cloth = mix(cloth, vec3(.045, .033, .021), smoothstep(.56, .63, gNoise(q * 1.15 + 23.))); cloth = mix(cloth, vec3(.017, .019, .014), smoothstep(.63, .7, gNoise(q * 1.3 + 37.))); }
  vec3 c = mix(cloth, gVest, vest); c = mix(c, vec3(.0165, .0175, .021), kit); c = mix(c, vec3(.026, .028, .034), gHard); c = mix(c * grain, vec3(.004, .006, .011), gGlass);
  diffuseColor.rgb = c; metalnessFactor = 0.; roughnessFactor = mix(mix(mix(.92, .62, leather), .5, gHard), .2, gGlass);
}`;
const FRAG_SPEC = `{ float s = max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b)); reflectedLight.directSpecular /= 1. + s * mix(5., 1.6, gGlass); }`;
const FRAG_OUT = `{ vec3 gV = normalize(vViewPosition), gN = inverseTransformDirection(normal, viewMatrix); float e = 1. - clamp(dot(normal, gV), 0., 1.);
  outgoingLight += diffuseColor.rgb * gLift * (.72 + .28 * gN.y) + gRimC * gRim * pow(e, 3.6) * (.45 + .55 * clamp(gN.y + .4, 0., 1.)) * (1. - gGlass * .6);
  if (gGlass > .01) { vec3 r = inverseTransformDirection(reflect(-gV, normal), viewMatrix); float sky = smoothstep(-.15, .75, r.y), bar = smoothstep(.1, .2, r.y) * (1. - smoothstep(.3, .52, r.y)); outgoingLight += gGlass * gRimC * gRim * (sky * .1 + bar * .3 + e * e * .5); } }`;

const made = new WeakMap();   // his own material → one dressed copy for each outfit and place
// lift: how much of his colour shows with no light on him. rim: the cool edge. patch: the place's own shader patch, if it has one.
export function guardMaterial(T, base, outfit = 'black', { lift = .5, rim = .24, patch } = {}) {
  const O = OUTFITS[outfit] ?? OUTFITS.black, key = [outfit, lift, rim, !!patch].join('/'); if (!made.has(base)) made.set(base, new Map()); const have = made.get(base); if (have.has(key)) return have.get(key);
  const m = base.clone(), U = { gCloth: { value: new T.Color(O.cloth) }, gVest: { value: new T.Color(O.vest) }, gCamo: { value: O.camo ?? 0 }, gLift: { value: lift }, gRim: { value: rim }, gRimC: { value: new T.Color('#b4c4e2') } };
  m.name = 'guard ' + outfit; m.color.set('#ffffff'); m.roughness = m.metalness = 1; m.emissive?.set('#000000'); m.emissiveMap = null; if (m.map) m.map.anisotropy = 4; patch?.(m);
  const before = m.onBeforeCompile, was = patch ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (s, r) => { before?.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_TOP).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + FRAG_PARTS).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FRAG_SPEC).replace('#include <opaque_fragment>', FRAG_OUT + '\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'guard-look/1/' + was; have.set(key, m); return m;
}
// Puts an outfit on one of him: the loaded model, or a clone of it. Clones share what they can.
export function dressGuard(T, root, outfit, o = {}) { root.traverse(q => { if (q.isMesh && q.material?.isMeshStandardMaterial) { const base = bases.get(q.material) ?? q.material, m = guardMaterial(T, base, outfit, o); bases.set(m, base); q.material = m; } }); root.scale.setScalar(OUTFITS[outfit]?.size ?? 1); return root; }
const bases = new WeakMap();

// His fingers have no bones, so his right hand is closed once, when he loads: the fingers rolled round the wand and the thumb laid
// over them. Worked out in the hand bone's own space, in centimetres. W runs across the knuckles, N out of the palm.
const W_ = [.565, -.825], N_ = [-.825, -.565], Y0 = 11.6, RAD = 2.75, NC = .7 + RAD, GRIP = { at: [W_[0] * 1.2 + N_[0] * NC, Y0, W_[1] * 1.2 + N_[1] * NC], along: [-W_[0], 0, -W_[1]] };
export function closeHand(T, mesh) { const h = mesh.skeleton.bones.findIndex(b => b.name === 'RightHand'); if (h < 0) return; const M = mesh.skeleton.boneInverses[h].clone().multiply(mesh.bindMatrix), I = M.clone().invert(), { position: p, normal: q, skinIndex: si, skinWeight: sw } = mesh.geometry.attributes, v = new T.Vector3(), n = new T.Vector3(), S = T.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) { let k = 0; for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === h) k += sw.getComponent(i, j); if (k < .5) continue; v.fromBufferAttribute(p, i).applyMatrix4(M); n.fromBufferAttribute(q, i).transformDirection(M); let w = v.x * W_[0] + v.z * W_[1], o = v.x * N_[0] + v.z * N_[1], y = v.y, nw = n.x * W_[0] + n.z * W_[1], no = n.x * N_[0] + n.z * N_[1], ny = n.y; const thumb = S(-v.x, 4.2, 6) * S(y, 5, 8);
    if (thumb > 0) { const a = -1.75 * thumb, c = Math.cos(a), d = Math.sin(a), x = w + 4, z = y - 7; w = -4 + x * c - z * d; y = 7 + x * d + z * c; o += 2.4 * thumb; [nw, ny] = [nw * c - ny * d, nw * d + ny * c]; }
    else if (y > Y0) { const a = (y - Y0) / RAD, c = Math.cos(a), d = Math.sin(a), e = NC - o; y = Y0 + e * d; o = NC - e * c; [no, ny] = [no * c + ny * d, ny * c - no * d]; }
    v.set(w * W_[0] + o * N_[0], y, w * W_[1] + o * N_[1]).applyMatrix4(I); n.set(nw * W_[0] + no * N_[0], ny, nw * W_[1] + no * N_[1]).transformDirection(I); p.setXYZ(i, v.x, v.y, v.z); q.setXYZ(i, n.x, n.y, n.z); }
  p.needsUpdate = q.needsUpdate = true; }
export function giveWand(T, hand, light) {   // the wand in that hand; light is the material of its lit end
  const steel = new T.MeshStandardMaterial({ color: '#101118', roughness: .4 }), cap = new T.MeshStandardMaterial({ color: '#cfd6da', metalness: .8, roughness: .3 }), wand = new T.Group(); wand.scale.setScalar(100); wand.position.set(...GRIP.at); wand.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...GRIP.along)); hand?.add(wand);
  for (const [q, mat, y] of [[new T.CylinderGeometry(.016, .019, .17, 12), steel, 0], [new T.CapsuleGeometry(.017, .46, 6, 12), light, .33], [new T.CylinderGeometry(.024, .024, .02, 12), cap, .09]]) { const w = new T.Mesh(q, mat); w.position.y = y; wand.add(w); } return wand;
}
// The scan: his captured stance with the right arm raised by hand, passing the wand slowly down and up in front of her.
// secs is how long he has been at it, yaw is the way he faces.
export function makeScan(T, calm) {
  const ALONG = new T.Vector3(...GRIP.along), v0 = new T.Vector3(), v1 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), side = new T.Vector3(), fwd = new T.Vector3();
  const swing = (bone, from, to, k) => { q0.setFromUnitVectors(from, to); q1.identity().slerp(q0, k); bone.getWorldQuaternion(q0); q1.multiply(q0); bone.parent.getWorldQuaternion(q0); bone.quaternion.copy(q0.invert().multiply(q1)); bone.updateMatrixWorld(true); };
  const point = (bone, child, to, k) => { bone.getWorldPosition(v0); child.getWorldPosition(v1).sub(v0).normalize(); swing(bone, v1, to, k); };
  return (body, [arm, fore, hand], secs, yaw) => { const k = T.MathUtils.smoothstep(secs, 0, .55), y = calm ? 0 : Math.cos(Math.max(0, secs - .45) * 2.7); if (!hand) return; body.updateMatrixWorld(true); fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); side.set(fwd.z, 0, -fwd.x);   // side: his left
    point(arm, fore, new T.Vector3(0, -.62 + y * .3, 0).addScaledVector(fwd, .72).addScaledVector(side, -.3).normalize(), k); point(fore, hand, new T.Vector3(0, .12 + y * .42, 0).addScaledVector(fwd, .9).addScaledVector(side, .12).normalize(), k);
    hand.getWorldQuaternion(q0); v1.copy(ALONG).applyQuaternion(q0).normalize(); swing(hand, v1.clone(), new T.Vector3(0, .32, 0).addScaledVector(side, .86).addScaledVector(fwd, .22).normalize(), k); };
}
