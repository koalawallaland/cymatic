// dream-family.js — after the Event, KT wakes Sonny, they eat breakfast together, and they set up a pair of decks
// (KT, 25 Dec 2026). Sonny sleeps through the morning in the big bed. The radio on the desk waits until this is done.
//
//   wake  → at the bed. She sits up, gets down and follows to the kitchen.
//   cook  → at the stove, step by step. It is gas, so it still works: KT lights it with a match.
//   eat   → on the sofa, side by side, two plates on the low table.
//   decks → still on the sofa: KT's yellow one and Sonny's pink one, on the same channel. No towers, no grid.
//   done  → the radio is next. Later, once the scout has found the mall, Sonny waits for KT beside the car.
//
// createFamily keeps the steps and the save and knows nothing about three.js, so tests/mall-world-family.test.mjs can run it.
// Words are Claude's placeholders for Astra [ph].
export const FAMILY_KEY = 'mw-family-v1';
export const BEATS = ['wake', 'cook', 'eat', 'decks', 'done'];
export const COOK = [
  { label: 'Light the stove with a match', say: 'No clicking from the igniter. The gas still comes.', fx: 'tap', wait: 1.2, waiting: 'Lighting…' },
  { label: 'Cut two holes in the bread', say: 'A glass, pressed and twisted. She wants to keep the rounds.', fx: 'tap' },
  { label: 'Crack the eggs in', say: 'One for her, one for you.', fx: 'sizzle', wait: 3.2, waiting: 'Frying…' },
  { label: 'Plate it for two', say: 'Strawberries first. That’s the rule.', fx: 'tap' },
];
export const DECKS = [
  { label: 'Put both decks on the table', say: 'Yours is yellow. Hers is pink. They talk straight to each other: no towers, no grid.' },
  { label: 'Set them to the same channel', say: 'Two clicks to the left. Now hers.' },
  { label: 'Call Sonny on her deck', say: 'Sonny: “Mama! You’re in my hand!”' },
];
const GOALS = {
  wake: 'Sonny is still asleep in the big bed. Wake her up.',
  cook: 'The stove is gas, so it still works. Make breakfast for two.',
  eat: 'Sit on the sofa and eat with Sonny.',
  decks: 'The phones are dead. Set up a deck for each of you.',
};

// step: the opening's own step. Anyone already past the radio has a save from before Sonny was in the story, so she is up and ready.
// past: they are already further along by another road (the healed ground, the lift, the drive), whatever the radio says.
export function createFamily({ storage = null, step = 'contact', past = false } = {}) {
  let beat = 'wake', i = 0, had = false;
  try { const v = JSON.parse(storage?.getItem(FAMILY_KEY) || 'null'); if (v?.v === 1 && BEATS.includes(v.beat)) { beat = v.beat; had = true; } } catch {}
  if (step !== 'contact' || (past && !had)) beat = 'done';
  const save = () => { try { storage?.setItem(FAMILY_KEY, JSON.stringify({ v: 1, beat })); } catch {} };
  const list = () => beat === 'cook' ? COOK : beat === 'decks' ? DECKS : null;
  return {
    get beat() { return beat; }, get index() { return i; }, get done() { return beat === 'done'; }, get goal() { return GOALS[beat] ?? ''; },
    get now() { return list()?.[i] ?? null; }, get before() { return list()?.[i - 1] ?? null; },
    // One thing done. Returns the step that was finished, if this part has steps.
    next() { const l = list(), s = l?.[i] ?? null; if (beat === 'done') return null; if (l && i < l.length - 1) i++; else { beat = BEATS[BEATS.indexOf(beat) + 1]; i = 0; save(); } return s; },
    reset() { beat = 'wake'; i = 0; save(); },
  };
}

const BESIDE = { x: 870 - 3.2, y: .95, z: 1.68 };   // on the sofa KT turns a little toward Sonny
const SOFA_SHOT = { wide: { from: [870 - 5.55, 1.32, 2.15], at: [870 - 2.75, .74, 1.2] }, tall: { from: [870 - 5.35, 1.36, 1.55], at: [870 - 2.75, .7, 1.24] } };
const CX = 870, BED = [CX + 5.75, .57, -2.95], BY_BED = [CX + 3.5, -2.7], COOKING = [CX - 2.55, -3.25], BY_SOFA = [CX - 3.45, 1.68], SOFA = [CX - 2.84, 1.68];
const WAY = { kitchen: [[CX + 2.4, -1.6], [CX - 1.4, -2.2], COOKING], sofa: [[CX - 3.55, -1.6], [CX - 3.55, .1], BY_SOFA] };

