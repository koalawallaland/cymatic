// egg-ship.js — the opal egg ship on KT's roof (KT, 18 Dec 2026: "an iridescent egg ship thing", then "more like the Mori
// one"). An original shape drawn in code: one seamless milky shell, opened by a single crescent, with a small glowing egg
// floating inside. Mariko Mori's Wave UFO is the feeling it was asked for, not the thing it copies.
import * as T from 'three';

// The shell's outline: half-width and height for an angle measured from the top.
export const profile = th => { const c = Math.cos(th); return [Math.sin(th) * (1 - .15 * c), c * 1.3]; };
// The opening: inside circle A, outside circle B, both measured along the skin. Below 0 is cut away.
const C0 = 1.5, A = { x: 0, y: .02, r: .8 }, B = { x: .31, y: .13, r: .8 };
export const cut = (x, y) => Math.max(Math.hypot(x - A.x, y - A.y) - A.r, B.r - Math.hypot(x - B.x, y - B.y));
const onSkin = (x, y, R) => { const th = C0 - y, ph = x / Math.max(.02, Math.sin(th)), [a, b] = profile(th); return new T.Vector3(Math.sin(ph) * a * R, b * R, Math.cos(ph) * a * R); };

export function shell(R, rows, cols) {
  const g = new T.SphereGeometry(1, cols, rows), uv = g.attributes.uv, ix = g.index.array, pos = [], tex = [];
  const V = i => { const th = (1 - uv.getY(i)) * Math.PI, ph = (uv.getX(i) - .5) * Math.PI * 2, [a, b] = profile(th); return { p: new T.Vector3(Math.sin(ph) * a * R, b * R, Math.cos(ph) * a * R), u: [uv.getX(i), uv.getY(i)], f: cut(ph * Math.sin(th), C0 - th) }; };
  const mid = (a, b) => { const t = a.f / (a.f - b.f); return { p: a.p.clone().lerp(b.p, t), u: [a.u[0] + (b.u[0] - a.u[0]) * t, a.u[1] + (b.u[1] - a.u[1]) * t], f: 0 }; };
  const put = (...v) => v.forEach(k => { pos.push(k.p.x, k.p.y, k.p.z); tex.push(...k.u); });
  for (let i = 0; i < ix.length; i += 3) {
    const v = [V(ix[i]), V(ix[i + 1]), V(ix[i + 2])], kept = v.filter(k => k.f > 0).length;
    if (kept === 3) put(...v);
    else if (kept === 1) { while (v[0].f <= 0) v.push(v.shift()); put(v[0], mid(v[0], v[1]), mid(v[0], v[2])); }
    else if (kept === 2) { while (v[0].f > 0) v.push(v.shift()); const a = mid(v[1], v[0]), b = mid(v[2], v[0]); put(v[1], v[2], a); put(v[2], b, a); }
  }
  // Normals come from the outline's own formula, so the near-mirror skin stays calm at a phone's triangle count.
  const n = new Float32Array(pos.length), e = 1e-3;
  for (let i = 0; i < pos.length; i += 3) {
    const th = Math.acos(T.MathUtils.clamp(pos[i + 1] / R / 1.3, -1, 1)), [a0, b0] = profile(Math.max(0, th - e)), [a1, b1] = profile(Math.min(Math.PI, th + e));
    const ta = a1 - a0, tb = b1 - b0, h = Math.hypot(pos[i], pos[i + 2]) || 1e-9, l = Math.hypot(ta, tb); n[i] = -tb / l * pos[i] / h; n[i + 1] = ta / l; n[i + 2] = -tb / l * pos[i + 2] / h;
  }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(tex, 2)); out.setAttribute('normal', new T.BufferAttribute(n, 3)); g.dispose(); return out;
}

// The rim of the opening, where the outer and inner skins meet: round A from corner to corner, then back round B.
export function rim(R = .967) {
  const d = Math.hypot(B.x - A.x, B.y - A.y), h = d / 2, k = Math.sqrt(A.r * A.r - h * h), dx = (B.x - A.x) / d, dy = (B.y - A.y) / d, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
  const P = [mx - dy * k, my + dx * k], Q = [mx + dy * k, my - dx * k], away = Math.atan2(-dy, -dx);
  const arc = (o, s, e) => { let a = Math.atan2(s[1] - o.y, s[0] - o.x), b = Math.atan2(e[1] - o.y, e[0] - o.x); while (b < a) b += Math.PI * 2; if (Math.cos((a + b) / 2 - away) < 0) b -= Math.PI * 2; return Array.from({ length: 80 }, (_, i) => { const t = a + (b - a) * i / 79; return [o.x + Math.cos(t) * o.r, o.y + Math.sin(t) * o.r]; }); };
  return [...arc(A, P, Q), ...arc(B, Q, P).slice(1, -1)].map(([x, y]) => onSkin(x, y, R));
}

