// dream-condo.js — the lived-in layer of KT's place: the things that make it hers.
// Rugs, the sofa facing the window, the bookshelf, the bed made the way KT's is (black wall, flower bedding, mushroom lamps, a manga tower), the lilac wall behind the desk, fairy lights over the bed,
// her own art on the walls, and the Samoyed's bed and water bowl in his corner. Nothing here is needed to finish a task;
// it is here so the room is worth coming back to once the world outside goes wrong.
import * as T from 'three';

const CX = 870;
export function mountCondo({ scene, world, getPhase = () => 'day' }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...extra });
  const lit = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (x, y, z, w, h, d, m, solid) => world.box(x, y, z, w, h, d, m, solid);
  const loader = new T.TextureLoader();
  const art = (file, w, h, x, y, z, ry = 0, frame = null) => {
    const tex = loader.load(`./art/${file}`); tex.colorSpace = T.SRGBColorSpace;
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    if (frame) add(new T.BoxGeometry(w + .08, h + .08, .03), mat(frame), 0, 0, -.02, g);
    add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .05, toneMapped: false }), 0, 0, 0, g); return g;
  };
  const wood = mat('#3a302c'), cream = mat('#f6f2ee'), pink = mat('#f3c9da'), lilac = mat('#cdb8ee'), sage = mat('#cfe3b0'), butter = mat('#f7e2a8');

  // Lilac wall behind the desk, and a shelf over it with the axolotl and the bao.
  box(CX + 4.25, 1.72, 4.985, 6.3, 2.56, .03, mat('#d9c8f2'));
  box(CX + 2.05, 1.78, 4.82, 1.76, .05, .3, wood); for (const dx of [-.8, .8]) box(CX + 2.05 + dx, 1.68, 4.86, .05, .2, .2, wood);
  art('axolotl.png', .46, .46, CX + 1.57, 2.04, 4.8, Math.PI); art('bao.png', .42, .42, CX + 2.07, 2.02, 4.8, Math.PI);
  for (const [dx, c, h] of [[.55, '#f0b9cf', .22], [.63, '#bcd6ff', .26], [.71, '#f7d9a8', .2], [.79, '#cfe3b0', .24]]) box(CX + 1.9 + dx, 1.805 + h / 2, 4.82, .06, h, .18, mat(c));
  art('lilac-koala.png', 1, 1, CX + 6.98, 2.05, -3.4, -Math.PI / 2, '#f6f2ee');
  // "Tender Forever" (KT, 3 Dec 2026: "add this to my house somewhere"): her relief panel, made in Meshy, hung on the
  // east wall between the lilac koala and the 1990s photo. models/tender-forever.glb, cut from 1.47M to 44k triangles.
  // It came without colour, so it is cast plaster, the way her resin pieces come out of the mould before paint.
  { const g = new T.Group(); g.name = 'Tender Forever (relief)'; g.position.set(CX + 7.0 - .15, 1.75, -.3); g.rotation.y = -Math.PI / 2; scene.add(g);
    const plaster = mat('#f1e9df', { roughness: .9 });
    (async () => { try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const m = (await new GLTFLoader().loadAsync('./models/tender-forever.glb?v=1')).scene;
      m.scale.setScalar(.7); m.traverse(o => { if (o.isMesh) { o.material = plaster; o.castShadow = o.receiveShadow = true; } }); g.add(m);
    } catch (e) { console.warn('Tender Forever did not load', e); } })();
    const spot = new T.SpotLight('#ffe8cc', 6, 3.2, .6, .7); spot.position.set(0, 1.0, 1.2); g.add(spot, spot.target); }

  // Living corner: rug, a sofa facing the window, a low table with the boba on it.
  box(CX - 3.7, .006, .8, 4.4, .012, 3.2, mat('#f1cfdc')); box(CX - 3.7, .013, .8, 3.9, .004, 2.7, mat('#f8e6ee'));
  box(CX - 2.5, .24, .8, 1, .48, 2.6, cream, true); box(CX - 2.05, .62, .8, .26, .9, 2.6, cream);
  for (const dz of [-1.38, 1.38]) box(CX - 2.5, .42, .8 + dz, 1, .56, .18, cream);
  for (const [dz, m] of [[-.8, pink], [0, lilac], [.8, sage]]) { const c = box(CX - 2.32, .66, .8 + dz, .16, .44, .5, m); c.rotation.z = -.22; }
  box(CX - 2.75, .5, .15, .7, .05, 1.1, butter).rotation.y = .12;                                               // the blanket, folded
  box(CX - 4.3, .3, .8, .7, .05, 1.3, wood); for (const [dx, dz] of [[-.28, -.55], [.28, -.55], [-.28, .55], [.28, .55]]) box(CX - 4.3 + dx, .14, .8 + dz, .05, .28, .05, wood);
  const cup = new T.Group(); cup.position.set(CX - 4.3, .33, .55); scene.add(cup);
  add(new T.CylinderGeometry(.05, .04, .15, 14), mat('#e8c9a8', { transparent: true, opacity: .85 }), 0, .075, 0, cup); add(new T.CylinderGeometry(.052, .052, .012, 14), pink, 0, .156, 0, cup);
  add(new T.CylinderGeometry(.008, .008, .12, 6), lit('#ff8fb5', .3), .01, .2, 0, cup); for (let i = 0; i < 5; i++) add(new T.SphereGeometry(.012, 6, 5), mat('#2a1c1c'), Math.cos(i * 1.3) * .025, .018, Math.sin(i * 1.3) * .025, cup);
  box(CX - 4.25, .335, 1.1, .2, .02, .14, mat('#d8c6ee'));

  // Bookshelf between the front door and the desk.
  box(CX - 1.35, 1.1, 4.8, 2.2, 2.2, .36, wood, true);
  const spines = ['#f0b9cf', '#cdb8ee', '#bcd6ff', '#cfe3b0', '#f7d9a8', '#f6f2ee', '#e58aa9', '#8f7fc2'];
  for (let row = 0; row < 4; row++) { box(CX - 1.35, .32 + row * .5, 4.6, 2.08, .42, .05, mat('#2b2420')); let x = CX - 2.32, i = row * 3;
    while (x < CX - .45) { const w = .05 + ((i * 7) % 5) * .012, h = .26 + ((i * 5) % 4) * .035; box(x + w / 2, .13 + row * .5 + h / 2, 4.58, w, h, .06, mat(spines[i % spines.length])); x += w + .006; i++; if (i % 11 === 0) x += .14; } }

  // Curtains either side of the window, a plant, a rug by the bed.
  for (const dz of [-3.5, 3.5]) { const c = box(CX - 6.93, 1.62, dz, .1, 2.6, .7, mat('#f6dbe6')); c.scale.x = 1; for (let i = 0; i < 3; i++) box(CX - 6.87, 1.62, dz - .22 + i * .22, .05, 2.6, .09, mat('#efc6d6')); }
  box(CX - 6.9, 2.95, 0, .06, .05, 8, wood);
  box(CX + 3.4, .006, -2.9, 1.2, .012, 2, mat('#d9c8f2'));

  // Pendants over the kitchen counter. They are on the mains, so they go when the grid goes.
  const bulbM = lit('#ffe7c4', 1.4);
  for (const dx of [-5, -3.4, -1.8]) { add(new T.CylinderGeometry(.006, .006, .7, 5), wood, CX + dx, 2.65, -4.35); add(new T.SphereGeometry(.11, 14, 10), bulbM, CX + dx, 2.25, -4.35); add(new T.ConeGeometry(.17, .14, 16, 1, true), mat('#f3c9da', { side: T.DoubleSide }), CX + dx, 2.36, -4.35); }

  // Fairy lights over the bed. Battery pack: they stay on.
  const fairy = []; const fairyM = [lit('#ffe2a8', 1.6), lit('#ffc4dc', 1.6), lit('#d9c8ff', 1.6)];
  for (let i = 0; i <= 16; i++) { const u = i / 16, x = CX + 3.5 + u * 3.5, y = 2.62 - Math.sin(u * Math.PI * 3) ** 2 * .22; fairy.push(add(new T.SphereGeometry(.028, 8, 6), fairyM[i % 3], x, y, -4.93)); }
  const fairyGlow = new T.PointLight('#ffd9c0', 1.6, 4.5); fairyGlow.position.set(CX + 5.2, 2.2, -4.2); scene.add(fairyGlow);

  // The Samoyed's corner by the window: his bed and his water. He is built in dream-morning, where his walk is.
  const dog = new T.Group(); dog.position.set(CX - 5.9, 0, 3.75); dog.rotation.y = .5; scene.add(dog);
  const fluff = mat('#f2ece2', { roughness: 1 });                                                     // a fluffy cream flower bed, like the ones KT sent
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; add(new T.SphereGeometry(.36, 16, 10), fluff, Math.cos(a) * .4, .13, Math.sin(a) * .4, dog).scale.set(1, .38, 1); }
  add(new T.CylinderGeometry(.42, .44, .1, 24), mat('#e9e1d4', { roughness: 1 }), 0, .09, 0, dog);
  add(new T.CylinderGeometry(.11, .09, .07, 14), mat('#bcd6ff'), CX - 6.5, .035, 2.75); add(new T.CylinderGeometry(.095, .095, .01, 14), mat('#7fb4e8', { roughness: .2 }), CX - 6.5, .068, 2.75);

  // ---- KT's place, from her photos (3 Dec 2026): "I want the place to look more like mine" ----
  // A black wall behind a low bed, night-flower bedding in black, cream and beige, black pillows, a dotted throw,
  // two white mushroom lamps on a shelf at the head, a slim book tower of manga by the bed, her pink and lilac pots.
  // The flower print is drawn here, an original of Claude's in her colours. It is one canvas (`bedding`), so it can be replaced.
  const ink = '#16141a', cream2 = '#efe7d8', beige = '#cdbfae';
  const canvasTex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  // Night-blooming cereus: two whorls of long pointed petals, a burst of stamens, thin crescents and stems on black.
  const bloom = (g, x, y, r, turn) => {
    g.save(); g.translate(x, y); g.rotate(turn);
    const whorl = (n, len, wide, colour, off) => { g.fillStyle = colour; g.strokeStyle = ink; g.lineWidth = r * .018; for (let i = 0; i < n; i++) { g.save(); g.rotate(off + i * Math.PI * 2 / n); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wide, -len * .45, 0, -len); g.quadraticCurveTo(-wide, -len * .45, 0, 0); g.fill(); g.stroke(); g.restore(); } };
    whorl(14, r, r * .13, beige, 0); whorl(11, r * .74, r * .17, cream2, .2);
    g.strokeStyle = ink; g.lineWidth = r * .014; for (let i = 0; i < 22; i++) { const q = i * 2.4, l = r * (.16 + (i % 4) * .035); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(q) * l, Math.sin(q) * l); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(Math.cos(q) * l, Math.sin(q) * l, r * .016, 0, 7); g.fill(); }
    g.restore();
  };
  const bedding = (g, w, h) => {
    g.fillStyle = ink; g.fillRect(0, 0, w, h);
    const tiled = draw => { for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); draw(); g.restore(); } };   // drawn three times each way so the print tiles
    tiled(() => { g.strokeStyle = beige; g.lineWidth = w * .006; for (const [x, y, u, v] of [[.27, .28, .5, .62], [.76, .7, .62, 1.02], [.76, .7, 1.04, .42]]) { g.beginPath(); g.moveTo(x * w, y * h); g.quadraticCurveTo(x * w, v * h, u * w, v * h); g.stroke(); } });
    tiled(() => { for (const [x, y, r, q] of [[.62, .2, .07, .4], [.14, .72, .08, 2.5], [.45, .88, .05, 4.2], [.94, .16, .045, 1.2]]) { g.fillStyle = cream2; g.beginPath(); g.arc(x * w, y * h, r * w, q, q + Math.PI); g.quadraticCurveTo(x * w + Math.sin(q) * -r * w * .55, y * h + Math.cos(q) * r * w * .55, x * w + Math.cos(q) * r * w, y * h + Math.sin(q) * r * w); g.fill(); } });
    tiled(() => { bloom(g, .27 * w, .28 * h, .25 * w, .1); bloom(g, .76 * w, .7 * h, .29 * w, .5); bloom(g, .4 * w, .62 * h, .12 * w, .9); });
  };
  const dots = (g, w, h) => { g.fillStyle = '#f7f4ef'; g.fillRect(0, 0, w, h); g.fillStyle = ink; for (let i = 0; i < 90; i++) { const x = (i * 37 % 97) / 97 * w, y = (i * 61 % 89) / 89 * h; g.save(); g.translate(x, y); g.rotate(.5 + (i % 5) * .15); g.beginPath(); g.ellipse(0, 0, w * .018, w * .007, 0, 0, Math.PI * 2); g.fill(); g.restore(); } };
  const print = canvasTex(512, 512, bedding, 1.3, 1.6), printSmall = canvasTex(512, 512, bedding, .7, .5);
  const fabric = (map, c = '#ffffff') => new T.MeshStandardMaterial({ map, color: c, roughness: .95 });

  // The black wall, from the corner to the kitchen's end.
  box(CX + 5.05, 1.5, -4.985, 3.9, 3, .02, mat('#1f1d22', { roughness: .95 }));
  // Duvet over the lower two thirds of the bed, falling over both sides and the foot.
  const duvetM = fabric(print);
  box(CX + 5.2, .5, -3.0, 2.28, .07, 2.3, duvetM);
  const drapeM = fabric(canvasTex(512, 512, bedding, 1.3, .15));                                    // same print, scaled for the narrow sides
  for (const s of [-1, 1]) box(CX + 5.2 + s * 1.13, .36, -3.0, .03, .26, 2.3, drapeM);
  box(CX + 5.2, .36, -1.86, 2.28, .26, .03, drapeM);
  box(CX + 5.2, .545, -2.25, 2.2, .045, .55, fabric(canvasTex(256, 256, dots, 2.2, .6)));                       // the dotted throw, folded at the foot
  // Pillows: two black ones against the shelf, two in the flower print leaning on them.
  for (const dx of [-.5, .5]) {
    const p = box(CX + 5.2 + dx, .62, -4.62, .82, .26, .3, mat('#141217', { roughness: 1 })); p.rotation.x = -.35;
    const f = box(CX + 5.2 + dx, .6, -4.36, .76, .22, .26, fabric(printSmall)); f.rotation.x = -.5;
  }
  // The shelf at the head of the bed, and the two mushroom lamps on it. They run on batteries, so they stay on in the dark.
  box(CX + 5.2, .42, -4.88, 2.3, .84, .2, mat('#f3f1ee'));
  const lampM = lit('#fff2dc', 1.1), lamps = [];
  for (const dx of [-.72, .72]) {
    add(new T.CylinderGeometry(.03, .06, .22, 14), mat('#f3f1ee'), CX + 5.2 + dx, .95, -4.88);
    const shade = add(new T.CylinderGeometry(.12, .15, .2, 20), lampM, CX + 5.2 + dx, 1.15, -4.88); lamps.push(shade);
    add(new T.SphereGeometry(.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), lampM, CX + 5.2 + dx, 1.25, -4.88).scale.y = .35;
  }
  const lampGlow = new T.PointLight('#ffe6c8', 1.1, 3.2); lampGlow.position.set(CX + 5.2, 1.3, -4.5); scene.add(lampGlow);

  // A slim book tower by the bed: one upright, small ledges, manga stacked flat on each, the stacks swapping sides as they go up.
  { const X = CX + 3.62, Z = -4.72, H = 1.96;
    box(X, H / 2, Z - .1, .05, H, .02, mat('#1a181c', { metalness: .6, roughness: .4 }));
    box(X, .015, Z, .34, .03, .26, mat('#1a181c', { metalness: .6, roughness: .4 }));
    const spinesC = ['#e94b5a', '#f2d24b', '#3f8fdc', '#f08fb0', '#7fc9a8', '#f6f2ee', '#222026', '#b28be6', '#ff9b52'];
    const vol = new T.BoxGeometry(.19, .019, .13), volM = new T.MeshStandardMaterial({ roughness: .8 });
    const N = 7 * 11, inst = new T.InstancedMesh(vol, volM, N), m4 = new T.Matrix4(), q = new T.Quaternion(), col = new T.Color(); let n = 0;
    for (let shelf = 0; shelf < 7; shelf++) {
      const y0 = .05 + shelf * .27, side = shelf % 2 ? .03 : -.03;
      box(X + side * 2, y0 - .008, Z, .2, .012, .16, mat('#1a181c', { metalness: .6, roughness: .4 }));
      for (let k = 0; k < 11; k++) {
        q.setFromAxisAngle(new T.Vector3(0, 1, 0), (((shelf * 11 + k) * 7919) % 13 - 6) * .006);
        m4.compose(new T.Vector3(X + side * 2, y0 + .0095 + k * .0205, Z + .01), q, new T.Vector3(1, 1, 1)); inst.setMatrixAt(n, m4);
        inst.setColorAt(n++, col.set(spinesC[(shelf * 5 + k * 3) % spinesC.length]));
      }
    }
    inst.instanceMatrix.needsUpdate = true; scene.add(inst);
    world.colliders.push({ minX: X - .2, maxX: X + .2, minZ: Z - .15, maxZ: Z + .15 });
  }

  // Her pots on the stove: the pink one and the lilac one. And a bottle of mirin by them.
  { const pot = (x, z, r, h, c) => { add(new T.CylinderGeometry(r, r * .92, h, 24, 1, true), mat(c, { side: T.DoubleSide, roughness: .5 }), x, 1.0 + h / 2, z); add(new T.CylinderGeometry(r * .97, r * .97, .01, 24), mat('#efe3d6'), x, 1.0 + .012, z);
      for (const s of [-1, 1]) add(new T.BoxGeometry(.06, .025, .07), mat(c, { roughness: .5 }), x + s * (r + .03), 1.0 + h - .03, z); };
    pot(CX - 3.62, -4.55, .17, .16, '#e8b9cc'); pot(CX - 2.6, -4.6, .2, .19, '#c8b6de');
    add(new T.CylinderGeometry(.035, .04, .24, 12), mat('#c99a3a', { transparent: true, opacity: .8, roughness: .2 }), CX - 2.05, 1.07, -4.75);
    add(new T.CylinderGeometry(.018, .018, .05, 10), mat('#d23a3a'), CX - 2.05, 1.21, -4.75); }

  return {
    update(t, quiet) {
      const phase = getPhase(), mains = phase === 'day';
      bulbM.emissiveIntensity = mains ? 1.4 : 0;
      lampGlow.intensity = 1.1;
      const tw = quiet ? 0 : 1; fairyM.forEach((m, i) => { m.emissiveIntensity = 1.5 + tw * .5 * Math.sin(t * 1.3 + i * 2.1); }); fairyGlow.intensity = 1.6;
    },
  };
}
