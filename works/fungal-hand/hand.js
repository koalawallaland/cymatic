// The fungal computing hand: a concept sculpture, drawn with three.js.
// Geometry comes from hand.bin (see tools/fungal-hand/build.py). Nothing here reads a sensor.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VIEWS, flex, unpack } from './pose.js?v=1';

const HERE = new URL('./', import.meta.url);

function studio(renderer) {
  // Softboxes in a dark room: long reflections that read as polished resin.
  const s = new T.Scene(), box = (w, h, x, y, z, c, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.background = new T.Color('#0b090e');
  box(1.6, 7, -5, 1.5, 2.6, '#fff1e2', 9); box(.7, 6, 5, .5, 2, '#d9d4ff', 7); box(5, 1.2, 0, 6, 1, '#ffffff', 5);
  box(4, 5, 1.5, 1, -6, '#b9a6ff', 1.6); box(6, 2, 0, -5, 1, '#3b2f46', 1);
  const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .025).texture; g.dispose(); return t;
}

function resin(side, u) {
  const back = side === T.BackSide;
  const m = new T.MeshPhysicalMaterial({
    color: '#3a3340', roughness: .2, metalness: 0, clearcoat: back ? 0 : 1, clearcoatRoughness: .07, ior: 1.5,
    iridescence: back ? 0 : .8, iridescenceIOR: 1.34, iridescenceThicknessRange: [220, 220], envMapIntensity: back ? .35 : 1.05,
    transparent: true, depthWrite: !back, side,
  });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float thick; varying float vThick; varying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvThick = thick; vObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vThick; varying vec3 vObj; uniform float uUV, uClear;
      vec3 h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
      float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float r=0.;
        for(int k=0;k<8;k++){ vec3 o=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)); vec3 w=mix(1.-f,f,o); r+=w.x*w.y*w.z*h3(i+o).x; } return r; }`)
      .replace('#include <opaque_fragment>', `
      vec3 V = normalize(vViewPosition); float nv = abs(dot(normal, V)), fr = pow(1. - nv, 2.4);
      float depth = clamp(vThick / max(nv, .3), 0., 1.6);
      float smoke = vn(vObj*3.1 + vn(vObj*6.3)*1.6);
      // Play of colour: each patch only flashes near its own viewing angle, as in precious opal.
      vec3 q = vObj*11. + vn(vObj*5.)*2.4, cell = floor(q), best = vec3(0.); float d1 = 9., d2 = 9.;
      for (int x=-1;x<=1;x++) for (int y=-1;y<=1;y++) for (int z=-1;z<=1;z++) {
        vec3 c = cell + vec3(x,y,z), r = h3(c); float d = length(c + r - q); if (d < d1) { d2 = d1; d1 = d; best = r; } else if (d < d2) d2 = d; }
      vec3 dir = normalize(best*2. - 1.); float a0 = abs(dot(dir, normalize(V + normal*.7)));
      float fire = smoothstep(.58, .97, a0) * smoothstep(0., .5, d2 - d1) * (.25 + 1.1*smoke*smoke);
      vec3 hue = .5 + .5*cos(6.283*(vec3(.0,.33,.67) + .30 + best.x*.62 + a0*.9)); hue *= hue; hue = mix(hue, vec3(.25,.45,1.), .18);
      vec3 glow = mix(vec3(.95,.62,.50), vec3(.60,.50,.95), uUV) * exp(-depth*3.2);   // light leaking through thin resin
      vec3 milk = mix(vec3(.010,.008,.014), vec3(.085,.082,.118), smoothstep(.35,.75,smoke));
      vec3 body = totalDiffuse*.34 + milk + glow*.12;
      vec3 col = body + totalSpecular + hue*fire*${back ? '.06' : '.52'} + vec3(.36,.18,.95)*fr*uUV*.34;
      #ifdef USE_CLEARCOAT
        col = col * (1. - .04*material.clearcoat) + (clearcoatSpecularDirect + clearcoatSpecularIndirect) * material.clearcoat;
      #endif
      float lum = dot(totalSpecular, vec3(.33)) ;
      #ifdef USE_CLEARCOAT
        lum += dot(clearcoatSpecularDirect + clearcoatSpecularIndirect, vec3(.33));
      #endif
      float al = ${back ? '.80' : '.10 + .30*clamp(depth, 0., 1.) + .30*smoothstep(.35,.75,smoke)'} ;
      al = clamp(al*(1. - .6*uClear) + fr*.55 + lum*.9 + fire*.26, 0., .97);
      outgoingLight = col / mix(1., max(al, .2), .55);
      diffuseColor.a = al;
      #include <opaque_fragment>`);
  };
  return m;
}

