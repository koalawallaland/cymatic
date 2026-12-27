// lens-eye.js: one round machined eye, drawn in the material so it stays clean at any distance. A glass dome with the iris set
// back behind it (it shifts as you move round it), fine blades, a lit ring, a small catchlight, and lids for a slow blink.
// Put it on a dome facing +z, R across the middle. `light` is a shared T.Color, so the eye follows whatever its owner turns.
export function lensMaterial(T, { R, light, second = light, lidColor = '#efe6fa', dark = '#0b0712', core = 1, pupil = .3, ring = .76, blades = 11, iris = 1 }) {
  const u = { uR: { value: R }, uLight: { value: light }, uSecond: { value: second }, uLidC: { value: new T.Color(lidColor) }, uLid: { value: 0 }, uCore: { value: core }, uPupil: { value: pupil }, uRing: { value: ring }, uBlades: { value: blades }, uIris: { value: iris } };
  const m = new T.MeshStandardMaterial({ color: dark, roughness: .16, metalness: .1, emissive: '#ffffff' }); m.userData.lens = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vLp, vLe;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vLe = (inverse(modelViewMatrix) * vec4(0., 0., 0., 1.)).xyz - position;');
    s.fragmentShader = `varying vec3 vLp, vLe; uniform float uR, uLid, uCore, uPupil, uRing, uBlades, uIris; uniform vec3 uLight, uSecond, uLidC;
      float lensBand(float d, float at, float w) { float a = fwidth(d) + .012; return 1. - smoothstep(w, w + a, abs(d - at)); }
    ` + s.fragmentShader.replace('#include <emissivemap_fragment>', `
      vec2 dome = vLp.xy / uR; vec3 eyeward = normalize(vLe); eyeward = normalize(mix(eyeward, vec3(0., 0., 1.), .4));   // glass bends the view inward
      vec2 q = (vLp.xy - eyeward.xy / max(eyeward.z, .25) * max(0., vLp.z + uR * .02)) / (uR * .93); float d = length(q), aa = fwidth(d) + .01, an = atan(q.y, q.x);
      float inIris = smoothstep(uPupil - aa, uPupil + aa, d) * (1. - smoothstep(uRing - .05 - aa, uRing - .05, d)), k = clamp((d - uPupil) / max(.01, uRing - .05 - uPupil), 0., 1.);
      float swirl = fract((an / 6.28318 + d * .16) * uBlades), fine = .5 + .5 * sin(an * uBlades * 6. + d * 5.), seam = smoothstep(0., .1, swirl) * smoothstep(0., .1, 1. - swirl);
      vec3 lit = uLight * uIris * inIris * mix(.5, .1, k) * mix(.35, 1., seam) * mix(.7, 1., fine);
      lit += uLight * (lensBand(d, uRing, .028) + .14 * exp(-(d - uRing) * (d - uRing) * 81.)) + uSecond * lensBand(d, uRing + .13, .008) * .55;
      lit += uLight * uCore * (1. - smoothstep(.11, .11 + aa * 1.5, d)) + uLight * uCore * .25 * exp(-d * d * 40.);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 2.6, lensBand(d, .97, .03));
      vec2 c1 = dome - vec2(-.3, .36), c2 = dome - vec2(.3, -.38); float glint = 1. - smoothstep(.095, .095 + fwidth(dome.x) * 1.5 + .02, length(c1 * vec2(1., 1.25))), low = .22 * (1. - smoothstep(.02, .08, length(c2)));
      float up = mix(1.2, -.1, uLid) + dome.x * dome.x * .28, dn = mix(-1.3, -.1, uLid) + dome.x * dome.x * .28, e2 = fwidth(dome.y) + .01, shut = uLid < .002 ? 0. : max(smoothstep(up - e2, up + e2, dome.y), 1. - smoothstep(dn - e2, dn + e2, dome.y));
      lit = lit * (1. - shut) + vec3(.9, .92, 1.) * (glint + low) * (1. - shut); float lip = uLid < .002 ? 0. : max(1. - smoothstep(.02, .05, abs(dome.y - up)), 1. - smoothstep(.02, .05, abs(dome.y - dn)));
      diffuseColor.rgb = mix(diffuseColor.rgb, uLidC * (1. - .55 * lip), shut); roughnessFactor = mix(roughnessFactor, .5, shut); metalnessFactor *= 1. - shut;
      totalEmissiveRadiance = lit * emissive;`); };
  m.customProgramCacheKey = () => 'lens-eye2'; return m;
}
// A shallow dome, flat side at z = 0: the eye's glass.
export const lensDome = (T, R, bulge = .42, seg = 36, rows = 6) => { const g = new T.LatheGeometry(Array.from({ length: rows + 1 }, (_, i) => { const a = i / rows * Math.PI / 2; return new T.Vector2(Math.max(1e-5, Math.cos(a) * R), Math.sin(a) * R * bulge); }), seg); g.rotateX(Math.PI / 2); return g; };
