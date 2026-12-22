// Coco's Robo Pal: an original robot-cat girl, built from simple shapes.
// Pearl and lavender shell, a round glass head with a glowing face screen, soft cat ears with mint tips,
// a mint skirt, pink mitten hands and boots, and a curly tail with a heart on the end.
// Used by the live page (with an animated face) and by scripts that build the AR files (still face).
export const PAL_COLORS = { pearl: 0xf7f3ff, lav: 0xc6b2ff, mint: 0x8ff0d6, pink: 0xff8fc8, visor: 0x231a3d };

export function makePal(THREE, { faceTexture = null } = {}) {
  const C = PAL_COLORS, g = new THREE.Group(), parts = {};
  const shiny = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: 1, clearcoatRoughness: .15, ...o });
  const glow = c => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: 1, roughness: .3 });
  const pearl = shiny(C.pearl), lav = shiny(C.lav), mint = shiny(C.mint, { roughness: .4 }), pink = shiny(C.pink);
  const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
  const Cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, par = g, name) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); par.add(m); if (name) m.name = name; return m; };
  const pivot = (name, x, y, z, par = g) => { const p = new THREE.Group(); p.position.set(x, y, z); p.name = name; par.add(p); parts[name] = p; return p; };

  // legs: pivots at the hips so they can step and dance
  for (const s of [-1, 1]) {
    const leg = pivot(s < 0 ? 'legL' : 'legR', s * .07, .36, 0);
    add(Cap(.045, .14), lav, 0, -.1, 0, 1, 1, 1, leg);
    add(S(.04), pearl, 0, -.2, 0, 1, 1, 1, leg);                       // knee
    add(Cap(.04, .08), pearl, 0, -.27, 0, 1, 1, 1, leg);
    add(S(.06), pearl, 0, -.33, .02, 1, .7, 1.3, leg);                 // round boot
    add(new THREE.CylinderGeometry(.058, .058, .015, 24), pink, 0, -.355, .02, 1, 1, 1.3, leg);   // pink sole
  }
  // skirt and body
  const body = pivot('body', 0, .36, 0);
  add(new THREE.CylinderGeometry(.08, .15, .11, 32, 1, true), mint, 0, .02, 0, 1, 1, .9, body).material.side = THREE.DoubleSide;
  add(new THREE.TorusGeometry(.15, .012, 10, 40).rotateX(Math.PI / 2), pink, 0, -.035, 0, 1, 1, .9, body);
  add(S(.12), lav, 0, .15, 0, 1, 1.25, .85, body);                    // egg-shaped torso
  add(S(.07), pearl, 0, .15, .065, 1, 1.15, .5, body);                 // pearl tummy panel
  const heart = new THREE.Shape(); heart.moveTo(0, -.025); heart.bezierCurveTo(.035, 0, .025, .03, 0, .013); heart.bezierCurveTo(-.025, .03, -.035, 0, 0, -.025);
  const hm = new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), glow(C.pink));
  hm.position.set(0, .18, .1); body.add(hm); parts.heart = hm;
  add(new THREE.TorusGeometry(.055, .014, 10, 32).rotateX(Math.PI / 2), mint, 0, .29, 0, 1, 1, 1, body);   // collar
  // arms: pivots at the shoulders
  for (const s of [-1, 1]) {
    const arm = pivot(s < 0 ? 'armL' : 'armR', s * .125, .26, 0, body);
    add(S(.035), pearl, 0, 0, 0, 1, 1, 1, arm);
    add(Cap(.03, .09), pearl, 0, -.07, 0, 1, 1, 1, arm);
    add(new THREE.TorusGeometry(.031, .008, 8, 20).rotateX(Math.PI / 2), lav, 0, -.12, 0, 1, 1, 1, arm);
    const fore = pivot(s < 0 ? 'foreL' : 'foreR', 0, -.13, 0, arm);
    add(Cap(.028, .07), pearl, 0, -.05, 0, 1, 1, 1, fore);
    add(S(.04), pink, 0, -.11, 0, 1, 1.05, .9, fore);                   // mitten hand
    arm.rotation.z = s * .18;
  }
  // tail: a pearl curl with a heart at the tip
  const tail = pivot('tail', 0, .03, -.11, body);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(.02, -.02, -.1), new THREE.Vector3(.1, .04, -.16), new THREE.Vector3(.14, .14, -.12), new THREE.Vector3(.1, .2, -.06)]);
  add(new THREE.TubeGeometry(curve, 32, .016, 10), pearl, 0, 0, 0, 1, 1, 1, tail);
  const th = new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: .01, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 2 }), pink);
  th.position.set(.1, .21, -.06); th.scale.setScalar(1.3); tail.add(th);
  // head: a round pearl helmet with a dark glass face screen
  const head = pivot('head', 0, .33, 0, body);
  add(new THREE.CylinderGeometry(.03, .036, .1, 20), pearl, 0, 0, 0, 1, 1, 1, head);           // neck
  add(S(.17), pearl, 0, .17, 0, 1.08, 1, 1, head);
  const faceMat = faceTexture ? new THREE.MeshBasicMaterial({ map: faceTexture }) : new THREE.MeshPhysicalMaterial({ color: C.visor, roughness: .05, clearcoat: 1 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(.172, 40, 24, Math.PI * .5 - Math.PI * .3, Math.PI * .6, Math.PI * .3, Math.PI * .4), faceMat);
  face.rotation.y = 0; face.position.set(0, .17, .006); face.scale.set(1.08, 1, 1); head.add(face); parts.face = face;
  if (!faceTexture) {   // still face for the AR file: two big glowing eyes and a little smile
    for (const s of [-1, 1]) {
      add(S(.03), glow(C.mint), s * .06, .19, .163, 1, 1.25, .35, head);
      add(S(.011), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .06 - .01, .205, .172, 1, 1, .4, head);
      add(S(.016), glow(C.pink), s * .105, .14, .15, 1.4, .8, .3, head);
    }
    const sm = new THREE.Mesh(new THREE.TorusGeometry(.02, .005, 6, 16, Math.PI), glow(C.pink)); sm.rotation.z = Math.PI; sm.position.set(0, .13, .17); head.add(sm);
  }
  // soft cat ears with glowing mint insides, and pink headphone pods
  for (const s of [-1, 1]) {
    const ear = pivot(s < 0 ? 'earL' : 'earR', s * .11, .3, -.01, head); ear.rotation.z = -s * .32;
    add(new THREE.ConeGeometry(.065, .12, 24), lav, 0, .05, 0, 1, 1, .6, ear);
    add(new THREE.ConeGeometry(.04, .08, 20), glow(C.mint), 0, .04, .02, 1, 1, .35, ear);
    add(new THREE.CylinderGeometry(.05, .05, .04, 28).rotateZ(Math.PI / 2), pink, s * .185, .16, 0, 1, 1, 1, head);
  }
  g.userData.parts = parts;
  return g;
}