function threads(u) {
  const m = new T.MeshStandardMaterial({ color: '#fff0d8', roughness: .6, envMapIntensity: .8 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 run; varying vec2 vRun; varying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRun = run; vObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRun; varying vec3 vObj; uniform float uTime, uUV, uPulse;')
      .replace('#include <emissivemap_fragment>', `
      float ph = fract(vRun.x*1.1 - uTime*.055 + .22*sin(vObj.x*4.) + .12*sin(vObj.y*2.7 + vObj.x*9.));
      float pulse = smoothstep(.0,.03,ph)*smoothstep(.16,.03,ph)*uPulse;
      float deep = step(.3, vRun.y);
      diffuseColor.rgb *= mix(1., .62, deep);
      totalEmissiveRadiance += vec3(1.,.80,.56)*mix(.34,.12,deep) + vec3(1.,.70,.42)*pulse*.85 + vec3(.34,.36,1.)*uUV*mix(.34,.16,deep);`);
  };
  return m;
}

function leaf() {
  // One moss shoot: a stem with narrow leaves in a spiral.
  const pos = [], nor = [], tip = [], blade = (o, d, l, w, t0) => {
    const s = new T.Vector3().crossVectors(d, new T.Vector3(0, 1, .01)).normalize().multiplyScalar(w), m = o.clone().addScaledVector(d, l * .45).addScaledVector(new T.Vector3(0, 1, 0), l * .10), e = o.clone().addScaledVector(d, l);
    const n = new T.Vector3().crossVectors(s, d).normalize(); if (n.y < 0) n.negate();
    for (const [v, t] of [[o, 0], [m.clone().add(s), .5], [e, 1], [o, 0], [e, 1], [m.clone().sub(s), .5]]) { pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); tip.push(Math.min(1, t0 + t * .55)); }
  };
  for (let i = 0; i < 9; i++) { const y = .08 + i * .095, a = i * 2.4, r = 1 - i * .05; blade(new T.Vector3(0, y, 0), new T.Vector3(Math.cos(a) * .85, .55 + i * .05, Math.sin(a) * .85).normalize(), .42 * r, .085, i / 9 * .5); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('tip', new T.Float32BufferAttribute(tip, 1)); return g;
}
function mossMat(u) {
  const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .85, side: T.DoubleSide, envMapIntensity: .55 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tip; varying float vTip;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTip = tip;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTip; uniform float uUV;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.012,.026,.010), vec3(.25,.32,.075), vTip);')
      // Chlorophyll fluoresces deep red under UV and blue light.
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(.62,.004,.060)*uUV*(.05 + .8*vTip*vTip);');
  };
  return m;
}

