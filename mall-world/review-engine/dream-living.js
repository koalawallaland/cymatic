// dream-living.js — the things a body does in a home (KT, 3 Dec 2026, after playing the preview:
// "we need a jump and sit function ... you need to be able to actually make coffee, sit at the desk etc").
//
//   · JUMP   Space, or the Jump button on a phone. The physics live in player.js (jump / lift).
//   · SIT    Walk up to a seat and press Use. You stay put and can look around. Push the stick, press Space,
//            or press Use again to get up. Seats are data (SEATS below): where you sit, which way you face,
//            how high the seat is, where you stand up to.
//   · THE DESK CHAIR swivels to face the screens when you sit in it. While you are in it, everything on the desk
//            is within reach (dream-morning.js reads player.seat.desk).
//   · A NOTE on the black wall by the bed, in KT's spirit (4 Dec). Use to read it.
//   · A PHOTO on the wall by the desk: an easter egg. Walk up to it and press Use.
//   · CHORES Tasks in dream-morning.js can now have steps (see STEPS). Making coffee is six small actions
//            instead of one tap; a few of them take a moment, and the kettle steams while you wait.
// Words here are Claude's placeholders for Astra.
import * as T from 'three';

const CX = 870;
// yaw: the way the player faces while seated (0 looks toward -z, like the rest of the engine).
export const SEATS = [
  { id: 'desk-chair', label: 'Sit at your desk', x: CX + 2.75, z: 3.26, yaw: Math.PI + .86, height: .55, exit: [CX + 2.75, 2.35], reach: 1.5, desk: true, swivel: 'Lilac wingback', swivelTo: .86 },
  { id: 'sofa', label: 'Sit on the sofa', x: CX - 2.69, z: .8, yaw: Math.PI / 2, height: .53, soft: true, exit: [CX - 3.5, .8], reach: 1.5 },
  { id: 'bed', label: 'Sit on the bed', x: CX + 4.24, z: -3.2, yaw: Math.PI / 2, height: .52, soft: true, exit: [CX + 3.6, -3.4], reach: 1.45 },
];

// Steps for chores, by task id. `wait` is seconds before the next step can be done; `fx` names an effect below.
export const STEPS = {
  kettle: [
    { label: 'Fill the kettle', say: 'Cold water, up to the line.', fx: 'fill' },
    { label: 'Switch the kettle on', say: 'It ticks. Then it starts to roar.', wait: 4.5, fx: 'boil', waiting: 'Heating…' },
    { label: 'Grind the beans', say: 'Twenty grams. Medium-fine.', wait: 2.2, fx: 'grind', waiting: 'Grinding…' },
    { label: 'Wet the grounds', say: 'Just enough to soak them. They swell and breathe out.', wait: 3, fx: 'bloom', waiting: 'Blooming…' },
    { label: 'Pour in slow circles', say: 'From the middle out, and back.', wait: 3.5, fx: 'pour', waiting: 'Dripping…' },
    { label: 'Take your mug', fx: 'take' },                                        // the last step finishes the task and says its own line
  ],
  stove: [
    { label: 'Cut a hole in the bread', say: 'A glass, pressed and twisted. Keep the rounds.', fx: 'tap' },
    { label: 'Butter the pan', say: 'Low heat. It foams and settles.', wait: 2, fx: 'sizzle', waiting: 'Melting…' },
    { label: 'Crack the eggs in', say: 'One in each hole. The rounds go in beside them.', wait: 4, fx: 'sizzle', waiting: 'Frying…' },
    { label: 'Plate it', fx: 'tap' },
  ],
};

