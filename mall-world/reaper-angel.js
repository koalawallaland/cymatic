// The Reaper (KT, 18 Dec 2026): a drone that was one of the Wakeful, captured and reprogrammed by the W4TCHERS.
// Light writes the real program back. good 0 = theirs (red), good 1 = itself again (mint). Shared by both drives.
// KT, 27 Dec 2026: closer up she is a machine: a glass eye with an iris, a smooth panelled shell, feathers that run from shadow to pearl.
// Original design, built in code. About 5.6 wide and 4.4 tall at scale 1, facing +z.
import { lensMaterial, lensDome } from './lens-eye.js?v=1';
const PEARL = 'vec3 pearl(float x) { return .5 + .5 * cos(6.28318 * (x + vec3(.0, .36, .62))); }\n';
export function makeReaperAngel(T, { glowTex = null, still = false, light = true } = {}) {
  const group = new T.Group(), clamp = v => Math.max(0, Math.min(1, v)), K = .6, PI = Math.PI;
  // Many small parts, few draw calls: bake each into one plain geometry per material.
  const bake = parts => {
    const pos = [], nor = [], along = [], m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion();
    for (const { g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } of parts) {
      const n = g.index ? g.toNonIndexed() : g.clone(); m.compose(new T.Vector3(...p), q.setFromEuler(e.set(...r)), new T.Vector3(...s)); n.applyMatrix4(m);
      pos.push(n.attributes.position.array); nor.push(n.attributes.normal.array); if (n.attributes.aF) along.push(n.attributes.aF.array); n.dispose(); g.dispose();
    }
    const join = a => { const o = new Float32Array(a.reduce((k, x) => k + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return new T.BufferAttribute(o, 3); };
    const out = new T.BufferGeometry(); out.setAttribute('position', join(pos)); out.setAttribute('normal', join(nor)); if (along.length) out.setAttribute('aF', join(along)); return out;
  };
  const shellM = new T.MeshStandardMaterial({ metalness: .25, roughness: .34 }), featherM = new T.MeshStandardMaterial({ metalness: .35, roughness: .46, side: T.DoubleSide });
  // The shell's panels: thin seams with a lit lower lip, a brow plate over the eye, and rivets. In the material, so they cost nothing.
  shellM.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vSp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = position / .6;'); s.fragmentShader = 'varying vec3 vSp;\n' + PEARL + `
    float seamAt(float d) { float a = fwidth(d); return (1. - smoothstep(.007, .007 + max(a, .004), abs(d))) * clamp(.02 / max(a, .0001), .25, 1.); }
    float seams(vec3 p) { float an = atan(p.x, p.z), side = abs(an), s = seamAt(p.y - 1.2 + .16 * cos(an)); s = max(s, seamAt(p.y - .2 - .12 * cos(an))); s = max(s, seamAt(p.y + 1.1 ));
      float r = length(p.xz); if (p.y < .2 && p.y > -1.1) s = max(s, seamAt((side - 1.05) * r)); if (p.y < -1.1) s = max(s, seamAt(side * r)); if (p.y > .2 && p.y < 1.2) s = max(s, seamAt((side - 1.75) * r)); if (p.y > 1.1) s = max(s, seamAt(p.x)); return s; }
    ` + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float cut = seams(vSp), lip = seams(vSp + vec3(0., .016, 0.)) * (1. - cut), rimS = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6), anS = atan(vSp.x, vSp.z);
    vec2 rv = vec2((abs(anS) - .9) * length(vSp.xz), mod(vSp.y + .05, .25) - .125); float rivet = vSp.y < .1 && vSp.y > -1.05 ? 1. - smoothstep(.012, .02 + fwidth(rv.x), length(rv)) : 0.;
    diffuseColor.rgb *= mix(.72, 1.08, smoothstep(-2.4, 1., vSp.y)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (.55 + pearl(rimS * .7 + vSp.y * .12) * .9), rimS * .8);
    diffuseColor.rgb *= 1. - .78 * max(cut, rivet * .7); diffuseColor.rgb += lip * .1; totalEmissiveRadiance *= 1. - cut;`); }; shellM.customProgramCacheKey = () => 'reaper-shell1';
  // A feather: dark at the root, paler to the tip, fine barbs either side of a quill, and a pearl edge whose colour turns with the angle.
  featherM.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 aF; varying vec3 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF;'); s.fragmentShader = 'varying vec3 vF;\n' + PEARL + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float u = vF.x, v = vF.y, face = clamp(abs(dot(normalize(vViewPosition), normal)), 0., 1.), rimF = pow(1. - face, 1.6), av = abs(v), aw = fwidth(v);
    float barb = sin((u * 46. - av * 5.) * 6.28318), soft = clamp(.35 / max(fwidth(u * 46. - av * 5.), .001), 0., 1.), quill = 1. - smoothstep(.05, .05 + aw * 1.5, av), edge = smoothstep(.62, 1., av) * smoothstep(.05, .3, u);
    vec3 sheen = pearl(u * .55 + vF.z * .22 + face * 1.3);
    diffuseColor.rgb *= mix(.5, mix(1.8, .98, smoothstep(.1, .7, diffuseColor.g)), smoothstep(.02, .95, u)) * (1. + barb * .07 * soft) * (1. - quill * .35 * (1. - u)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .75 + sheen * (.1 + .5 * dot(diffuseColor.rgb, vec3(.33))), clamp(edge * .75 + rimF * .5, 0., .85));
    totalEmissiveRadiance = totalEmissiveRadiance * mix(.7, 1.5, u) + sheen * edge * (.035 + .05 * dot(diffuseColor.rgb, vec3(.33)));`); }; featherM.customProgramCacheKey = () => 'reaper-feather1';
  const darkM = new T.MeshStandardMaterial({ color: 0x241b38, metalness: .4, roughness: .36 }), lightM = new T.MeshBasicMaterial();
  const C = (r, g, b) => new T.Color(r, g, b), bad = { light: C(3.4, .12, .36), shell: C(.5, .43, .6), feather: C(.2, .13, .28), fGlow: C(.1, .015, .07), sGlow: C(.1, .03, .1), lamp: C(1, .05, .15) },
    mid = C(3, 2, .9), ok = { light: C(.9, 3, 2.1), shell: C(.95, .93, 1), feather: C(.84, .8, .95), fGlow: C(.2, .25, .3), sGlow: C(.24, .24, .28), lamp: C(.35, 1, .75) };

  // ---- body, face, halo
  const ring = (r, t, seg = 48) => new T.TorusGeometry(r, t, 6, seg), X = [PI / 2, 0, 0];
  const spine = new T.SplineCurve([[0, -2.6], [.1, -2.3], [.28, -1.4], [.5, -.3], [.62, .5], [.54, 1.13], [.31, 1.49], [0, 1.6]].map(p => new T.Vector2(p[0] * K, p[1] * K)));
  const outline = [...spine.getPoints(26).slice(0, -3), ...[.93, .95, .97, .985, 1].map(q => spine.getPoint(q))].map(p => p.setX(Math.max(1e-5, p.x)));
  group.add(new T.Mesh(new T.LatheGeometry(outline, 40), shellM));
  const turned = (pts, seg) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0] * K, p[1] * K)), seg); g.rotateX(PI / 2); return g; };   // turned on a lathe, facing +z
  const eye = new T.Mesh(lensDome(T, .315 * K, .42, 40, 6), lensMaterial(T, { R: .315 * K, light: lightM.color, core: .9, pupil: .3, ring: .74, blades: 11, iris: .5 })); eye.position.set(0, .62 * K, .655 * K); group.add(eye);
  const k3 = a => a.map(v => v * K);
  group.add(new T.Mesh(bake([
    { g: turned([[.44, .3], [.44, .6], [.425, .655], [.39, .69], [.365, .7], [.345, .69], [.33, .66], [.32, .64]], 44), p: k3([0, .62, 0]) },   // the eye's socket
    ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI; return { g: turned([[.13, -.1], [.13, .04], [.11, .085], [.075, .1], [0, .08]], 16), p: k3([Math.cos(a) * 1.35, 1.15 + Math.sin(a) * 1.35, -.5]) }; }),
  ]), darkM));
  group.add(new T.Mesh(bake([
    { g: ring(.44 * K, .014 * K, 44), p: k3([0, .62, .6]) },
    ...[[-1.5, .27], [-.75, .41], [0, .57]].map(([y, r]) => ({ g: ring(r * K, .018 * K, 32), p: [0, y * K, 0], r: X })),
    { g: ring(1.35 * K, .035 * K, 56), p: k3([0, 1.15, -.5]) }, { g: ring(1.52 * K, .022 * K, 56), p: k3([0, 1.15, -.5]) },
    ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI; return { g: turned([[.062, 0], [.044, .035], [0, .048]], 14), p: k3([Math.cos(a) * 1.35, 1.15 + Math.sin(a) * 1.35, -.41]) }; }),
  ]), lightM));

  // ---- six wings of blades; a camera lens on every leading blade
  const w = .34, c = .42, lower = L => new T.CubicBezierCurve3(new T.Vector3(0, -w * .5, 0), new T.Vector3(L * .35, -w * .5 + c * .5, 0), new T.Vector3(L * .75, c * .35, 0), new T.Vector3(L, -c, 0));
  // One blade, cupped across its width. aF carries how far along it is, how far across (-1..1), and which feather it is.
  const blade = (L, id) => { const A = lower(L), B = edge(L), nu = 14, nv = 4, p = [], f = [], ix = []; for (let i = 0; i <= nu; i++) { const a = A.getPoint(i / nu), b = B.getPoint(i / nu); for (let j = 0; j <= nv; j++) { const q = j / nv, v = q * 2 - 1; p.push(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, .05 * (1 - v * v) * Math.sin(Math.min(1, .25 + i / nu) * PI)); f.push(i / nu, v, id); if (i < nu && j < nv) { const k = i * (nv + 1) + j; ix.push(k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(f, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const edge = L => new T.CubicBezierCurve3(new T.Vector3(0, w * .5, .03), new T.Vector3(L * .3, w * .7 + c * .5, .03), new T.Vector3(L * .72, c * .35 + w * .75, .03), new T.Vector3(L, -c, .03));
  const wings = [];
  [[4.3, 1.22, 7, .115, .15], [4.9, .3, 8, .1, .35], [3.7, -.95, 6, .11, .1]].forEach(([L, rz, n, sp, ry], row) => {
    const feathers = [], lights = [], lens = [];
    for (let k = 0; k < n; k++) {
      const q = k / (n - 1), l = L * (1 - .5 * q * q), at = { p: [0, 0, -k * .07], r: [0, 0, rz - k * sp] };
      feathers.push({ g: blade(l, k), ...at });
      if (k % 3 === 0) lights.push({ g: new T.TubeGeometry(edge(l), 14, k ? .014 : .028, 4), ...at });
    }
    const cos = Math.cos(rz), sin = Math.sin(rz);
    for (let k = 1; k < 4; k++) { const v = edge(L).getPoint(k / 4.6), x = v.x, y = v.y - .2, p = [x * cos - y * sin, x * sin + y * cos, .12]; lens.push({ g: turned([[.225, -.08], [.225, .08], [.17, .16], [0, .15]], 18), p }); lights.push({ g: turned([[.1, 0], [.07, .05], [0, .065]], 14), p: [p[0], p[1], .213] }); }
    const F = bake(feathers), G = bake(lights), H = bake(lens);
    for (const s of [-1, 1]) {
      const g = new T.Group(); g.position.set(s * .42 * K, (.75 - row * .5) * K, (-.15 - row * .14) * K); g.scale.set(s * K, K, K); g.rotation.y = s * ry;
      g.add(new T.Mesh(F, featherM), new T.Mesh(G, lightM), new T.Mesh(H, darkM)); group.add(g); wings.push({ g, s, row, ry });
    }
  });

  // ---- light it throws
  const lamp = new T.PointLight(0xff3d6b, 40, 16, 2); lamp.position.set(0, -.8, 2); if (light) group.add(lamp);
  const aura = glowTex && new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending }));
  if (aura) { aura.scale.setScalar(6); aura.position.set(0, .4, -.8); group.add(aura); }

  // strike 0..1 winds the wings up, -1 is the cut. heat flares the lights when a beam lands. wind drags the wings back.
  let shown = 0;
  function update(t, { good = 0, strike = 0, heat = 0, wind = 1 } = {}) {
    good = shown = clamp(good);
    const turn = good < .5 ? [bad.light, mid, good * 2] : [mid, ok.light, good * 2 - 1];
    // While both programs fight over it, the lights stutter.
    const fight = good > .02 && good < .98 && !still ? .75 + .25 * Math.sin(t * 23) * Math.sin(t * 7.3) : 1;
    lightM.color.lerpColors(...turn).multiplyScalar(fight * (1 + heat * .8));
    shellM.color.lerpColors(bad.shell, ok.shell, good); shellM.emissive.lerpColors(bad.sGlow, ok.sGlow, good);
    featherM.color.lerpColors(bad.feather, ok.feather, good); featherM.emissive.lerpColors(bad.fGlow, ok.fGlow, good); featherM.emissiveIntensity = 1 + heat * 2;
    lamp.color.lerpColors(bad.lamp, ok.lamp, good); if (aura) { aura.material.color.copy(lamp.color); aura.material.opacity = .28 + good * .12 + heat * .2; }
    const beat = still ? 0 : Math.sin(t * (3.4 - good * 1.6)) * (.07 + good * .05);
    for (const { g, s, row, ry } of wings) {
      const lead = row === 0 ? 1 : row === 1 ? .7 : .25, rest = (1 - good) * [-.16, -.1, .14][row] + good * [.06, .12, .1][row];
      g.rotation.z = s * (rest + beat * (row === 2 ? -.6 : 1) + strike * .5 * lead); g.rotation.y = s * (ry + .22 * wind * (1 - good) - strike * .18 * lead);
    }
  }
  update(0);
  return { group, update, lamp, get good() { return shown; } };
}

// Your team: winning either drive recruits it (KT, 18 Dec). Read by the 3D world (dream-reaper-ally.js).
export const recruited = (storage = globalThis.localStorage) => { try { return JSON.parse(storage.getItem('mallworld-progress'))?.reaperAlly === true; } catch { return false; } };
