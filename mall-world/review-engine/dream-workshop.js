// dream-workshop.js — the séance workshop. Once your place has power, a card turns up on the Pomera with an old
// published design on it. You salvage the parts, assemble the instrument at the bench, and operate it without the grid.
// First instrument: the Spiritoscope. Historical note, kept separate from the story: Robert Hare, a chemist at the
// University of Pennsylvania, built dial-and-pulley devices he called spiritoscopes to test mediums, and published them in 1855.
// What the instrument says in the game is fiction and is labelled as fiction. Astra owns those words; [ph] marks Claude's placeholders.
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';
import { EYE } from '@mall/world';

export const WORKSHOP_COPY = {
  plate: {
    title: 'PLATE 01 · SPIRITOSCOPE',
    source: 'HISTORICAL · Robert Hare, published 1855',
    body: 'A wooden housing. A dial of letters. A cord over two pulleys, kept taut by a counterweight, so that the smallest movement of the board turns the pointer. The sitter cannot see the dial. It asks for no current.',
    needs: [['pulley', 'two pulleys and cord', 'hotel', 'Luggage carts have them. Dream Lobby.'], ['weight', 'a counterweight', 'toilets', 'Every cistern hides one. Toilet World.'],
      ['dial', 'an alphabet dial', 'tokyo', 'Someone was selling letters. Night Gallery.'], ['housing', 'a wooden housing', 'condo', 'The bottom of your own bookshelf.']],
  },
  door: 'No handle. It hums three notes, low to high, the ones the cartoon was singing. K opens your instrument.',   // [ph]
  doorOpen: 'The notes go into the wood. The door is simply open.',                                                      // [ph]
  taken: { pulley: 'Two brass pulleys and a length of waxed cord.', weight: 'A lead weight on a hook. Heavier than it looks.', dial: 'An enamel dial. The letters are in an order you do not recognise.', housing: 'A walnut drawer, dovetailed. It will do.' },   // [ph]
  built: 'It balances. The pointer rests between letters, waiting.',                                                    // [ph]
  // Astra, 2 Dec: the first contact is Robert Hare, unidentified at first, speaking as a fictionalised historical character. These three lines are hers.
  questions: [
    ['Who is there?', 'THE INSTRUMENT IS NOT THE SOURCE.'],
    ['How do I find you again?', 'COUNT THE INTERVALS BETWEEN THE DISTURBANCES.'],
    ['What do you need?', 'RESTORE THE GROUND BEFORE YOU RESTORE THE GATE.'],
  ],
  memorial: 'No questions. A light is kept. Stay as long as you like.',                                                  // [ph]
};
const CX = 870, WX = 960, WZ = 0;
export const workshopDestinations = { workshop: ['Séance workshop', WX, WZ + 1.5] };

