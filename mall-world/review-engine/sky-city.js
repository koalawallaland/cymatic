// sky-city.js — the night city 200 m under Sky Node · 45F [ph]: instanced towers whose windows are drawn in the shader
// (no textures), streets and moving car lights on the ground, a bay to the east, red aviation lights, and a sky that
// glows over the city. All procedural, one draw each. The idea of a code-only city with no models comes from
// @KanaWorks_AI's "whole city made in one lunch break" and @zavrenn's "tiny city in pure Three.js" (Awesome GPT-6.3 Astra);
// the code is our own.
// Local coordinates are the gallery's: the floor of 45F is y 0, the street is y -200.
import * as T from 'three';
import { seeded, OUT, GLSL_NOISE } from './sky-kit.js?v=1';

export const GROUND_Y = -200;
export const FOG = { color: new T.Color('#0a0a17'), near: 220, far: 2600 };
const BLOCK = 120;
const isWater = (x, z) => x > 720 + 160 * Math.sin(z / 430) + 90 * Math.sin(z / 170 + 1.3);

const towerVS = `
varying vec3 vW; varying vec3 vN; varying vec2 vF; varying float vSeed; varying float vH; varying float vTop;
void main(){
  mat4 im = mat4(1.0);
#ifdef USE_INSTANCING
  im = instanceMatrix;
#endif
  vec3 sc = vec3(length(im[0].xyz), length(im[1].xyz), length(im[2].xyz));
  vec4 w = modelMatrix * im * vec4(position, 1.0);
  vW = w.xyz; vN = normal; vTop = normal.y;
  vec3 lp = position * sc;
  vF = abs(normal.x) > .5 ? lp.zy : lp.xy;
  vSeed = fract(sin(dot(im[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  vH = sc.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const towerFS = `
