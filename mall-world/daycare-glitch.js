// daycare-glitch.js: the W4TCHER that gets into the daycare (KT, 26 Dec 2026: "look different, more refined"). A tall, thin-legged
// machine of frosted glass and pearl with one lens for an eye. Its edges slip out of register in soft pink and mint, like a print
// that didn't line up. It blinks slowly, and still wears the bow it copied. Facing +z; its feet stay within .55 of its middle.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lensMaterial, lensDome } from './lens-eye.js?v=1';
const TAU = Math.PI * 2, LEGS = 6, AT = [0, .16, .27, .32, .36, .4, .44, .48, .54, .62, .72, .83, .93, 1], RINGS = AT.length, SIDES = 6, STANCE = [34, -8, -58, 238, 188, 146].map(d => d / 180 * Math.PI), once = new Map(), keep = (k, f) => once.get(k) || (once.set(k, f()), once.get(k));
const PEARL = `vec3 pearl(float x) { return .5 + .5 * cos(6.28318 * (x + vec3(.02, .4, .68))); }\n`;

// Frosted glass: milky in the middle, clearer lower down, and a pearl edge whose colour moves as you walk round it.
const glass = () => keep('glass', () => { const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .34, metalness: .05, transparent: true });
  m.onBeforeCompile = s => { s.vertexShader = 'varying float vHi;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHi = position.y;'); s.fragmentShader = 'varying float vHi;\n' + PEARL + s.fragmentShader.replace('#include <emissivemap_fragment>', `
    float rimG = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.2), hi = smoothstep(-.26, .3, vHi);
    diffuseColor.rgb = mix(vec3(.5, .42, .72), vec3(.86, .8, .97), hi); diffuseColor.rgb = mix(diffuseColor.rgb, pearl(rimG * .8 + vHi * .9) * .35 + .62, rimG * .75);
    totalEmissiveRadiance += vec3(.95, .42, .62) * .16 * (1. - rimG) * (1. - hi) + vec3(.9, .86, 1.) * rimG * .16; diffuseColor.a = mix(.8, 1., rimG);`); }; m.customProgramCacheKey = () => 'glitch-glass1'; return m; });
const pearlM = () => keep('pearl', () => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .12 });
  m.onBeforeCompile = s => { s.fragmentShader = PEARL + s.fragmentShader.replace('#include <emissivemap_fragment>', 'float rimP = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 1.8); diffuseColor.rgb = mix(diffuseColor.rgb, pearl(rimP * .9) * .4 + .55, rimP * .55);'); }; m.customProgramCacheKey = () => 'glitch-pearl1'; return m; });
// The misprint: the same shape again in one flat ink, slid sideways and pushed back behind itself, so only the edge that slipped shows.
const ink = (color, back, slip) => { const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: .8 });
  m.onBeforeCompile = s => { s.uniforms.uSlip = slip; s.vertexShader = 'uniform vec2 uSlip;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    mvPosition.xy += uSlip; mvPosition.xyz *= 1. + ${back.toFixed(2)} / max(.3, length(mvPosition.xyz)); gl_Position = projectionMatrix * mvPosition;`); }; m.customProgramCacheKey = () => 'glitch-ink' + back; return m; };

const paint = (g, hex) => { const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const bodyGeo = () => keep('body', () => { const c = new T.SplineCurve([[0, -.27], [.045, -.255], [.12, -.18], [.19, -.06], [.21, .06], [.175, .19], [.09, .275], [0, .3]].map(p => new T.Vector2(...p))); const g = new T.LatheGeometry(c.getPoints(15).map(p => p.setX(Math.max(1e-5, p.x))), 24); g.scale(1, 1, .92); return g; });
const trimGeo = bow => keep('trim' + bow, () => { const parts = [], put = (g, hex, x, y, z, s = [1, 1, 1], r = [0, 0, 0]) => { g.scale(...s); g.rotateX(r[0]); g.rotateY(r[1]); g.rotateZ(r[2]); g.translate(x, y, z); parts.push(paint(g, hex)); };
  const rim = [[.118, -.06], [.158, -.05], [.168, -.015], [.16, .018], [.14, .026], [.128, .012], [.124, -.02]].map(p => new T.Vector2(...p)), bezel = new T.LatheGeometry(rim, 36); bezel.rotateX(Math.PI / 2); put(bezel, '#e9defa', 0, .03, .185);
  const hair = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-.05, .28, 0), new T.Vector3(-.07, .4, -.01), new T.Vector3(-.15, .46, -.03)), 8, .006, 5); put(hair, '#b9aee0', 0, 0, 0); put(new T.SphereGeometry(.024, 12, 9), '#fff4fb', -.153, .468, -.03);
  if (bow) { for (const s of [-1, 1]) { const w = new T.SphereGeometry(1, 14, 10), p = w.attributes.position; for (let i = 0; i < p.count; i++) { const k = .42 + .58 * (p.getX(i) * .5 + .5); p.setY(i, p.getY(i) * k); } w.computeVertexNormals(); put(w, bow, .095 + s * .062, .298 + s * -.012, .06, [.062, .052, .024], [0, s > 0 ? 0 : Math.PI, -.2]); } put(new T.SphereGeometry(.021, 12, 9), new T.Color(bow).lerp(new T.Color('#fff'), .35), .095, .298, .074); }
  return mergeGeometries(parts); });

