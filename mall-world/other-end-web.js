// other-end-web.js: what grows in the Odaiba mall: the mushrooms, the threads in the floor, and the network across the painted sky.
// Light runs along the threads in both directions: mint leaves Kudos, pink arrives from home.
import * as T from 'three';
import { PATCHES, ROOT, CAPS } from './other-end-game.js?v=last1';
const V = (x, y, z) => new T.Vector3(x, y, z), rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647, PI = Math.PI, TAU = PI * 2;
export const HOME = '#ff6fbe', HIM = '#8dffd0';
// the painted sky is a stretched ball (venusfort-world.js); this is just inside it
const SKY = { x: -32, a: 156 * .985, h: 17 * .985, b: 58 * .985 }, sky = (x, z) => V(x, 3 + SKY.h * Math.sqrt(Math.max(.02, 1 - ((x - SKY.x) / SKY.a) ** 2 - (z / SKY.b) ** 2)), z);

export function makeWeb({ scene, mobile = false }) {
  const root = new T.Group(); root.name = 'other-end'; scene.add(root); const time = { value: 0 }, tmp = new T.Object3D();

  // ---------- mushrooms: three shapes, drawn as instances. aC colour, aG glow, aO when it comes up ----------
  const seg = mobile ? 20 : 28, L = p => p.map(([a, b]) => new T.Vector2(a, b));
  const cap = new T.LatheGeometry(L([[0, .44], [.12, .43], [.27, .385], [.41, .28], [.49, .14], [.505, .05], [.49, .005], [.46, 0]]), seg), gill = new T.LatheGeometry(L([[.47, .012], [.3, .075], [.1, .13], [.05, .1]]), seg), stem = new T.LatheGeometry(L([[.115, 0], [.09, .1], [.066, .42], [.062, .6], [.098, .61], [.062, .65], [.07, 1.04]]), 14);
  const all = [], add = (x, y, z, s, c, k, lean = 0, turn = 0) => all.push({ x, y, z, s, c: new T.Color(c), k, lean, turn }), r = rnd(77), cols = CAPS.map(c => c.color);
  PATCHES.forEach((p, k) => { for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), d = i ? .16 + r() * .42 : 0; add(p.x + Math.cos(a) * d, 0, p.z + Math.sin(a) * d, i ? .15 + r() * .24 : .62, cols[(k + (i > 5 ? i : 0)) % 3], k, .1 + r() * .22, a); } });
  const K = PATCHES.length, N0 = all.length;   // the root patch: all round the stone seat and up onto it; the three singers face him
  for (let i = 0; i < 46; i++) { const a = r() * TAU, up = r() < .4, d = up ? 1.3 + r() * .55 : 2.12 + r() * r() * .9; if (!up && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .5) continue; add(ROOT.x + Math.cos(a) * d, up ? .52 : 0, ROOT.z + Math.sin(a) * d, .12 + r() * .34, cols[i % 3], K, .1 + r() * .25, a); }
  const SING = [.66, 0, -.66].map((z, i) => { add(ROOT.x + 2.72 - (i === 1 ? 0 : .12), 0, z, [.62, .8, .54][i], cols[i], K, 0, 0); return all.length - 1; });
  const n = all.length, aC = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3), aG = new T.InstancedBufferAttribute(new Float32Array(n), 1); aG.setUsage(T.DynamicDrawUsage); all.forEach((m, i) => aC.setXYZ(i, m.c.r, m.c.g, m.c.b));
  const mat = (o, body, glow) => { const m = new T.MeshStandardMaterial(o); m.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 aC;attribute float aG;varying vec3 vC;varying float vG,vH;varying vec2 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;vG=aG;vH=position.y;vS=uv;'); s.fragmentShader = 'varying vec3 vC;varying float vG,vH;varying vec2 vS;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + body).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow); }; m.customProgramCacheKey = () => body + glow; return m; };
  const mats = [
    mat({ roughness: .34, envMapIntensity: 1.1 }, 'float sp=0.;{vec2 q=vec2(vS.x*9.,vS.y*4.2);vec2 i=floor(q);vec2 j=fract(q)-.5-(vec2(fract(sin(dot(i,vec2(12.9,78.2)))*437.5),fract(sin(dot(i,vec2(39.3,11.1)))*437.5))-.5)*.5;sp=smoothstep(.22,.15,length(j*vec2(1.,.8)))*step(.12,vS.y)*step(vS.y,.8);}diffuseColor.rgb=mix(mix(vC*.34,vC*.8,smoothstep(0.,.4,vH)),vec3(1.,.97,.92),sp*.85);', 'float ed=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);totalEmissiveRadiance+=vC*vG*(.16+ed*.75+smoothstep(.16,0.,vH)*.7);'),
    mat({ roughness: .8, side: T.DoubleSide }, 'float g=.5+.5*sin(vS.x*377.);diffuseColor.rgb=mix(vec3(.62,.5,.55),vec3(1.,.93,.9),g);', 'totalEmissiveRadiance+=vC*vG*(.35+.9*g);'),
    mat({ roughness: .62 }, 'diffuseColor.rgb=mix(vec3(.72,.62,.6),vec3(1.,.95,.9),smoothstep(0.,.5,vH));', 'totalEmissiveRadiance+=vC*vG*(.10+.62*smoothstep(.45,1.05,vH));') ];
  const parts = [cap, gill, stem].map((g, i) => { g.setAttribute('aC', aC); g.setAttribute('aG', aG); const o = new T.InstancedMesh(g, mats[i], n); o.frustumCulled = false; o.castShadow = false; root.add(o); return o; });
  const S = all.map((m, i) => ({ up: .34, glow: 0, want: 0, pop: 0, v: 0, d: i < N0 ? 0 : r() * .7 })); let dirty = true;
  function setAll(t, calm) {
    all.forEach((m, i) => { const s = S[i], g = s.up, sway = calm ? 0 : Math.sin(t * 1.1 + i) * .02, tall = m.s * (.8 + g * .3); tmp.position.set(m.x, m.y - (1 - g) * m.s * .5, m.z); tmp.rotation.set(0, -m.turn, 0); tmp.rotateZ(-m.lean * g + sway); tmp.scale.set(m.s * g, tall * (.45 + .55 * g), m.s * g); tmp.updateMatrix(); parts[2].setMatrixAt(i, tmp.matrix); tmp.translateY(1.0 * tmp.scale.y); tmp.scale.setScalar(m.s * g * (1 + s.pop * .12)); tmp.updateMatrix(); parts[0].setMatrixAt(i, tmp.matrix); parts[1].setMatrixAt(i, tmp.matrix); aG.setX(i, s.glow); });
    for (const p of parts) p.instanceMatrix.needsUpdate = true; aG.needsUpdate = true;
  }

  // ---------- threads ----------
  const PN = 8, pulses = Array.from({ length: PN }, () => new T.Vector4(-9, 0, 0, 0)), shared = { uT: time, uP: { value: pulses }, uHome: { value: new T.Color(HOME) }, uHim: { value: new T.Color(HIM) } };
  const thread = (geo, { a = 0, b = 1, color = HIM, line = true, op = 1, fade = 0 } = {}) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { ...shared, uGrow: { value: 0 }, uAB: { value: new T.Vector2(a, b) }, uC: { value: new T.Color(color) }, uK: { value: line ? 1 : 0 }, uOp: { value: op }, uWarm: { value: 0 }, uFade: { value: fade } },
      vertexShader: 'varying vec2 u;varying float vD;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: `uniform float uT,uGrow,uK,uOp,uWarm,uFade;uniform vec2 uAB;uniform vec3 uC,uHome,uHim;uniform vec4 uP[${PN}];varying vec2 u;varying float vD;
        void main(){if(u.x>uGrow)discard;float d=mix(uAB.x,uAB.y,u.x);float wm=uWarm*smoothstep(.1,.6,d)*uK;vec3 c=mix(uC,uHome,smoothstep(.25,.75,wm))*(.26+.12*wm+.12*sin(u.x*40.-uT*2.2));c+=mix(uC,vec3(1.),.5)*exp(-pow((uGrow-u.x)*26.,2.))*step(uGrow,.995)*1.6;
        for(int i=0;i<${PN};i++){float e=(d-uP[i].x)/uP[i].y;c+=(uP[i].w>.5?uHome:uHim)*uP[i].z*exp(-e*e)*uK*2.6;}gl_FragColor=vec4(c*uOp*(1.-uFade*smoothstep(.35,1.,u.x))*exp(-vD*.006),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }); const o = new T.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 3; root.add(o); return o; };
  const merge = gs => { const o = new T.BufferGeometry(), pos = [], uv = [], ix = []; let k = 0; for (const g of gs) { pos.push(...g.attributes.position.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) ix.push(i + k); k += g.attributes.position.count; } o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setIndex(ix); return o; };
  const tube = (pts, rad, m = 48) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), m, rad, 4);
  // in the floor, from patch to patch: three strands that wander and meet
  const floorRun = (list, seed) => { const q = rnd(seed), gs = []; for (let s = 0; s < (mobile ? 3 : 5); s++) { const pts = []; for (let i = 0; i < list.length - 1; i++) { const [ax, az] = list[i], [bx, bz] = list[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), m = Math.max(3, Math.round(l / 1.4)); for (let k = i ? 1 : 0; k <= m; k++) { const u = k / m, w = Math.sin(u * Math.PI) * (.55 * (q() - .5) * 2), e = (list.length === 2 ? 1 : .8) * w; pts.push(V(ax + dx * u - dz / l * e, .025, az + dz * u + dx / l * e)); } } gs.push(tube(pts, .017 - s * .002, pts.length * 5)); } return merge(gs); };
  const at = p => [p.x, p.z];
  const runs = PATCHES.map((p, k) => { const to = PATCHES[k + 1] ? at(PATCHES[k + 1]) : [ROOT.x + 2.4, 0], mid = k === 3 ? [[10.4, 5.8]] : k === 4 ? [[-6.4, 7.2]] : k === 5 ? [[-24, 1.8], [-30, 1.6]] : []; return thread(floorRun([at(p), ...mid, to], 31 + k * 7), { color: cols[k % 3], line: false, op: 1.15 }); });

  // the line home: from the stone seat across the paving, up the corners of the avenue and over the painted sky, a long way west
  const home = sky(-133, 0), trunks = [], g1 = [], g2 = [], g3 = [], ways = [], fine = [], q = rnd(9);
  for (const s of [-1, 1]) for (let k = 0; k < (mobile ? 2 : 3); k++) { const z = s * (6.9 + k * 1.1), w = () => (q() - .5) * 1.05;
    g1.push(tube([V(ROOT.x - 1.4, .03, s * 1.5), V(-55.4 + w(), .03, s * (3.4 + k)), V(-58.6 + w(), .03, z - s * .7 + w()), V(-60.72, .04, z)], .026, 40));
    g2.push(tube([V(-60.72, .04, z), V(-60.6, 1.6, z + w()), V(-60.62, 3.4, z + w()), V(-60.6, 5.1, z + w()), V(-60.62, 7.2, z + w()), V(-60.6, 9.9, z)], .03 - k * .006, 44));
    const pts = [V(-60.6, 9.9, z), V(-62.6, 12.2, z + s * .1), V(-67.5, 15.4, z + s * .3)]; for (let i = 0; i <= 14; i++) { const u = i / 14, x = -78 + (home.x + 78) * u, b = s * (7.6 + k * 2.1) * (1 - u) ** .8 + Math.sin(u * 9 + k * 2 + s) * 1.1 * (1 - u); pts.push(sky(x, b)); } ways.push(pts.slice(3)); g3.push(tube(pts, .085 - k * .012, 130)); }
  trunks.push(thread(merge(g1), { a: 0, b: .12 }), thread(merge(g2), { a: .12, b: .26 }), thread(merge(g3), { a: .26, b: 1 }));
  // finer threads fill the sky as the two sides find each other
  for (let k = 0; k < 4; k++) { const gs = [], off = (n0, long) => { for (let i = 0; i < n0; i++) { const w = ways[Math.floor(q() * ways.length)], j = 1 + Math.floor(q() ** 1.5 * (w.length - 3)), o = w[j], d = w[j + 1].clone().sub(o); let x = o.x, z = o.z, a = Math.atan2(d.z, d.x) + (q() < .22 ? 1 : -1) * Math.sign(o.z || 1) * -Math.sign(d.x || -1) * -(.45 + q() * .8) + (q() < .3 ? PI : 0), l = long * (.7 + q() * .6); const pts = [o.clone()]; for (let m = 0; m < 8; m++) { a += (q() - .5) * .7; x += Math.cos(a) * l; z += Math.sin(a) * l; if (z * z > 900) break; pts.push(sky(x, z)); } if (pts.length > 3) gs.push(tube(pts, .042, 40)); } };   // each one leaves a thread that is already there
    off(mobile ? 13 : 18, 2.5); fine.push(thread(merge(gs), { a: .3 + k * .1, b: .6 + k * .1, op: .95, fade: 1, color: k % 2 ? HIM : HOME })); }

  // soft light sources: home, low in the west, and one over each patch's floor
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, '#fff'); f.addColorStop(.12, '#ffffffc8'); f.addColorStop(.38, '#ffffff3a'); f.addColorStop(1, '#ffffff00'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const glow = (color, w, h = w) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: dot, color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); root.add(o); o.renderOrder = 2; return o; };
  const star = glow(HOME, 26); star.position.copy(home).add(V(1.5, -1.2, 0)); star.rotation.y = Math.PI / 2; const pools = [...PATCHES, ROOT].map((p, k) => { const o = glow(k === K ? HIM : cols[k % 3], k === K ? 11 : 4.6); o.rotation.x = -Math.PI / 2; o.position.set(p.x, .02, p.z); return o; });
  const lamp = new T.PointLight(HIM, 0, 9, 1.7), lamp2 = new T.PointLight(HOME, 0, 26, 1.5); root.add(lamp, lamp2); lamp2.position.set(-57, 7.5, 0);

  const st = { woke: 0, link: 0, fine: 0, flash: 0, warm: 0, sing: [0, 0, 0], me: V(0, 0, 0) }, live = []; let slot = 0;
  return { root, st, wet: new Set([...parts, ...runs, ...trunks]), SING: SING.map(i => all[i]), get busy() { return live.length; },
    wake(k, now = false) { st.woke = Math.max(st.woke, k + 1); all.forEach((m, i) => { if (m.k === k) { S[i].want = 1; S[i].pop = now ? 0 : 1; if (now) { S[i].up = 1; S[i].glow = .9; } } }); if (now) runs[k].material.uniforms.uGrow.value = 1; },
    root_(now) { all.forEach((m, i) => { if (m.k === K && !SING.includes(i)) { S[i].want = .75; S[i].pop = 1; if (now) S[i].up = 1; } }); },
    // light on the line: who 'him' runs out, 'home' runs in. secs is the whole trip.
    pulse(who, secs) { live.push({ who, t: 0, secs, i: slot++ % PN }); if (who === 'him') st.flash = 1; }, land() { st.flash2 = 1; for (let i = 0; i < n; i++) if (all[i].k === K) S[i].pop = 1; },
    update(t, dt, { calm = false, tune = null, eye }) {
      time.value = calm ? t * .4 : t; const ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * dt));
      all.forEach((m, i) => { const s = S[i]; let w = s.want; const k = SING.indexOf(i); if (k >= 0 && tune) w = k < tune.i ? 1.05 : k === tune.i ? .2 + .08 * Math.sin(t * 3) + tune.v * 1.3 : 0; else if (k >= 0) w = st.link ? 1 : st.woke >= K ? .1 : 0; const next = m.k === st.woke && m.k < K ? .32 + .22 * Math.sin(t * 2.6) : 0; w = Math.max(w, next); s.up = ease(s.up, s.want || k >= 0 && (st.link || tune || st.woke >= K) ? 1 : next ? .62 : .34, 3.2); s.pop = Math.max(0, s.pop - dt * 1.6); s.glow = ease(s.glow, w + s.pop * .9 + (m.k === K ? (st.flash2 ?? 0) * .7 : 0), 9); });
      setAll(t, calm); runs.forEach((o, k) => { const g = o.material.uniforms.uGrow; if (k < st.woke) g.value = Math.min(1, g.value + dt / 2.1); o.visible = g.value > 0; });
      pools.forEach((o, k) => { o.material.opacity = ease(o.material.opacity, k < K ? k < st.woke ? .34 : k === st.woke ? .16 : 0 : st.link ? .3 + (st.flash2 ?? 0) * .3 : tune ? .1 + .09 * tune.i : 0, 3); o.visible = o.material.opacity > .01; });
      for (let i = 0; i < 3; i++) { const g = trunks[i].material.uniforms, [a, b] = [[0, .12], [.12, .26], [.26, 1]][i]; g.uGrow.value = Math.min(1, Math.max(0, (st.link - a) / (b - a))); g.uWarm.value = st.warm; trunks[i].visible = g.uGrow.value > 0; }
      fine.forEach((o, k) => { const g = o.material.uniforms; g.uGrow.value = ease(g.uGrow.value, Math.min(1, Math.max(0, st.fine * 4 - k)), 1.4); g.uWarm.value = k % 2 ? 0 : st.warm; o.visible = g.uGrow.value > .002; });
      for (const p of pulses) p.z = 0; for (let i = live.length; i--;) { const p = live[i]; p.t += dt; const u = p.t / p.secs; if (u > 1.12) { live.splice(i, 1); continue; } pulses[p.i].set(p.who === 'him' ? u : 1 - u, .034, Math.min(1, u * 9) * (u > 1 ? 1 - (u - 1) * 8 : 1), p.who === 'him' ? 0 : 1); }
      st.flash = Math.max(0, st.flash - dt * 2.4); st.flash2 = Math.max(0, (st.flash2 ?? 0) - dt * 2); star.material.opacity = ease(star.material.opacity, st.warm * .55 + (live.some(p => p.who === 'home' && p.t < .3) ? .4 : 0), 6); star.visible = star.material.opacity > .01;
      const k = Math.min(K, st.woke), p = k < K ? PATCHES[Math.max(0, k - (st.me.distanceTo(V(PATCHES[Math.max(0, k - 1)].x, 0, PATCHES[Math.max(0, k - 1)].z)) < 6 && k ? 1 : 0))] : { x: ROOT.x + 3.2, z: tune ? [.66, 0, -.66][Math.min(2, tune.i)] : 0 }; lamp.position.set(p.x, tune ? .62 : 1.05, p.z); lamp.color.set(k < K ? cols[PATCHES.indexOf(p) % 3] : tune ? cols[Math.min(2, tune.i)] : HIM); lamp.intensity = ease(lamp.intensity, k < K ? (PATCHES.indexOf(p) < st.woke ? 7 : 2.4) : (st.link ? 3 : tune ? 1 + tune.v * 5 : 1.5) + (st.flash2 ?? 0) * 8, 6); lamp2.intensity = st.warm * 26 * (.6 + .8 * (st.flash2 ?? 0)); },
  };
}
