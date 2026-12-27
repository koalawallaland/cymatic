// kt-look.js — KT looks the same everywhere. Her model, anime shading and face shapes are the ones on Talk to KT
// (studio/rig-lab/kt-model.js); this puts them on her in the game and decides what her face is doing there
// (KT, 23 Dec: "her face should look like the KT that's in the Talk to KT").
import * as T from 'three';
import { makeFace, celRamp } from '../../studio/rig-lab/kt-model.js?v=night4';

// ---- Our own cel shading, for the game only (Talk to KT keeps the ramp in kt-model.js) ----
// Three tones: lit, a half tone and a cool plum shadow, deep enough that you can tell where the light is. The three things that made
// jagged edges are handled here. Triangles: her face, skirt and dress are lit as smooth forms worked out from where each point sits on
// her at rest, so a shadow follows the brow, nose, cheek and jaw. Shadow maps: they feed the same three tones instead of cutting to
// black. Her own shadow on herself: a caster has to be SELF metres nearer the light to count, so walls shade her and her hair doesn't.
// form: GLSL that may bend `n` (the normal at rest) by `amt`, from `p` (the point at rest) and `c` (its colour), and set `skin`, `hair`, `ring` (a shine) and `fold`.
const SELF = 2, f = v => Number(v).toFixed(4), v3 = a => `vec3(${a.map(f)})`;
// Flat light: in a room of many lamps no one of them draws her, and their edges blur together. There, all of the light is given one
// direction, KEY (from the camera: up and a little to the side), so the same three tones show. It reshapes the room's own light, so the
// colour is the room's. FLAT: the strongest lamp against all the other light, from where this starts to fade to where it is gone.
const KEY = [.46, .62, .635], FLAT = [.6, 1.1];
export function celShade(m, { key = 'plain', form = '', shade = [.43, .33, .43], self = SELF, sheen = 0, rim = .4, soft = .05 } = {}) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest, vAxX, vAxY;')
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
  vRest = position; { vec4 ax = vec4(1., 0., 0., 0.), ay = vec4(0., 1., 0., 0.);
  #ifdef USE_SKINNING
    ax = skinMatrix * ax; ay = skinMatrix * ay;
  #endif
  vAxX = normalMatrix * ax.xyz; vAxY = normalMatrix * ay.xyz; }`)
      .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
      vDirectionalShadowCoord[ i ].z -= ${f(self)} * length( vec3( directionalShadowMatrix[ i ][ 0 ].z, directionalShadowMatrix[ i ][ 1 ].z, directionalShadowMatrix[ i ][ 2 ].z ) );
    }
    #pragma unroll_loop_end
  #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest, vAxX, vAxY; float celShadow = 1., celSkin = 0., celHair = 0., celRing = 0., celFold = 0.; vec3 celMesh, celEven = vec3( 0. ); float celTop = 0., celAll = 0.;')
      .replace('#include <lights_toon_pars_fragment>', `
  const vec3 LUM = vec3( .2126, .7152, .0722 );
  vec3 celTone( float nl, float shadow, vec3 L, out float lit ) {
    float at = min( nl, mix( -.6, 1., shadow ) ), full = smoothstep( ${f(.5 - soft)}, ${f(.5 + soft)}, at ); lit = smoothstep( ${f(.15 - soft)}, ${f(.15 + soft)}, at );
    vec3 tone = mix( ${v3(shade)}, mix( vec3( .86, .82, .84 ), vec3( 1. ), full ), lit ) + celSkin * vec3( .16, .03, .0 ) * lit * ( 1. - lit ) * 4.;
    return tone * ( 1. + .32 * celFold * clamp( dot( celMesh, L ) - nl, -.6, .3 ) );   // her folds, as a soft wash with no edge
  }
  float celShine( vec3 n, vec3 v, float nl, float lit ) {
    return smoothstep( .66, .8, 1. - abs( dot( n, v ) ) ) * ( 1. - celSkin ) * smoothstep( .0, .5, nl ) * ${f(rim)} * celHair + celRing * lit * ${f(sheen)};
  }
