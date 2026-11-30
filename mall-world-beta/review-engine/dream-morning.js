// dream-morning.js — the start of the game. A normal morning at KT's place, then an earthquake
// and an explosion, a vague phone alert, and the same room in its limbo version.
// Also owns the signal strip (car, deck, cell, wifi, grid, radio) that stays on screen for the whole game.
import * as T from 'three';

const CX = 870, CZ = 0;
export const morningDestinations = { condo: ['Koalawallaland · My place', CX, CZ] };

// Words that Astra owns live here so they can be edited in one place.
export const COPY = {
  // Alert text and the field's first words are Astra's (2026-11-30). No agency, no follow-up, no explanation.
  alert: ['Emergency Alert', 'An earthquake and explosion have been reported in your area.', 'The relationship between these events remains undetermined.', 'Remain indoors. Limit travel. Await further instructions.'],
  field: 'Three tones rise out of the static. Then a voice, in pieces: "You are not where you were. Find the fundamental."',
  fieldTones: [110, 220, 330],                               // the dryer, the mirror, the elevator — heard together for the first time
  objective: 'POWER YOUR PLACE',
};

const TASKS = [
  { id: 'door', label: 'Walk the dog', at: [CX - 4, 4.3], say: 'Out and back. Marine layer, wet sidewalks. He stops at every hedge.' },
  { id: 'kettle', label: 'Make pour-over', at: [CX - 1.5, -3.9], say: 'Bloom. Wait. Pour in slow circles. The whole place smells like coffee.', after: ['door'] },
  { id: 'pc', label: 'Email and projects', at: [CX + 4.6, 3.0], say: 'Eleven emails. Two that matter. The render finished overnight.', after: ['kettle'] },
  { id: 'speaker', label: 'Put on a playlist', at: [CX + 3.2, 3.0], say: 'Something soft to work to.', after: ['kettle'] },
  { id: 'news', label: 'Check the news', at: [CX + 6.1, 3.0], say: 'A small swarm offshore, nothing felt. Scheduled utility maintenance downtown.', after: ['kettle'] },
  { id: 'sculpts', label: 'Sculpts and notes', at: [CX + 2.1, 3.0], say: 'The left ear is too thick. You write it down before you forget.', after: ['kettle'] },
  { id: 'stove', label: 'Make breakfast', at: [CX - 4, -3.9], say: 'Egg in a hole. The cut-outs get toasted too.', after: ['pc', 'speaker', 'news', 'sculpts'] },
  { id: 'eat', label: 'Eat at your desk', at: [CX + 4.6, 3.0], say: 'Strawberries first.', after: ['stove'] },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function mountMorning({ scene, world, player, camera, mobile, travel, isDriving = () => false }) {
  const B = world.box;
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const lit = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  let saved = null; try { if (new URLSearchParams(location.search).has('morning')) localStorage.removeItem('mw-opening'); saved = localStorage.getItem('mw-opening'); } catch {}
  let phase = saved === 'limbo' ? 'limbo' : 'day', eventT = -1, alertShown = false, alertOpen = false, wantUse = false, limboT = saved === 'limbo' ? 99 : 0;
  const done = new Set(), sig = { car: 82, deck: 96, cell: 4, wifi: 1, grid: 1, radio: 'FM 89.9' };

  // ---- The condo: a made-up layout, not a real floor plan ----
  const wallM = mat('#efe6e2'), floorM = mat('#b9a08c', { roughness: .6 }), wood = mat('#3a302c'), white = mat('#f6f2ee');
  B(CX, -.12, CZ, 14.4, .24, 10.4, floorM); B(CX, 3.1, CZ, 14.4, .2, 10.4, wallM);
  B(CX, 1.5, -5.1, 14.4, 3, .2, wallM, true); B(CX, 1.5, 5.1, 14.4, 3, .2, wallM, true); B(CX + 7.1, 1.5, CZ, .2, 3, 10.4, wallM, true);
  B(CX - 7.1, .45, CZ, .2, .9, 10.4, wallM, true); B(CX - 7.1, 2.75, CZ, .2, .5, 10.4, wallM); B(CX - 7.1, 1.7, -4.2, .2, 1.6, 2, wallM, true); B(CX - 7.1, 1.7, 4.2, .2, 1.6, 2, wallM, true);
  const windowM = lit('#ffe9c4', .9), pane = B(CX - 7.15, 1.7, CZ, .06, 1.6, 6.4, windowM, true);
  B(CX - 4, 1.05, 5.02, 1, 2.1, .08, mat('#8a6f63'));                                         // front door
  B(CX + 5.2, .3, -3.4, 2.2, .5, 3, mat('#d9c7d6'), true); B(CX + 5.2, .62, -3.4, 2.1, .16, 2.9, white); B(CX + 5.2, .78, -4.5, 1.6, .2, .6, mat('#f3c9da'));   // bed
  B(CX - 3.4, .45, -4.55, 6.6, .9, .9, white, true); B(CX - 3.4, .92, -4.55, 6.7, .05, 1, mat('#55505c'));                                                     // kitchen counter
  B(CX - 4, .96, -4.55, 1.1, .04, .8, mat('#17171c'));                                                                                                          // cooktop
  const pan = B(CX - 4, 1.0, -4.5, .5, .05, .5, mat('#4a3a3a'));
  const kettle = add(new T.CylinderGeometry(.09, .11, .2, 14), mat('#1f1f24', { metalness: .6, roughness: .3 }), CX - 1.2, 1.05, -4.5);
  add(new T.ConeGeometry(.08, .12, 14, 1, true), mat('#f4efe8', { side: T.DoubleSide }), CX - 1.75, 1.14, -4.5).rotation.x = Math.PI;                           // dripper
  const mug = add(new T.CylinderGeometry(.05, .045, .1, 14), mat('#f3c9da'), CX - 1.75, 1.0, -4.5);
  // Desk along the south wall, set up the way the photos show it.
  B(CX + 4.25, .72, 4.35, 6, .06, 1.3, wood, true); for (const dx of [-2.8, 2.8]) B(CX + 4.25 + dx, .35, 4.35, .08, .7, 1.2, wood);
  const screenOn = lit('#bcd6ff', .7), screenNews = lit('#ffd0b0', .7);
  const monitor = B(CX + 4.6, 1.2, 4.75, 1.1, .62, .05, screenOn); B(CX + 4.6, .85, 4.75, .08, .2, .08, wood);
  const second = B(CX + 6.1, 1.15, 4.7, .8, .5, .05, screenNews); second.rotation.y = -.35;
  B(CX + 6.9, .45, 4.3, .22, .9, .5, mat('#1b1b22'));                                                                                                          // tower
  B(CX + 3.2, .9, 4.7, .22, .3, .2, mat('#2a2a33'));                                                                                                           // speaker
  B(CX + 4.6, .77, 4.15, .5, .03, .16, mat('#e9e3da'));                                                                                                        // keyboard
  for (const [dx, c] of [[0, '#f0b9cf'], [.22, '#cfe3b0'], [.42, '#f7d9a8']]) add(new T.DodecahedronGeometry(.08), mat(c), CX + 1.95 + dx, .84, 4.55);          // sculpts
  B(CX + 2.2, .765, 4.15, .3, .03, .22, mat('#d8c6ee')); B(CX + 2.55, .765, 4.2, .24, .03, .2, mat('#f3e2a8'));                                                // notebooks
  const drum = add(new T.CylinderGeometry(.09, .09, .26, 16), white, CX + 1.6, .86, 4.75); drum.rotation.z = Math.PI / 2;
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
  const ceil = [new T.PointLight('#ffe7cc', 14, 12), new T.PointLight('#ffe7cc', 14, 12)]; ceil[0].position.set(CX - 3, 2.7, 0); ceil[1].position.set(CX + 4, 2.7, 1); scene.add(...ceil);
  const fire = new T.PointLight('#ff7a3a', 0, 14); fire.position.set(CX - 6.4, 1.8, 0); scene.add(fire);
  // Breakfast, as photographed: egg in a hole in a square pan, the cut-outs toasted beside it.
  const food = new T.Group(); food.visible = false; scene.add(food);
  const toast = mat('#e0a84f'), yolk = lit('#ff9d1c', .5);
  for (const dz of [-.11, .11]) { add(new T.BoxGeometry(.2, .03, .17), toast, CX - 4.06, 1.045, -4.5 + dz, food); add(new T.SphereGeometry(.035, 10, 8), yolk, CX - 4.06, 1.065, -4.5 + dz, food).scale.y = .5; }
  for (const dz of [-.1, .1]) { const c = add(new T.CylinderGeometry(.05, .05, .025, 12), toast, CX - 3.86, 1.04, -4.5 + dz, food); for (const s of [-1, 1]) add(new T.ConeGeometry(.02, .035, 4), toast, s * .03, .0, -.045, c).rotation.x = -Math.PI / 2; }
  const plate = new T.Group(); plate.visible = false; plate.position.set(CX + 4.05, .77, 4.05); scene.add(plate);
  add(new T.CylinderGeometry(.13, .12, .015, 20), mat('#f3b8cc'), 0, .008, 0, plate); add(new T.BoxGeometry(.12, .02, .1), toast, -.03, .025, .01, plate);
  for (let i = 0; i < 5; i++) add(new T.ConeGeometry(.018, .035, 8), mat('#d9263b'), .05 + (i % 2) * .035, .03, -.05 + i * .022, plate).rotation.z = Math.PI;
  // The dog: a Samoyed, so mostly white fluff.
  const dog = new T.Group(); scene.add(dog); const fur = mat('#fbfaf6', { roughness: 1 });
  add(new T.SphereGeometry(.26, 14, 10), fur, 0, .36, 0, dog).scale.set(1, .85, 1.5); add(new T.SphereGeometry(.17, 14, 10), fur, 0, .6, -.36, dog);
  add(new T.SphereGeometry(.07, 8, 6), fur, 0, .56, -.5, dog); add(new T.SphereGeometry(.022, 6, 6), mat('#111'), 0, .57, -.565, dog);
  for (const s of [-1, 1]) { add(new T.ConeGeometry(.045, .1, 6), fur, s * .09, .76, -.34, dog); add(new T.SphereGeometry(.016, 6, 6), mat('#111'), s * .06, .64, -.5, dog); }
  for (const [x, z] of [[-.12, -.22], [.12, -.22], [-.12, .24], [.12, .24]]) add(new T.CylinderGeometry(.045, .045, .24, 8), fur, x, .12, z, dog);
  add(new T.SphereGeometry(.12, 10, 8), fur, 0, .56, .36, dog);
  dog.position.set(CX - 3, 0, 3.4); dog.rotation.y = Math.PI * .8;
  B(CX + 1.2, .06, 2.2, 1, .12, .8, mat('#d8c6ee'));                                                                                                          // dog bed
  const hemi = scene.children.find(o => o.isHemisphereLight), hemiBase = hemi ? hemi.intensity : 1;

  // ---- Screen furniture: signal strip + today's list, prompt, spoken line, alert, flash ----
  const css = document.createElement('style');
  css.textContent = `#sig{position:fixed;z-index:4;top:58px;right:10px;font:11px/1.55 ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#d8ff3e;background:#14160fd9;border:1px solid #5d6b1c;border-radius:8px;padding:7px 10px;pointer-events:none;max-width:min(64vw,250px)}
  #sig b{font-weight:600}#sig .off{color:#7d7f73}#sig .warn{color:#ff9d6b}#sig ul{list-style:none;margin:6px 0 0;padding:6px 0 0;border-top:1px dashed #5d6b1c}#sig li.done{opacity:.45;text-decoration:line-through}
  #said{position:fixed;z-index:4;left:50%;bottom:max(118px,calc(env(safe-area-inset-bottom) + 96px));transform:translateX(-50%);width:min(88vw,460px);text-align:center;font:15px/1.5 Georgia,serif;color:#fff6ee;text-shadow:0 1px 6px #000c;pointer-events:none;transition:opacity .6s}
  #use{position:fixed;z-index:6;left:50%;bottom:max(64px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 18px;border-radius:22px;border:1px solid #9e8c9a;background:#24232de8;color:#eee3df;font:13px system-ui}
  #alert{position:fixed;z-index:8;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);width:min(92vw,380px);background:#2b2b2fee;color:#fff;border-radius:18px;padding:14px 16px;font:14px/1.45 system-ui;box-shadow:0 12px 40px #000a;border:0;text-align:left}
  #alert b{display:block;font-size:13px;letter-spacing:.04em;margin-bottom:4px}#alert small{display:block;margin-top:8px;opacity:.6}
  #flash{position:fixed;inset:0;z-index:7;background:#fff3e0;opacity:0;pointer-events:none}`;
  document.head.append(css);
  const el = (tag, id) => { const e = document.createElement(tag); e.id = id; document.body.append(e); return e; };
  const strip = el('div', 'sig'), said = el('div', 'said'), use = el('button', 'use'), alertEl = el('button', 'alert'), flash = el('div', 'flash');
  strip.setAttribute('role', 'status'); said.setAttribute('aria-live', 'polite'); use.hidden = alertEl.hidden = true; said.style.opacity = 0;
  use.onclick = () => { wantUse = true; }; alertEl.onclick = () => dismissAlert();
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat) wantUse = true; });
  let saidUntil = 0; const say = (text, secs = 5) => { said.textContent = text; said.style.opacity = 1; saidUntil = performance.now() + secs * 1000; };

  // ---- Sound: everything is synthesised, nothing is downloaded ----
  let ac = null, music = 0, hiss = null;
  const audio = () => { if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ac = new AC(); } ac?.resume(); return ac; };
  const noise = (secs = 2) => { const b = ac.createBuffer(1, ac.sampleRate * secs, ac.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  const tone = (hz, t0, dur, vol = .05, type = 'triangle') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .03); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + .05); };
  function playlist(on) {
    clearInterval(music); music = 0; if (!on || !audio()) return;
    const chords = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392]]; let step = 0;
    music = setInterval(() => { const c = chords[(step >> 3) % 4]; tone(c[step % 4] * (step % 8 > 3 ? 2 : 1), ac.currentTime, 1.4, .035); if (step % 8 === 0) tone(c[0] / 2, ac.currentTime, 3.6, .05, 'sine'); step++; }, 420);
  }
  function rumble(secs, vol, cutoff) { if (!audio()) return; const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .4); g.gain.linearRampToValueAtTime(0, t + secs); s.connect(f).connect(g).connect(ac.destination); s.start(); s.stop(t + secs + .1); }
  function alertTone() { if (!audio()) return; for (let i = 0; i < 4; i++) { tone(620, ac.currentTime + i * .5, .38, .05, 'square'); tone(930, ac.currentTime + i * .5, .38, .04, 'square'); } }
  function staticOn() { if (!audio() || hiss) return; hiss = noise(); const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 2400; g.gain.value = .012; hiss.connect(f).connect(g).connect(ac.destination); hiss.start(); }

  function finish(task) {
    done.add(task.id); say(task.say); audio();
    // The morning quietly teaches the three pitches that matter later (Astra: the tutorial happens before you know you are playing).
    if (ac) tone({ door: 330, kettle: 220, stove: 110 }[task.id] ?? 0, ac.currentTime + .1, 1.8, task.id in { door: 1, kettle: 1, stove: 1 } ? .04 : 0, 'sine');
    if (task.id === 'door') { dog.position.set(CX + 1.2, .08, 2.2); dog.rotation.y = -.6; dog.scale.y = .8; }
    if (task.id === 'kettle') { mug.position.set(CX + 3.05, .82, 4.05); }
    if (task.id === 'speaker') { playlist(true); sig.radio = 'FM 89.9 ♪'; }
    if (task.id === 'stove') food.visible = true;
    if (task.id === 'eat') { plate.visible = true; food.visible = false; eventT = 0; phase = 'event'; }
  }
  function dismissAlert() {
    if (!alertOpen) return; alertOpen = false; alertEl.hidden = true; sig.radio = 'AM ··· 110 220 330'; say(COPY.field, 11);
    if (audio()) for (const [i, hz] of COPY.fieldTones.entries()) tone(hz, ac.currentTime + .4 + i * .9, 5 - i * .9, .05, 'sine');   // the field speaks through the AM radio first
  }
  const open = t => !done.has(t.id) && (t.after ?? []).every(a => done.has(a));
  let shownStrip = '';

  if (phase === 'day') travel('condo');
  return {
    get phase() { return phase; }, get signals() { return { ...sig }; }, get done() { return [...done]; },
    update(dt, time, amount, active, quiet) {
      const home = Math.abs(player.pos.x - CX) < 7.4 && Math.abs(player.pos.z - CZ) < 5.4;
      // Batteries are always live: driving spends the car, the deck sips once it is all you have.
      if (active && isDriving()) sig.car = Math.max(0, sig.car - dt / 15);
      if (active && phase === 'limbo') sig.deck = Math.max(0, sig.deck - dt / 120);

      // ---- The event ----
      let shake = 0;
      if (phase === 'event') {
        if (active) eventT += dt; const t = eventT;
        needle.rotation.y = t < 1.5 ? Math.sin(t * 60) * .25 * t : Math.sin(t * 43) * .6;
        if (t > .4 && t - dt <= .4) { say('The needle moves before anything else does. He is already looking at the door.', 3); dog.scale.y = 1; dog.position.y = 0; dog.rotation.y = Math.PI * .75; }
        if (t > 1.5 && t - dt <= 1.5) rumble(6.5, .9, 70);
        if (t > 1.5 && t < 8) shake = quiet ? 0 : Math.sin(clamp((t - 1.5) / 6.5, 0, 1) * Math.PI) * .07;
        if (t > 5 && t - dt <= 5) {                                                         // the explosion, somewhere outside the window
          rumble(3.2, 1.2, 180); playlist(false); if (ac) tone(220, ac.currentTime, 1.6, .05, 'sawtooth');
          if (!quiet) { flash.style.transition = 'none'; flash.style.opacity = .95; requestAnimationFrame(() => { flash.style.transition = 'opacity 2.4s'; flash.style.opacity = 0; }); }
          sig.grid = 0; sig.radio = 'AM ··· static'; staticOn();
        }
        if (t > 7 && t - dt <= 7) sig.wifi = 0;
        if (t > 8 && sig.cell > 0) sig.cell = Math.max(0, 4 - Math.floor((t - 8) / .9));
        if (t > 9 && !alertShown) { alertShown = alertOpen = true; alertTone(); alertEl.innerHTML = '<b>⚠ ' + COPY.alert[0] + '</b>' + COPY.alert.slice(1).join('<br>') + '<small>now · tap to dismiss</small>'; alertEl.hidden = false; }
        if (t > 13 && !alertOpen) {
          phase = 'limbo'; try { localStorage.setItem('mw-opening', 'limbo'); } catch {}
          // Insanity is Astra's: announce the transition and let dream-loop decide what to do with it (it asked for a one-time rise to 12).
          dispatchEvent(new CustomEvent('mallworld:transition', { detail: { insanity: 12 } }));
        }
      }
      if (phase === 'limbo') limboT += dt;
      const dark = phase === 'limbo' ? clamp(limboT / 4, 0, 1) : phase === 'event' && eventT > 5 ? 1 : 0;      // lights die at the blast; colour drains after

      // ---- The room's look, only while you are in it ----
      if (home) {
        for (const l of ceil) l.intensity = 14 * (1 - (phase === 'day' ? 0 : phase === 'event' ? (eventT > 5 ? 1 : 0) : 1));
        if (hemi) hemi.intensity = hemiBase * (phase === 'day' ? 1 : phase === 'event' ? (eventT > 5 ? .45 : 1) : .45 - .25 * dark);
        const lightsOut = phase !== 'day' && (phase === 'limbo' || eventT > 5);
        screenOn.emissiveIntensity = screenNews.emissiveIntensity = lightsOut ? 0 : .7; if (lightsOut) { screenOn.color.set('#0c0c10'); screenNews.color.set('#0c0c10'); }
        windowM.emissive.set(lightsOut ? '#c2542a' : '#ffe9c4'); windowM.color.set(lightsOut ? '#3a2a2a' : '#ffe9c4');
        windowM.emissiveIntensity = lightsOut ? .35 + (quiet ? 0 : .2 * Math.sin(time * 7) * Math.sin(time * 2.3)) : .9;
        fire.intensity = lightsOut ? 6 + (quiet ? 0 : 3 * Math.sin(time * 9)) : 0;
        lampGlow.intensity = lightsOut ? 1.4 : 2.2; deckGlow.intensity = phase === 'limbo' ? 2.4 : 0; lcdM.emissiveIntensity = phase === 'limbo' ? 1.2 : .15; lcdM.emissive.set(phase === 'limbo' ? '#d8ff3e' : '#cfe0c0');
        if (lightsOut && scene.fog) { scene.fog.color.lerp(new T.Color('#23262b'), .9); }
        if (shake) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; camera.rotation.z += (Math.random() - .5) * shake * .3; }
      } else if (hemi && hemi.intensity !== hemiBase) hemi.intensity = hemiBase;
      if (!quiet && phase === 'day') needle.rotation.y = Math.sin(time * 2) * .02;

      // ---- Interactions ----
      const near = home && phase === 'day' ? TASKS.filter(open).map(t => [Math.hypot(player.pos.x - t.at[0], player.pos.z - t.at[1]), t]).filter(a => a[0] < 1.7).sort((a, b) => a[0] - b[0])[0]?.[1] : null;
      if (wantUse) { wantUse = false; if (alertOpen) dismissAlert(); else if (active && near) finish(near); }
      use.hidden = !(active && near); if (near) use.textContent = (mobile ? '' : 'E · ') + near.label;
      if (performance.now() > saidUntil) said.style.opacity = 0;

      // ---- The strip ----
      const bars = '▂▄▆█'.slice(0, sig.cell) || 'none', pct = v => Math.round(v) + '%';
      let html = `<b>CAR</b> ${pct(sig.car)} · <b>DECK</b> ${pct(sig.deck)}<br><b>CELL</b> <span class="${sig.cell ? '' : 'warn'}">${bars}</span> · <b>WIFI</b> <span class="${sig.wifi ? '' : 'warn'}">${sig.wifi ? 'on' : 'down'}</span> · <b>GRID</b> <span class="${sig.grid ? '' : 'warn'}">${sig.grid ? '60.0 Hz' : '-- Hz'}</span><br><b>RADIO</b> ${sig.radio}`;
      if (phase === 'day' && home) html += '<ul>' + TASKS.map(t => `<li class="${done.has(t.id) ? 'done' : open(t) ? '' : 'off'}">${done.has(t.id) ? '■' : '□'} ${t.label}</li>`).join('') + '</ul>';
      if (phase === 'limbo') html += `<ul><li>▶ ${COPY.objective}</li><li class="off">Car ${pct(sig.car)} is the only charge you have.</li></ul>`;
      if (html !== shownStrip) { strip.innerHTML = shownStrip = html; }
    }
  };
}
