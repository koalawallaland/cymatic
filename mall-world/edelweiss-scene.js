// The Council Room in three.js: a round room of iridescent glass arches (an original design: plain round arches with a glass
// bead on top, a brass frame and a brass ring), a pearl floor, the circle's round table with its brass rail of letters, the
// Psychorette trolley, and the plates of finished sittings hanging in the arches. "Look up" moves the camera to the floor.
// It only draws. Rules: edelweiss-game.js. Screen and hands: edelweiss.js.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ARC0 = 120, ARC = 300;   // the letters run from 120° round to 420°, leaving a gap on the near side where you sit
export async function buildScene(T, host, { still = false, letters, plate, hues }) {
  const R = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; host.append(R.domElement);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .05, 60); S.background = new T.Color(0x140a1a); S.fog = new T.Fog(0x140a1a, 9, 22);
  // a soft studio of coloured light for the glass to reflect (no image files)
  const env = new T.Scene(); for (const [c, x, y, z, w, h] of [[0xfff2ff, 0, 6, 0, 8, 2], [0xc9a3ff, -7, 2, 0, 5, 5], [0x8affd6, 7, 2, 1, 5, 5], [0xffc56b, 0, 2, -7, 6, 4], [0xff8cc6, 0, 1, 7, 6, 3], [0x1a0d22, 0, -4, 0, 14, 14]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); }
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(env, .04).texture; pm.dispose();
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const mesh = (g, m, p = S) => { const a = new T.Mesh(g, m); a.castShadow = a.receiveShadow = true; p.add(a); return a; };
  const brass = new T.MeshStandardMaterial({ color: 0xd6a65a, roughness: .26, metalness: 1 });

  // the pearl floor and a dark rim beyond it
  const floor = mesh(new T.CircleGeometry(5.2, 96), new T.MeshPhysicalMaterial({ color: 0xa996c4, roughness: .3, metalness: .05, envMapIntensity: .55, iridescence: .7, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 620], clearcoat: .6 }));
  floor.rotation.x = -Math.PI / 2; mesh(new T.RingGeometry(5.2, 14, 96), new T.MeshStandardMaterial({ color: 0x1c1024, roughness: .9 })).rotation.x = -Math.PI / 2;

  // the ring of arches
  const N = 14, RAD = 4.3, AW = 1.25, AH = 3.6, arches = new T.Group(); S.add(arches);
  const shape = (w, h) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return s; };
  const outline = (w, h) => { const pts = shape(w, h).getPoints(40).slice(0, -1).map(p => new T.Vector3(p.x, p.y, 0)); return new T.CatmullRomCurve3(pts, false, 'catmullrom', .02); };
  const panelG = new T.ShapeGeometry(shape(AW, AH), 24), frameG = new T.TubeGeometry(outline(AW, AH), 120, .035, 8), innerG = new T.TubeGeometry(outline(AW * .62, AH * .8), 100, .016, 6), beadG = new T.SphereGeometry(.13, 28, 20);
  const glass = []; for (let i = 0; i < N; i++) {
    const a = i / N * TAU, g = new T.Group(); g.position.set(Math.cos(a) * RAD, 0, Math.sin(a) * RAD); g.lookAt(0, 0, 0); arches.add(g);
    const hue = (i / N + .78) % 1, m = new T.MeshPhysicalMaterial({ color: new T.Color().setHSL(hue, .75, .72), transparent: true, opacity: .34, roughness: .04, metalness: .1, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [120, 900], side: T.DoubleSide, depthWrite: false, emissive: new T.Color().setHSL(hue, .9, .55), emissiveIntensity: .12 });
    const p = mesh(panelG, m, g); p.castShadow = false; glass.push({ m, hue });
    mesh(frameG, brass, g); const inner = mesh(innerG, brass, g); inner.position.z = .01;
    const bead = mesh(beadG, new T.MeshPhysicalMaterial({ color: new T.Color().setHSL((hue + .33) % 1, .9, .7), roughness: .05, iridescence: 1, iridescenceIOR: 1.8, clearcoat: 1, emissive: new T.Color().setHSL((hue + .33) % 1, .9, .5), emissiveIntensity: .4 }), g); bead.position.y = AH + .16; }
  const ring = mesh(new T.TorusGeometry(RAD, .045, 10, 160), brass); ring.rotation.x = Math.PI / 2; ring.position.y = AH - AW / 2;
  // the dome: a glass rib rises from each arch to a brass ring round the opening, where the plates appear in "Look up"
  const OR = 1.2, OY = AH + 1.35; { const oc = mesh(new T.TorusGeometry(OR, .05, 10, 96), brass); oc.rotation.x = Math.PI / 2; oc.position.y = OY;
    for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU, c = Math.cos(a), sn = Math.sin(a), hue = ((i + .5) / N + .78) % 1;
      const curve = new T.QuadraticBezierCurve3(new T.Vector3(c * RAD, AH - AW / 2, sn * RAD), new T.Vector3(c * (RAD * .78), OY + .2, sn * (RAD * .78)), new T.Vector3(c * OR, OY, sn * OR));
      const rib = mesh(new T.TubeGeometry(curve, 48, .06, 10), new T.MeshPhysicalMaterial({ color: new T.Color().setHSL(hue, .8, .7), roughness: .08, metalness: .2, iridescence: 1, iridescenceIOR: 1.7, clearcoat: 1, emissive: new T.Color().setHSL(hue, .9, .5), emissiveIntensity: .35 })); rib.castShadow = false;
      for (const u of [.35, .65]) { const b = mesh(beadG, brass); b.scale.setScalar(.45); b.position.copy(curve.getPoint(u)); b.castShadow = false; } } }

  // the table, its rail of letters, the trolley
  const TR = 1.55, TOP = .82, RAIL = 1.3, table = new T.Group(); S.add(table);
  mesh(new T.CylinderGeometry(TR, TR, .08, 96), new T.MeshStandardMaterial({ color: 0x3a2350, roughness: .5, metalness: .1 }), table).position.y = TOP - .04;
  mesh(new T.CylinderGeometry(.16, .3, TOP - .08, 32), new T.MeshStandardMaterial({ color: 0x2a1838, roughness: .6 }), table).position.y = (TOP - .08) / 2;
  const edge = mesh(new T.TorusGeometry(TR, .03, 8, 128), brass, table); edge.rotation.x = Math.PI / 2; edge.position.y = TOP;
  const rail = mesh(new T.TorusGeometry(RAIL - .16, .018, 8, 128, ARC * Math.PI / 180), brass, table); rail.rotation.x = Math.PI / 2; rail.rotation.z = ARC0 * Math.PI / 180; rail.position.y = TOP + .02;
  const face = tex(1024, 1024, (g, w) => { g.clearRect(0, 0, w, w); const c = w / 2, r = w / 2 * (RAIL / TR); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(w * .052)}px "Inter Tight",system-ui,sans-serif`; g.fillStyle = '#f1dcae';
    letters.forEach((L, i) => { const a = (ARC0 + i * ARC / (letters.length - 1)) * Math.PI / 180; g.fillText(L, c + Math.cos(a) * r, c + Math.sin(a) * r); }); });
  const top = mesh(new T.CircleGeometry(TR * .98, 96), new T.MeshStandardMaterial({ map: face, transparent: true, roughness: .6 }), table); top.rotation.x = -Math.PI / 2; top.position.y = TOP + .003; top.castShadow = false;
  const glow = mesh(new T.CircleGeometry(.09, 32), new T.MeshBasicMaterial({ color: 0x8affd6, transparent: true, opacity: 0, depthWrite: false }), table); glow.rotation.x = -Math.PI / 2; glow.position.y = TOP + .006; glow.castShadow = false;
  const trolley = new T.Group(); table.add(trolley);
  { const body = mesh(new T.BoxGeometry(.3, .07, .18), brass, trolley); body.position.y = .07; const rest = mesh(new T.SphereGeometry(.1, 24, 16), new T.MeshStandardMaterial({ color: 0xf6e7c4, roughness: .45 }), trolley); rest.scale.set(1.25, .45, .85); rest.position.y = .12;
    for (const x of [-.11, .11]) for (const z of [-.07, .07]) { const w = mesh(new T.CylinderGeometry(.03, .03, .02, 16), new T.MeshStandardMaterial({ color: 0x2a1838, roughness: .5 }), trolley); w.rotation.x = Math.PI / 2; w.position.set(x, .03, z); }
    const tip = mesh(new T.ConeGeometry(.022, .12, 10), brass, trolley); tip.rotation.z = -Math.PI / 2; tip.position.set(.2, .06, 0); trolley.userData.tip = tip; }
  const handM = new T.MeshBasicMaterial({ color: 0x8affd6, transparent: true, opacity: 0, depthWrite: false }), hand = mesh(new T.RingGeometry(.2, .26, 40), handM, trolley); hand.rotation.x = -Math.PI / 2; hand.position.y = .02; hand.castShadow = false;

  // the plates of finished sittings, hung in the far arches; and the opening above for "Look up"
  const hung = [0, 1, 2].map(i => { const a = (-90 + (i - 1) * 26) * Math.PI / 180, m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(plate(i, 256)), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }); m.map.colorSpace = T.SRGBColorSpace;
    const d = mesh(new T.CircleGeometry(.5, 48), m); d.castShadow = false; d.position.set(Math.cos(a) * (RAD - .35), 2.1, Math.sin(a) * (RAD - .35)); d.lookAt(0, 2.1, 0); return { d, m, on: 0 }; });
  const sky = [0, 1, 2].map(i => { const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(plate(i, 512)), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }); m.map.colorSpace = T.SRGBColorSpace;
    const d = new T.Mesh(new T.CircleGeometry(1.05 - i * .14, 96), m); d.rotation.x = Math.PI / 2; d.position.y = OY + .25 + i * .02; S.add(d); return { d, m }; });

  // light: a cool key from above, warm and lilac fills, a little glow on the table
  S.add(new T.HemisphereLight(0xe8d8ff, 0x2a1438, .55));
  const key = new T.SpotLight(0xfff0f6, 46, 18, .55, .6, 1.6); key.position.set(.6, 7, 2.4); key.target.position.set(0, TOP, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005; S.add(key, key.target);
  for (const [c, x, z] of [[0xc9a3ff, -3, -2], [0x8affd6, 3, -2], [0xffc56b, 0, 3]]) { const l = new T.PointLight(c, 9, 9, 1.6); l.position.set(x, 2.4, z); S.add(l); }
  const lamp = new T.PointLight(0xffd9a0, 4, 3, 2); lamp.position.set(0, TOP + .9, 0); S.add(lamp);

  let comp = null; try { const P = await import('postprocessing'), mob = matchMedia('(max-width:700px)').matches; comp = new P.EffectComposer(R, { frameBufferType: T.HalfFloatType, multisampling: mob ? 0 : 4 }); comp.addPass(new P.RenderPass(S, cam));
    comp.addPass(new P.EffectPass(cam, new P.BloomEffect({ intensity: .75, luminanceThreshold: .72, luminanceSmoothing: .3, mipmapBlur: true }), new P.VignetteEffect({ darkness: .45, offset: .35 }))); } catch { comp = null; }

  const pos = new T.Vector3(), look = new T.Vector3(), wp = new T.Vector3(), wl = new T.Vector3(); let W2 = 1, H2 = 1, inset = 0, first = true, t = 0, up = 0;
  function fit(bottom = inset) { inset = bottom; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; W2 = w; H2 = h; R.setSize(w, h, false); comp?.setSize(w, h); cam.aspect = w / h; cam.fov = (cam.aspect < .8 ? 64 : 52) + up * up * (cam.aspect < .8 ? 50 : 58);
    cam.setViewOffset(w, h, 0, inset * .5, w, h); cam.updateProjectionMatrix(); first = true; }
  new ResizeObserver(() => fit()).observe(host); fit();
  const at = f => { const a = (ARC0 + clamp(f, 0, letters.length - 1) * ARC / (letters.length - 1)) * Math.PI / 180; return [Math.cos(a) * RAIL, Math.sin(a) * RAIL, a]; };

  return {
    fit, renderer: R, get calls() { return R.info.render.calls; },
    // o: { st, held, push, mode, up } — the state from the rules, the hand, and how far into "Look up" we are (0..1)
    frame(dt, o) {
      t += dt; const st = o.st, slim = cam.aspect < .8; up += ((o.up ? 1 : 0) - up) * Math.min(1, dt * (o.up ? .7 : 3));
      // the trolley rides the rail; a held hand makes it tremble; the letter under it lights
      const [x, z, a] = at(st.pos), on = (RAIL - .22) / RAIL, j = o.held && !still ? .006 : 0; trolley.position.set(x * on + Math.sin(t * 41) * j, TOP, z * on + Math.cos(t * 37) * j); trolley.rotation.y = -a; trolley.visible = st.stage !== 'done' && up < .5;
      handM.opacity += ((o.held ? .55 : 0) - handM.opacity) * Math.min(1, dt * 8); handM.color.set(o.push ? 0xff8cc6 : 0x8affd6);
      const [gx, gz] = at(Math.round(st.pos)); glow.position.x = gx; glow.position.z = gz; glow.material.opacity += ((o.held && st.stage === 'board' ? .7 : 0) - glow.material.opacity) * Math.min(1, dt * 8);
      hung.forEach((h, i) => { h.on += ((i < st.pages.length ? 1 : 0) - h.on) * Math.min(1, dt * 1.5); h.m.opacity = h.on * .92 * (1 - up * .6); h.d.position.y = 2.1 + (still ? 0 : Math.sin(t * .8 + i) * .04); });
      sky.forEach((s, i) => { s.m.opacity = up * .7; if (!still) s.d.rotation.z = t * .05 * (i % 2 ? -1 : 1) + i; });
      if (!still) glass.forEach((g, i) => { g.m.emissiveIntensity = .1 + .06 * Math.sin(t * .7 + i * .6); });
      lamp.intensity = st.stage === 'draw' ? 7 : 4;
      // camera: where you sit at the table, drifting a little; "Look up" lies down on the floor and looks into the arches
      const sit = slim ? [0, 3.55, 3.75] : [0, 3.25, 3.7], drift = still ? 0 : Math.sin(t * .12) * .25, idle = o.mode === 'title' && !still ? Math.sin(t * .08) * .9 : 0;
      wp.set(sit[0] + drift + idle, sit[1], sit[2]); wl.set(0, slim ? 1.3 : 1.25, slim ? -1.3 : -1.5);
      if (up > .001) { const u = up * up * (3 - 2 * up); wp.lerp(new T.Vector3(.01, .7, .01), u); wl.lerp(new T.Vector3(Math.sin(t * .05) * .25, OY + 2, Math.cos(t * .05) * .25 - .01), u); }
      const fov = (cam.aspect < .8 ? 64 : 52) + up * up * (cam.aspect < .8 ? 50 : 58); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
      const k = first || still ? 1 : 1 - Math.exp(-dt * 2.5); first = false; pos.lerp(wp, k); look.lerp(wl, k); cam.position.copy(pos); cam.lookAt(look);
      comp ? comp.render(dt) : R.render(S, cam);
    },
  };
}
