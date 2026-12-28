// dream-morning.js — the start of the game. A normal morning at KT's place, then an earthquake
// and an explosion, a vague phone alert, and the same room in its limbo version.
// Also owns the signal strip (car, deck, cell, wifi, grid, radio) that stays on screen for the whole game.
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';
import { furnishApartment } from '../../desk/mall-world/apartment.js?v=sonny1';
import { EYE } from '@mall/world';
import { mountGacha } from '@mall/dream-gacha';
import { STEPS, SEATS } from '@mall/dream-living';
import { buildBoba } from './dream-boba.js?v=night4';   // relative, so a stale import map cannot break the page

// The Schumann resonance: the electromagnetic pulse of the cavity between the ground and the ionosphere,
// kept ringing by lightning. Its fundamental is the base of everything tuned in this game: 110 Hz is its 14th multiple.
export const FIELD_HZ = 7.83;

const CX = 870, CZ = 0;
export const morningDestinations = { condo: ['Koalawallaland · My place', CX, CZ] };

// Words that Astra owns live here so they can be edited in one place.
export const COPY = {
  // Alert text and the field's first words are Astra's (2026-11-30). No agency, no follow-up, no explanation.
  alert: ['Emergency Alert', 'An earthquake and explosion have been reported in your area.', 'The relationship between these events remains undetermined.', 'Remain indoors. Limit travel. Await further instructions.'],
  field: 'Three tones rise out of the static. Then a voice, in pieces: "You are not where you were. Find the fundamental."',
  fieldTones: [110, 220, 330],                               // the dryer, the mirror, the elevator — heard together for the first time
  objective: 'POWER YOUR PLACE',
  // The first séance. Placeholder wording for Astra to rewrite; the engineering in it is true to a 2021 Model Y:
  // it cannot export power through the charge port, so the way in is an inverter on the low-voltage system, kept under about 2 kW.
  seance: [
    ['How do I bring the power back?', 'NOT THROUGH THE CHARGE PORT. YOUR CAR WAS BUILT TO TAKE, NOT TO GIVE. GO IN THROUGH THE SMALL BATTERY, UNDER THE BACK SEAT. STAY UNDER TWO KILOWATTS.'],
    ['What do I need?', 'AN INVERTER. A SHORT HEAVY CABLE. THE SHORTER THE BETTER. A FUSE, SO THAT IT FAILS BEFORE YOU DO.'],
    ['Where are they?', 'LISTEN FOR THEM ON THE PLATE. THE INVERTER RINGS AT {tokyo} HZ. THE CABLE AT {airport}. THE FUSE AT {hotel}. EACH IS INSIDE A CAPSULE MACHINE. THE MACHINES DO NOT GIVE YOU WHAT YOU WANT FIRST.'],
    ['What is underneath the fundamental?', 'THE GROUND HAS A PULSE. SEVEN POINT EIGHT THREE. LIGHTNING KEEPS IT GOING. YOUR TONE IS ITS FOURTEENTH. EVERYTHING HERE IS A MULTIPLE.'],
  ],
  powered: 'The inverter hums at sixty. One lamp, the fridge, the desk. The car thinks a door has been left open.',
};
const PARTS = [['tokyo', 'inverter'], ['airport', 'cable'], ['hotel', 'fuse']];   // not Toilet World: E already means Listen there

