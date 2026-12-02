// dream-condo.js — the lived-in layer of KT's place: the things that make it hers.
// Rugs, the sofa facing the window, the bookshelf, the lilac wall behind the desk, fairy lights over the bed,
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
  box(CX + 2.9, 1.78, 4.82, 2.6, .05, .3, wood); for (const dx of [-1.2, 1.2]) box(CX + 2.9 + dx, 1.68, 4.86, .05, .2, .2, wood);
  art('axolotl.png', .46, .46, CX + 2.25, 2.04, 4.8, Math.PI); art('bao.png', .42, .42, CX + 3.25, 2.02, 4.8, Math.PI);
  for (const [dx, c, h] of [[.55, '#f0b9cf', .22], [.63, '#bcd6ff', .26], [.71, '#f7d9a8', .2], [.79, '#cfe3b0', .24]]) box(CX + 3.3 + dx, 1.805 + h / 2, 4.82, .06, h, .18, mat(c));
  art('cat-poster.png', .72, .9, CX + 6.25, 2.2, 4.96, Math.PI, '#f6f2ee');
  art('lilac-koala.png', 1, 1, CX + 6.98, 2.05, -3.4, -Math.PI / 2, '#f6f2ee');

  // Desk chair, pushed to one side so it is never in the way of the screen.
  box(CX + 2.75, .46, 3.35, .5, .08, .5, lilac); box(CX + 2.75, .82, 3.58, .5, .62, .08, lilac); add(new T.CylinderGeometry(.04, .04, .42, 8), wood, CX + 2.75, .21, 3.35);
  add(new T.CylinderGeometry(.26, .26, .03, 16), wood, CX + 2.75, .02, 3.35);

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
  world.plant(CX + 1.3, -4.35);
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
    const bed = add(new T.TorusGeometry(.62, .16, 10, 24), mat('#e9b7cb'), 0, .15, 0, dog); bed.rotation.x = Math.PI / 2; bed.scale.set(1.15, .9, 1);
  add(new T.CylinderGeometry(.62, .62, .1, 24), mat('#f6dbe6'), 0, .08, 0, dog).scale.set(1.15, 1, .9);
  add(new T.CylinderGeometry(.11, .09, .07, 14), mat('#bcd6ff'), CX - 6.5, .035, 2.75); add(new T.CylinderGeometry(.095, .095, .01, 14), mat('#7fb4e8', { roughness: .2 }), CX - 6.5, .068, 2.75);

  return {
    update(t, quiet) {
      const phase = getPhase(), mains = phase === 'day';
      bulbM.emissiveIntensity = mains ? 1.4 : 0;
      const tw = quiet ? 0 : 1; fairyM.forEach((m, i) => { m.emissiveIntensity = 1.5 + tw * .5 * Math.sin(t * 1.3 + i * 2.1); }); fairyGlow.intensity = 1.6;
    },
  };
}
