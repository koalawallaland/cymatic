// boba-look.js: how Boba's white coat takes the light, shared by the mall, the daycare and the character lab.
// White fur scatters light, so his shadows stay pale and lilac instead of going grey, and his face never gets a hard shadow
// from his own ruff. softenBoba(mesh) works on any mesh made from boba.glb (head at +z). It adds no triangles, draws or textures.
import * as T from 'three';

const smooth = T.MathUtils.smoothstep;
// The tufts are flat cards that each face their own way. Their normals are pulled toward the average of the coat around them.
let combed = null;   // every copy of him is the same model, so this is worked out once
function combNormals(geo, reach = .1) {
  if (combed?.length === geo.attributes.position.count * 3) { geo.setAttribute('aTuft', geo.attributes.normal); return geo.setAttribute('normal', new T.BufferAttribute(combed, 3)); }
  const flat = A => { const f = new Float32Array(A.count * 3); for (let i = 0; i < A.count; i++) { f[i * 3] = A.getX(i); f[i * 3 + 1] = A.getY(i); f[i * 3 + 2] = A.getZ(i); } return f; };   // the file interleaves them
  const n = geo.attributes.position.count, p = flat(geo.attributes.position), a = flat(geo.attributes.normal), cells = new Map(), out = new Float32Array(n * 3);
  const at = v => Math.floor(v / reach) + 64, key = (x, y, z) => (x * 128 + y) * 128 + z;
  for (let i = 0; i < n; i += 12) { const k = key(at(p[i * 3]), at(p[i * 3 + 1]), at(p[i * 3 + 2])); cells.has(k) ? cells.get(k).push(i) : cells.set(k, [i]); }
  for (let i = 0; i < n; i++) {
    const j = i * 3, x = p[j], y = p[j + 1], z = p[j + 2], nx = a[j], ny = a[j + 1], nz = a[j + 2], cx = at(x), cy = at(y), cz = at(z); let sx = 0, sy = 0, sz = 0;
    for (let u = cx - 1; u <= cx + 1; u++) for (let v = cy - 1; v <= cy + 1; v++) for (let w = cz - 1; w <= cz + 1; w++) for (const m of cells.get(key(u, v, w)) || []) {
      const q = m * 3, near = 1 - ((p[q] - x) ** 2 + (p[q + 1] - y) ** 2 + (p[q + 2] - z) ** 2) / (reach * reach); if (near <= 0) continue;
      const k = near * Math.max(0, nx * a[q] + ny * a[q + 1] + nz * a[q + 2] + .5); sx += a[q] * k; sy += a[q + 1] * k; sz += a[q + 2] * k;
    }
    const l = Math.hypot(sx, sy, sz), keep = l < 1e-5 ? 1 : .34 + .4 * smooth(z, .84, .93), b = l < 1e-5 ? 0 : (1 - keep) / l;   // the nose keeps its own shape
    const ox = nx * keep + sx * b, oy = ny * keep + sy * b, oz = nz * keep + sz * b, r = Math.hypot(ox, oy, oz) || 1; out[j] = ox / r; out[j + 1] = oy / r; out[j + 2] = oz / r;
  }
  combed = out; geo.setAttribute('aTuft', new T.BufferAttribute(a, 3)); geo.setAttribute('normal', new T.BufferAttribute(out, 3));
}

const HEAD = `
varying vec3 vCoat; varying vec3 vTuft; float coatShade = 1.;
float coatKeep(float s) { coatShade = s; return 1.; }`;
const LIGHT = depth => `
#define COAT_DEPTH ${depth.toFixed(2)}
#undef RE_Direct
#define RE_Direct RE_Direct_Coat
float coatW = 1., coatFace = 0., coatLit = 0., coatAll = .001, coatTuft = 0.;
void RE_Direct_Coat(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight r) {
  float s = coatShade; coatShade = 1.;
  IncidentLight K = L; K.color *= s * (1. - coatW); RE_Direct_Physical(K, P, N, V, C, m, r);   // nose, eyes and lips: ordinary light
  float d = dot(N, L.direction), lit = smoothstep(-.6, 1.08, d) * mix(mix(.34, 1., s), mix(.96, 1., s), coatFace);
  float much = dot(L.color, vec3(.333)); coatLit += much * lit; coatAll += much;
  coatTuft += much * smoothstep(-.35, .9, dot(normalize(vTuft), L.direction)) * mix(mix(.35, 1., s), 1., coatFace);   // the same light on each tuft's own card
  float rim = pow(1. - saturate(dot(N, V)), 3.) * .16 * (.4 + .6 * lit);
  vec3 tone = mix(mix(vec3(.74, .72, .74), vec3(.40, .355, .455), COAT_DEPTH) * mix(mix(.8, .96, coatFace), 1., s), vec3(1., .985, .955), lit) + rim;
  r.directDiffuse += L.color * coatW * tone * BRDF_Lambert(m.diffuseColor);
}`;