const H = new T.Vector3(), Kn = new T.Vector3(), F = new T.Vector3(), a0 = new T.Vector3(), b0 = new T.Vector3(), P = new T.Vector3(), D = new T.Vector3(), S = new T.Vector3(), N = new T.Vector3();
export function createGlitch({ bow = null, still = false } = {}) {
  const root = new T.Group(), body = new T.Group(), slips = [{ value: new T.Vector2() }, { value: new T.Vector2() }], mint = ink('#86ecc9', .34, slips[0]), pink = ink('#ff8fbd', .3, slips[1]); root.add(body);
  const mesh = (p, g, m, shadow = false, order = 0) => { const o = new T.Mesh(g, m); o.castShadow = shadow; o.renderOrder = order; o.frustumCulled = false; p.add(o); return o; };
  const eye = lensMaterial(T, { R: .13, light: new T.Color('#ff5583'), second: new T.Color('#8ff0cf'), dark: '#1c1030', core: .9, pupil: .26, ring: .74, blades: 9 });
  mesh(body, bodyGeo(), mint, false, -2); mesh(body, bodyGeo(), pink, false, -1); mesh(body, bodyGeo(), glass(), true); mesh(body, trimGeo(bow), pearlM(), true); mesh(body, keep('dome', () => lensDome(T, .13, .4, 32, 6)), eye).position.set(0, .03, .182);
  // Six legs in one mesh, bent afresh each step: a high knee, a long shin, a point for a foot.
  const count = LEGS * RINGS * (SIDES + 1), legG = new T.BufferGeometry(), pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), idx = [], top = new T.Color('#c9bdec'), low = new T.Color('#fdf3fb'), tint = new T.Color();
  for (let l = 0; l < LEGS; l++) for (let r = 0; r < RINGS; r++) for (let s = 0; s <= SIDES; s++) { const i = (l * RINGS + r) * (SIDES + 1) + s; tint.lerpColors(top, low, AT[r]).toArray(col, i * 3); if (r < RINGS - 1 && s < SIDES) idx.push(i, i + SIDES + 1, i + 1, i + 1, i + SIDES + 1, i + SIDES + 2); }
  legG.setAttribute('position', new T.BufferAttribute(pos, 3)); legG.setAttribute('normal', new T.BufferAttribute(nor, 3)); legG.setAttribute('color', new T.BufferAttribute(col, 3)); legG.setIndex(idx);
  mesh(root, legG, mint, false, -2); mesh(root, legG, pink, false, -1); mesh(root, legG, pearlM(), true);
  // Where a leg is at u (0 hip, 1 foot): straight, a rounded knee, then a shin that bows out a little.
  const at = (u, out, ca, sa) => { const k = .4, w = .13; if (u < k - w) out.lerpVectors(H, Kn, u / k); else if (u > k + w) out.lerpVectors(Kn, F, (u - k) / (1 - k)); else { a0.lerpVectors(H, Kn, (k - w) / k); b0.lerpVectors(Kn, F, w / (1 - k)); const q = (u - k + w) / (2 * w), p = 1 - q; out.set(0, 0, 0).addScaledVector(a0, p * p).addScaledVector(Kn, 2 * p * q).addScaledVector(b0, q * q); } if (u > k) { const b = Math.sin((u - k) / (1 - k) * Math.PI) * .03; out.x += ca * b; out.z += sa * b; } return out; };
  function stand(t, y, moving) { for (let l = 0; l < LEGS; l++) { const base = STANCE[l], step = still ? 0 : moving * Math.sin(t * 6 + l * Math.PI + l * .35), a = base + step * .1, ca = Math.cos(a), sa = Math.sin(a), foot = .5 + .035 * step, lift = Math.max(0, moving * (still ? 0 : Math.cos(t * 6 + l * Math.PI + l * .35))) * .09;
    H.set(ca * .1, y - .17, sa * .1); Kn.set(ca * .36, y + .2 + lift * .5, sa * .36); F.set(ca * foot, lift + .006, sa * foot); S.set(-sa, 0, ca);
    for (let r = 0; r < RINGS; r++) { const u = AT[r]; at(u, P, ca, sa); at(Math.min(1, u + .02), D, ca, sa); at(Math.max(0, u - .02), N, ca, sa); D.sub(N).normalize(); N.crossVectors(D, S); const rad = .014 * (1 - u) + .005 + .007 * Math.exp(-(((u - .4) / .07) ** 2)) + .005 * Math.exp(-(((u - 1) / .06) ** 2));
      for (let s = 0; s <= SIDES; s++) { const q = s / SIDES * TAU, c = Math.cos(q), d = Math.sin(q), i = ((l * RINGS + r) * (SIDES + 1) + s) * 3, nx = N.x * c + S.x * d, ny = N.y * c + S.y * d, nz = N.z * c + S.z * d; nor[i] = nx; nor[i + 1] = ny; nor[i + 2] = nz; pos[i] = P.x + nx * rad; pos[i + 1] = P.y + ny * rad; pos[i + 2] = P.z + nz * rad; } } }
    legG.attributes.position.needsUpdate = legG.attributes.normal.needsUpdate = true; }
  let n = 0;
  return { root, eye, update(t, h = .8, moving = 1) {
    const y = h + (still ? 0 : Math.sin(t * 1.7) * .025); body.position.y = y; body.rotation.y = still ? 0 : Math.sin(t * .9) * .16 * (1 - moving * .5); body.rotation.z = still ? 0 : Math.sin(t * .7) * .04;
    // It drifts out of register and back, with one longer slide every few seconds. Never a flash.
    const slide = still ? 0 : Math.pow(.5 + .5 * Math.sin(t * .9), 12), w = still ? 0 : Math.sin(t * .8) * .006; slips[0].value.set(-.018 - w - slide * .035, .007 + slide * .008); slips[1].value.set(.02 + w + slide * .03, -.006 - slide * .006);
    const b = (t % 5.2) / 1.1; eye.userData.lens.uLid.value = still || b > 1 ? 0 : Math.sin(b * Math.PI) ** 2;
    if (n++ % 2 === 0) stand(t, y, moving); } };
}
