// maps-look.js — what the walk-around maps share on top of look.js: mirrors cut to a floor's real outline, cones of light that
// follow the lamps lit around her, and scanned surfaces (Poly Haven, CC0, already in assets/) laid over the drawn ones.
import * as T from 'three';

// Cut a mirror from look.floor() to an outline, so it never lies over a creek, a stairwell or carpet. outlines, holes: [[x, z], ...] in the world.
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export function carve(f, outlines, holes = []) {
  if (!f) return f; const o = f.mesh, p = o.position, v = l => l.map(([x, z]) => new T.Vector2(x - p.x, p.z - z));
  const g = new T.ShapeGeometry(outlines.map((l, i) => { const s = new T.Shape(v(l)); if (!i) for (const h of holes) s.holes.push(new T.Path(v(h))); return s; })); g.rotateX(-Math.PI / 2); return shape(f, g);
}
// A wet road: the mirror is one rectangle, and a small drawing of the ground from above says where it is wet. draw(x) gets a canvas in metres.
// On a map bigger than the rectangle, f.follow(x, z, slack) moves both along once she is more than `slack` metres from the middle.
export function wet(f, draw, px = 1024) {
  if (!f) return f; const c = document.createElement('canvas'), x = c.getContext('2d'), o = f.mesh, m = o.material, { width: w, height: d } = o.geometry.parameters, line = 'gl_FragColor=vec4(r*uTint*uOn*', look = 'vec3 r=textureLod(uMap,clamp(uv,.002,.998),uBlur+w*uRough*1.6).rgb;'; c.width = c.height = px;
  if (!m.fragmentShader.includes(line) || !m.fragmentShader.includes(look)) { console.warn('wet: look.js has changed'); return f; }
  const t = new T.CanvasTexture(c), paint = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, px, px); x.setTransform(px / w, 0, 0, px / d, (w / 2 - o.position.x) * px / w, (d / 2 - o.position.z) * px / d); x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#fff'; draw(x); t.needsUpdate = true; }; paint();
  f.follow = (X, Z, slack) => { if (Math.hypot(X - o.position.x, Z - o.position.z) < slack) return; o.position.x = X; o.position.z = Z; o.updateMatrixWorld(); paint(); };
  t.minFilter = T.LinearFilter; t.generateMipmaps = false; m.uniforms.uWetMap = { value: t };
  m.fragmentShader = m.fragmentShader.replace('void main(){', 'uniform sampler2D uWetMap;void main(){float wetK=texture2D(uWetMap,vE).r;if(wetK<.01)discard;').replace(line, line + 'wetK*')
    // water on asphalt draws lights out towards you: seven looks along that line instead of one round blur
    .replace(look, 'vec3 r=vec3(0.);float jj=h(gl_FragCoord.xy*.37);for(int k=0;k<7;k++){float o=(float(k)+jj)/7.;r+=min(textureLod(uMap,clamp(uv+vec2((fract(jj*7.3+float(k)*.618)-.5)*.012,(o-.35)*.17),.002,.998),uBlur+w*1.2).rgb,vec3(3.))*(1.-o*.6);}r/=4.9;'); return f;
}
export const trace = (x, pts, close = true) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); if (close) x.closePath(); };
function shape(f, g) {
  const o = f.mesh, { width, height } = o.geometry.parameters, a = g.attributes.position, uv = new Float32Array(a.count * 2);
  for (let i = 0; i < a.count; i++) { uv[i * 2] = a.getX(i) / width + .5; uv[i * 2 + 1] = .5 - a.getZ(i) / height; }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.parameters = { width, height }; g.computeBoundingSphere(); o.geometry.dispose(); o.geometry = g; return f;
}

// A mirror draws the scene a second time. This leaves that second drawing only what reads in a floor: keep(o) says what stays,
// and everything else that is in the scene now goes on the look's hide list. Whoever joins later (KT) is still mirrored.
export function mirrorOnly(look, scene, keep) { scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && !o.name.startsWith('look-') && !keep(o)) look.hide.push(o); }); }

// One soft cone for each of a map's roaming lamps. Call what it returns once a frame: how(light, i) says how strong, 0 hides it.
export function lampCones(look, lights, { opacity = .1, lift = 0, ...o } = {}) {
  const cones = lights.map(() => look.beams([[0, 0, 0]], { opacity, ...o }));
  return (how = () => 1) => cones.forEach((m, i) => { if (!m) return; const l = lights[i], k = l.intensity > .01 ? how(l, i) : 0; m.visible = k > .02; if (!m.visible) return; m.position.set(l.position.x, l.position.y + lift, l.position.z); const u = m.material.uniforms; u.uOp.value = opacity * k; u.uColor.value.copy(l.color); });
}

// A scanned surface over a drawn one, tinted to the drawn one's colour. The drawn one stays until all of the scan has arrived, or for good if it doesn't.
const AVG = { asphalt_02: '#5a5954', concrete_wall_008: '#8d8670', white_plaster_02: '#8e887a', marble_01: '#b19d7a' }, HOME = new URL('./assets/polyhaven/tex/', import.meta.url).href, got = new Map();
export function scan(mats, name, { repeat = .4, match = null, colour = true, relief = 1, aniso = 4, done = null } = {}) {
  const one = k => { const u = `${HOME}${name}/${k}.jpg`; if (!got.has(u)) got.set(u, new T.TextureLoader().loadAsync(u)); return got.get(u).then(t => { const c = t.clone(); c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(repeat, repeat); c.anisotropy = aniso; if (k === 'diff') c.colorSpace = T.SRGBColorSpace; c.needsUpdate = true; return c; }); };
  return Promise.all([colour ? one('diff') : null, one('nor'), one('rough')]).then(([map, normalMap, roughnessMap]) => {
    const a = new T.Color(AVG[name]), m = new T.Color(match || AVG[name]);
    for (const q of [mats].flat()) { if (map) { q.map = map; q.color.r *= m.r / a.r; q.color.g *= m.g / a.g; q.color.b *= m.b / a.b; } q.normalMap = normalMap; q.normalScale.setScalar(relief); q.roughnessMap = roughnessMap; q.needsUpdate = true; }
    done?.({ map, normalMap, roughnessMap });
  }).catch(() => {});
}

// The soft dark patch where a car meets the road.
export function contact(w = 2.5, d = 5.2, y = .075, opacity = .8) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; const g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.72)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.y = y; m.renderOrder = 1; return m;
}