` + T.ShaderChunk.lights_toon_pars_fragment.replace(/vec3 irradiance = getGradientIrradiance[^;]+;/, `
  float nl = dot( geometryNormal, directLight.direction ), lit; vec3 irradiance = celTone( nl, celShadow, directLight.direction, lit ) * directLight.color; celShadow = 1.;
  float power = dot( directLight.color, LUM ); celTop = max( celTop, power ); celAll += power; celEven += directLight.color * ( .5 + .45 * smoothstep( -.7, .9, nl ) );
  reflectedLight.directDiffuse += celShine( geometryNormal, geometryViewDir, nl, lit ) * ( material.diffuseColor * 2. + .02 ) * directLight.color * RECIPROCAL_PI;`)
        .replace('reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `
  float around = dot( ambientLightColor, LUM );
  #if NUM_HEMI_LIGHTS > 0
    around += .5 * dot( hemisphereLights[ 0 ].skyColor + hemisphereLights[ 0 ].groundColor, LUM );
  #endif
  float flat_ = .85 - .85 * smoothstep( ${f(FLAT[0])}, ${f(FLAT[1])}, celTop / max( around + celAll - celTop, .001 ) ), nl = dot( geometryNormal, KEY ), lit; vec3 room = celTone( nl, 1., KEY, lit );
  reflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, celEven * room * 1.1 * BRDF_Lambert( material.diffuseColor ), flat_ );
  vec3 got = irradiance * mix( vec3( 1. ), room * 1.1, flat_ );
  reflectedLight.indirectDiffuse += got * BRDF_Lambert( material.diffuseColor ) + flat_ * celShine( geometryNormal, geometryViewDir, nl, lit ) * ( material.diffuseColor * 2. + .02 ) * irradiance * RECIPROCAL_PI;`)
        .replace('struct ToonMaterial', `const vec3 KEY = ${v3(KEY)};\nstruct ToonMaterial`))
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replaceAll('directLight.color *= ( directLight.visible', 'celShadow = ( directLight.visible'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 p = vRest, n = vec3( 0., 0., 1. ), c = diffuseColor.rgb; float amt = 0., skin = 0., hair = 0., ring = 0., fold = 0.; ${form}
    vec3 X = normalize( vAxX ), Y = normalize( vAxY ); n = normalize( n ); celSkin = skin; celHair = hair; celRing = ring; celFold = fold; celMesh = normal;
    normal = normalize( mix( normal, normalize( X * n.x + Y * n.y + cross( X, Y ) * n.z ), amt ) ); }`);
  };
  m.customProgramCacheKey = () => 'cel-' + key; return m;
}
// A face as a few smooth planes on an egg: [x, y, how wide, how tall, how far out], in metres on her at rest. x is mirrored.
export const planes = list => list.map(([x, y, w, h, d]) => `{ vec2 q = ( vec2( ${x ? 'abs( p.x )' : 'p.x'} - ${f(x)}, p.y - ${f(y)} ) ) / vec2( ${f(w)}, ${f(h)} ); float b = ${f(d * 2)} * exp( -dot( q, q ) ); s += vec2( ${x ? 'sign( p.x ) * ' : ''}q.x / ${f(w)}, q.y / ${f(h)} ) * b; }`).join('\n');
const KT_FORM = `
  float warm = c.r / max( c.g, .001 );
  vec3 o = vec3( p.x, p.y - 1.728, p.z ); float egg = .0825 * sqrt( max( .02, 1. - o.x * o.x / .0068 - o.y * o.y / .0200 ) );
  float face = ( 1. - smoothstep( .062, .070, abs( p.x ) ) ) * smoothstep( 1.655, 1.662, p.y ) * ( 1. - smoothstep( 1.79, 1.80, p.y ) ) * smoothstep( .0, .012, p.z );
  float strand = smoothstep( 1.42, 1.9, warm ) * smoothstep( .95, 1.05, p.y ) * smoothstep( .004, .02, c.r );
  vec2 s = vec2( o.x / .0068, o.y / mix( .035, .0055, step( 0., o.y ) ) ) * .0068 / max( egg, .02 );
  float jaw = p.y - 1.660 - o.x * o.x * 11.; s.y -= .8 * smoothstep( .013, .001, jaw );
  ${planes([[0, 1.709, .0062, .0040, .0009], [0, 1.735, .0085, .042, .0055], [.037, 1.741, .024, .014, -.0035], [0, 1.6925, .013, .006, .0010]])}
  float bang = smoothstep( egg + .006, egg + .013, p.z ) * smoothstep( 1.72, 1.735, p.y ) * smoothstep( 1.3, 1.6, warm );
  face *= 1. - bang; hair = strand * ( 1. - face );
  float skirt = smoothstep( .36, .42, p.y ) * ( 1. - smoothstep( .93, .99, p.y ) ) * ( 1. - smoothstep( .30, .33, abs( p.x ) ) );
  float bodice = smoothstep( .93, .99, p.y ) * ( 1. - smoothstep( 1.64, 1.66, p.y ) ) * ( 1. - smoothstep( .10, .13, abs( p.x ) ) ) * smoothstep( -.02, .02, p.z ) * ( 1. - hair );
  n = mix( mix( normalize( vec3( p.x, max( 0., p.y - 1.72 ) * .9, p.z + .03 ) ), normalize( vec3( normalize( vec2( p.x, p.z + .0001 ) ), .08 - .6 * smoothstep( 1.592, 1.602, p.y - p.x * p.x * 9. ) ).xzy ), max( skirt, bodice ) ), normalize( vec3( s, 1. ) ), face );
  amt = max( max( face, hair * .5 ), max( skirt * .94, bodice * .9 ) ); skin = face; fold = max( skirt, bodice );
  ring = hair * smoothstep( .10, .02, abs( normalize( vec3( p.x, p.y - 1.72, p.z + .03 ) ).y - .62 - .035 * sin( p.x * 74. + .6 ) ) ) * smoothstep( 1.74, 1.78, p.y );`;