export async function mountFamily({ scene, player, morning, street, relayDone = () => false, healed = () => false, further = () => false, below = () => false, talking = () => false }) {
  const [T, { createSonny }, { SEATS }, { chapterState }] = await Promise.all([import('three'), import('../daycare-sonny.js?v=night4'), import('@mall/dream-living'), import('../chapter-demo.js?v=web14')]);
  let store = null; try { store = globalThis.localStorage; } catch {}
  const fam = createFamily({ storage: store, step: morning.phase === 'limbo' ? morning.step : 'contact', past: morning.phase === 'limbo' && (chapterState() !== null || healed() || further()) });
  if (morning.phase === 'day') fam.reset();
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });

  // ---- Sonny ----
  const sonny = createSonny(), root = sonny.root; root.visible = false; scene.add(root);
  sonny.ready.catch(e => console.warn('Sonny did not load', e));   // the steps still work without her
  // Her colours are made for the bright daycare. In a dark flat she would glow white, so they come down here.
  const lids = [], skins = []; sonny.ready.then(() => root.traverse(o => { if (o.isMesh && o.material.isMeshToonMaterial) skins.push(o.material); if (o.morphTargetDictionary && 'blink' in o.morphTargetDictionary) lids.push(o); })).catch(() => {});
  // Her own blanket over her, so she is in the bed and not on it.
  const blanket = new T.Group(); blanket.position.set(BED[0], .56, BED[2]); scene.add(blanket);
  { const W = 1.05, L = 1.42, NX = 26, NZ = 30, g = new T.PlaneGeometry(W, L, NX, NZ); g.rotateX(-Math.PI / 2); const p = g.attributes.position;   // laid over her: high along her middle, flat at the edges, a few soft creases
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), v = z / L + .5, body = Math.exp(-((x / (.21 + .03 * Math.cos(v * 5))) ** 2)), end = Math.min(1, (1 - v) * 7); p.setY(k, .012 + body * (.255 - .07 * v) * end + .012 * Math.sin(x * 19 + z * 7) * Math.sin(z * 11) * (1 - body)); }
    g.computeVertexNormals(); const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#e9a3bb'; q.fillRect(0, 0, 128, 128); q.fillStyle = '#fff0e2'; for (const [x, y] of [[32, 32], [96, 96]]) { q.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, th = i * Math.PI / 5 - Math.PI / 2; q.lineTo(x + Math.cos(th) * r, y + Math.sin(th) * r); } q.fill(); }
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(5, 7); add(g, new T.MeshStandardMaterial({ map: tex, roughness: 1, side: T.DoubleSide }), 0, 0, -.31, blanket);
    const fold = add(new T.CapsuleGeometry(.045, .46, 6, 14), mat('#fff0e2', { roughness: 1 }), 0, .215, -1.0, blanket); fold.rotation.z = Math.PI / 2; fold.scale.set(1, 1, 1.5); }

  // ---- Two plates and two decks on the low table ----
  const table = new T.Group(); table.position.set(CX - 4.3, .327, .8); scene.add(table);
  const plates = [-.28, .38].map(z => { const p = new T.Group(); p.position.set(.12, 0, z); table.add(p); p.visible = false;
    add(new T.CylinderGeometry(.13, .12, .015, 22), mat('#f3b8cc'), 0, .008, 0, p); const eat = new T.Group(); p.add(eat);
    add(new T.BoxGeometry(.13, .02, .11), mat('#e0a84f'), -.02, .026, .01, eat); add(new T.SphereGeometry(.024, 10, 8), mat('#ff9d1c', { emissive: '#ff9d1c', emissiveIntensity: .3 }), -.02, .038, .01, eat).scale.y = .5;
    for (let k = 0; k < 3; k++) add(new T.ConeGeometry(.016, .03, 8), mat('#d9263b'), .075, .03, -.04 + k * .036, eat).rotation.z = Math.PI; p.userData.eat = eat; return p; });
  // What is in the pan while they cook: two slices with a hole, the rounds beside them, then the eggs.
  const pan = new T.Group(), eggs = new T.Group(); pan.position.set(CX - 4, 1.03, -4.5); pan.visible = false; scene.add(pan); pan.add(eggs);
  { const slice = new T.Shape(); slice.moveTo(-.09, -.09); slice.lineTo(.09, -.09); slice.lineTo(.09, .09); slice.lineTo(-.09, .09); slice.closePath(); const hole = new T.Path(); hole.absarc(0, 0, .042, 0, Math.PI * 2, true); slice.holes.push(hole);
    const bread = new T.ExtrudeGeometry(slice, { depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2, curveSegments: 20 }).rotateX(-Math.PI / 2), crust = mat('#d99a4a');
    for (const z of [-.115, .115]) { add(bread, crust, -.1, .004, z, pan); add(new T.CylinderGeometry(.041, .041, .022, 20), crust, .12, .014, z, pan); add(new T.CylinderGeometry(.041, .041, .02, 20), mat('#fff8ee', { roughness: .35 }), -.1, .017, z, eggs); add(new T.SphereGeometry(.022, 14, 10), mat('#ffa21f', { roughness: .25, emissive: '#ff8a00', emissiveIntensity: .35 }), -.1, .028, z, eggs).scale.y = .6; } }
  const decks = [['#d8ff3e', -.26], ['#ff8fc8', .4]].map(([c, z]) => { const g = new T.Group(); g.position.set(.13, .004, z); g.rotation.y = Math.PI / 2; table.add(g); g.visible = false;
    const shell = mat(c, { roughness: .25, emissive: c, emissiveIntensity: .18 }), lcd = mat('#0d1408', { emissive: c, emissiveIntensity: .1 });
    add(new T.BoxGeometry(.24, .02, .11), shell, 0, .01, 0, g); const lid = add(new T.BoxGeometry(.24, .1, .012), shell, 0, .07, -.055, g); lid.rotation.x = -.25; const s = add(new T.PlaneGeometry(.2, .07), lcd, 0, .071, -.047, g); s.rotation.x = -.25;
    add(new T.CylinderGeometry(.004, .004, .15, 6), mat('#d9d3df', { metalness: .8, roughness: .3 }), .1, .15, -.06, g); g.userData.lcd = lcd; return g; });

  // ---- Where she is, and what she is doing there ----
  let path = [], place = fam.beat === 'wake' || morning.phase !== 'limbo' ? 'bed' : fam.beat === 'cook' ? 'kitchen' : 'sofa', speed = 0, wait = 0, queue = [], said = 0, bites = 0;
  if (place === 'kitchen') root.position.set(COOKING[0], 0, COOKING[1]);
  const go = to => { path = WAY[to].map(p => [...p]); place = to; };
  const say = (...lines) => { let t = 0; said = 0; queue = lines.map(([text, secs]) => { const q = { at: t, text, secs }; t += secs; return q; }); };
  const tone = (...a) => { try { const s = morning.sound; s.tone(a[0], s.now + a[1], a[2], a[3], a[4]); } catch {} };
  const sofa = SEATS.find(s => s.id === 'sofa');
  const sit = (x, y, z, yaw) => { root.position.set(x, y - .72, z); root.rotation.set(0, yaw, 0); const f = -(y - .72); sonny.hold({ lean: .05, out: .16, legOut: .06, skirt: .5, look: 0, L: { hand: [.66, .24], foot: [f + .07, .36] }, R: { hand: [.66, .24], foot: [f + .07, .36] } }); };

  morning.hooks.unshift(({ dist, home }) => {
    if (morning.phase !== 'limbo' || morning.alertOpen || !home || fam.done) return null;
    if (fam.beat === 'wake') return player.seat || dist(...BY_BED) > 1.75 ? null : talking() ? { label: 'Sonny is stirring…', wait: true, run() {} } : { label: 'Wake Sonny', run() {
      fam.next(); root.rotation.set(0, 0, 0); root.position.set(BY_BED[0] + .2, 0, BY_BED[1] + .4); sonny.face('wide'); go('kitchen');
      say(['“Sonny. Wake up, baby. I’ve got you.”', 3.6], ['Sonny: “Mama? Why is it so dark?”', 3.6], ['“The power’s out. Are you hungry?”', 3.2], ['Sonny: “…Egg in a hole?”', 4]); } };
    if (fam.beat === 'cook') { if (player.seat || dist(CX - 4, -3.9) > 1.9) return null;
      if (wait > 0) return { label: fam.before?.waiting ?? '…', wait: true, run() {} };
      return { label: fam.now.label, run() { const s = fam.next(); wait = s.wait ?? 0; dispatchEvent(new CustomEvent('mallworld:step', { detail: { id: 'breakfast', fx: s.fx } })); queue = []; morning.say(s.say, 5); sonny.face('glad');
        if (fam.beat === 'eat') { for (const p of plates) p.visible = true; go('sofa'); } } }; }
    if (dist(sofa.x, sofa.z) > 2 && !player.seat) return null;
    if (player.seat && player.seat !== sofa) return null;
    if (fam.beat === 'eat') return player.seat ? wait > 0 ? { label: 'Eating…', wait: true, run() {} } : { label: bites ? 'Finish breakfast together' : 'Eat with Sonny', run() {
      wait = 3; tone(660, 0, .2, .02, 'sine');
      if (!bites++) { plates[0].userData.eat.scale.setScalar(.6); plates[1].userData.eat.scale.setScalar(.6); say(['Sonny: “Boba’s not scared, so I’m not scared.”', 3.8], ['“Me neither.”', 3]); }
      else { for (const p of plates) p.userData.eat.visible = false; fam.next(); say(['Sonny: “What if I can’t find you?”', 3.4], ['“Then you call me. I have an idea.”', 4]); } } }
      : { label: 'Sit down with Sonny', run() { player.sit(sofa); } };
    return player.seat ? { label: fam.now.label, run() {
      for (const p of plates) p.visible = false; const n = fam.index, s = fam.next(); for (const d of decks) d.visible = true;
      tone(440, 0, .12, .03, 'square'); if (n) tone(660, .12, .16, .03, 'square'); if (n === 2) tone(880, .28, .3, .03, 'square');
      if (n === 1) for (const d of decks) d.userData.lcd.emissiveIntensity = 1.1;
      if (fam.done) { sonny.face('glad'); say([s.say, 3.6], ['“Wherever you are, I’m on the other end.”', 4], ['Sonny: “Mama, mine’s picking up music. So is your radio.”', 6]); } else morning.say(s.say, 5); } }
      : { label: 'Sit down with Sonny', run() { player.sit(sofa); } };
  });

  let t = 0, readAt = -1, chapterBeat = null;
  return {
    get beat() { return fam.beat; }, get busy() { return morning.phase === 'limbo' && !fam.done; }, get place() { return place; }, root, sonny,
    objective: () => morning.phase === 'limbo' && !fam.done && !below() ? fam.goal : '',
    update(dt, active) {
      t += dt; if (active) { wait = Math.max(0, wait - dt); if (queue.length) { said += dt; while (queue.length && said >= queue[0].at) { const q = queue.shift(); morning.say(q.text, q.secs + .4); } } else said = 0; }
      const ph = morning.phase, asleep = place === 'bed' && (ph !== 'limbo' || fam.beat === 'wake'), beat = t - readAt > .5 || readAt < 0 ? (readAt = t, chapterBeat = chapterState()) : chapterBeat, atDaycare = ph === 'limbo' && beat !== null && beat !== 'drive';   // from the drop-off on, she is in her safe room at the mall
      const byCar = ph === 'limbo' && fam.done && !atDaycare && ((morning.step === 'powered' && relayDone()) || healed()) && !!street;
      player.view = null; const near = Math.abs(player.pos.x - CX) < 30 && Math.abs(player.pos.z) < 40; root.visible = near && !atDaycare; blanket.visible = near; blanket.scale.y = asleep ? 1 : .45; if (!near) return;
      player.view = player.seat === sofa && !fam.done && place === 'sofa' ? SOFA_SHOT : null;   // the two of them and the plates, from across the low table
      player.company = player.view ? BESIDE : null;
      pan.visible = ph === 'limbo' && fam.beat === 'cook' && fam.index > 1; eggs.visible = fam.index > 2;
      if (fam.beat !== 'eat') for (const p of plates) p.visible = false; else for (const p of plates) p.visible = true;
      if (fam.done) for (const d of decks) d.visible = !byCar && !atDaycare;
      const dim = ph === 'limbo'; for (const m of skins) { m.emissiveIntensity = byCar ? .2 : dim ? .05 : .16; m.color.setScalar(byCar ? .75 : dim ? .4 : .62); }
      speed = 0;
      if (asleep) { sonny.hold(null); sonny.face('open'); root.position.set(...BED); root.rotation.set(-Math.PI / 2, 0, 0); }
      else if (byCar) { sonny.hold(null); sonny.face('glad'); root.position.set(street.carSpot[0] + 1.5, .16, street.carSpot[1] - 2.35); root.rotation.set(0, Math.atan2(player.pos.x - root.position.x, player.pos.z - root.position.z), 0); }
      else if (path.length) { const p = path[0], dx = p[0] - root.position.x, dz = p[1] - root.position.z, d = Math.hypot(dx, dz), v = 1.5; sonny.hold(null); root.position.y = 0;
        if (d < .08) path.shift(); else { speed = v; const s = Math.min(d, v * dt) / d; root.position.x += dx * s; root.position.z += dz * s; const want = Math.atan2(dx, dz), a = Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y)); root.rotation.set(0, root.rotation.y + a * Math.min(1, dt * 9), 0); } }
      else if (place === 'sofa') sit(SOFA[0], .5, SOFA[1], -Math.PI / 2);
      else { const want = Math.atan2(player.pos.x - root.position.x, player.pos.z - root.position.z), a = Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y)); root.rotation.set(0, root.rotation.y + a * Math.min(1, dt * 4), 0); }
      sonny.update(t, dt, speed);
      if (asleep) for (const o of lids) o.morphTargetInfluences[o.morphTargetDictionary.blink] = 1;
    },
  };
}