// KT, 21 Dec: the first minutes go wake up → radio, water, garden, shoes → Boba's walk. The props for the four
// small chores are built in dream-wake.js, which also owns the waking, the keys and the off-colour street.
export const WAKE_TASKS = ['radio', 'purifier', 'garden', 'shoes'];
const ALL_TASKS = [
  { id: 'radio', label: 'Turn on the radio', at: [CX + 3.6, 2.2], say: 'FM 89.9. The host is mid-sentence, as if you had only blinked.' },
  { id: 'purifier', label: 'Turn the water purifier knob', at: [CX - 5.8, -1.55], say: 'A click, then the slow drip into the jug.' },
  { id: 'garden', label: 'Switch on the garden', at: [CX - 5.8, -2.7], say: 'The grow light comes up. The basil leans toward it like it always does.' },
  { id: 'shoes', label: 'Put on your shoes', at: [CX - 5.4, 4.0], say: 'Shoes. Boba is already on his feet.' },
  { id: 'door', label: 'Take Boba out', at: [CX - 4, 4.3], say: 'Out and back. Marine layer, wet sidewalks. He stops at every hedge.', after: WAKE_TASKS },
  { id: 'kettle', label: 'Make pour-over', at: [CX - 1.5, -3.9], say: 'Bloom. Wait. Pour in slow circles. The whole place smells like coffee.', after: ['door'] },
  { id: 'pc', label: 'Email and projects', at: [CX + 4.6, 3.0], say: 'Eleven emails. Two that matter. The render finished overnight.', after: ['kettle'] },
  { id: 'speaker', label: 'Put on a playlist', at: [CX + 3.2, 3.0], say: 'Something soft to work to.', after: ['kettle'] },
  { id: 'news', label: 'Check the news', at: [CX + 6.1, 3.0], say: 'A small swarm offshore, nothing felt. Scheduled utility maintenance downtown.', after: ['kettle'] },
  { id: 'sculpts', label: 'Sculpts and notes', at: [CX + 2.1, 3.0], say: 'The left ear is too thick. You write it down before you forget.', after: ['kettle'] },
  { id: 'stove', label: 'Make breakfast', at: [CX - 4, -3.9], say: 'Egg in a hole. The cut-outs get toasted too.', after: ['pc', 'speaker', 'news', 'sculpts'] },
  { id: 'eat', label: 'Eat at your desk', at: [CX + 4.6, 3.0], say: 'Strawberries first.', after: ['stove'] },
];
// KT, 25 Dec: in the full game breakfast comes after the Event, with Sonny (dream-family.js), and the Event comes when the drone is built.
// The short public preview keeps its own morning.
const TASKS = globalThis.document?.getElementById('preview-end') ? ALL_TASKS : ALL_TASKS.filter(t => t.id !== 'stove' && t.id !== 'eat');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// The event, in seconds: the light, the blow a breath and a half later, the alert, and when limbo may begin.
export const EVENT = { flash: 5, hit: 6.4, alert: 12.2, limbo: 15.5 };
export function mountMorning({ scene, world, player, camera, mobile, travel, pause, enter, positions = {}, getHz = () => 0, isDriving = () => false, street = null, blockLit = () => false }) {
  const B = world.box;
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const lit = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  let saved = null, step = 'contact', pulls0 = 0, spent0 = 0; const got = new Set();
  try { if (new URLSearchParams(location.search).has('morning')) localStorage.removeItem('mw-opening'); const raw = localStorage.getItem('mw-opening'); if (raw) { const o = raw === 'limbo' ? {} : JSON.parse(raw); saved = 'limbo'; step = o.step ?? 'contact'; for (const g of o.got ?? []) got.add(g); pulls0 = o.pulls ?? 0; spent0 = o.teeth ?? 0; } } catch {}
  // The site's observatory already records the measured resonance every two hours. Use today's reading when it is there;
  // the tuning of the world stays on the nominal 7.83.
  let fieldNow = FIELD_HZ, fieldLive = false;
  fetch('../observatory/data/planetary-ecg.json').then(r => r.ok ? r.json() : null).then(d => { const f = d?.samples?.at(-1)?.frequencies?.F1; if (f > 6 && f < 10) { fieldNow = f; fieldLive = true; } }).catch(() => {});
  let purse = null, deckLife = 1, gacha = null; const save = () => { try { localStorage.setItem('mw-opening', JSON.stringify({ step, got: [...got], pulls: gacha?.pulls ?? pulls0, teeth: gacha?.spent ?? spent0 })); } catch {} };
  let phase = saved === 'limbo' ? 'limbo' : 'day', eventT = -1, alertShown = false, alertOpen = false, wantUse = false, limboT = saved === 'limbo' ? 99 : 0;
  const done = new Set(), sig = { car: 82, deck: 96, cell: 4, wifi: 1, grid: 1, radio: 'FM 89.9' };
  if (phase === 'limbo') Object.assign(sig, { cell: 0, wifi: 0, grid: 0, radio: 'AM ··· 110 220 330' });   // returning players come back to the dead signals
  // A returning player with drone progress (a tray already brought up) has done the four small things before; only Boba's walk repeats.
  try { if (phase === 'day' && JSON.parse(localStorage.getItem('mw-morning-sidequests-v1') || 'null')?.caches?.length) WAKE_TASKS.forEach(id => done.add(id)); } catch {}
  // What you've already done this morning is kept, so a reload (or a phone that drops the page) doesn't send you back to the radio.
  const DAY_KEY = 'mw-morning-done';
  try { if (new URLSearchParams(location.search).has('morning')) localStorage.removeItem(DAY_KEY); if (phase === 'day') for (const id of JSON.parse(localStorage.getItem(DAY_KEY) || '[]')) done.add(id); } catch {}

  // ---- The condo: a made-up layout, not a real floor plan ----
  const wallM = surf(mat('#efe6e2'), 'white_plaster_02', { size: 2.6, picture: .4, relief: .35 }), floorM = surf(mat('#b9a08c', { roughness: .5 }), 'herringbone_parquet', { size: 2.2, relief: .35 }), wood = mat('#3a302c'), white = mat('#f6f2ee');
  B(CX, -.12, CZ, 14.4, .24, 10.4, floorM); B(CX, 3.1, CZ, 14.4, .2, 10.4, wallM);
  B(CX, 1.5, -5.1, 14.4, 3, .2, wallM, true); B(CX, 1.5, 5.1, 14.4, 3, .2, wallM, true); B(CX + 7.1, 1.5, CZ, .2, 3, 10.4, wallM, true);
  B(CX - 7.1, .45, CZ, .2, .9, 10.4, wallM, true); B(CX - 7.1, 2.75, CZ, .2, .5, 10.4, wallM); B(CX - 7.1, 1.7, -4.2, .2, 1.6, 2, wallM, true); B(CX - 7.1, 1.7, 4.2, .2, 1.6, 2, wallM, true);
  const windowM = lit('#ffe9c4', .9), pane = B(CX - 7, 1.7, CZ, .06, 1.6, 6.4, windowM, true);   // just inside the wall, in front of the edges of next door's shop fronts
  B(CX - 4, 1.05, 5.02, 1, 2.1, .08, mat('#8a6f63'));                                         // front door
  B(CX + 5.2, .14, -3.4, 2.2, .28, 3, mat('#1d1b20'), true); B(CX + 5.2, .37, -3.4, 2.1, .2, 2.9, white);   // bed: low, like KT's. Bedding, pillows and lamps are in dream-condo.js
  B(CX - 3.4, .45, -4.55, 6.6, .9, .9, white, true); B(CX - 3.4, .92, -4.55, 6.7, .05, 1, mat('#55505c'));                                                     // kitchen counter
  B(CX - 4, .96, -4.55, 1.1, .04, .8, mat('#17171c'));                                                                                                          // cooktop
  const pan = B(CX - 4, 1.0, -4.5, .5, .05, .5, mat('#4a3a3a'));
  const apartment = furnishApartment({ scene, world, cx: CX });
  const { mug } = apartment;
  // Desk along the south wall, set up the way the photos show it.
  B(CX + 4.25, .72, 4.35, 6, .06, 1.3, wood, true); for (const dx of [-2.8, 2.8]) B(CX + 4.25 + dx, .35, 4.35, .08, .7, 1.2, wood);
  B(CX + 6.9, .45, 4.3, .22, .9, .5, mat('#1b1b22'));                                                                                                          // tower
  B(CX + 3.2, .9, 4.7, .22, .3, .2, mat('#2a2a33'));                                                                                                           // speaker
  for (const [dx, c] of [[0, '#f0b9cf'], [.22, '#cfe3b0'], [.42, '#f7d9a8']]) add(new T.DodecahedronGeometry(.08), mat(c), CX + 1.95 + dx, .84, 4.55);          // sculpts
  B(CX + 2.2, .765, 4.15, .3, .03, .22, mat('#d8c6ee')); B(CX + 2.55, .765, 4.2, .24, .03, .2, mat('#f3e2a8'));                                                // notebooks
  const drum = add(new T.CylinderGeometry(.09, .09, .26, 16), white, CX + 1.6, .86, 4.75); drum.rotation.z = Math.PI / 2;
  // The seismograph's paper: a printed grid and the line the needle leaves. The paper rolls away from the pen (top of the drum, a quarter of the way round).
  const paper = document.createElement('canvas'); paper.width = 512; paper.height = 192; const pen = paper.getContext('2d'), paperT = new T.CanvasTexture(paper); paperT.colorSpace = T.SRGBColorSpace; let penY = 96;
  const grid = (x, w) => { pen.fillStyle = '#fbf3ea'; pen.fillRect(x, 0, w, 192); pen.fillStyle = '#e9a9bd'; for (let y = 12; y < 192; y += 24) pen.fillRect(x, y, w, 1); };
  const roll = (px, amp) => { pen.drawImage(paper, 128, 0, 384 - px, 192, 128 + px, 0, 384 - px, 192); grid(128, px); const y = 96 + (Math.random() - .5) * 2 * amp; pen.strokeStyle = '#8c1f3f'; pen.lineWidth = 2.6; pen.beginPath(); pen.moveTo(128 + px, penY); pen.lineTo(128 + px * .4, y); pen.lineTo(128, penY = 96 + (Math.random() - .5) * 2 * amp); pen.stroke(); paperT.needsUpdate = true; };
  grid(0, 512); for (let i = 0; i < 130; i++) roll(3, 2.5); drum.material = new T.MeshStandardMaterial({ map: paperT, roughness: .85 }); const brass = mat('#b08a4a', { metalness: .6, roughness: .35 });
  for (const s of [-1, 1]) { add(new T.BoxGeometry(.018, .2, .16), brass, CX + 1.6 + s * .15, .85, 4.75); add(new T.CylinderGeometry(.03, .03, .02, 14), brass, CX + 1.6 + s * .165, .86, 4.75).rotation.z = Math.PI / 2; } add(new T.BoxGeometry(.36, .025, .26), wood, CX + 1.6, .76, 4.72);
  const needle = add(new T.BoxGeometry(.012, .012, .2), mat('#c0392b'), CX + 1.6, .97, 4.68);                                                                  // seismograph
  // Miffy-style lamp: rechargeable, so it stays on after the power goes.
  const lamp = new T.Group(); lamp.position.set(CX + 5.5, .75, 4.6); scene.add(lamp);
  const lampM = lit('#fff0cf', 1.1);
  add(new T.SphereGeometry(.13, 16, 12), lampM, 0, .34, 0, lamp); add(new T.CylinderGeometry(.09, .13, .22, 14), lampM, 0, .12, 0, lamp);
  for (const sx of [-1, 1]) add(new T.CapsuleGeometry(.035, .2, 4, 8), lampM, sx * .06, .58, 0, lamp);
  const lampGlow = new T.PointLight('#ffe2b0', 2.2, 5); lampGlow.position.set(CX + 5.5, 1.2, 4.3); scene.add(lampGlow);
  // The cyberdeck: Pomera DM250, crystal neon yellow, with the receiver mod showing through the shell.
  const deck = new T.Group(); deck.position.set(CX + 3.6, .77, 4.1); scene.add(deck);
  const shell = new T.MeshPhysicalMaterial({ color: '#d8ff3e', transparent: true, opacity: .55, roughness: .15, transmission: .4, emissive: '#b6e61f', emissiveIntensity: .25 });
  add(new T.BoxGeometry(.3, .018, .13), shell, 0, .01, 0, deck); const lid = add(new T.BoxGeometry(.3, .012, .13), shell, 0, .075, .08, deck); lid.rotation.x = -1.15;
  const lcdM = lit('#cfe0c0', .15), lcd = add(new T.PlaneGeometry(.25, .09), lcdM, 0, .078, .072, deck); lcd.rotation.x = -1.15 + Math.PI; lcd.rotation.y = Math.PI;
  add(new T.BoxGeometry(.08, .006, .04), mat('#1f7a4a', { emissive: '#1f7a4a', emissiveIntensity: .4 }), .08, .012, .02, deck);                              // receiver board
  const deckGlow = new T.PointLight('#d8ff3e', 0, 3.5); deckGlow.position.set(CX + 3.6, 1.1, 3.9); scene.add(deckGlow);
  const ceil = [new T.PointLight('#ffe7cc', 8, 12), new T.PointLight('#ffe7cc', 8, 12)]; ceil[0].position.set(CX - 3, 2.2, 0); ceil[1].position.set(CX + 4, 2.2, 1);   // lower and softer: at 2.7 they burned the ceiling white scene.add(...ceil);
  const fire = new T.PointLight('#ff6f9f', 0, 14); fire.position.set(CX - 6.4, 1.8, 0); scene.add(fire);
  // Breakfast, as photographed: egg in a hole in a square pan, the cut-outs toasted beside it.
  const food = new T.Group(); food.visible = false; scene.add(food);
  const toast = mat('#e0a84f'), yolk = lit('#ff9d1c', .5);
  for (const dz of [-.11, .11]) { add(new T.BoxGeometry(.2, .03, .17), toast, CX - 4.06, 1.045, -4.5 + dz, food); add(new T.SphereGeometry(.035, 10, 8), yolk, CX - 4.06, 1.065, -4.5 + dz, food).scale.y = .5; }
  for (const dz of [-.1, .1]) { const c = add(new T.CylinderGeometry(.05, .05, .025, 12), toast, CX - 3.86, 1.04, -4.5 + dz, food); for (const s of [-1, 1]) add(new T.ConeGeometry(.02, .035, 4), toast, s * .03, .0, -.045, c).rotation.x = -Math.PI / 2; }
  const plate = new T.Group(); plate.visible = false; plate.position.set(CX + 4.05, .77, 4.05); scene.add(plate);
  add(new T.CylinderGeometry(.13, .12, .015, 20), mat('#f3b8cc'), 0, .008, 0, plate); add(new T.BoxGeometry(.12, .02, .1), toast, -.03, .025, .01, plate);
  for (let i = 0; i < 5; i++) add(new T.ConeGeometry(.018, .035, 8), mat('#d9263b'), .05 + (i % 2) * .035, .03, -.05 + i * .022, plate).rotation.z = Math.PI;
  // The dog: Boba, a Samoyed. Built and posed in dream-boba.js; what he pays attention to is decided below (bobaTick).
  const dog = new T.Group(); scene.add(dog); const boba = buildBoba(dog, mat); dog.userData.boba = boba;
  dog.position.set(CX - 2.75, 0, 4.15); dog.rotation.y = Math.PI;
  B(CX + 1.2, .06, 2.2, 1, .12, .8, mat('#d8c6ee'));                                                                                                          // dog bed
  const hemi = scene.children.find(o => o.isHemisphereLight), hemiBase = hemi ? hemi.intensity : 1;

  // ---- Screen furniture: signal strip + today's list, prompt, spoken line, alert, flash ----
  const css = document.createElement('style');
  css.textContent = `#sig{position:fixed;z-index:4;top:58px;right:10px;font:11px/1.55 ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#d8ff3e;background:#14160fd9;border:1px solid #5d6b1c;border-radius:8px;padding:7px 10px;pointer-events:none;max-width:min(64vw,250px);background-image:radial-gradient(#d8ff3e14 1px,transparent 1.3px);background-size:4px 4px}
  #sig-tower{float:right;width:34px;height:34px;margin:-2px -4px 0 6px}#sig-tower circle{transform-box:fill-box;transform-origin:center;opacity:0}
  #sig.live #sig-tower circle{animation:denpa 1s linear infinite}#sig.live #sig-tower .g{animation-delay:.33s}#sig.live #sig-tower .b{animation-delay:.66s}
  #sig.live.still #sig-tower circle{animation:none;opacity:.75}
  @keyframes denpa{from{transform:scale(.25);opacity:1}to{transform:scale(1.25);opacity:0}}
  #said.denpa{font:13px/1.6 ui-monospace,Menlo,monospace;letter-spacing:.06em}#said.denpa span{background:#1b2be0;color:#fff;padding:2px 8px;box-decoration-break:clone;-webkit-box-decoration-break:clone;text-shadow:1px 0 #ff2d6f,-1px 0 #36e0ff}
  #sig b{font-weight:600}#sig .off{color:#7d7f73}#sig .warn{color:#ff9d6b}#sig ul{list-style:none;margin:6px 0 0;padding:6px 0 0;border-top:1px dashed #5d6b1c}#sig li.done{opacity:.45;text-decoration:line-through}
  #said{position:fixed;z-index:4;left:50%;bottom:max(118px,calc(env(safe-area-inset-bottom) + 96px));transform:translateX(-50%);width:min(88vw,460px);text-align:center;font:15px/1.5 Georgia,serif;color:#fff6ee;text-shadow:0 1px 6px #000c;pointer-events:none;transition:opacity .6s}
  #said span{background:#17121fa6;padding:2px 8px;border-radius:7px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
  @media (pointer:coarse) and (orientation:portrait){#said{left:max(16px,env(safe-area-inset-left));right:calc(max(18px,env(safe-area-inset-right)) + 78px);width:auto;transform:none;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 172px)}}/* beside DASH, above the stick */
  #use{position:fixed;z-index:6;left:50%;bottom:max(64px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 18px;border-radius:22px;border:1px solid #9e8c9a;background:#24232de8;color:#eee3df;font:13px system-ui}
  #alert{position:fixed;z-index:8;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);width:min(92vw,380px);background:#2b2b2fee;color:#fff;border-radius:18px;padding:14px 16px;font:14px/1.45 system-ui;box-shadow:0 12px 40px #000a;border:0;text-align:left}
  #alert b{display:block;font-size:13px;letter-spacing:.04em;margin-bottom:4px}#alert small{display:block;margin-top:8px;opacity:.6}
  #flash{position:fixed;inset:0;z-index:7;background:#ffe6f3;opacity:0;pointer-events:none}
  #use.waiting{opacity:.6;font-style:italic;border-style:dashed}`;
  document.head.append(css);
  const el = (tag, id) => { const e = document.createElement(tag); e.id = id; document.body.append(e); return e; };
  const strip = el('div', 'sig'), said = el('div', 'said'), use = el('button', 'use'), alertEl = el('button', 'alert'), flash = el('div', 'flash');
  strip.innerHTML = '<svg id="sig-tower" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke-width="1.6"><circle class="r" cx="19" cy="12" r="10" stroke="#ff2d6f"/><circle class="g" cx="20" cy="12" r="10" stroke="#3dff7a"/><circle class="b" cx="21" cy="12" r="10" stroke="#4d8bff"/></g><path d="M20 12L12 38M20 12L28 38M15 28H25M13.5 34H26.5M15 28L26.5 34M25 28L13.5 34" stroke="#f4f4ea" stroke-width="1.8" fill="none"/><circle cx="20" cy="12" r="2.2" fill="#f4f4ea"/></svg><div id="sig-body"></div>';
  const stripBody = strip.querySelector('#sig-body');
  strip.setAttribute('role', 'status'); said.setAttribute('aria-live', 'polite'); use.hidden = alertEl.hidden = true; said.style.opacity = 0;
  use.onclick = () => { wantUse = true; }; alertEl.onclick = () => dismissAlert();
  addEventListener('keydown', e => {
    if (e.code !== 'KeyE' || e.repeat || document.querySelector('dialog[open]')) return;
    if (document.activeElement?.tagName === 'SELECT') { e.preventDefault(); document.activeElement.blur(); }   // otherwise E jumps the destination menu
    wantUse = true;
  });
  let saidUntil = 0; const say = (text, secs = 5) => { said.replaceChildren(Object.assign(document.createElement('span'), { textContent: text })); said.style.opacity = 1; saidUntil = performance.now() + secs * 1000; };

  // ---- Parts to find, one in each of three places; they only show once the séance has named them ----
  gacha = mountGacha({ scene, world, pulls: pulls0, spent: spent0 });
  const parts = PARTS.map(([key, name]) => {
    const p = positions[key] ?? [0, 0], machine = gacha.add(p[0] + 1.6, p[1] - 3.2, name);
    return { key, name, x: machine.x, z: machine.z + .9, machine };
  });
  // ---- The séance: find the fundamental under the three tones, then ask ----
  const dlg = document.createElement('dialog'); dlg.id = 'seance1';
  dlg.innerHTML = `<style>#seance1{width:min(94vw,440px);color:#e9f2c8;background:#11130c;border:1px solid #5d6b1c;border-radius:16px;padding:16px;font:13px/1.5 ui-monospace,Menlo,monospace}
    #seance1{background-image:radial-gradient(#d8ff3e12 1px,transparent 1.3px);background-size:4px 4px}#seance1::backdrop{background:#050604d9}#seance1 h2 small{float:right;font-weight:400;color:#9fb04a}#seance1 canvas{position:static;inset:auto;width:100%;aspect-ratio:2;background:#0a0b07;border-radius:8px;display:block}
    #seance1 input{width:100%;accent-color:#d8ff3e}#seance1 button{font:inherit;color:#11130c;background:#d8ff3e;border:0;border-radius:10px;padding:9px 12px;margin:4px 4px 0 0}
    #seance1 button[disabled]{opacity:.4}#seance1 #s1-out{min-height:5.2em;margin:10px 0 4px;padding:10px;background:#1b1f10;border-radius:8px;letter-spacing:.08em;color:#d8ff3e}
    #seance1 h2{font:600 15px ui-monospace,Menlo,monospace;letter-spacing:.14em;margin:0 0 8px}#seance1 #s1-close{background:#3a3f2a;color:#e9f2c8}</style>
    <h2>AM · LISTENING <small>FIELD 7.83 HZ</small></h2><canvas id="s1-plate" width="420" height="210" aria-hidden="true"></canvas>
    <p id="s1-state" role="status" style="margin:8px 0 2px">Three tones in the static. Find what is underneath them.</p>
    <label>Tune <span id="s1-hz">300</span> Hz<input id="s1-tune" type="range" min="60" max="400" step="1" value="300"></label>
    <div id="s1-out" aria-live="polite"></div><div id="s1-q"></div><button id="s1-close">Close</button>`;
  document.body.append(dlg);
  const $s = q => dlg.querySelector(q); let sHz = 300, sHeld = 0, sContact = false, sOsc = null, sGain = null, sRaf = 0, sLast = 0, typing = 0; const asked = new Set();
  function seanceDraw(now) {
    sRaf = requestAnimationFrame(seanceDraw); const dt = Math.min(.05, (now - sLast) / 1000 || 0); sLast = now;
    const c = $s('#s1-plate'), g = c.getContext('2d'), off = Math.min(...[110, 220, 330].map(f => Math.abs(sHz - f))), lock = sHz >= 108 && sHz <= 112;
    g.fillStyle = 'rgba(10,11,7,.35)'; g.fillRect(0, 0, c.width, c.height); g.lineWidth = 1.2;
    const rings = Math.max(1, Math.round(sHz / 55)), still = document.getElementById('dream-quiet')?.checked;
    const split = sContact ? 0 : Math.min(7, off * .35), beat = still ? 1 : .75 + .25 * Math.sin(now / 1000 * Math.PI * 2);   // one visible beat a second: the 7.83 Hz pulse, slowed so it never flickers
    g.globalCompositeOperation = 'lighter';
    for (const [dx, col] of split < .4 ? [[0, lock || sContact ? '#d8ff3e' : '#7f8f3a']] : [[-split, '#ff2d6f'], [split, '#2d7bff'], [0, '#3ddc6a']]) {
      g.strokeStyle = col; g.globalAlpha = beat;
      for (let i = 1; i <= rings; i++) { g.beginPath(); const r = i * 96 / rings; for (let a = 0; a <= 64; a++) { const th = a / 64 * Math.PI * 2, j = still ? 0 : Math.min(9, off * .5) * Math.sin(th * (3 + i) + now / 300 + i); g.lineTo(210 + dx + Math.cos(th) * (r + j) * 2, 105 + Math.sin(th) * (r + j)); } g.stroke(); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#f4f4ea'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(210, 92); g.lineTo(200, 124); g.moveTo(210, 92); g.lineTo(220, 124); g.moveTo(204, 112); g.lineTo(216, 112); g.stroke(); g.lineWidth = 1.2;
    if (!sContact) {
      sHeld = lock ? sHeld + dt : 0;
      $s('#s1-state').textContent = lock ? 'The fundamental. Hold it…' : off <= 3 ? 'An echo. Something lower is carrying it.' : 'Three tones in the static. Find what is underneath them.';
      if (sHeld > 1.1) { sContact = true; $s('#s1-state').textContent = 'Something is holding the other end.'; $s('#s1-tune').disabled = true; showQuestions(); }
    }
  }
  function showQuestions() {
    const box = $s('#s1-q'); box.innerHTML = '';
    for (const [i, [q]] of COPY.seance.entries()) { const b = document.createElement('button'); b.textContent = q; b.disabled = asked.has(i); b.onclick = () => ask(i); box.append(b); }
  }
  function ask(i) {
    clearInterval(typing); asked.add(i); showQuestions();
    const text = COPY.seance[i][1].replace(/\{(\w+)\}/g, (_, k) => getHz(k) || '···'), out = $s('#s1-out'); out.textContent = ''; let n = 0;
    typing = setInterval(() => { out.textContent = text.slice(0, ++n); if (ac && n % 3 === 0 && text[n - 1] !== ' ') tone(110 * (1 + (n % 3)), ac.currentTime, .06, .02, 'square'); if (n >= text.length) clearInterval(typing); }, 26);
    if ([0, 1, 2].every(k => asked.has(k)) && step === 'contact') { step = 'parts'; save(); }
  }
  function seanceOpen() {
    if (dlg.open) return; pause?.(); const intro = document.getElementById('intro'); if (intro) intro.hidden = true;
    dlg.showModal(); if (sContact) showQuestions();
    if (audio()) { sOsc = ac.createOscillator(); sGain = ac.createGain(); sOsc.type = 'sine'; sOsc.frequency.value = sHz; sGain.gain.value = .05; breathe(sGain, .022); sOsc.connect(sGain).connect(master); sOsc.start(); for (const [i, hz] of COPY.fieldTones.entries()) tone(hz, ac.currentTime + i * .5, 2.5, .03, 'sine'); }
    sLast = performance.now(); sRaf = requestAnimationFrame(seanceDraw);
  }
  function seanceClose() { if (!dlg.open) return; cancelAnimationFrame(sRaf); clearInterval(typing); try { sOsc?.stop(); } catch {} sOsc = null; dlg.close(); enter?.(); }
  $s('#s1-tune').oninput = e => { sHz = +e.target.value; $s('#s1-hz').textContent = sHz; sOsc?.frequency.setTargetAtTime(sHz, ac.currentTime, .03); };
  $s('#s1-close').onclick = seanceClose; dlg.addEventListener('cancel', e => { e.preventDefault(); seanceClose(); });

  // ---- Sound: everything is synthesised, nothing is downloaded ----
  let ac = null, master = null, music = 0, hiss = null, hissGate = null, playlistRequested = false; const voices = new Map();
  const audio = () => { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { ac = new AC(); master = ac.createGain(); master.connect(ac.destination); } } ac?.resume(); return ac; };
  const noise = (secs = 2) => { const b = ac.createBuffer(1, ac.sampleRate * secs, ac.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  const tone = (hz, t0, dur, vol = .05, type = 'triangle', owner = null) => { if (!hz || vol <= 0) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .03); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + .05); if (owner) { const set = voices.get(owner) ?? new Set(); voices.set(owner, set); const v = { o, g }; set.add(v); o.onended = () => { set.delete(v); o.disconnect(); g.disconnect(); }; } };
  const stopMusic = owner => { for (const v of voices.get(owner) ?? []) { v.g.disconnect(); try { v.o.stop(); } catch {} } voices.get(owner)?.clear(); };
  // Everything that comes through the field carries the 7.83 Hz pulse as a tremor.
  const breathe = (gainNode, depth) => { const l = ac.createOscillator(), d = ac.createGain(); l.frequency.value = fieldNow; d.gain.value = depth; l.connect(d).connect(gainNode.gain); l.start(); return l; };
  function playlist(on) { playlistRequested = on; if (!on) setPlaylistActive(false); }
  function setPlaylistActive(on) {
    if (!!music === on) return; clearInterval(music); music = 0; stopMusic("playlist"); if (!on || !audio()) return;
    const chords = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392]]; let step = 0;
    music = setInterval(() => { const c = chords[(step >> 3) % 4]; tone(c[step % 4] * (step % 8 > 3 ? 2 : 1), ac.currentTime, 1.4, .035, "triangle", "playlist"); if (step % 8 === 0) tone(c[0] / 2, ac.currentTime, 3.6, .05, 'sine', 'playlist'); step++; }, 420);
  }
  function rumble(secs, vol, cutoff) { if (!audio()) return; const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .4); g.gain.linearRampToValueAtTime(0, t + secs); s.connect(f).connect(g).connect(master); s.start(); s.stop(t + secs + .1); }
  function alertTone() { if (!audio()) return; for (let i = 0; i < 4; i++) { tone(620, ac.currentTime + i * .5, .38, .05, 'square'); tone(930, ac.currentTime + i * .5, .38, .04, 'square'); } }
  function staticOn() { if (!audio() || hiss) return; hiss = noise(); const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = .012; breathe(g, .009); hissGate=ac.createGain();hiss.connect(f).connect(g).connect(hissGate).connect(master); hiss.start(); }

  // Out the front door and back. With the street built, walking the dog is a walk, not a sentence.
  let walk = 0;
  const outside = () => { player.stand?.(); player.pos.set(street.doorOut[0], EYE, street.doorOut[1]); player.vel.set(0, 0, 0); player.yaw = Math.PI; player.pitch = 0; };
  const inside = () => { player.stand?.(); player.pos.set(street.doorIn[0], EYE, street.doorIn[1] - .6); player.vel.set(0, 0, 0); player.yaw = 0; player.pitch = 0; };
  // Boba's attention (Astra, 3 Dec 2026): wait by the door before the leash; stop at the same hedge every morning; look back
  // if KT falls behind; settle under the desk while she works; raise his ears before the earthquake alert.
  let hedgeT = 0, stopAt = 0, waiting = false, told = -1, hadAll = false, trayGot = null;   // trayGot(i): has KT picked up tray i (dream-morning-experience.js); null where there are no trays to collect
  const bv = { x: 0, z: 0 };   // bv: Boba's velocity, so he speeds up and slows down instead of starting and stopping dead
  const HEDGE = [CX + 7, 5.7], TRAYS = [[CX + .1, 6.85], [CX + 6.5, 6.85], [CX + 12.3, 6.85]], DOOR_SPOT = [CX - 2.75, 4.15], UNDER_DESK = [CX + 3.4, 3.95], BED = [CX + 1.2, 2.2];
  function bobaTick(dt, time) {
    const t = { sit: 0, lie: 0, sniff: 0, look: 0, ears: 0, wag: .3, walk: 0, speed: 0 }, P = player.pos;
    const turnTo = yaw => { const d = Math.atan2(Math.sin(yaw - dog.rotation.y), Math.cos(yaw - dog.rotation.y)); dog.rotation.y += d * Math.min(1, dt * 7); };
    const yawTo = (x, z) => Math.atan2(-(x - dog.position.x), -(z - dog.position.z));
    const headTo = (x, z) => { const r = yawTo(x, z) - dog.rotation.y; return clamp(Math.atan2(Math.sin(r), Math.cos(r)), -.9, .9); };
    // KT, 4 Dec: "His walking is very choppy". He used to jump to full speed, stop dead a step from the target, then go again
    // as soon as she moved: stop-start every few frames. Now he has a velocity that eases toward where he wants to be,
    // slows down as he arrives, and turns toward where he is actually going. The gait is driven by that speed (dream-boba.js).
    const moveTo = (x, z, speed = 3.4) => { const dx = x - dog.position.x, dz = z - dog.position.z, d = Math.hypot(dx, dz);
      if (d > 8) { dog.position.x = x; dog.position.z = z; bv.x = bv.z = 0; return 0; }
      const want = d < .15 ? 0 : Math.min(speed, (d - .1) * 2.4), k = 1 - Math.exp(-5 * dt);
      bv.x += ((d > 1e-4 ? dx / d : 0) * want - bv.x) * k; bv.z += ((d > 1e-4 ? dz / d : 0) * want - bv.z) * k;
      const sp = Math.hypot(bv.x, bv.z); t.speed = sp;
      if (d < .15 && sp < .12) { bv.x = bv.z = 0; t.speed = 0; return 0; }
      dog.position.x += bv.x * dt; dog.position.z += bv.z * dt; if (sp > .08) turnTo(Math.atan2(-bv.x, -bv.z));
      return Math.max(.05, Math.min(1, sp / 1.2)); };
    if (walk > 0) {
      const lobbyNow = P.x > 1000; dog.position.y = lobbyNow ? 0 : .16;
      // The lobby is a separate scene far from the sidewalk: when one of you changes scene, he comes along instead of waiting there.
      if (Math.hypot(P.x - dog.position.x, P.z - dog.position.z) > 12) { dog.position.x = P.x + (lobbyNow ? -1.1 : 1.2); dog.position.z = P.z + .3; bv.x = bv.z = 0; }
      // KT, 21 Dec: first he stops at the drone parts on the sidewalk; then the same hedge as every morning (Astra, 3 Dec).
      // KT, 24 Dec: the walk is about the drone parts. He leads from tray to tray and stays with each until she picks it up; the hedge is a quick one on the way.
      const PLAN = hadAll ? ['hedge'] : [0, 1, 'hedge', 2];   // someone who already has the parts gets the ordinary walk
      while (typeof PLAN[stopAt] === 'number' && trayGot?.(PLAN[stopAt])) { stopAt++; hedgeT = 0; }
      const what = PLAN[stopAt], tray = typeof what === 'number' ? TRAYS[what] : null, stop = tray ? [tray[0] - .75, tray[1] - .1, yawTo(tray[0], tray[1])] : what ? [HEDGE[0], HEDGE[1], Math.PI] : null;
      if (walk === 1 && !lobbyNow && stop && dog.position.x > stop[0] - .4 && Math.abs(P.x - dog.position.x) < 6) {
        const t0 = hedgeT; hedgeT += dt; t.walk = moveTo(stop[0], stop[1], 2) * .6; if (hedgeT > .4) { turnTo(stop[2]); t.sniff = 1; t.wag = .7; }
        if (tray && hedgeT > 1.6) { t.sniff = Math.sin(hedgeT * 1.3) > .2 ? 1 : 0; t.ears = .7; if (!t.sniff) t.look = headTo(P.x, P.z); }   // nose down, then a look back at her
        if (tray && t0 <= .4 && hedgeT > .4 && told < what) { told = what; say(['He won’t move. A tray of drone parts, just sitting on the sidewalk.', 'He’s found another one.', 'One more. That makes three.'][what], 4); if (what === 0) dispatchEvent(new CustomEvent('mallworld:boba-tray')); }   // [ph] for Astra
        if (hedgeT > (tray ? trayGot ? Infinity : 4.2 : 1.8)) { stopAt++; hedgeT = 0; }
      } else if (walk === 1 && !lobbyNow) {                                                              // out: he leads, a step ahead
        waiting = dog.position.x - P.x > (waiting ? 2 : 3.2);                                            // two thresholds, so he does not flicker between waiting and going
        if (waiting) { t.walk = moveTo(dog.position.x, dog.position.z) * .5; turnTo(yawTo(P.x, P.z)); t.wag = .9; t.ears = .6; }   // she has fallen behind: he eases to a stop and looks back
        else t.walk = moveTo(Math.min(P.x + 2, stop ? stop[0] : 1e9), P.z + .3 + ((stop ? stop[1] : P.z + .3) - P.z - .3) * (stop ? clamp(1 - (stop[0] - dog.position.x) / 2.5, 0, 1) : 0), 3.8);
      } else t.walk = moveTo(P.x - 1.1, P.z + .5, 4.2);                                                 // home, and in the lobby: just behind her
      t.wag = Math.max(t.wag, .6);
    } else if (phase === 'event' || phase === 'limbo') {
      t.ears = phase === 'event' && eventT < .15 ? 0 : 1; t.look = headTo(CX - 4, 5.3); t.wag = .05;   // he hears it before anyone does
    } else if (player.seat?.desk) {                                                                       // she works; he settles under the desk
      t.walk = moveTo(UNDER_DESK[0], UNDER_DESK[1], 2.2); if (!t.walk) { t.lie = 1; t.look = headTo(P.x, P.z) * .5; } dog.position.y = 0;
    } else if (phase === 'day' && !done.has('door')) {                                                    // before the leash: waiting by the door
      t.walk = moveTo(DOOR_SPOT[0], DOOR_SPOT[1], 2.6); dog.position.y = 0;
      if (!t.walk) { turnTo(Math.PI); t.sit = 1; const near = Math.hypot(P.x - dog.position.x, P.z - dog.position.z) < 3.2; t.look = near ? headTo(P.x, P.z) : 0; t.wag = near ? 1 : .4; t.ears = near ? .7 : .3; }
    } else {                                                                                              // after the walk: his bed
      t.walk = moveTo(BED[0], BED[1], 2.4); if (!t.walk) { t.lie = 1; dog.position.y = .08; } else dog.position.y = 0;
    }
    boba.set(t).update(dt, time);
  }
  let lobby = null;   // dream-lobby.js (3 Dec 2026): between the flat and the street there is a lobby and a lift, as in KT's building
  const goOut = () => lobby ? lobby.down() : outside(), goIn = () => lobby ? lobby.up() : inside();
  function finish(task) {
    done.add(task.id); try { localStorage.setItem(DAY_KEY, JSON.stringify([...done])); } catch {} dispatchEvent(new CustomEvent('mallworld:task', { detail: { id: task.id } })); say(task.id === 'door' && street ? 'Paws wiped. He goes straight to his bed.' : task.say); audio();
    // The morning quietly teaches the three pitches that matter later (Astra: the tutorial happens before you know you are playing).
    if (ac) tone({ door: 330, kettle: 220, stove: 110 }[task.id] ?? 0, ac.currentTime + .1, 1.8, task.id in { door: 1, kettle: 1, stove: 1 } ? .04 : 0, 'sine');
    if (task.id === 'door') { dog.position.set(CX + 1.2, .08, 2.2); dog.rotation.y = -.6; }
    // The coffee interaction now owns the mug's world position.
    if (task.id === 'speaker' || task.id === 'radio') { playlist(true); sig.radio = 'FM 89.9 ♪'; }
    if (task.id === 'stove') food.visible = true;
    if (task.id === 'eat') { plate.visible = true; food.visible = false; eventT = 0; phase = 'event'; }
  }
  function dismissAlert() {
    if (!alertOpen) return; alertOpen = false; alertEl.hidden = true; sig.radio = 'AM ··· 110 220 330'; say(COPY.field, 11);
    if (audio()) for (const [i, hz] of COPY.fieldTones.entries()) tone(hz, ac.currentTime + .4 + i * .9, 5 - i * .9, .05, 'sine');   // the field speaks through the AM radio first
  }
  const open = t => !done.has(t.id) && (t.after ?? []).every(a => done.has(a));
  const hooks = [];   // other modules add things to do here: ctx => ({ label, run }) or null
  const DESK_TASKS = new Set(['pc', 'speaker', 'news', 'sculpts', 'eat']), DESK_SEAT = SEATS.find(s => s.desk), stepAt = {}; let stepWait = 0;
  let deskOpen = null, family = null;
  let shownStrip = '';

  if (phase === 'day') travel('condo');
  return {
    set purse(p) { purse = p; }, set trays(fn) { trayGot = fn; }, get family() { return family; }, set family(f) { family = f; }, set deckLife(k) { deckLife = k; }, outside, inside, get playlistRequested() { return playlistRequested; }, setPlaylistActive, setPlaylist(on) { playlist(on); sig.radio = on ? "FM 89.9 ♪" : "FM 89.9"; }, get walkStage() { return walk; }, apartment, set deskOpen(fn) { deskOpen = fn; }, completeDesk(id) { const t = TASKS.find(t => t.id === id); if (phase === "day" && player.seat?.desk && t && DESK_TASKS.has(id) && open(t) && id !== "eat") finish(t); }, set lobby(l) { lobby = l; },
    startEvent() { if (phase === 'day') { eventT = 0; phase = 'event'; } },   // for filming and tests: the event without cooking breakfast first
    get stepAt() { return { ...stepAt }; }, get stepWait() { return stepWait; }, get phase() { return phase; }, get step() { return step; }, seanceOpen, hooks, say, get eventT() { return eventT; }, get got() { return [...got]; }, get alertOpen() { return alertOpen; }, sound: { stopMusic, musicTone: (owner, hz, t, dur, vol, type) => { if (audio()) tone(hz,t,dur,vol,type,owner); }, tone: (...a) => { if (audio()) tone(...a); }, get now() { return ac ? ac.currentTime : 0; }, get ctx() { return audio(); }, get bus() { return audio() ? master : null; }, duck: (v, tc = .4) => { if (ac && master) master.gain.setTargetAtTime(v, ac.currentTime, tc); } }, get signals() { return { ...sig }; }, get done() { return [...done]; }, get tasks() { return TASKS.map(t=>({id:t.id,label:t.label,done:done.has(t.id),ready:open(t)})); }, gacha, parts,
    update(dt, time, amount, active, quiet, refuge=false) {
      const home = Math.abs(player.pos.x - CX) < 7.4 && Math.abs(player.pos.z - CZ) < 5.4;
      // Batteries are always live: driving spends the car, the deck sips once it is all you have.
      if (active && isDriving()) sig.car = Math.max(0, sig.car - dt / 15);
      if (hissGate) hissGate.gain.setTargetAtTime(refuge?0:1,ac.currentTime,.1);
      if (active && !refuge && phase === 'limbo') sig.deck = Math.max(0, sig.deck - dt / (120 * deckLife));
      if (active && !refuge && step === 'powered') sig.car = Math.max(0, sig.car - dt / 40);          // the place now drinks from the car
      if (phase === 'limbo' && step === 'powered') sig.grid = 2;

      // ---- The event ----
      let shake = 0;
      if (phase === 'event') {
        if (active) eventT += dt; const t = eventT;
        needle.rotation.y = t < 1.5 ? Math.sin(t * 60) * .25 * t : Math.sin(t * 43) * .6;
        if (active) roll(3, t < .4 ? 3 : t < 1.5 ? 3 + 44 * (t - .4) : t < EVENT.flash ? 52 + 8 * t : t < EVENT.hit ? 3 : 92);   // it leaps before the room does
        if (t > .4 && t - dt <= .4) { say('The needle moves before anything else does. He is already looking at the door.', 3); dog.position.y = 0; dog.rotation.y = Math.PI * .75; }
        if (t > 1.5 && t - dt <= 1.5) rumble(3.5, 1.1, 70);
        // It builds, the light comes, then nothing at all for a breath and a half, then it hits (KT, 23 Dec: far more pronounced). The look of it is dream-event.js.
        if (!quiet) shake = t > 1.5 && t < EVENT.flash ? .07 * ((t - 1.5) / 3.5) ** 2 : t > EVENT.hit ? .34 * Math.exp(-(t - EVENT.hit) * 1.5) : 0;
        if (t > EVENT.flash && t - dt <= EVENT.flash) {                                     // the light, somewhere outside the window: every sound stops but the ringing
          playlist(false); if (ac) { tone(6100, ac.currentTime, 2.6, .018, 'sine'); tone(6140, ac.currentTime, 2.4, .012, 'sine'); }
          if (!quiet) { flash.style.transition = 'none'; flash.style.opacity = .95; requestAnimationFrame(() => { flash.style.transition = 'opacity 1.5s cubic-bezier(.5,0,.7,1)'; flash.style.opacity = 0; }); }
          sig.grid = 0; sig.radio = 'AM ··· static';
        }
        if (t > EVENT.hit && t - dt <= EVENT.hit) {                                         // then it arrives
          rumble(5.5, 1.9, 150); rumble(1.4, 1.5, 900); staticOn(); if (ac) { const n = ac.currentTime; tone(41, n, 2.8, .34, 'sine'); tone(62, n, 1.6, .2, 'triangle'); for (let i = 0; i < 26; i++) tone(2400 + Math.random() * 5200, n + .03 + Math.random() * Math.random() * 1.3, .05 + Math.random() * .16, .022, 'triangle'); for (let i = 0; i < 9; i++) tone(i % 2 ? 620 : 830, n + 1.7 + i * .42, .3, .012, 'square'); }   // the blow, the glass, a car alarm streets away
        }
        if (t > 8.2 && t - dt <= 8.2) sig.wifi = 0;
        if (t > 9 && sig.cell > 0) sig.cell = Math.max(0, 4 - Math.floor((t - 9) / .9));
        if (t > EVENT.alert && !alertShown) { alertShown = alertOpen = true; alertTone(); alertEl.innerHTML = '<b>⚠ ' + COPY.alert[0] + '</b>' + COPY.alert.slice(1).join('<br>') + '<small>now · ' + (mobile ? 'tap' : 'press E') + ' to dismiss</small>'; alertEl.hidden = false; }
        if (t > EVENT.limbo && !alertOpen) {
          phase = 'limbo'; save();
          // Insanity is Astra's: announce the transition and let dream-loop decide what to do with it (it asked for a one-time rise to 12).
          dispatchEvent(new CustomEvent('mallworld:transition', { detail: { insanity: 12 } }));
        }
      }
      if (phase === 'limbo') limboT += dt;
      const dark = phase === 'limbo' ? clamp(limboT / 4, 0, 1) : phase === 'event' && eventT > 5 ? 1 : 0;      // lights die at the blast; colour drains after

      // ---- The room's look, only while you are in it ----
      if (home) {
        const fed = phase === 'limbo' && step === 'powered';
        for (const l of ceil) l.intensity = fed ? 4.5 : 8 * (phase === 'day' ? 1 : phase === 'event' && eventT < EVENT.flash ? 1 - (quiet ? 0 : clamp((eventT - 1.2) / 3.8, 0, 1) * (.35 + .35 * Math.sin(eventT * 11) * Math.sin(eventT * 3.1))) : 0);   // the lights sag and swell before they go
        if (hemi) hemi.intensity = hemiBase * (phase === 'day' ? 1 : phase === 'event' ? (eventT > 5 ? .45 : 1) : .45 - .25 * dark);
        const lightsOut = phase !== 'day' && (phase === 'limbo' || eventT > 5);
        apartment.setPower(!lightsOut);
        windowM.emissive.set(lightsOut ? '#c23f6e' : '#ffe9c4'); windowM.color.set(lightsOut ? '#3a2a2a' : '#ffe9c4');
        if (phase === 'event' && eventT > 2.6 && eventT < EVENT.hit) windowM.emissive.set('#ffd0ea'); windowM.emissiveIntensity = phase === 'event' && eventT > 2.6 && eventT < EVENT.hit ? .9 + 5 * clamp((eventT - 2.6) / 2.4, 0, 1) ** 2 : lightsOut ? .35 + (quiet ? 0 : .2 * Math.sin(time * 7) * Math.sin(time * 2.3)) : .9;
        fire.intensity = phase === 'event' && eventT < EVENT.hit ? 55 * clamp((eventT - 2.6) / 2.4, 0, 1) ** 2 : lightsOut ? 6 + (quiet ? 0 : 3 * Math.sin(time * 9)) : 0;   // it grows outside before it hits
        lampGlow.intensity = lightsOut ? 1.4 : 2.2; deckGlow.intensity = phase === 'limbo' ? 2.4 : 0; lcdM.emissiveIntensity = phase === 'limbo' ? 1.2 : .15; lcdM.emissive.set(phase === 'limbo' ? '#d8ff3e' : '#cfe0c0');
        if (lightsOut && scene.fog) { scene.fog.color.lerp(new T.Color('#23262b'), .9); }
        if (shake) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; camera.rotation.z += (Math.random() - .5) * shake * .3; }
      } else if (hemi && hemi.intensity !== hemiBase) hemi.intensity = hemiBase;
      if (!quiet && phase === 'day') needle.rotation.y = Math.sin(time * 2) * .02;

      // ---- Interactions ----
      const dist = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z);
      // Sitting in the desk chair puts the whole desk within reach; sitting anywhere else, nothing is.
      const seated = player.seat, inReach = t => seated ? !!seated.desk && DESK_TASKS.has(t.id) : !DESK_TASKS.has(t.id) && dist(t.at[0], t.at[1]) < 1.7;
      const near = home && phase === 'day' ? TASKS.filter(open).filter(inReach).map(t => [dist(t.at[0], t.at[1]), t]).sort((a, b) => a[0] - b[0])[0]?.[1] : null;
      // A chore with steps is done one small action at a time; some need a moment before the next.
      let act = null; stepWait = Math.max(0, stepWait - (active ? dt : 0));
      if (near) {
        const steps = STEPS[near.id], i = stepAt[near.id] ?? 0, st = steps?.[i];
        if (!st) act = { label: near.label, run: () => { if (deskOpen && ["pc","news","sculpts"].includes(near.id)) deskOpen(near.id); else finish(near); } };
        else if (stepWait > 0) act = { label: steps[i - 1]?.waiting ?? '…', wait: true, run() {} };
        else act = { label: st.label, run: () => {
          audio(); dispatchEvent(new CustomEvent('mallworld:step', { detail: { id: near.id, step: i, fx: st.fx } }));
          if (i === steps.length - 1) { delete stepAt[near.id]; finish(near); } else { stepAt[near.id] = i + 1; stepWait = st.wait ?? 0; if (st.say) say(st.say, Math.max(3, (st.wait ?? 0) + 1.5)); }
        } };
      }
      // Desk work is done sitting down: standing at the desk with something to do there, the offer is the chair.
      else if (home && phase === 'day' && !seated && TASKS.some(t => open(t) && DESK_TASKS.has(t.id) && dist(t.at[0], t.at[1]) < 1.7)) act = { label: DESK_SEAT.label, run: () => player.sit(DESK_SEAT) };
      bobaTick(dt, time);
      if (street) {
        const atOut = dist(street.doorOut[0], street.doorOut[1] - .3) < 1.7, atIn = home && dist(street.doorIn[0], street.doorIn[1]) < 1.7;
        if (phase === 'day' && near?.id === 'door' && walk === 0) act = { label: 'Take Boba out', run: () => { walk = 1; hedgeT = 0; stopAt = 0; told = -1; hadAll = !!trayGot && [0, 1, 2].every(i => trayGot(i)); dispatchEvent(new CustomEvent('mallworld:leave')); goOut(); audio(); say('Leash. Keys. Out.', 3); } };
        // The lobby is a separate scene at a higher world x than the sidewalk.
        const allGot = !hadAll && trayGot && [0, 1, 2].every(i => trayGot(i));
        if (walk === 1 && !lobby?.inside && (player.pos.x > street.turn || allGot)) { walk = 2; say(allGot ? 'That’s a whole drone. Home, and check the radars and flight logs.' : trayGot && !hadAll ? 'Far enough. Some of the parts are still back there, on the way home.' : 'He stops at every hedge. Far enough. Home.', 5); }   // [ph] for Astra
        if (walk > 0) {
          if (atOut) act = walk === 2 ? { label: 'Head home', run: () => { walk = 0; goIn(); finish(TASKS.find(t => t.id === 'door')); } } : null;
        } else if (phase !== 'day' || done.has('door')) {
          if (atIn && !act) act = { label: 'Out to the street', run: goOut }; else if (!home && atOut) act = { label: 'Into the lobby', run: goIn };
        }
      }
      if (phase === 'limbo' && !alertOpen) {
        if (home && !family?.busy && (step === 'contact' || step === 'parts') && dist(CX + 3.6, 3.0) < 1.8) act = { label: step === 'contact' ? 'Listen to the radio' : 'Ask again', run: seanceOpen };
        for (const p of parts) {
          const needs = step === 'parts' && !got.has(p.name), on = step !== 'contact'; p.machine.setLit(on);   // the part you need is free; after that a turn costs one found tooth (KT, 18 Dec)
          const price = needs || !purse ? 0 : 1, broke = price > (purse?.held ?? 0);
          if (on && dist(p.x, p.z) < 2.2 && !gacha.busy) act = { label: broke ? 'Capsule · needs 1 tooth' : price ? 'Turn the handle · 1 tooth' : 'Turn the handle', run: () => {
            if (broke) { say('It takes teeth now. People keep losing them somewhere in this mall.', 5); return; }   // [ph]
            const r = gacha.pull(p.machine, quiet, needs, null, price); if (!r) return; if (price) purse.pay(price);
            if (audio()) { const t = ac.currentTime; tone(180, t, .07, .04, 'square'); tone(140, t + .16, .07, .04, 'square'); tone(90, t + .4, .25, .05, 'sine');
              for (let i = 0; i < 14; i++) tone(520 + i * 22, t + .1 + (1 - Math.pow(1 - i / 14, 2)) * (r.lockMs / 1000), .05, .018, 'triangle');   // the wheel ticking down
              if (r.lockMs) { const rare = { uncommon: 1, rare: 2, epic: 3, mythic: 4 }[r.tier] ?? 0; for (let i = 0; i <= rare; i++) tone(330 * (1 + i * .5), t + r.lockMs / 1000 + i * .09, .9, .05, 'sine'); }
              if (r.win) tone(getHz(p.key) || 220, t + r.openMs / 1000, 1.6, .06, 'sine'); else tone(196, t + r.openMs / 1000, .5, .035, 'triangle'), tone(147, t + r.openMs / 1000 + .22, .7, .035, 'triangle'); }
            if (r.win) { got.add(p.name); if (got.size === parts.length) step = 'wire'; }
            save();
          } };
        }
        const carAt = street ? street.carSpot : [CX - 4, 4.3];
        if ((street ? !home : home) && step === 'wire' && dist(carAt[0], carAt[1]) < (street ? 3 : 1.7)) act = { label: 'Wire the car to your place', run: () => { step = 'powered'; save(); sig.grid = 2; say(COPY.powered, 9); if (audio()) { tone(60, ac.currentTime, 6, .08, 'sine'); tone(120, ac.currentTime, 6, .03, 'sine'); } dispatchEvent(new CustomEvent('mallworld:power', { detail: { scope: 'place' } })); } };
      }
      let spare = null;                                                                  // a hook marked `low` (sitting down) only gets the button when nothing else wants it
      for (const h of hooks) { const a = h({ dist, home, quiet, time, dt, active }); if (!a) continue; if (a.low) spare ??= a; else if (!act || (a.chapterGate && act.optionalPickup)) act = a; }
      act ??= spare;
      if (wantUse) { wantUse = false; if (alertOpen) dismissAlert(); else if (active && act) act.run(); }
      use.hidden = !(active && act);
      if (act) {
        const key = !mobile && !act.wait;
        // A single keycap, with the actual action as accessible button text.
        if (use.dataset.action !== act.label || use.dataset.key !== String(key)) {
          use.dataset.action = act.label; use.dataset.key = String(key);
          use.replaceChildren();
          if (key) { const cap = document.createElement('kbd'); cap.textContent = 'E'; cap.setAttribute('aria-hidden', 'true'); use.append(cap, ' '); }
          use.append(document.createTextNode(act.label));
          use.setAttribute('aria-label', act.label + (key ? ' (E)' : ''));
        }
      }
      use.classList.toggle('waiting', !!act?.wait);
      if (performance.now() > saidUntil) said.style.opacity = 0;
      gacha.update(dt, quiet); said.classList.toggle('denpa', phase !== 'day'); strip.classList.toggle('live', phase === 'limbo'); strip.classList.toggle('still', !!quiet);

      // ---- The strip ----
      const bars = '▂▄▆█'.slice(0, sig.cell) || 'none', pct = v => Math.round(v) + '%';
      let html = `<b>CAR</b> ${pct(sig.car)} · <b>DECK</b> ${pct(sig.deck)}<br><b>CELL</b> <span class="${sig.cell ? '' : 'warn'}">${bars}</span> · <b>WIFI</b> <span class="${sig.wifi ? '' : 'warn'}">${sig.wifi ? 'on' : 'down'}</span> · <b>GRID</b> <span class="${sig.grid ? '' : 'warn'}">${sig.grid === 2 ? blockLit() ? 'block' : 'place · car' : sig.grid ? '60.0 Hz' : '-- Hz'}</span><br><b>RADIO</b> ${sig.radio}` + (phase === 'limbo' ? `<br><b>FIELD</b> ${fieldNow.toFixed(2)} Hz${fieldLive ? ' · measured' : ''}` : '');
      if (phase === 'day' && home) html += '<ul>' + TASKS.map(t => `<li class="${done.has(t.id) ? 'done' : open(t) ? '' : 'off'}">${done.has(t.id) ? '■' : '□'} ${t.label}</li>`).join('') + '</ul>';
      if (phase === 'limbo') {
        const lines = family?.busy ? ['▶ SONNY FIRST', family.objective()] : step === 'contact' ? ['▶ ' + COPY.objective, 'The radio on your desk is not just static.']
          : step === 'parts' ? ['▶ FIND THE PARTS · M opens the map', ...parts.map(p => (got.has(p.name) ? '■ ' : '□ ') + p.name + ' · ' + (getHz(p.key) || '···') + ' Hz'), 'capsule machines · pulls ' + gacha.pulls]
          : step === 'wire' ? ['▶ WIRE THE CAR TO YOUR PLACE', 'Your car is at the kerb outside your door.']
          : blockLit() ? ['■ YOUR BLOCK HAS POWER', 'The street is lit again. The city past it is still dark.'] : ['■ YOUR PLACE HAS POWER', 'Under 2 kW, from the car. The block is next.'];
        html += '<ul>' + lines.map((l, i) => `<li class="${i && l[0] !== '□' && l[0] !== '■' ? 'off' : l[0] === '■' && i ? 'done' : ''}">${l}</li>`).join('') + '</ul>';
      }
      if (html !== shownStrip) { stripBody.innerHTML = shownStrip = html; }
    }
  };
}