// A page with its own light patch (the heist's lamps) can have both: its lamps then go through the same three tones.
export function withLamps(m, patch, key) { const cel = m.onBeforeCompile; patch(m); const lamps = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { cel(s, r); lamps(s, r); }; m.customProgramCacheKey = () => 'cel-' + key; m.needsUpdate = true; return m; }
export const ktCel = m => celShade(m, { key: 'kt', form: KT_FORM, sheen: .45 });

// tone: Talk to KT has its own bright studio lights. The mall is dimmer and pinker, so she takes a little more of it, warmer.
// Talk to KT's ink line is left off here: it is about a millimetre, thinner than a pixel at game distances, and it broke
// up into black specks along her curls and skirt. glow: a little of her own colour, as Sonny has, for the page they share.
export function dressKT(model, { tone = [.765, .735, .70], patch = false, glow = 0 } = {}) {
  if (patch) sewPatch(model, tone);   // KT only: Sonny is built on her model and doesn't wear it
  model.traverse(o => {
    if (!o.isMesh || !o.material || o.material.isMeshToonMaterial) return;
    const m = o.material, parts = m.name === 'M_KT_FaceParts'; if (m.map) m.map.anisotropy = 4;
    o.material = ktCel(new T.MeshToonMaterial({ name: m.name, map: m.map, gradientMap: celRamp(), side: patch && !parts ? T.DoubleSide : T.FrontSide, shadowSide: patch && !parts ? T.BackSide : null, alphaTest: parts ? .5 : 0, color: new T.Color(...tone), ...(glow && { emissive: '#ffffff', emissiveMap: m.map, emissiveIntensity: glow }) })); m.dispose?.();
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
  const mesh = new T.SkinnedMesh(g, ktCel(new T.MeshToonMaterial({ name: 'KARPA patch', map: patchMap, gradientMap: celRamp(), alphaTest: .5, color: new T.Color(...tone), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  mesh.name = 'KARPA patch'; mesh.frustumCulled = false; mesh.position.copy(body.position); mesh.quaternion.copy(body.quaternion); mesh.scale.copy(body.scale);
  body.parent.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(body.skeleton, body.bindMatrix); return mesh;
}