uniform float uTime; uniform float uMotion; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar;
varying vec3 vW; varying vec3 vN; varying vec2 vF; varying float vSeed; varying float vH; varying float vTop;
${GLSL_NOISE}
void main(){
  vec3 col;
  float up = clamp((vW.y + 200.0) / 260.0, 0.0, 1.0);
  // dark facades, each tower a little different: blue glass, warm stone, near-black steel
  vec3 tintA = mix(vec3(.55, .65, 1.0), vec3(1.0, .82, .7), step(.55, vSeed));
  vec3 skin = mix(vec3(.006, .007, .013), vec3(.02, .022, .04), up) * mix(tintA, vec3(.7), step(.85, vSeed));
  // a vertical sheen on one face in two, so the boxes read as solid in the dark
  skin *= 1.0 + .6 * step(.5, abs(vN.x)) * step(.4, vSeed);
  if (vTop < .5) {
    vec2 cell = vec2(2.7, 3.8) * (1.0 + step(.7, vSeed) * .3);
    vec2 g = vF / cell; vec2 id = floor(g); vec2 f = fract(g);
    float win = step(.16, f.x) * step(f.x, .86) * step(.2, f.y) * step(f.y, .82);
    float r = hash12(id + vSeed * 91.0);
    float litP = .5 + vSeed * .3;
    float lit = step(litP, r) * step(.18, hash12(vec2(id.y, vSeed * 13.0)));
    vec3 wc = mix(vec3(1.0, .7, .42), vec3(.7, .85, 1.0), step(.5, hash12(id * 1.7 + vSeed)));
    wc = mix(wc, vec3(.5, 1.0, .9), step(.96, hash12(id * 3.1 + vSeed)));
    float flick = r > .992 ? .55 + .45 * sin(uTime * uMotion * 2.0 + r * 50.0) : 1.0;
    vec3 pat = skin + win * (lit * wc * 1.25 * flick + (1.0 - lit) * vec3(.02, .028, .05));
    // far away the windows are smaller than a pixel: show their average instead of a shimmer
    float k = clamp(max(fwidth(g.x), fwidth(g.y)) * 1.4 - .2, 0.0, 1.0);
    vec3 avg = skin + .42 * (1.0 - litP) * vec3(.95, .8, .65) * .9;
    col = mix(pat, avg, k);
    // a lit crown on the tallest
    float fromTop = vH - vF.y;
    col += step(250.0, vH) * vec3(.75, .88, 1.0) * smoothstep(3.0, .0, abs(fromTop - 5.0)) * .9;
    col += step(250.0, vH) * vec3(.6, .7, 1.0) * smoothstep(1.2, .0, abs(fromTop - 1.0)) * .5;
  } else col = vec3(.01, .011, .016) + step(.8, vSeed) * vec3(.02, .0, .0);
  // sodium haze low over the streets, then distance fog
  col += vec3(.09, .045, .02) * exp(-(vW.y + 200.0) / 28.0);
  float d = distance(vW, cameraPosition);
  col = mix(col, uFog, smoothstep(uFogNear, uFogFar, d) * .9);
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`;

const groundFS = `
uniform float uTime; uniform float uMotion; uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar;
varying vec3 vW;
${GLSL_NOISE}
float water(vec2 p){ return p.x - (720.0 + 160.0 * sin(p.y / 430.0) + 90.0 * sin(p.y / 170.0 + 1.3)); }
void main(){
  vec2 p = vW.xz; float d = distance(vW, cameraPosition);
  float t = uTime * uMotion;
  vec2 q = p / ${BLOCK.toFixed(1)}; vec2 id = floor(q); vec2 f = fract(q);
  vec2 dm = min(f, 1.0 - f) * ${BLOCK.toFixed(1)};
  vec2 avenue = step(.75, vec2(hash12(vec2(id.x, 3.0)), hash12(vec2(7.0, id.y))));
  vec2 half_ = 6.5 + avenue * 4.0;
  vec2 road = smoothstep(half_ + 1.5, half_ - 1.0, dm);
  vec3 col = vec3(.008, .008, .012) + vec3(.02, .014, .01) * fbm(p * .02);
  float detail = 1.0 - smoothstep(500.0, 1500.0, d);
  // sodium street light, brighter on avenues
  vec3 sodium = vec3(1.0, .52, .18);
  col += sodium * (road.x + road.y) * (.07 + .07 * avenue.x) ;
  // lamp posts every 24 m along each kerb
  vec2 lamp = smoothstep(1.6, .4, abs(fract(p / 24.0) - .5) * 24.0);
  col += sodium * (road.x * lamp.y + road.y * lamp.x) * .45 * detail;
  // cars: white heads one way, red tails the other, moving
  float laneX = sign(f.x - .5), laneY = sign(f.y - .5);
  float sx = fract((p.y + t * (9.0 + 6.0 * avenue.x) * laneX) / 31.0 + hash12(vec2(id.x, laneX)));
  float sy = fract((p.x + t * (9.0 + 6.0 * avenue.y) * laneY) / 31.0 + hash12(vec2(id.y, laneY + 4.0)));
  float carX = smoothstep(.05, .0, abs(sx - .5)) * smoothstep(half_.x, half_.x - 3.0, dm.x) * step(1.5, dm.x);
  float carY = smoothstep(.05, .0, abs(sy - .5)) * smoothstep(half_.y, half_.y - 3.0, dm.y) * step(1.5, dm.y);
  col += (carX * (laneX > 0.0 ? vec3(1.4, 1.3, 1.1) : vec3(1.6, .12, .08)) + carY * (laneY > 0.0 ? vec3(1.4, 1.3, 1.1) : vec3(1.6, .12, .08))) * detail * 1.4;
  // past the detail: an even glow along the grid
  col += sodium * .05 * (1.0 - detail);
  // the bay
  float w = water(p);
  if (w > 0.0) {
    float sh = vnoise(vec2(p.x * .05, p.y * .4 + t * .3)) * vnoise(vec2(p.x * .2 - t * .2, p.y * .05));
    col = vec3(.006, .01, .022) + vec3(.35, .25, .4) * pow(sh, 3.0) * .5 * smoothstep(400.0, 0.0, w) + vec3(.05, .03, .06) * exp(-w / 60.0);
  }
  col = mix(col, uFog, smoothstep(uFogNear, uFogFar, d));
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`;

const skyFS = `
uniform float uTime; varying vec3 vW;
${GLSL_NOISE}
void main(){
  vec3 dir = normalize(vW - cameraPosition);
  float y = dir.y;
  vec3 zen = vec3(.008, .01, .035), mid = vec3(.035, .022, .07), hor = vec3(.24, .09, .14);
  vec3 col = mix(hor, mid, smoothstep(-.02, .12, y));
  col = mix(col, zen, smoothstep(.1, .6, y));
  // the bay side keeps a little more colour; the city side a sodium haze
  col += vec3(.18, .07, .02) * smoothstep(.12, .0, abs(y)) * (.5 + .5 * smoothstep(-.6, .6, -dir.x));
  if (y < 0.0) col = mix(col, vec3(.07, .045, .07), smoothstep(0.0, -.15, y));
  // a few stars, faint, as a city sky allows
  vec2 sp = dir.xz / (y + 1.2) * 340.0; float s = hash12(floor(sp));
  col += step(.9965, s) * smoothstep(.05, .3, y) * vec3(.8, .85, 1.0) * (.5 + .5 * sin(uTime * 1.3 + s * 90.0));
  gl_FragColor = vec4(col, 1.0);
  ${OUT}
}`;

// envelope: [minX, maxX, minZ, maxZ] of our own tower, from the street to 11 m under the floor.
export function buildCity({ q = 1, footprint, envelope }) {
  const rnd = seeded(45045), group = new T.Group(); group.name = 'sky-city';
  const shared = { uTime: { value: 0 }, uMotion: { value: 1 }, uFog: { value: FOG.color }, uFogNear: { value: FOG.near }, uFogFar: { value: FOG.far } };
  const towerMat = new T.ShaderMaterial({ uniforms: shared, vertexShader: towerVS, fragmentShader: towerFS });
  const unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const list = [];   // [x, z, w, d, h, yaw]
  const cx = footprint.cx, cz = footprint.cz;
  // our own tower, under the rooms: kept inside the glass lines and below the black tubs, so from a window you look
  // straight down to the street, as you would, and nothing of it shows through the floors
  for (const [x0, x1, z0, z1] of envelope) list.push([(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 189, 0]);
  // the neighbour across the street from the lobby's glass, and two more tall ones on the skyline
  list.push([92, -8, 44, 40, 292, .05], [-150, -260, 52, 46, 268, -.12], [260, -520, 46, 46, 252, .3]);
  const R0 = 40, R1 = q > .5 ? 1650 : 1250, N = q > .5 ? 1500 : 650;
  let guard = 0;
  while (list.length < N && guard++ < N * 8) {
    const a = rnd() * 6.283, r = R0 + Math.pow(rnd(), .62) * (R1 - R0), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (isWater(x, z) || isWater(x + 40, z)) continue;
    // stay inside a block: clear of the streets
    const fx = ((x / BLOCK) % 1 + 1) % 1, fz = ((z / BLOCK) % 1 + 1) % 1;
    const w = 14 + rnd() * 30, d = 14 + rnd() * 30;
    const mx = Math.min(fx, 1 - fx) * BLOCK, mz = Math.min(fz, 1 - fz) * BLOCK;
    if (mx < 12 + w / 2 || mz < 12 + d / 2) continue;
    if (Math.hypot(x - 92, z + 8) < 45) continue;
    const bx = Math.max(0, Math.abs(x - cx) - footprint.w / 2), bz = Math.max(0, Math.abs(z - cz) - footprint.d / 2);
    if (Math.hypot(bx, bz) < 48 + Math.max(w, d) / 2) continue;   // a street's width of clear air around our own tower
    const near = 1 - Math.min(1, r / 900);
    const h = 18 + Math.pow(rnd(), 2.4) * (120 + near * 110) + (rnd() > .97 ? 90 : 0);
    list.push([x, z, w, d, h, (rnd() - .5) * .08]);
  }
  const towers = new T.InstancedMesh(unit, towerMat, list.length); towers.name = 'sky-city-towers';
  const m = new T.Matrix4(), qt = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  list.forEach(([x, z, w, d, h, yaw], i) => { towers.setMatrixAt(i, m.compose(new T.Vector3(x, GROUND_Y, z), qt.setFromAxisAngle(Y, yaw), new T.Vector3(w, h, d))); });
  towers.computeBoundingSphere(); towers.frustumCulled = false; group.add(towers);
  // red aviation lights on the tall ones
  const pts = [];
  list.forEach(([x, z, w, d, h], i) => { if (i === 0 || h < 120) return; for (const [sx, sz] of [[-.45, -.45], [.45, .45]]) pts.push(x + sx * w, GROUND_Y + h + .5, z + sz * d); });
  const beacons = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)), new T.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'uniform float uTime; uniform float uMotion; varying float vB; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); float ph = fract(sin(dot(position.xz, vec2(3.1, 7.7))) * 91.3); vB = uMotion > .5 ? smoothstep(.55, 1.0, sin(uTime * 2.2 + ph * 6.283) * .5 + .5) : .8; gl_PointSize = clamp(2400.0 / -mv.z, 2.0, 9.0); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying float vB; void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, r); gl_FragColor = vec4(vec3(2.4, .15, .08) * a * (.25 + vB), a); ${OUT} }` }));
  beacons.name = 'sky-city-beacons'; beacons.frustumCulled = false; group.add(beacons);
  // the ground and the sky
  const ground = new T.Mesh(new T.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2).translate(cx, GROUND_Y, cz), new T.ShaderMaterial({ uniforms: shared, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: groundFS }));
ground.name = 'sky-city-ground'; ground.frustumCulled = false; group.add(ground);
  const sky = new T.Mesh(new T.SphereGeometry(2900, 32, 16).translate(cx, 0, cz), new T.ShaderMaterial({ uniforms: shared, side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: skyFS }));
  sky.name = 'sky-city-sky'; sky.renderOrder = -20; sky.frustumCulled = false; group.add(sky);
  return {
    group, towers, count: list.length,
    update(t, quiet) { shared.uTime.value = t; shared.uMotion.value = quiet ? 0 : 1; },
  };
}