export function mountWorkshop({ scene, world, player, morning, positions, pause, enter, keys = null, getResonance = () => 0, onCalm = () => {} }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const B = (...a) => world.box(...a);
  const st = { card: false, parts: [], built: false, asked: [], door: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem('mw-workshop') ?? '{}')); } catch {}
  if (new URLSearchParams(location.search).has('morning')) Object.assign(st, { card: false, parts: [], built: false, asked: [], door: false });
  const save = () => { try { localStorage.setItem('mw-workshop', JSON.stringify(st)); } catch {} };
  const tone = (...a) => morning.sound.tone(...a), now = () => morning.sound.now;

  // ---------- The room ----------
  const wall = surf(mat('#3b2c3a'), 'white_plaster_02', { size: 2.6, relief: .5 }), floor = surf(mat('#5a3f3a', { roughness: .5 }), 'herringbone_parquet', { size: 2.2, relief: .4 }), wood = surf(mat('#4a3328'), 'herringbone_parquet', { size: 3.4, picture: .8, relief: .2 }), velvet = surf(mat('#6d2748'), 'velour_velvet', { size: .6 }), brass = mat('#c9a45a', { metalness: .7, roughness: .3 });
  B(WX, -.12, WZ, 10.4, .24, 8.4, floor); B(WX, 3.1, WZ, 10.4, .2, 8.4, wall);
  B(WX, 1.5, WZ - 4.1, 10.4, 3, .2, wall, true); B(WX, 1.5, WZ + 4.1, 10.4, 3, .2, wall, true); B(WX - 5.1, 1.5, WZ, .2, 3, 8.4, wall, true); B(WX + 5.1, 1.5, WZ, .2, 3, 8.4, wall, true);
  B(WX, .45, WZ - 3.5, 4.6, .9, 1, wood, true); B(WX, .92, WZ - 3.5, 4.8, .06, 1.1, mat('#2e2019'));                 // the bench
  B(WX - 3.9, 1.1, WZ - 3.85, 1.6, 2.2, .3, wood, true); for (let i = 0; i < 4; i++) B(WX - 3.9, .35 + i * .5, WZ - 3.68, 1.45, .03, .05, brass);   // plate shelf
  B(WX + 3.6, .4, WZ - 3.5, 1.4, .8, .8, wood, true); B(WX + 3.6, .83, WZ - 3.5, 1.3, .06, .7, velvet);               // velvet-lined case
  B(WX, 1.05, WZ + 4.02, 1, 2.1, .08, mat('#8a6f63'));                                                               // the way back
  B(WX, .007, WZ - .4, 5, .012, 3.4, surf(mat('#4b2238'), 'velour_velvet', { size: .5, relief: .9 }));
  const lampM = mat('#ffd9a8', { emissive: '#ffb86b', emissiveIntensity: 1.6 }); add(new T.SphereGeometry(.14, 14, 10), lampM, WX, 2.35, WZ - 2.6); add(new T.CylinderGeometry(.006, .006, .65, 5), brass, WX, 2.75, WZ - 2.6);
  const glow = new T.PointLight('#ffc98a', 9, 11); glow.position.set(WX, 2.2, WZ - 2.2); scene.add(glow);
  const candleM = mat('#fff3d6', { emissive: '#ffcf8a', emissiveIntensity: .2 }); add(new T.CylinderGeometry(.03, .03, .14, 10), candleM, WX + 3.6, .93, WZ - 3.5);
  const flame = add(new T.SphereGeometry(.022, 8, 6), mat('#ffe9b0', { emissive: '#ffb347', emissiveIntensity: 0 }), WX + 3.6, 1.03, WZ - 3.5); flame.scale.y = 1.7;
  // The instrument, shown once assembled.
  const scope = new T.Group(); scope.position.set(WX, .95, WZ - 3.5); scope.visible = st.built; scene.add(scope);
  add(new T.BoxGeometry(.7, .16, .42), mat('#5b3a26', { roughness: .5 }), 0, .08, 0, scope);
  const dial = add(new T.CylinderGeometry(.24, .24, .03, 40), mat('#f6efe0', { roughness: .4 }), 0, .42, -.12, scope); dial.rotation.x = Math.PI / 2 - .25;
  add(new T.TorusGeometry(.24, .014, 8, 40), brass, 0, .42, -.105, scope).rotation.x = -.25;
  const pointer = new T.Group(); pointer.position.set(0, .42, -.1); pointer.rotation.x = -.25; scope.add(pointer); add(new T.BoxGeometry(.012, .2, .008), mat('#7a1d2b'), 0, .09, .02, pointer);
  for (const sx of [-1, 1]) { add(new T.CylinderGeometry(.006, .006, .3, 6), brass, sx * .3, .31, .1, scope); const p = add(new T.CylinderGeometry(.045, .045, .014, 16), brass, sx * .3, .46, .1, scope); p.rotation.z = Math.PI / 2; }
  add(new T.CylinderGeometry(.03, .04, .08, 10), mat('#5c5f66', { metalness: .5 }), .3, .22, .16, scope);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; add(new T.BoxGeometry(.008, .028, .004), mat('#2b2440'), Math.sin(a) * .2, .42 + Math.cos(a) * .2 * Math.cos(.25), -.103 - Math.cos(a) * .2 * Math.sin(.25), scope); }

  // ---------- Parts out in the world ----------
  const spot = { hotel: [-1.6, -2.4], toilets: [-1.6, -2.4], tokyo: [-1.8, -2.6], condo: null };
  const pickups = WORKSHOP_COPY.plate.needs.map(([key, name, where]) => {
    const p = where === 'condo' ? [CX - 1.35, 4.1] : [(positions[where]?.[0] ?? 0) + spot[where][0], (positions[where]?.[1] ?? 0) + spot[where][1]];
    const m = mat('#ffe7a8', { emissive: '#ffcf6b', emissiveIntensity: 1.1 }), o = add(new T.OctahedronGeometry(.13), m, p[0], where === 'condo' ? .35 : 1.05, p[1]);
    const ring = add(new T.TorusGeometry(.24, .012, 6, 24), m, p[0], where === 'condo' ? .35 : 1.05, p[1]); ring.rotation.x = Math.PI / 2; o.visible = ring.visible = false;
    return { key, name, x: p[0], z: p[1], o, ring };
  });
  // The door to the workshop, in the east wall of your place.
  const door = B(CX + 7.02, 1.05, .6, .1, 2.1, 1, mat('#6d4a5c')); const knob = add(new T.SphereGeometry(.04, 8, 6), brass, CX + 6.94, 1.02, .98); door.visible = knob.visible = false;

  // The workshop door is a tone lock: 110, 220, 330 — the 14th, 28th and 42nd multiples of 7.83.
  keys?.addLock({ at: [CX + 6.3, .6], range: 2.6, seq: [14, 28, 42], hint: 'the door is listening', open: () => st.door || !st.card || morning.phase !== 'limbo', onOpen: () => { st.door = true; save(); morning.say(WORKSHOP_COPY.doorOpen, 6); } });
  // ---------- The card on the Pomera, and the instrument's dialog ----------
  const dlg = document.createElement('dialog'); dlg.id = 'workshop';
  dlg.innerHTML = `<style>#workshop{width:min(94vw,440px);color:#2c3320;background:#cfe0c0;border:3px solid #7d8f5e;border-radius:14px;padding:14px;font:13px/1.5 ui-monospace,Menlo,monospace;box-shadow:0 0 0 3px #d8ff3e55}
    #workshop::backdrop{background:#0b0c08cc}#workshop h2{font:700 14px ui-monospace,Menlo,monospace;letter-spacing:.12em;margin:0 0 2px}#workshop small{display:block;color:#55633a;letter-spacing:.08em;margin-bottom:8px}
    #workshop ul{list-style:none;padding:0;margin:8px 0}#workshop li{padding:2px 0}#workshop li.have{opacity:.5;text-decoration:line-through}#workshop li i{display:block;font-style:normal;color:#55633a;font-size:11px}
    #workshop button{font:inherit;color:#cfe0c0;background:#2c3320;border:0;border-radius:9px;padding:8px 11px;margin:4px 4px 0 0}#workshop button.soft{background:#7d8f5e}#workshop button[disabled]{opacity:.4}
    #workshop canvas{position:static;inset:auto;width:100%;aspect-ratio:1.6;background:#f6efe0;border-radius:10px;display:block}#workshop #ws-out{min-height:3.2em;margin:8px 0;padding:8px;background:#2c3320;color:#d8ff3e;border-radius:8px;letter-spacing:.1em}
    #workshop.story{background:#f3e6d6;border-color:#a8845e;color:#3a2a1e;box-shadow:0 0 0 3px #c9a45a55}#workshop.story small{color:#8a6a45}#workshop.story button{background:#3a2a1e;color:#f3e6d6}#workshop.story button.soft{background:#a8845e}#workshop.story #ws-out{background:#3a2a1e;color:#ffe2b0}</style><div id="ws-body"></div>`;
  document.body.append(dlg); const body = dlg.querySelector('#ws-body');
  let raf = 0, spell = null, calm = 0;
  const close = () => { if (!dlg.open) return; cancelAnimationFrame(raf); spell = null; calm = 0; dlg.close(); enter?.(); };
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
  function showCard() {
    st.card = true; save(); dlg.className = ''; const P = WORKSHOP_COPY.plate;
    body.innerHTML = `<h2>SD · 1 FILE</h2><small>POMERA DM250 · card read</small><h2>${P.title}</h2><small>${P.source}</small><p>${P.body}</p><ul>${P.needs.map(([k, n, , hint]) => `<li class="${st.parts.includes(k) ? 'have' : ''}">${st.parts.includes(k) ? '■' : '□'} ${n}<i>${hint}</i></li>`).join('')}</ul><p>${st.built ? 'Assembled. It is on the bench.' : 'Assemble it at the bench. There is a door in your east wall now.'}</p><button id="ws-close">Eject</button>`;
    body.querySelector('#ws-close').onclick = close; pause?.(); dlg.showModal(); tone(880, now() + .02, .08, .03, 'square'); tone(1320, now() + .12, .1, .03, 'square');
  }
  function showScope() {
    dlg.className = 'story'; const Q = WORKSHOP_COPY.questions;
    body.innerHTML = `<h2>SPIRITOSCOPE</h2><small>STORY MODE · what it spells is fiction · no grid power in use</small><canvas id="ws-dial" width="400" height="250" aria-hidden="true"></canvas><div id="ws-out" aria-live="polite"></div>
      <div id="ws-q">${Q.map((q, i) => `<button data-q="${i}">${q[0]}</button>`).join('')}</div><button class="soft" id="ws-calm">Sit with them</button><button class="soft" id="ws-close">Step back</button>`;
    const cv = body.querySelector('#ws-dial'), g = cv.getContext('2d'), out = body.querySelector('#ws-out'); let angle = 0, target = 0, shown = '';
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const draw = t => { raf = requestAnimationFrame(draw); angle += (target - angle) * .12;
      g.fillStyle = calm ? '#201722' : '#f6efe0'; g.fillRect(0, 0, 400, 250);
      if (calm) { const f = 1 + Math.sin(t / 300) * .08; g.fillStyle = '#ffcf8a22'; g.beginPath(); g.arc(200, 130, 90 * f, 0, 7); g.fill(); g.fillStyle = '#fff3d6'; g.fillRect(193, 140, 14, 60); g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(200, 128, 7 * f, 15 * f, 0, 0, 7); g.fill(); return; }
      g.strokeStyle = '#c9a45a'; g.lineWidth = 6; g.beginPath(); g.arc(200, 125, 108, 0, 7); g.stroke(); g.fillStyle = '#3a2a1e'; g.font = '15px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 - Math.PI / 2; g.fillText(letters[i], 200 + Math.cos(a) * 90, 125 + Math.sin(a) * 90); }
      g.save(); g.translate(200, 125); g.rotate(angle); g.fillStyle = '#7a1d2b'; g.beginPath(); g.moveTo(-4, 8); g.lineTo(0, -74); g.lineTo(4, 8); g.fill(); g.restore(); g.fillStyle = '#c9a45a'; g.beginPath(); g.arc(200, 125, 7, 0, 7); g.fill();
      if (spell && t > spell.next) { const ch = spell.text[spell.i++];
        if (ch === undefined) { spell = null; for (const b of body.querySelectorAll('#ws-q button')) b.disabled = false; }
        else { spell.next = t + (ch === ' ' ? 180 : 330); const clear = Math.random() * 100 < 60 + getResonance() * .4 + ((window.MallWorldState?.gear ?? {}).clarity ?? 0), idx = letters.indexOf(ch);   // low resonance: letters arrive but some cannot be read
          if (idx >= 0) { target = idx / 26 * Math.PI * 2; pointer.rotation.z = -target; tone(clear ? 440 + idx * 9 : 180, now() + .02, .09, .02, 'triangle'); }
          shown += idx >= 0 && !clear ? '·' : ch; out.textContent = shown; } } };
    for (const b of body.querySelectorAll('#ws-q button')) b.onclick = () => { calm = 0; const i = +b.dataset.q; if (!st.asked.includes(i)) { st.asked.push(i); save(); } shown = ''; out.textContent = ''; spell = { text: Q[i][1], i: 0, next: 0 }; for (const x of body.querySelectorAll('#ws-q button')) x.disabled = true; };
    body.querySelector('#ws-calm').onclick = () => { calm = 1; spell = null; out.textContent = WORKSHOP_COPY.memorial; for (const x of body.querySelectorAll('#ws-q button')) x.disabled = false; tone(220, now() + .05, 9, .03, 'sine'); tone(330, now() + .05, 9, .02, 'sine'); onCalm(); };
    body.querySelector('#ws-close').onclick = close; pause?.(); dlg.showModal(); raf = requestAnimationFrame(draw);
  }
  const go = (x, z, yaw) => { player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = 0; };

  morning.hooks.push(({ dist, home }) => {
    if (morning.phase !== 'limbo') return null;
    const inShop = Math.abs(player.pos.x - WX) < 5.2 && Math.abs(player.pos.z - WZ) < 4.2, unlocked = morning.step === 'powered';
    if (home && unlocked && dist(CX + 3.6, 3.0) < 1.6) return { label: st.card ? 'Read the card again' : 'Read the card on the Pomera', run: showCard };
    if (home && st.card && dist(CX + 6.3, .6) < 1.5) return st.door || !keys ? { label: 'Go to the workshop', run: () => go(WX, WZ + 2.9, 0) }
      : { label: 'Listen at the door', run: () => { morning.say(WORKSHOP_COPY.door, 6); for (const [i, hz] of [110, 220, 330].entries()) morning.sound.tone(hz, morning.sound.now + .2 + i * .9, 1.2, .02, 'sine'); } };
    if (inShop && dist(WX, WZ + 3.6) < 1.4) return { label: 'Back to your place', run: () => go(CX + 5.9, .6, Math.PI / 2) };
    if (inShop && dist(WX, WZ - 2.5) < 1.7) {
      if (st.built) return { label: 'Operate the Spiritoscope', run: showScope };
      const n = st.parts.length;
      return n < pickups.length ? { label: `Bench · ${n} of ${pickups.length} parts`, run: () => morning.say(st.card ? 'The plate lists what is missing. It is on the card.' : 'An empty bench, and a shelf for plates.', 4) }
        : { label: 'Assemble the Spiritoscope', run: () => { st.built = true; save(); scope.visible = true; morning.say(WORKSHOP_COPY.built, 6); for (const [i, hz] of [330, 220, 110].entries()) tone(hz, now() + .1 + i * .5, 2.4, .04, 'sine'); } };
    }
    if (st.card && !st.built) for (const p of pickups) if (!st.parts.includes(p.key) && dist(p.x, p.z) < 2.1) return { label: 'Take ' + p.name, run: () => { st.parts.push(p.key); save(); morning.say(WORKSHOP_COPY.taken[p.key], 5); tone(660, now() + .02, .5, .04, 'sine'); } };
    return null;
  });

  return {
    get built() { return st.built; }, get card() { return st.card; }, get parts() { return [...st.parts]; }, get door() { return st.door; }, pickups, showCard, showScope, close,
    update(dt, time, quiet) {
      const on = morning.phase === 'limbo' && st.card;
      door.visible = on; knob.visible = on && st.door;                                  // the handle only exists once the door has been sung open
      for (const p of pickups) { const show = on && !st.built && !st.parts.includes(p.key); p.o.visible = p.ring.visible = show; if (show && !quiet) { p.o.rotation.y = time * 1.4; p.o.position.y += Math.sin(time * 2 + p.x) * .0008; } }
      glow.visible = Math.abs(player.pos.x - WX) < 30;                                    // a light that is nowhere near you should not cost anything
      flame.material.emissiveIntensity = quiet ? 1.6 : 1.6 + Math.sin(time * 11) * .5; if (!quiet) lampM.emissiveIntensity = 1.6 + Math.sin(time * 1.3) * .08;
      if (scope.visible && !dlg.open && !quiet) pointer.rotation.z = Math.sin(time * .6) * .08;
    },
  };
}
