// The Poolrooms, part of the mall (KT, 22 Dec 2026: "pool rooms should just be part of the mall"). They used to stand on
// a plot of their own; now a tiled passage off the food court opens into the pool hall. Rooms, walls and the map come from
// dream-concourse's ROOMS; this file dresses them: white tile, still turquoise water that looks far too deep, round
// columns, an arcade of arches with more water behind it, and light that comes from nowhere in particular.
import * as T from 'three';

export const POOL_H = 5.4;
export const BASINS = [[723, -346, 20, 12, 10], [715, -330.5, 12, 7, 6]];   // x, z, width, depth, flowers
export const POOL_ENTRY = [719, -336.4];
export const inPools = (x, z) => x > 701 && x < 736 && z > -356 && z < -324;

function tileMap() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c4d6d2'; g.fillRect(0, 0, 256, 256);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 236 + rnd() * 16; g.fillStyle = `rgb(${v - 6},${v},${v - 4})`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x * 64 + 4, y * 64 + 4, 56, 7); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// a box whose tiles stay the same size however big it is (one shared texture, about 25 cm tiles)
function tiled(w, h, d) {
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, uv.getX(i) * (nx > .5 ? d : w), uv.getY(i) * (ny > .5 ? d : h)); }
  return g;
}
// still water over a floor that isn't there: the tiled bottom is drawn by the shader, refracted, with light moving on it
const waterMat = time => new T.ShaderMaterial({ uniforms: { uTime: time },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vW; uniform float uTime;
    float wave(vec2 p){ return sin(p.x * 1.7 + uTime * .7) + sin(p.y * 2.1 - uTime * .6) + sin((p.x + p.y) * 1.3 + uTime * .9); }
    float caustic(vec2 p){ float c = 0.; for (int i = 0; i < 3; i++) { float k = float(i) + 1.; p += .5 * vec2(sin(p.y * 1.4 + uTime * .5 * k), cos(p.x * 1.3 - uTime * .4 * k)); c += 1. / (1. + 9. * abs(sin(p.x * 1.5 + p.y * 1.2 * k))); } return pow(c / 3., 1.8); }
    void main(){
      vec3 v = normalize(vW - cameraPosition); vec2 e = vec2(.05, 0.); vec2 slope = vec2(wave(vW.xz + e.xy) - wave(vW.xz - e.xy), wave(vW.xz + e.yx) - wave(vW.xz - e.yx)) * .35;
      vec3 r = refract(v, normalize(vec3(-slope.x * .12, 1., -slope.y * .12)), .75);
      vec2 b = vW.xz + r.xz / max(.25, -r.y) * 2.6;                                      // where the eye lands on the bottom, 2.6 m down
      vec2 q = fract(b * 2.); float grout = 1. - step(.045, min(q.x, q.y));
      vec3 bottom = mix(vec3(.22, .74, .78), vec3(.10, .50, .58), grout) * (.6 + 1.2 * caustic(b * .9));
      vec3 deep = vec3(.02, .36, .46); float path = clamp(length(r.xz / max(.25, -r.y)) * .16 + .42, 0., .92);
      vec3 c = mix(bottom, deep, path);
      float f = pow(1. - max(0., -v.y), 4.); c = mix(c, vec3(.86, .97, .96), f * .3);
      c += smoothstep(2.35, 2.9, wave(vW.xz * 1.6)) * .22;
      gl_FragColor = vec4(pow(c, vec3(2.2)), 1.);
      #include <colorspace_fragment>
    }` });

export function dressPools({ group, world, add }) {
  const time = { value: 0 }, map = tileMap();
  const white = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .22, emissive: '#e9fbf7', emissiveMap: map, emissiveIntensity: .1 });
  const aqua = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, color: '#8fd3cf', roughness: .2, emissive: '#5fc4c2', emissiveIntensity: .16 });
  const pinkT = new T.MeshStandardMaterial({ map, color: '#f3b9cf', roughness: .25, emissive: '#e88fb4', emissiveIntensity: .14 });
  const glow = new T.MeshBasicMaterial({ color: '#fbfff4' }), dark = new T.MeshBasicMaterial({ color: '#0b2a30' });
  const steel = new T.MeshStandardMaterial({ color: '#dfe9ec', metalness: .7, roughness: .2, emissive: '#7fa0a4', emissiveIntensity: .25 });
  const put = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };
  const box = (x, y, z, w, h, d, mat) => put(tiled(w, h, d), mat, x, y, z);
  const solid = (x, z, w, d) => world.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const X0 = 706, X1 = 736, Z0 = -356, Z1 = -324, CX = 721, CZ = -340, H = POOL_H;

  // the passage from the food court, then the hall: floor, ceiling, walls (their colliders come from ROOMS)
  box(703.5, .005, -342, 5, .03, 4, aqua); for (const z of [-343.86, -340.14]) box(703.5, 1.6, z, 4.9, 3.2, .06, white); box(703.5, 3.12, -342, 5, .06, 4, white);
  box(CX, .005, CZ, 30, .03, 32, white); box(CX, H, CZ, 30, .1, 32, white);
  box(CX, H / 2, Z0 + .13, 30, H, .06, white); box(CX, H / 2, Z1 - .13, 30, H, .06, white); box(X1 - .13, H / 2, CZ, .06, H, 32, white);
  box(X0 + .13, H / 2, -350, .06, H, 12, white); box(X0 + .13, H / 2, -332, .06, H, 16, white); box(X0 + .1, (H + 3.1) / 2, -342, .3, H - 3.1, 4, pinkT);   // over the way in
  for (const [x, z, w, d] of [[CX, Z0 + .17, 30, .04], [CX, Z1 - .17, 30, .04], [X1 - .17, CZ, .04, 32]]) box(x, 1.1, z, w, .25, d, pinkT);   // one pink line round the hall

  // the pools, each with a rolled lip, steps and a rail you can't get in by
  const waters = [];
  for (const [x, z, w, d] of BASINS) {
    const m = put(new T.PlaneGeometry(w, d), waterMat(time), x, .045, z); m.rotation.x = -Math.PI / 2; waters.push(m);
    for (const s of [-1, 1]) { box(x + s * w / 2, .06, z, .34, .13, d + .34, aqua); box(x, .06, z + s * d / 2, w, .13, .34, aqua); }
    solid(x, z, w - .5, d - .5);
    for (const s of [-.35, .35]) { const rail = new T.Mesh(new T.TorusGeometry(.42, .03, 8, 20, Math.PI), steel); rail.position.set(x + s, .1, z + d / 2 - .1); rail.rotation.y = Math.PI / 2; group.add(rail); }
  }
  // round columns, some standing in the water
  const col = new T.CylinderGeometry(.42, .42, H, 20), cuv = col.attributes.uv; for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getX(i) * 3, cuv.getY(i) * H);
  for (const [x, z] of [[717, -346], [723, -346], [729, -346], [711, -351], [734, -351], [711, -337.2], [723.5, -337.2], [734, -337.2], [723.5, -327], [730, -327]]) { put(col, white, x, H / 2, z); solid(x, z, .8, .8); }

  // the far wall: an arcade, and more water going back into the dark behind it
  for (let i = 0; i < 5; i++) {
    const z = -350 + i * 5, w = 3.1, hole = new T.Shape(); hole.moveTo(-w / 2, 0); hole.lineTo(-w / 2, 2.3); hole.absarc(0, 2.3, w / 2, Math.PI, 0, true); hole.lineTo(w / 2, 0);
    const a = put(new T.ShapeGeometry(hole, 20), dark, X1 - .2, .05, z); a.material = new T.MeshBasicMaterial({ color: '#4fa9ae' }); a.rotation.y = -Math.PI / 2;
    const rim = put(new T.TorusGeometry(w / 2 + .08, .1, 8, 24, Math.PI), pinkT, X1 - .22, 2.35, z); rim.rotation.y = -Math.PI / 2;
    // each opening goes back in steps, darker as it goes, with a strip of water along the floor catching what light there is
    for (let k = 1; k < 5; k++) { const q = 1 - k * .19, y = .05 + (1 - q) * .5; const inner = put(new T.ShapeGeometry(hole, 16), new T.MeshBasicMaterial({ color: new T.Color('#2f8f98').lerp(new T.Color('#010a0e'), Math.min(1, k * .3)) }), X1 - .2 - k * .006, y, z); inner.rotation.y = -Math.PI / 2; inner.scale.setScalar(q); }
    for (let k = 0; k < 4; k++) { const q = 1 - k * .19, wet = put(new T.PlaneGeometry(w * q, .13), new T.MeshBasicMaterial({ color: new T.Color('#4fe0dc').lerp(new T.Color('#06303a'), k * .28) }), X1 - .24, .11 + (1 - q) * .5, z); wet.rotation.y = -Math.PI / 2; }
  }
  // round skylights with nothing above them
  const skylights = [[714, -350], [723, -350], [732, -350], [714, -341], [732, -341], [714, -330.5], [727, -330.5]];
  for (const [x, z] of skylights) { const l = put(new T.CircleGeometry(1.05, 28), glow, x, H - .06, z); l.rotation.x = Math.PI / 2; const ring = put(new T.TorusGeometry(1.1, .09, 8, 28), aqua, x, H - .08, z); ring.rotation.x = Math.PI / 2; }
  // a slide that comes out of the wall and stops above the small pool
  const path = new T.CatmullRomCurve3([[728, 5, -324.3], [728, 4.3, -327.5], [725.5, 3.3, -330.5], [722.6, 2.2, -330.2], [721.2, 1.1, -331.5]].map(p => new T.Vector3(...p)));
  put(new T.TubeGeometry(path, 40, .62, 16), new T.MeshStandardMaterial({ color: '#ffd1e3', roughness: .18, emissive: '#f28db8', emissiveIntensity: .18, side: T.DoubleSide }), 0, 0, 0);
  world.sign('POOLS →', 700.86, 2.7, -342, -Math.PI / 2, 2.6); add(world.scene.children.at(-1));
  world.sign('POOL CLOSED · WATER STILL RUNNING', CX, 4.3, Z0 + .24, 0, 7); add(world.scene.children.at(-1));
  return { skylights: skylights.map(([x, z]) => [x, H - .1, z]), update(t) { time.value = t; } };
}