export function mountLiving({ scene, player, morning, mobile }) {
  // ---- Jump button (phones). On a keyboard it is Space. ----
  const css = document.createElement('style');
  css.textContent = `#jump{position:fixed;z-index:6;right:max(18px,env(safe-area-inset-right));bottom:calc(max(20px,env(safe-area-inset-bottom)) + 96px);width:64px;height:64px;border-radius:50%;border:1px solid #9e8c9a;background:#24232dcc;color:#eee3df;font:600 12px system-ui;letter-spacing:.04em;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
  #jump:active{background:#eba9d0;color:#241c2e}#jump[hidden]{display:none}`;
  document.head.append(css);
  const jump = document.createElement('button'); jump.id = 'jump'; jump.type = 'button'; jump.textContent = 'Jump'; jump.hidden = true; jump.setAttribute('aria-label', 'Jump');
  jump.onpointerdown = e => { e.preventDefault(); player.jump(); }; document.body.append(jump);

  // ---- Small sounds, through the morning's own audio so volume and muting stay in one place ----
  const snd = morning.sound, tone = (hz, at, len, vol, type) => { try { if (snd.now !== undefined) snd.tone(hz, snd.now + at, len, vol, type); } catch {} };
  addEventListener('mallworld:jump', () => tone(240, 0, .09, .025, 'triangle'));
  addEventListener('mallworld:land', () => { tone(85, 0, .08, .05, 'sine'); tone(60, .02, .1, .04, 'triangle'); });
  addEventListener('mallworld:sit', () => { tone(110, 0, .16, .03, 'sine'); tone(82, .08, .2, .025, 'sine'); });
  addEventListener('mallworld:stand', () => tone(130, 0, .12, .02, 'sine'));

  // ---- Steam: a handful of soft puffs that rise and fade over whatever is hot ----
  const puffM = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .0, depthWrite: false });
  const puffs = Array.from({ length: 10 }, () => { const m = new T.Mesh(new T.SphereGeometry(.05, 8, 6), puffM.clone()); m.visible = false; scene.add(m); return { m, t: 9, x: 0, y: 0, z: 0 }; });
  let steamAt = null, steamFor = 0, steamClock = 0;
  const steam = (x, y, z, secs) => { steamAt = [x, y, z]; steamFor = secs; };
  const KETTLE = [CX - 1.2, 1.44, -4.5], DRIPPER = [CX - 1.83, 1.38, -4.5], PAN = [CX - 4, 1.08, -4.5];
  const fx = {
    fill() { for (let i = 0; i < 7; i++) tone(900 - i * 70, i * .07, .09, .018, 'sine'); },
    boil() { steam(...KETTLE, 5.5); for (let i = 0; i < 18; i++) tone(120 + i * 9, .3 + i * .22, .3, .012 + i * .001, 'triangle'); tone(1400, 4.3, .5, .02, 'sine'); },
    grind() { for (let i = 0; i < 26; i++) tone(180 + Math.random() * 260, i * .08, .07, .03, 'sawtooth'); },
    bloom() { steam(...DRIPPER, 3.4); for (let i = 0; i < 5; i++) tone(700 - i * 40, i * .12, .1, .014, 'sine'); },
    pour() { steam(...DRIPPER, 4.2); for (let i = 0; i < 30; i++) tone(520 + Math.sin(i * .8) * 90, i * .11, .1, .012, 'sine'); },
    take() { tone(880, 0, .12, .02, 'sine'); },
    tap() { tone(300, 0, .06, .03, 'triangle'); tone(220, .07, .08, .025, 'triangle'); },
    sizzle() { steam(...PAN, 4); for (let i = 0; i < 40; i++) tone(2400 + Math.random() * 2600, i * .09, .05, .006, 'square'); },
  };
  addEventListener('mallworld:step', e => fx[e.detail?.fx]?.());

  // ---- An easter egg (KT, 3 Dec 2026): a small framed photo from the nineties on the wall by the desk ----
  const PHOTO = { x: CX + 6.985, y: 1.45, z: 2.4, w: .3, h: .392 };
  { const g = new T.Group(); g.name = 'Framed photo, 1990s'; g.position.set(PHOTO.x, PHOTO.y, PHOTO.z); g.rotation.y = -Math.PI / 2; scene.add(g);
    const tex = new T.TextureLoader().load('./art/kt-90s.webp'); tex.colorSpace = T.SRGBColorSpace;
    const part = (w, h, d, color, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color, roughness: .6 })); m.position.z = z; g.add(m); };
    part(PHOTO.w + .09, PHOTO.h + .09, .03, '#cea065', .015); part(PHOTO.w + .05, PHOTO.h + .05, .012, '#fff3df', .034);   // brass frame, ivory mount
    const print = new T.Mesh(new T.PlaneGeometry(PHOTO.w, PHOTO.h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); print.position.z = .042; g.add(print); }
  let looked = 0;
  const PHOTO_LINES = ['An old photo. A shelf for everything, and everything on it.', 'The doll in the little bed has blue hair.', 'Same room, every time you look.'];   // [ph] for Astra
  morning.hooks.push(({ dist, home }) => home && !player.seat && !morning.alertOpen && dist(PHOTO.x - .6, PHOTO.z) < 1.2
    ? { label: 'Look at the photo', run: () => { morning.say(PHOTO_LINES[looked++ % PHOTO_LINES.length], 5); tone(660, 0, .5, .015, 'sine'); dispatchEvent(new CustomEvent('mallworld:photo')); } } : null);

  // ---- A note on the black wall by the bed (KT, 4 Dec 2026): something she saw and wanted to keep.
  // Claude's own wording of the idea in the post she sent; the post's text itself is not copied. ----
  const NOTE = { x: CX + 3.35, y: 1.42, z: -4.968, w: .3, h: .3 };
  const NOTE_TEXT = ['trees talk underground', 'whales sing', 'caterpillars become', 'butterflies', 'the moon pulls the sea', '', 'stay amazed'];
  { const c = document.createElement('canvas'); c.width = 320; c.height = 320; const g = c.getContext('2d');
    g.fillStyle = '#ffe98a'; g.fillRect(0, 0, 320, 320); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 300, 320, 20);
    g.fillStyle = '#120e16'; g.font = 'bold 27px "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive'; g.textBaseline = 'top';
    NOTE_TEXT.forEach((l, i) => { g.save(); g.translate(22, 26 + i * 38); g.rotate(-.02 + (i % 2) * .015); g.fillText(l, 0, 0); g.restore(); });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const note = new T.Mesh(new T.PlaneGeometry(NOTE.w, NOTE.h), new T.MeshLambertMaterial({ map: tex, emissive: '#3a3320', emissiveIntensity: .35 }));
    note.name = 'Note on the wall'; note.position.set(NOTE.x, NOTE.y, NOTE.z); note.rotation.z = .05; scene.add(note);
    const tape = new T.Mesh(new T.PlaneGeometry(.09, .03), new T.MeshStandardMaterial({ color: '#f2c6d6', transparent: true, opacity: .85 }));
    tape.position.set(NOTE.x + .01, NOTE.y + NOTE.h / 2 - .005, NOTE.z + .002); tape.rotation.z = -.12; scene.add(tape); }
  morning.hooks.push(({ dist, home }) => home && !player.seat && !morning.alertOpen && dist(NOTE.x, NOTE.z + .6) < .7
    ? { label: 'Read the note', run: () => { morning.say('Trees talk underground. Whales sing. Caterpillars become butterflies. The moon pulls the sea. Stay amazed.', 6); tone(520, 0, .4, .014, 'sine'); } } : null);

  // ---- Sitting ----
  const desk = SEATS.find(s=>s.desk), rest = {x:desk.x,z:desk.z,yaw:desk.yaw,exit:[...desk.exit]}; let scooted = false;
  const scoot = () => { if (player.seat !== desk) return; scooted = !scooted; player.yaw = scooted ? Math.PI : rest.yaw; };
  const swivels = new Map();   // seat id -> { object, home }
  const seatObject = s => { if (!s.swivel) return null; if (!swivels.has(s.id)) { const o = scene.getObjectByName(s.swivel); if (o) swivels.set(s.id, { o, home: o.rotation.y, x: o.position.x, z: o.position.z }); } return swivels.get(s.id) ?? null; };
  morning.hooks.push(({ dist, home }) => {
    if (!home || morning.alertOpen) return null;
    if (player.seat) return { label: 'Stand up', run: () => player.stand(), low: true };
    if (player.airborne) return null;
    const s = SEATS.map(s => [dist(s.x, s.z), s]).filter(a => a[0] < a[1].reach).sort((a, b) => a[0] - b[0])[0]?.[1];
    return s ? { label: s.label, run: () => { seatObject(s); player.sit(s); }, low: true } : null;
  });

  return {
    scoot, get scooted(){return scooted;}, seats: SEATS, steps: STEPS, jumpButton: jump, photo: PHOTO, note: NOTE,
    update(dt, active) {
      jump.hidden = !(mobile && active && !player.frozen);
      if (player.seat !== desk) scooted = false;
      const k = 1 - Math.exp(-7 * dt), swDesk = seatObject(desk);
      desk.x += ((scooted ? CX+4.81 : rest.x)-desk.x)*k; desk.z += ((scooted ? 3.39 : rest.z)-desk.z)*k;
      desk.yaw = scooted ? Math.PI : rest.yaw; desk.exit = [desk.x,rest.exit[1]];
      if (swDesk) { swDesk.o.position.x = swDesk.x + desk.x-rest.x; swDesk.o.position.z = swDesk.z + desk.z-rest.z; }
      if (player.seat === desk) { player.pos.x=desk.x; player.pos.z=desk.z; }
      // The desk chair turns to face the screens while you are in it, and back when you leave.
      for (const s of SEATS) { const sw = seatObject(s); if (!sw) continue; const want = player.seat === s ? (scooted ? 0 : s.swivelTo) : sw.home; sw.o.rotation.y += (want - sw.o.rotation.y) * (1 - Math.exp(-6 * dt)); }
      // Steam.
      steamClock += dt; if (steamFor > 0) { steamFor -= dt; if (steamClock > .14) { steamClock = 0; const p = puffs.find(p => p.t > 1.6); if (p) { p.t = 0; p.x = steamAt[0] + (Math.random() - .5) * .06; p.y = steamAt[1]; p.z = steamAt[2] + (Math.random() - .5) * .06; p.soft = steamAt[0] === PAN[0]; if (p.soft) p.z += .12; } } }
      for (const p of puffs) { if (p.t > 1.6) { p.m.visible = false; continue; } p.t += dt; const k = p.t / 1.6; p.m.visible = true; p.m.position.set(p.x + Math.sin(p.t * 3 + p.x * 40) * .03, p.y + k * .55, p.z); p.m.scale.setScalar(p.soft ? .4 + k : .6 + k * 1.8); p.m.material.opacity = (p.soft ? .16 : .34) * Math.sin(Math.PI * Math.min(1, k)); }
    },
  };
}