// A white room with long soft bands of weather in it. The skin is nearly a mirror, so this is where the opal comes from.
function opalRoom(renderer) {
  const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(20, 48, 32), new T.ShaderMaterial({ side: T.BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;vec3 band(float y,float c,float w,vec3 k){float d=(y-c)/w;return k*exp(-d*d);}
      void main(){float a=atan(p.z,p.x),y=p.y+.07*sin(a*2.+.6)+.035*sin(a*5.);vec3 c=mix(vec3(.66,.66,.72),vec3(1.12,1.10,1.12),smoothstep(-.8,.6,y));
      c-=.46*(band(y,.44,.11,vec3(.10,.34,.16))+band(y,.20,.10,vec3(.05,.22,.40))+band(y,-.02,.09,vec3(.40,.20,.06))+band(y,-.25,.11,vec3(.10,.30,.14))+band(y,-.50,.12,vec3(.36,.30,.08)));gl_FragColor=vec4(max(c*.9,.02),1.);}` })));
  const card = (x, y, z, w, h, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  card(-5, 12, 5, 9, 2.2, 6); card(9, 7, -2, 1, 7, 4);
  const pm = new T.PMREMGenerator(renderer), map = pm.fromScene(s, .02).texture; pm.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return map;
}
// Where the film is thicker or thinner: slow level bands, opal rather than oil.
// No clearcoat on the skin: on edge-on pixels it came out as black specks round the rim.
function film() {
  const n = 128, d = new Uint8Array(n * n * 4); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const u = x / n * Math.PI * 2, v = y / n; d[i] = d[i + 1] = d[i + 2] = 255 * (.5 + .34 * Math.sin(v * 8.5 + .5 * Math.sin(u + 1) + .25 * Math.sin(u * 2 + v * 5)) + .1 * Math.sin(v * 19 + u)); d[i + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
const glowTex = stops => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), l = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [o, k] of stops) l.addColorStop(o, k); g.fillStyle = l; g.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };

// `size` scales the whole ship (it is 2.6 units tall at 1). The group's origin is the middle of the egg.
export function buildEggShip({ renderer, size = 1 }) {
  const root = new T.Group(); root.name = 'Egg ship'; const hull = new T.Group(); hull.scale.setScalar(size); hull.rotation.z = -.2; root.add(hull);
  const env = opalRoom(renderer), thick = film();
  const skin = (o = {}) => new T.MeshPhysicalMaterial({ color: '#f7f6f8', metalness: .5, roughness: .06, iridescence: .8, iridescenceIOR: 1.42, iridescenceThicknessRange: [250, 480], iridescenceThicknessMap: thick, envMap: env, fog: false, ...o });
  const outer = skin(); hull.add(new T.Mesh(shell(1, 96, 128), outer));
  const inner = new T.MeshStandardMaterial({ color: '#a892dc', roughness: .55, side: T.BackSide, emissive: '#7c62d6', emissiveIntensity: .22, envMap: env, envMapIntensity: .22, fog: false }); hull.add(new T.Mesh(shell(.935, 48, 72), inner));
  hull.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rim(), true), 260, .042, 10, true), skin({ iridescence: 0, iridescenceThicknessMap: null, color: '#f3eafa', roughness: .16 })));
  // The light inside: a smaller egg, floating.
  const heart = new T.ShaderMaterial({ uniforms: { k: { value: 1.1 } }, vertexShader: 'varying vec3 n,v;varying float y;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);y=position.y;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float k;varying vec3 n,v;varying float y;void main(){float f=max(dot(normalize(n),normalize(v)),0.);vec3 c=mix(vec3(.52,.74,1.),vec3(1.,.80,.95),smoothstep(-.4,.45,y));c=mix(c,vec3(1.),pow(f,2.2)*.9);gl_FragColor=vec4(pow(c,vec3(2.2))*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const core = new T.Mesh(new T.SphereGeometry(.4, 40, 28).scale(1, 1.22, 1), heart); core.position.set(-.12, .02, .05); hull.add(core);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex([[0, 'rgba(190,205,255,.85)'], [.4, 'rgba(190,170,255,.32)'], [1, 'rgba(160,140,255,0)']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .42, fog: false })); halo.scale.set(1.9, 2.1, 1); halo.position.copy(core.position); hull.add(halo);
  // It rests on nothing: a pool of its own light on whatever is underneath. The caller places this on the floor.
  const pool = new T.Mesh(new T.PlaneGeometry(4.6 * size, 4.6 * size), new T.MeshBasicMaterial({ map: glowTex([[0, 'rgba(238,222,255,.9)'], [.45, 'rgba(176,160,230,.28)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); pool.rotation.x = -Math.PI / 2;
  root.traverse(o => { o.raycast = () => {}; });
  let drift = 0;
  return { root, hull, core, pool,
    // near: 0 far away .. 1 beside it. wake: 0..1 while it answers.
    update(dt, t, { near = 0, wake = 0, quiet = false, dusk = false } = {}) {
      const s = quiet ? 0 : 1; outer.envMapIntensity = dusk ? .74 + .2 * wake : 1; outer.color.set(dusk ? '#d9d3ea' : '#f7f6f8'); drift += dt * s * (.12 + .5 * near + wake);
      hull.position.y = s * Math.sin(t * .6) * .07; hull.rotation.y = s * Math.sin(t * .19) * .16; hull.rotation.z = -.2 + s * Math.sin(t * .41) * .02;
      core.position.y = .02 + s * Math.sin(t * .9 + 1) * .035; halo.position.y = core.position.y; core.rotation.z = .2 * (1 - near);   // the little one stands up straight as she comes over
      const d = Math.sin(drift) * 45; outer.iridescenceThicknessRange[0] = 250 + d; outer.iridescenceThicknessRange[1] = 480 + d + 60 * wake;
      heart.uniforms.k.value = 1.06 + .12 * near + .5 * wake; halo.material.opacity = .36 + .14 * near + .4 * wake; inner.emissiveIntensity = .2 + .12 * near + .5 * wake; pool.material.opacity = .6 + .2 * near + .2 * wake;
    } };
}
