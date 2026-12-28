// dream-surfaces.js — real scanned surfaces for the plain-coloured rooms (KT, 27 Dec 2026).
//   surf(material, 'marble_01', { size: 2.6 })   lays a Poly Haven scan over a flat colour, in metres, whatever the shape's own UVs say
// The room keeps its colour: only the scan's lights and darks, its relief and its shine go on top. Each scan loads the first
// time something wearing it is drawn. A phone gets half-size pictures and no separate shine map.
import * as T from 'three';

// The average colour of each scan (linear), so the picture only lightens and darkens around the room's own colour.
const MEAN = { asphalt_02: [.112, .11, .098], concrete_pavement: [.216, .178, .135], concrete_wall_008: [.266, .238, .163], garage_floor: [.204, .154, .095], herringbone_parquet: [.294, .164, .075],
  marble_01: [.442, .338, .194], painted_metal_shutter: [.216, .232, .243], precast_concrete_wall: [.316, .246, .18], velour_velvet: [.421, .027, .063], white_plaster_02: [.273, .247, .198] };
const FAINT = { white_plaster_02: .45, herringbone_parquet: .8 };   // blotchy or streaky scans are held back unless a room asks for more
const ROUGH = { asphalt_02: .77, concrete_pavement: .862, concrete_wall_008: .737, garage_floor: .533, herringbone_parquet: .098, marble_01: .506, painted_metal_shutter: .633, precast_concrete_wall: .836, velour_velvet: .726, white_plaster_02: .907 };
const small = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches || (globalThis.navigator?.maxTouchPoints ?? 0) > 0;
const flat = (r, g, b) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
let white, up; const sets = {};
function scan(name) {
  if (sets[name]) return sets[name]; white ??= flat(255, 255, 255); up ??= flat(128, 128, 255);
  const s = sets[name] = { diff: { value: white }, nor: { value: up }, rough: { value: white }, mean: { value: new T.Vector4(1, 1, 1, 1) }, asked: false };
  s.load = () => {
    if (s.asked) return; s.asked = true;
    const get = kind => new Promise((ok, no) => new T.ImageLoader().load(new URL(`../assets/polyhaven/tex/${name}/${kind}.jpg`, import.meta.url).href, img => {
      let src = img; if (small) { src = document.createElement('canvas'); src.width = src.height = 512; src.getContext('2d').drawImage(img, 0, 0, 512, 512); }
      const t = new T.Texture(src); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = small ? 2 : 8; if (kind === 'diff') t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; ok(t);
    }, undefined, no));
    Promise.all([get('diff'), get('nor'), small ? null : get('rough')]).then(([d, n, r]) => { s.diff.value = d; s.nor.value = n; if (r) s.rough.value = r; s.mean.value.set(...MEAN[name], r ? ROUGH[name] : 1); }).catch(() => {});   // no picture: the room stays the plain colour it was
  };
  return s;
}
const VERT = `
  { vec4 sW = vec4(transformed, 1.); vec3 sM = objectNormal;
  #ifdef USE_INSTANCING
    mat3 sI = mat3(instanceMatrix); sM = sI * (sM / vec3(dot(sI[0], sI[0]), dot(sI[1], sI[1]), dot(sI[2], sI[2]))); sW = instanceMatrix * sW;
  #endif
  vSurfP = (modelMatrix * sW).xyz; vSurfN = mat3(modelMatrix) * sM; }`;
const HEAD = `
  varying vec3 vSurfP, vSurfN; uniform sampler2D sDiff, sNor, sRough; uniform vec4 sMean; uniform vec4 sHow;   // size, how much picture, how much relief, turn
  vec2 surfUv(vec3 a) { vec2 u = a.y > .6 ? vSurfP.xz : a.x > a.z ? vSurfP.zy : vSurfP.xy; return (sHow.w > .5 ? u.yx : u) / sHow.x; }`;
const COLOUR = `
  vec3 sAx = abs(normalize(vSurfN)); vec2 sUv = surfUv(sAx);
  const vec3 sL = vec3(.2126, .7152, .0722);
  diffuseColor.rgb *= max(0., mix(1., min(dot(texture2D(sDiff, sUv).rgb, sL) / dot(sMean.rgb, sL), 2.), sHow.y));`;
const RELIEF = `
  { vec3 t = texture2D(sNor, sUv).xyz * 2. - 1.; t.xy *= sHow.z; if (sHow.w > .5) t.xy = t.yx;
    vec3 w = sAx.y > .6 ? vec3(t.x, 0., -t.y) : sAx.x > sAx.z ? vec3(0., t.y, t.x) : vec3(t.x, t.y, 0.);
    normal = normalize(normal + (viewMatrix * vec4(w, 0.)).xyz); }`;
export function surf(m, name, { size = 2.5, picture = FAINT[name] ?? 1, relief = .6, turn = false } = {}) {
  const s = scan(name), how = { value: new T.Vector4(size, picture, relief, turn ? 1 : 0) };
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { sDiff: s.diff, sNor: s.nor, sRough: s.rough, sMean: s.mean, sHow: how });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSurfP, vSurfN;').replace('#include <begin_vertex>', '#include <begin_vertex>' + VERT);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>' + HEAD).replace('#include <map_fragment>', '#include <map_fragment>' + COLOUR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + RELIEF)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (small ? '' : '\n  roughnessFactor = clamp(roughnessFactor * texture2D(sRough, sUv).g / sMean.w, .05, 1.);'));
  };
  m.customProgramCacheKey = () => 'surf';   // one program for all of them: what differs is in the uniforms
  m.onBeforeRender = () => { s.load(); m.onBeforeRender = () => {}; };
  return m;
}