export async function mount(canvas, { still = false, onready } = {}) {
  const [meta, bin] = await Promise.all([fetch(new URL('hand.json?v=1', HERE)).then(r => r.json()), fetch(new URL('hand.bin?v=1', HERE)).then(r => { if (!r.ok) throw new Error('hand.bin ' + r.status); return r.arrayBuffer(); })]);
  const A = unpack(meta, bin);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  const scene = new T.Scene(); scene.environment = studio(renderer);
  const cam = new T.PerspectiveCamera(27, 1, .05, 40);
  const u = { uTime: { value: 3 }, uUV: { value: 0 }, uPulse: { value: 1 }, uClear: { value: 0 } };

  const key = new T.DirectionalLight('#fff0df', 1.5), rim = new T.DirectionalLight('#cfc4ff', 2.1), uvA = new T.PointLight('#6a35ff', 0, 7, 1.6), uvB = new T.PointLight('#8a3dff', 0, 6, 1.6);
  key.position.set(-2.4, 3, 3.5); rim.position.set(2.6, 1.6, -3); uvA.position.set(-1.9, -1.2, 1.4); uvB.position.set(1.8, .9, -1.2); scene.add(key, rim, uvA, uvB);

  // skeleton: every bone rests unrotated, so a flex axis is just a world direction
  const root = new T.Group(); scene.add(root);
  const bones = meta.joints.map((p, i) => { const b = new T.Bone(), q = meta.parent[i]; b.name = meta.names[i]; b.position.fromArray(p); if (q >= 0) b.position.sub(new T.Vector3().fromArray(meta.joints[q])); return b; });
  meta.parent.forEach((p, i) => (p < 0 ? root : bones[p]).add(bones[i])); root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones), axes = meta.axis.map(a => new T.Vector3().fromArray(a));
  const skinned = (pos, nor, ji, jw, idx, mat, more = {}) => {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 4, true));
    g.setAttribute('skinIndex', new T.BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(jw, 4, true)); for (const k in more) g.setAttribute(k, more[k]); g.setIndex(new T.BufferAttribute(idx, 1));
    const m = new T.SkinnedMesh(g, mat); m.frustumCulled = false; m.bind(skeleton, new T.Matrix4()); root.add(m); return m;
  };
  const gold = new T.MeshStandardMaterial({ color: '#ffcf7d', metalness: 1, roughness: .3, envMapIntensity: 1.9, emissive: '#6b3d0c', emissiveIntensity: .35 });
  const steel = new T.MeshStandardMaterial({ color: '#77707f', metalness: 1, roughness: .34, envMapIntensity: .8 });
  const thick = { thick: new T.BufferAttribute(A.thick, 1, true) };
  skinned(A.hyPos, A.hyNor, A.hyJi, A.hyJw, A.hyIdx, threads(u), { run: new T.BufferAttribute(A.hyS, 2, true) });
  skinned(A.auPos, A.auNor, A.auJi, A.auJw, A.auIdx, gold);
  skinned(A.pos, A.nor, A.ji, A.jw, A.idx, resin(T.BackSide, u), thick).renderOrder = 1;
  skinned(A.pos, A.nor, A.ji, A.jw, A.idx, resin(T.FrontSide, u), thick).renderOrder = 2;

  // armature: slender rods and gold pins, so the hand is visibly jointed
  const up = new T.Vector3(0, 1, 0), rod = new T.CylinderGeometry(1, 1, 1, 10), ball = new T.SphereGeometry(1, 20, 14), collar = new T.TorusGeometry(1, .22, 8, 26);
  meta.parent.forEach((p, i) => {
    if (p < 0) return; const v = bones[i].position, L = v.length(), tip = meta.names[i].endsWith('tip'), d = v.clone().normalize(), q = new T.Quaternion().setFromUnitVectors(up, d);
    const r = new T.Mesh(rod, steel); r.scale.set(p ? .013 : .011, L * (tip ? .6 : .93), p ? .013 : .011); r.position.copy(v).multiplyScalar(tip ? .3 : .5); r.quaternion.copy(q); bones[p].add(r);
    if (tip) return; const b = new T.Mesh(ball, steel); b.scale.setScalar(.027); bones[i].add(b);
    const c = new T.Mesh(collar, gold); c.scale.setScalar(.029); c.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), axes[i]); bones[i].add(c);
  });
  // electrode pads: a gold disc with a dark well
  const disc = new T.CylinderGeometry(.021, .024, .007, 36), well = new T.TorusGeometry(.0165, .0022, 8, 30).rotateX(Math.PI / 2).translate(0, .005, 0);
  for (const e of meta.pads) { const o = new T.Group(), n = new T.Vector3().fromArray(e.n); o.add(new T.Mesh(disc, gold), new T.Mesh(well, gold)); o.quaternion.setFromUnitVectors(up, n); o.position.fromArray(e.p).sub(new T.Vector3().fromArray(meta.joints[e.j])).addScaledVector(n, .003); bones[e.j].add(o); }

  // moss
  const count = A.mossSize.length, moss = new T.InstancedMesh(leaf(), mossMat(u), count), o3 = new T.Object3D(), n = new T.Vector3(), tint = new T.Color(); let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    n.fromArray(A.mossNor, i * 3); n.x += (rnd() - .5) * .7; n.y += .35 + (rnd() - .5) * .5; n.z += (rnd() - .5) * .7; n.normalize();
    o3.position.fromArray(A.mossPos, i * 3); o3.quaternion.setFromUnitVectors(up, n); o3.rotateY(rnd() * 6.28); const k = .019 + .036 * A.mossSize[i] * (.5 + .7 * rnd()); o3.scale.set(k, k * (.9 + .5 * rnd()), k); o3.updateMatrix(); moss.setMatrixAt(i, o3.matrix); moss.setColorAt(i, tint.setHSL(.24 + rnd() * .06, .5, .62 + rnd() * .3));
  }
  moss.frustumCulled = false; root.add(moss);

  // mount: a dark cuff with a gold seam, on a low plinth
  const y = meta.base, cuff = new T.MeshPhysicalMaterial({ color: '#15111a', roughness: .28, metalness: .5, clearcoat: 1, clearcoatRoughness: .15 });
  const prof = [[0, -.34], [.52, -.34], [.53, -.325], [.47, -.29], [.385, -.2], [.365, -.06], [.372, .035], [.362, .05], [.33, .05], [.3, .02]].map(p => new T.Vector2(...p));
  const c = new T.Mesh(new T.LatheGeometry(prof, 96), cuff), box = new T.Box3().setFromArray(A.pos.filter((_, i) => A.pos[i - i % 3 + 1] < y + .08)), mid = box.getCenter(new T.Vector3());
  const sx = (box.max.x - box.min.x) / .68, sz = (box.max.z - box.min.z) / .68; c.position.set(mid.x, y, mid.z); c.scale.set(sx, 1, Math.max(sz, sx * .8)); root.add(c);
  const seam = new T.Mesh(new T.TorusGeometry(.366, .0055, 10, 120), gold); seam.rotation.x = Math.PI / 2; seam.position.set(mid.x, y - .055, mid.z); seam.scale.set(sx, Math.max(sz, sx * .8), 1); root.add(seam);

  const ctl = new OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.enablePan = false; ctl.enableZoom = false; ctl.minPolarAngle = .5; ctl.maxPolarAngle = 2.1; ctl.rotateSpeed = .7;
  canvas.style.touchAction = 'pan-y';

  const S = { curl: .22, curlTo: .22, uv: .0, uvTo: .0, clear: 0, clearTo: 0, moving: !still, view: 'whole', shift: 0 };
  const q = new T.Quaternion(); let need = true, seen = true, fly = null, last = 0, t = 3, raf = 0;
  const pose = (curl, time) => { meta.names.forEach((nm, i) => { bones[i].quaternion.copy(q.setFromAxisAngle(axes[i], flex(nm, curl, time))); }); };
  const target = (v, out) => { bones[v.joint ?? 0].updateWorldMatrix(true, false); return v.joint == null ? out.fromArray(v.at) : out.fromArray(v.at).applyMatrix4(bones[v.joint].matrixWorld); };
  function goal(name) {
    const v = VIEWS[name], at = target(v, new T.Vector3()), fit = v.dist * (v.fit ? Math.max(1, v.fit / cam.aspect) : Math.max(1, .85 / cam.aspect));
    return { at, eye: new T.Vector3().fromArray(v.from).normalize().multiplyScalar(fit).add(at), shift: v.shift || 0 };
  }
  const applyShift = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w > 900 && S.shift) cam.setViewOffset(w, h, -w * S.shift, 0, w, h); else cam.clearViewOffset(); };
  function view(name, now = still) {
    S.view = name; const g = goal(name); ctl.minDistance = .2;
    if (now) { ctl.target.copy(g.at); cam.position.copy(g.eye); S.shift = g.shift; applyShift(); fly = null; ctl.update(); } else fly = { t: 0, a0: ctl.target.clone(), e0: cam.position.clone(), s0: S.shift, ...g }; wake();
  }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.75 : 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!fly) view(S.view, true); wake(); }
  function frame(ms) {
    raf = 0; const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (!seen) return;
    const k = still ? 1 : 1 - Math.exp(-dt * 4); for (const n of ['curl', 'uv', 'clear']) S[n] += (S[n + 'To'] - S[n]) * k;
    if (S.moving) t += dt; u.uTime.value = t; u.uUV.value = S.uv; u.uClear.value = S.clear; u.uPulse.value = S.moving ? 1 : .35;
    key.intensity = 1.5 - 1.25 * S.uv; rim.intensity = 2.1 - .9 * S.uv; uvA.intensity = 15 * S.uv; uvB.intensity = 11 * S.uv; scene.environmentIntensity = 1 - .62 * S.uv; renderer.toneMappingExposure = 1.08;
    pose(S.curl, S.moving ? t : 3); root.updateMatrixWorld(true);
    if (fly) { fly.t = Math.min(1, fly.t + dt / 1.5); const e = fly.t < .5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; ctl.target.lerpVectors(fly.a0, fly.at, e); cam.position.lerpVectors(fly.e0, fly.eye, e); S.shift = fly.s0 + (fly.shift - fly.s0) * e; applyShift(); if (fly.t === 1) fly = null; }
    const moved = ctl.update(); renderer.render(scene, cam);
    const easing = ['curl', 'uv', 'clear'].some(n => Math.abs(S[n + 'To'] - S[n]) > .002);
    if (S.moving || fly || moved || easing) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  ctl.addEventListener('start', () => { fly = null; wake(); }); ctl.addEventListener('change', wake);
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { last = performance.now(); wake(); } }).observe(canvas);
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); fly = null; const s = new T.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); s.theta += d[0] * .14; s.phi = Math.min(2.1, Math.max(.5, s.phi + d[1] * .1)); cam.position.setFromSpherical(s).add(ctl.target); wake(); });
  pose(S.curl, 3); root.updateMatrixWorld(true); size(); view('whole', true);
  renderer.compile(scene, cam); frame(performance.now()); onready?.();
  return { view, set(k, v) { S[k + 'To'] = v; if (k === 'curl' && S.view !== 'whole') fly = null; wake(); }, motion(v) { S.moving = v; last = performance.now(); wake(); }, info: () => ({ tris: renderer.info.render.triangles, calls: renderer.info.render.calls, view: S.view, moving: S.moving }) };
}
