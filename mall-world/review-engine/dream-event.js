// dream-event.js — what the event does to the room (KT, 23 Dec: "a lot more pronounced"). The light grows behind the west
// window; it goes white and silent; then the blow: a pressure wave crosses the room, the glass comes in, books leave the
// shelf and keycaps leave the wall. And then all of it stops in the air, because that is the moment time stops keeping up.
// It hangs there, turning, until limbo takes hold, and lets go of it. dream-morning.js keeps the time and the sound.
import * as T from 'three';
import { EVENT } from '@mall/dream-morning';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export function mountEvent({ scene, camera, morning, player, avatar, renderer, mobile = false, isQuiet = () => false, CX = 870 }) {
  const root = new T.Group(); root.visible = false; scene.add(root); const WX = CX - 7.0, few = mobile ? .6 : 1;
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, span = (a, b) => a + (b - a) * rnd();
  const swarm = (n, geo, mat, make) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; root.add(m); const list = Array.from({ length: n }, (_, i) => { const o = make(i); o.p = o.at.clone(); o.r = new T.Euler(rnd() * 6, rnd() * 6, rnd() * 6); if (o.color) m.setColorAt(i, new T.Color(o.color)); return o; }); return { m, list }; };
  // glass: thin crooked triangles, lit along their edges
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-.5, -.42, 0, .56, -.3, 0, -.08, .6, 0], 3)); tri.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); tri.setIndex([0, 1, 2]);
  const glass = swarm(Math.round(320 * few), tri, new T.MeshStandardMaterial({ color: '#fdf6fb', emissive: '#e7c4da', emissiveIntensity: .26, metalness: .35, roughness: .06, transparent: true, opacity: .64, depthWrite: false, side: T.DoubleSide }), () => { const y = span(.95, 2.5), z = span(-3.1, 3.1), s = .05 + .26 * rnd() ** 2.2; return { at: new T.Vector3(WX, y, z), v: new T.Vector3(1.5 + 13 * rnd() ** 1.2, span(-1.4, 2.6) + (y - 1.7), z * span(.1, .7) + span(-1.4, 1.4)), w: new T.Vector3(span(-14, 14), span(-14, 14), span(-14, 14)), s: new T.Vector3(s * span(.35, .8), s * span(1.1, 2.9), s) }; });
  const books = swarm(26, new T.BoxGeometry(.17, .24, .035), new T.MeshStandardMaterial({ roughness: .8 }), i => ({ color: ['#f0b9cf', '#cfe3b0', '#d8c6ee', '#f7d9a8', '#8ec5d6', '#c25b7c'][i % 6], at: new T.Vector3(CX - 1.35 + span(-.95, .95), .27 + .5 * (i % 4), 4.5), v: new T.Vector3(span(.5, 6), span(.8, 3.6), span(-7, -1.5)), w: new T.Vector3(span(-7, 7), span(-7, 7), span(-7, 7)), s: new T.Vector3(1, span(.8, 1.2), span(.8, 1.8)) }));
  const cap = new T.CylinderGeometry(.021, .032, .03, 4); cap.rotateY(Math.PI / 4);
  const caps = swarm(Math.round(90 * few), cap, new T.MeshStandardMaterial({ roughness: .35 }), i => ({ color: ['#ff8fdc', '#d8ff3e', '#e6d4f7', '#8fe9ff', '#fff4e6', '#ff5fa8'][i % 6], at: new T.Vector3(CX + span(1.4, 6.6), span(1.1, 2.5), -4.75), v: new T.Vector3(span(-2, 2.6), span(-.2, 2.6), span(2.5, 9)), w: new T.Vector3(span(-12, 12), span(-12, 12), span(-12, 12)), s: new T.Vector3(1.5, 1.5, 1.5) }));
  const swarms = [glass, books, caps];
  // dust, shaken off the ceiling first, then thrown
  const N = Math.round(700 * few), dp = new Float32Array(N * 3), dv = [], dg = new T.BufferGeometry(); for (let i = 0; i < N; i++) { dp.set([CX + span(-6.8, 6.8), span(2.2, 3), span(-4.8, 4.8)], i * 3); dv.push([span(.4, 3.4), span(-.25, .3), span(-.7, .7), span(.05, .3)]); }
  dg.setAttribute('position', new T.BufferAttribute(dp, 3)); const dust = new T.Points(dg, new T.PointsMaterial({ color: '#fff1e2', size: .028, transparent: true, opacity: 0, depthWrite: false })); dust.frustumCulled = false; root.add(dust);
  // light through the window, in slabs
  const rayMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uK, uT; void main(){ float s = .55 + .45 * sin(vU.y * 31. + sin(uT * 1.3 + vU.y * 9.) * 1.5); float a = uK * pow(1. - vU.x, 1.6) * s * smoothstep(0., .12, vU.y) * smoothstep(1., .88, vU.y); gl_FragColor = vec4(mix(vec3(1., .45, .75), vec3(1., .86, .95), uK), a * .5); }' });
  for (let i = 0; i < 5; i++) { const g = new T.PlaneGeometry(12, 6.2), m = new T.Mesh(g, rayMat); m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(WX + 6, 1.05 + i * .33, 0); m.rotation.y = .06 * (i - 1); root.add(m); }
  // what is left of the window: teeth round the frame, cracks running in, and a pink sky with nothing between you and it
  const hole = document.createElement('canvas'); hole.width = 1024; hole.height = 256; { const g = hole.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#3a1838'); sky.addColorStop(.55, '#a83a72'); sky.addColorStop(1, '#ff9ac4'); g.fillStyle = sky; g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 26; i++) { const x = rnd() * 1024, w = 24 + rnd() * 70, h = 30 + rnd() * 90; g.fillStyle = `rgba(38,14,40,${.55 + rnd() * .35})`; g.fillRect(x, 256 - h, w, h); if (i % 4 === 0) { g.fillStyle = '#ffd3e6'; g.fillRect(x + w * .4, 256 - h * .7, 5, 5); } }
    for (let i = 0; i < 9; i++) { const x = 380 + rnd() * 300, q = g.createRadialGradient(x, 190 - i * 18, 4, x, 190 - i * 18, 60 + i * 9); q.addColorStop(0, 'rgba(30,12,32,.6)'); q.addColorStop(1, 'rgba(30,12,32,0)'); g.fillStyle = q; g.fillRect(0, 0, 1024, 256); }   // smoke, somewhere west
    const tooth = (x, y, nx, ny, w, d) => { g.beginPath(); g.moveTo(x - ny * w, y + nx * w); g.lineTo(x + nx * d + (rnd() - .5) * w, y + ny * d + (rnd() - .5) * w); g.lineTo(x + ny * w, y - nx * w); g.closePath(); g.fillStyle = `rgba(255,236,247,${.42 + rnd() * .35})`; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); };
    for (let x = 0; x < 1024; x += 22 + rnd() * 30) { tooth(x, 0, 0, 1, 14 + rnd() * 26, 14 + rnd() ** 2 * 96); tooth(x, 256, 0, -1, 14 + rnd() * 26, 12 + rnd() ** 2 * 80); } for (let y = 0; y < 256; y += 24 + rnd() * 20) { tooth(0, y, 1, 0, 16 + rnd() * 16, 20 + rnd() * 90); tooth(1024, y, -1, 0, 16 + rnd() * 16, 20 + rnd() * 90); }
    g.strokeStyle = '#2a1830'; g.lineWidth = 12; for (const x of [341, 683]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - .5) * 26, 120 + rnd() * 40); g.stroke(); } }   // two bent mullions
  const tex = new T.CanvasTexture(hole); tex.colorSpace = T.SRGBColorSpace; const broken = new T.Mesh(new T.PlaneGeometry(6.4, 1.6), new T.MeshBasicMaterial({ map: tex, color: '#d9c4d2' })); broken.position.set(CX - 7.1, 1.7, 0); broken.rotation.y = Math.PI / 2; broken.visible = false; scene.add(broken);
  // the pressure wave: a skin of bent light crossing the room
  const waveMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying float vF; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vF = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vF; uniform float uA; void main(){ float r = pow(vF, 4.5); gl_FragColor = vec4(mix(vec3(.55, .9, 1.), vec3(1., .75, .95), r), uA * (r + .015)); }' });
  const wave = new T.Mesh(new T.SphereGeometry(1, 40, 24), waveMat); wave.position.set(WX - .6, 1.6, 0); root.add(wave);

  const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(); let was = -1, filtered = '', pushed = 0, flow = 0, fade = 0;
  const filter = f => { if (f !== filtered) { filtered = f; renderer.domElement.style.filter = f; } };
  const put = k => { for (const { m, list } of swarms) { list.forEach((o, i) => { m.setMatrixAt(i, m4.compose(o.p, q.setFromEuler(o.r), sc.copy(o.s).multiplyScalar(k * clamp((camera.position.distanceTo(o.p) - .5) / .9)))); }); m.instanceMatrix.needsUpdate = true; } };
  function update(dt, active) {
    broken.visible = morning.phase === 'limbo' || morning.phase === 'event' && morning.eventT > EVENT.hit;
    const t = morning.phase === 'event' ? morning.eventT : morning.phase === 'limbo' && was > 0 ? EVENT.limbo + (fade += active ? dt : 0) : -1;
    if (t < 0 || fade > 9) { if (root.visible) { root.visible = false; filter(''); } was = t < 0 ? -1 : was; return; }
    was = t; if (!active) return; const quiet = isQuiet(), hit = EVENT.hit, s = t - hit; root.visible = t > 1.2;
    rayMat.uniforms.uT.value = t; rayMat.uniforms.uK.value = t < hit ? clamp((t - 2.6) / 2.4) ** 2 * 1.15 : .5 * Math.exp(-s * 1.4);
    for (const { m } of swarms) m.visible = s > 0;
    // time in the room: full speed for most of a second, then it runs down almost to nothing
    flow = s <= 0 ? 0 : quiet ? .05 : s < .7 ? 1 : Math.max(.006, Math.exp(-(s - .7) * 3.2));
    const going = clamp((fade - 1.5) / 5), step = dt * flow;
    if (s > 0) {
      for (const { list } of swarms) for (const o of list) {
        o.p.addScaledVector(o.v, step); o.v.y -= 2.6 * step; o.r.x += o.w.x * step; o.r.y += o.w.y * step; o.r.z += o.w.z * step;
        if (s > 1) { o.p.y += dt * (.012 + going * .32); o.r.y += dt * .12 * Math.sign(o.w.y); }   // hanging, it begins to rise
        if (o.p.y < .04) { o.p.y = .04; o.v.y *= -.2; } if (o.p.y > 2.95 && !going) o.p.y = 2.95; if (o.p.x > CX + 6.85) { o.p.x = CX + 6.85; o.v.x *= -.15; } if (Math.abs(o.p.z) > 4.9) { o.p.z = Math.sign(o.p.z) * 4.9; o.v.z *= -.2; }
      }
      put(1 - smooth(.35, 1, going));
    }
    dust.material.opacity = (t < hit ? smooth(1.4, 4, t) * .5 : .85) * (1 - going); for (let i = 0; i < N; i++) { const v = dv[i]; if (t < hit) { if (t > 1.4) dp[i * 3 + 1] = Math.max(.1, dp[i * 3 + 1] - v[3] * dt * (quiet ? .4 : 1)); } else { dp[i * 3] += v[0] * step * 3; dp[i * 3 + 1] += v[1] * step * 4 + dt * .01; dp[i * 3 + 2] += v[2] * step * 3; } } dg.attributes.position.needsUpdate = true;
    { const r = s > 0 ? 17 * (1 - Math.exp(-s * 4.5)) : 0; wave.visible = !quiet && s > 0 && s < 1.1; wave.scale.setScalar(Math.max(.01, r)); waveMat.uniforms.uA.value = s > 0 ? .9 * Math.exp(-s * 3.4) : 0; }
    // it shoves her back a step
    if (s > 0 && s < .3 && !quiet && Math.abs(player.pos.x - CX) < 7 && pushed < .7) { const d = Math.min(.7 - pushed, dt * 3.4); player.moveAxis?.('x', d); pushed += d; }
    // the picture itself: blown out in the silence, drained after, and given back as limbo settles
    if (quiet) filter(''); else if (t > EVENT.flash && t < hit) { const k = 1 - (t - EVENT.flash) / (hit - EVENT.flash); filter(`saturate(${(.15 + .25 * (1 - k)).toFixed(2)}) contrast(${(1.25 + .55 * k).toFixed(2)}) brightness(${(1.1 + .7 * k).toFixed(2)})`); }
    else if (s > 0) { const back = smooth(1, 6, fade); filter(back >= 1 ? '' : `saturate(${(.5 + .5 * back).toFixed(2)}) contrast(${(1.12 - .12 * back).toFixed(2)})`); } else filter('');
  }
  return { update, get flow() { return flow; }, root, swarms };
}