// depth: how deep the shadows go, 1 for the bare model; less where he already wears a coat of strands that shade each other.
export function softenBoba(mesh, depth = 1) {
  const geo = mesh.geometry, m = mesh.material; if (geo.userData.combed !== true) { combNormals(geo); geo.userData.combed = true; }
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aTuft; varying vec3 vCoat; varying vec3 vTuft;').replace('#include <project_vertex>', 'vCoat = position; vTuft = normalMatrix * aTuft;\n#include <project_vertex>');
    const lights = T.ShaderChunk.lights_fragment_begin.replace(/getShadow\(([^;]*?)\) : 1\.0;/g, 'coatKeep(getShadow($1)) : 1.0;').replace(/getPointShadow\(([^;]*?)\) : 1\.0;/g, 'coatKeep(getPointShadow($1)) : 1.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + HEAD)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LIGHT(depth))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  coatW = smoothstep(.10, .34, dot(diffuseColor.rgb, vec3(.3, .5, .2)));
  diffuseColor.rgb *= mix(vec3(1.), vec3(1.0, 1.045, 1.0), coatW);   // the picture is a pinkish white; his coat is a warm one
  coatFace = smoothstep(.5, .66, vCoat.z) * smoothstep(-.02, .12, vCoat.y);
  roughnessFactor = mix(roughnessFactor, .38, (1. - coatW) * coatFace);`)
      .replace('#include <lights_fragment_begin>', lights)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  {   // in full sun white fur would burn out to a blank shape, so the brightest light is eased down and the tufts still show
    reflectedLight.indirectDiffuse *= mix(vec3(1.), mix(mix(vec3(1.), vec3(.58, .54, .65), COAT_DEPTH), vec3(1.), coatLit / coatAll), coatW); vec3 sum = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    float top = max(sum.r, max(sum.g, sum.b)), over = max(0., top - .55);
    float ease = mix(1., (min(top, .55) + .56 * (1. - exp(-over / .85))) / max(top, .001), coatW);
    float bare = coatW * COAT_DEPTH, tuft = smoothstep(.3, .95, coatTuft / coatAll);
    float sun = smoothstep(.26, .66, top), dip = mix(1., mix(.42, .44, sun), mix(1., .6, coatFace));
    tuft = mix(smoothstep(-.25, .8, dot(normalize(vTuft), vec3(.24, .73, .64))), tuft, sun);   // in the shade the open sky above still picks out each tuft
    ease = mix(ease, (min(top, .5) + .7 * (1. - exp(-max(0., top - .5) / .7))) * mix(dip, 1., tuft) / max(top, .001), bare);   // lit tufts land near 225 of 255 on screen, the valleys between them near 190
    vec3 cool = mix(vec3(1.), vec3(.96, .915, 1.05), bare * (1. - tuft) * (1. - dip) * 2.5);   // the valleys lean lilac
    reflectedLight.directDiffuse *= cool; reflectedLight.indirectDiffuse *= cool;
    float white = .4 * smoothstep(0., .5, over) * coatW;   // and it stays white under a coloured sun
    reflectedLight.directDiffuse = ease * mix(reflectedLight.directDiffuse, vec3(dot(reflectedLight.directDiffuse, vec3(.3, .59, .11))), white); reflectedLight.indirectDiffuse = ease * mix(reflectedLight.indirectDiffuse, vec3(dot(reflectedLight.indirectDiffuse, vec3(.3, .59, .11))), white);
  }`);
  };
  m.customProgramCacheKey = () => key + '|coat2-' + depth; m.needsUpdate = true;
  return mesh;
}

// The coat as the mall wears it: the model's own material, set up as fur, then softened.
export function dressBoba(mesh) {
  const m = mesh.material; m.metalness = 0; m.metalnessMap = null; m.roughness = 1; m.roughnessMap = null; m.side = T.FrontSide; if (m.normalScale) m.normalScale.setScalar(.35);
  m.emissive = new T.Color('#fff6ee'); m.emissiveIntensity = .07; m.emissiveMap = m.map;   // lifts the baked crevices, not the nose and eyes
  return softenBoba(mesh);
}
