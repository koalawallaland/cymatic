// The Reaper (KT, 18 Dec 2026): a drone that was one of the Wakeful, captured and reprogrammed by the W4TCHERS.
// Light writes the real program back. good 0 = theirs (red), good 1 = itself again (mint). Shared by both drives.
// Original design, built in code. About 5.6 wide and 4.4 tall at scale 1, facing +z.
export function makeReaperAngel(T, { glowTex = null, still = false, light = true } = {}) {
  const group = new T.Group(), clamp = v => Math.max(0, Math.min(1, v)), K = .6, PI = Math.PI;
  // Many small parts, few draw calls: bake each into one plain geometry per material.
  const bake = parts => {
    const pos = [], nor = [], m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion();
    for (const { g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } of parts) {
      const n = g.index ? g.toNonIndexed() : g.clone(); m.compose(new T.Vector3(...p), q.setFromEuler(e.set(...r)), new T.Vector3(...s)); n.applyMatrix4(m);
      pos.push(n.attributes.position.array); nor.push(n.attributes.normal.array); n.dispose(); g.dispose();
    }
    const join = a => { const o = new Float32Array(a.reduce((k, x) => k + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return new T.BufferAttribute(o, 3); };
    const out = new T.BufferGeometry(); out.setAttribute('position', join(pos)); out.setAttribute('normal', join(nor)); return out;
  };
  const shellM = new T.MeshStandardMaterial({ metalness: .25, roughness: .26 }), featherM = new T.MeshStandardMaterial({ metalness: .6, roughness: .28, side: T.DoubleSide });
  const darkM = new T.MeshStandardMaterial({ color: 0x0d0914, metalness: .5, roughness: .3 }), lightM = new T.MeshBasicMaterial();
  const C = (r, g, b) => new T.Color(r, g, b), bad = { light: C(3.4, .12, .36), shell: C(.5, .43, .6), feather: C(.2, .13, .28), fGlow: C(.1, .015, .07), sGlow: C(.1, .03, .1), lamp: C(1, .05, .15) },
    mid = C(3, 2, .9), ok = { light: C(.9, 3, 2.1), shell: C(.95, .93, 1), feather: C(.84, .8, .95), fGlow: C(.2, .25, .3), sGlow: C(.24, .24, .28), lamp: C(.35, 1, .75) };

  // ---- body, face, halo
  const ring = (r, t, seg = 48) => new T.TorusGeometry(r, t, 6, seg), X = [PI / 2, 0, 0];
  group.add(new T.Mesh(new T.LatheGeometry([[0, -2.6], [.1, -2.3], [.28, -1.4], [.5, -.3], [.62, .5], [.52, 1.15], [.28, 1.5], [0, 1.6]].map(p => new T.Vector2(p[0] * K, p[1] * K)), 28), shellM));
  const k3 = a => a.map(v => v * K);
  group.add(new T.Mesh(bake([
    { g: new T.SphereGeometry(.31 * K, 20, 14), p: k3([0, .62, .46]) }, { g: new T.SphereGeometry(.5 * K, 20, 14), p: k3([0, .62, .26]), s: [.9, 1.15, .8] },
    ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI; return { g: new T.CylinderGeometry(.11 * K, .13 * K, .2 * K, 10), p: k3([Math.cos(a) * 1.35, 1.15 + Math.sin(a) * 1.35, -.5]), r: X }; }),
  ]), darkM));
  group.add(new T.Mesh(bake([
    { g: ring(.17 * K, .03 * K, 24), p: k3([0, .62, .8]) }, { g: new T.SphereGeometry(.075 * K, 10, 8), p: k3([0, .62, .8]) },
    ...[[-1.5, .27], [-.75, .41], [0, .57]].map(([y, r]) => ({ g: ring(r * K, .018 * K, 32), p: [0, y * K, 0], r: X })),
    { g: ring(1.35 * K, .035 * K, 56), p: k3([0, 1.15, -.5]) }, { g: ring(1.52 * K, .022 * K, 56), p: k3([0, 1.15, -.5]) },
    ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI; return { g: new T.SphereGeometry(.06 * K, 8, 6), p: k3([Math.cos(a) * 1.35, 1.15 + Math.sin(a) * 1.35, -.38]) }; }),
  ]), lightM));

  // ---- six wings of blades; a camera lens on every leading blade
  const w = .34, c = .42, shape = L => { const s = new T.Shape(); s.moveTo(0, -w * .5); s.bezierCurveTo(L * .35, -w * .5 + c * .5, L * .75, c * .35, L, -c); s.bezierCurveTo(L * .72, c * .35 + w * .75, L * .3, w * .7 + c * .5, 0, w * .5); return s; };
  const edge = L => new T.CubicBezierCurve3(new T.Vector3(0, w * .5, .03), new T.Vector3(L * .3, w * .7 + c * .5, .03), new T.Vector3(L * .72, c * .35 + w * .75, .03), new T.Vector3(L, -c, .03));
  const wings = [];
  [[4.3, 1.22, 7, .115, .15], [4.9, .3, 8, .1, .35], [3.7, -.95, 6, .11, .1]].forEach(([L, rz, n, sp, ry], row) => {
    const feathers = [], lights = [], lens = [];
    for (let k = 0; k < n; k++) {
      const q = k / (n - 1), l = L * (1 - .5 * q * q), at = { p: [0, 0, -k * .07], r: [0, 0, rz - k * sp] };
      feathers.push({ g: new T.ExtrudeGeometry(shape(l), { depth: .03, bevelEnabled: true, bevelThickness: .02, bevelSize: .025, bevelSegments: 1, curveSegments: 8 }), ...at });
      if (k % 3 === 0) lights.push({ g: new T.TubeGeometry(edge(l), 14, k ? .014 : .028, 4), ...at });
    }
    const cos = Math.cos(rz), sin = Math.sin(rz);
    for (let k = 1; k < 4; k++) { const v = edge(L).getPoint(k / 4.6), x = v.x, y = v.y - .2, p = [x * cos - y * sin, x * sin + y * cos, .12]; lens.push({ g: new T.SphereGeometry(.13, 12, 8), p }); lights.push({ g: new T.SphereGeometry(.055, 8, 6), p: [p[0], p[1], .24] }); }
    const F = bake(feathers), G = bake(lights), H = bake(lens);
    for (const s of [-1, 1]) {
      const g = new T.Group(); g.position.set(s * .42 * K, (.75 - row * .5) * K, (-.15 - row * .14) * K); g.scale.set(s * K, K, K); g.rotation.y = s * ry;
      g.add(new T.Mesh(F, featherM), new T.Mesh(G, lightM), new T.Mesh(H, darkM)); group.add(g); wings.push({ g, s, row, ry });
    }
  });

  // ---- light it throws
  const lamp = new T.PointLight(0xff3d6b, 40, 16, 2); lamp.position.set(0, -.8, 2); if (light) group.add(lamp);
  const aura = glowTex && new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending }));
  if (aura) { aura.scale.setScalar(6); aura.position.set(0, .4, -.8); group.add(aura); }

  // strike 0..1 winds the wings up, -1 is the cut. heat flares the lights when a beam lands. wind drags the wings back.
  let shown = 0;
  function update(t, { good = 0, strike = 0, heat = 0, wind = 1 } = {}) {
    good = shown = clamp(good);
    const turn = good < .5 ? [bad.light, mid, good * 2] : [mid, ok.light, good * 2 - 1];
    // While both programs fight over it, the lights stutter.
    const fight = good > .02 && good < .98 && !still ? .75 + .25 * Math.sin(t * 23) * Math.sin(t * 7.3) : 1;
    lightM.color.lerpColors(...turn).multiplyScalar(fight * (1 + heat * .8));
    shellM.color.lerpColors(bad.shell, ok.shell, good); shellM.emissive.lerpColors(bad.sGlow, ok.sGlow, good);
    featherM.color.lerpColors(bad.feather, ok.feather, good); featherM.emissive.lerpColors(bad.fGlow, ok.fGlow, good); featherM.emissiveIntensity = 1 + heat * 2;
    lamp.color.lerpColors(bad.lamp, ok.lamp, good); if (aura) { aura.material.color.copy(lamp.color); aura.material.opacity = .28 + good * .12 + heat * .2; }
    const beat = still ? 0 : Math.sin(t * (3.4 - good * 1.6)) * (.07 + good * .05);
    for (const { g, s, row, ry } of wings) {
      const lead = row === 0 ? 1 : row === 1 ? .7 : .25, rest = (1 - good) * [-.16, -.1, .14][row] + good * [.06, .12, .1][row];
      g.rotation.z = s * (rest + beat * (row === 2 ? -.6 : 1) + strike * .5 * lead); g.rotation.y = s * (ry + .22 * wind * (1 - good) - strike * .18 * lead);
    }
  }
  update(0);
  return { group, update, lamp, get good() { return shown; } };
}

// Your team: winning either drive recruits it (KT, 18 Dec). Read by the 3D world (dream-reaper-ally.js).
export const recruited = (storage = globalThis.localStorage) => { try { return JSON.parse(storage.getItem('mallworld-progress'))?.reaperAlly === true; } catch { return false; } };
