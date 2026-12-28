// dream-depths.js — the places people recognise from the shared dream (r/TheMallWorld and its coverage, Dec 2026):
// an elevator that loops, a lower floor that is not listed — amber light, wooden guardrails, a pristine 1990s concourse
// with the stores closed and the merchandise still there — an escalator that goes on too long, and an exit that
// lets you back in. None of it is on the atlas. Words and sound direction are Astra's (2 Dec 2026).
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';
import { mountDepthsMall, inWings } from './dream-depths-mall.js?v=look8';
import { EYE } from '@mall/world';

export const DEPTHS_COPY = {
  // words by Astra (2 Dec 2026): first person, the player and KT find things out together
  loop: ["I don't think we went anywhere.", "The number changed. The carpet didn't.", "Maybe it isn't waiting for a number."],
  still: 'It was waiting for me to stop asking.',
  arrive: 'Everything is the color of old honey. The stores are closed, but nothing has been put away. It smells like elementary school.',
  ride: "I've been going up for longer than the building is tall.",
  top: 'Oh. An exit.', out: ["I'm inside again.", 'Maybe this is what outside looks like now.', "The door works. The world doesn't."],
  phone: ['Someone takes a breath on the other end. I wait for my name.', "There isn't a cord."], ringing: 'A telephone is ringing nearby.',
  call: 'You can stop looking for the way out now.', entry: 'I thought I was trying to leave. I think I was being brought somewhere.',
  chapter: ['END OF CHAPTER I', 'AFTER CLOSING'], tease: 'Chapter II · The Wakeful is still to come. The mall stays open, and your place is saved on this device.',   // [ph] tease for Astra
  go: 'Keep exploring', stay: 'Not yet', keep: 'Keep a print of your run',   // [ph] keep
  signs: ['CASSETTES', 'PHOTO · 1 HR', 'SOFT WARES', 'PRETZEL TIME?', 'SHOES SHOES', 'THE GLOBE ROOM'],
};
const AT = [-3, 23.3], HOME = [870.5, 5.25], CAB = [1120, 40], LX = 1120, LZ = 0, TOP = [1180, 0];

export function mountDepths({ scene, world, player, camera, morning, field = null, bloom = null, pause = () => {}, enter = () => {} }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); scene.add(o); return o; }, B = (...a) => world.box(...a);
  const st = { loops: 0, arrived: false, exits: 0, phone: false, origin: 'atrium', ended: false, next: false }; try { Object.assign(st, JSON.parse(localStorage.getItem('mw-depths') ?? '{}')); } catch {}
  const save = () => { try { localStorage.setItem('mw-depths', JSON.stringify(st)); } catch {} };
  const tone = (...a) => morning.sound.tone(...a), now = () => morning.sound.now;
  const tex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  const carpet = tex(128, 128, g => { g.fillStyle = '#2f3f52'; g.fillRect(0, 0, 128, 128); const c = ['#e0457f', '#3fc7c0', '#f3c56b', '#8a5fd0']; for (let i = 0; i < 26; i++) { g.fillStyle = c[i % 4]; g.save(); g.translate((i * 53) % 128, (i * 89) % 128); g.rotate(i); if (i % 3 === 0) g.fillRect(-7, -1.5, 14, 3); else if (i % 3 === 1) { g.beginPath(); g.moveTo(0, -6); g.lineTo(6, 5); g.lineTo(-6, 5); g.fill(); } else { g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); } g.restore(); } }, 10, 3);
  const wood = mat('#7a4a2a', { roughness: .45 }), brass = mat('#c9a45a', { metalness: .7, roughness: .3 }), wallM = surf(mat('#e7d3b3'), 'white_plaster_02', { size: 2.6, relief: .5 }), dark = mat('#2a2230'), amber = '#ffb65c';
  const sign = (text, x, y, z, ry, col) => { const t = tex(256, 64, g => { g.fillStyle = '#1b1620'; g.fillRect(0, 0, 256, 64); g.fillStyle = col; g.font = '700 30px Georgia,serif'; g.textAlign = 'center'; g.shadowColor = col; g.shadowBlur = 12; g.fillText(text, 128, 42, 240); }); const m = add(new T.PlaneGeometry(2.6, .65), new T.MeshBasicMaterial({ map: t }), x, y, z); m.rotation.y = ry; return m; };

  // ---- the elevator door in the atrium, and the cabin ----
  const doorM = mat('#b9bec6', { metalness: .8, roughness: .3 }); add(new T.BoxGeometry(1.5, 2.3, .08), doorM, AT[0], 1.15, AT[1] + .4); add(new T.BoxGeometry(.03, 2.3, .09), dark, AT[0], 1.15, AT[1] + .39);
  const ind = tex(64, 32, g => { g.fillStyle = '#120a0a'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#ff7a3a'; g.font = '700 22px ui-monospace,monospace'; g.textAlign = 'center'; g.fillText('▼ 1', 32, 24); }); add(new T.PlaneGeometry(.4, .2), new T.MeshBasicMaterial({ map: ind }), AT[0], 2.5, AT[1] + .35).rotation.y = Math.PI;
  // the same door by KT's front door, on the building's street face. It is not there in the morning: it appears once the ground outside is held.
  const homeDoor = new T.Group(); homeDoor.position.set(HOME[0], 0, HOME[1] + .05); scene.add(homeDoor); homeDoor.visible = false;
  { const fr = new T.Mesh(new T.BoxGeometry(1.8, 2.5, .1), mat('#3a3340')); fr.position.set(0, 1.25, 0); const d = new T.Mesh(new T.BoxGeometry(1.5, 2.3, .08), doorM); d.position.set(0, 1.15, .04); const seam = new T.Mesh(new T.BoxGeometry(.03, 2.3, .09), dark); seam.position.set(0, 1.15, .045);
    const lamp = new T.Mesh(new T.PlaneGeometry(.4, .2), new T.MeshBasicMaterial({ map: ind })); lamp.position.set(0, 2.62, .06); const glowL = new T.PointLight('#ffb65c', 2.2, 5); glowL.position.set(0, 2.2, .9); homeDoor.add(fr, d, seam, lamp, glowL); }
  B(CAB[0], -.1, CAB[1], 3, .2, 3, dark); B(CAB[0], 2.7, CAB[1], 3, .2, 3, mat('#d8cfc2'));
  for (const [x, z, w, d] of [[0, -1.5, 3, .1], [0, 1.5, 3, .1], [-1.5, 0, .1, 3], [1.5, 0, .1, 3]]) B(CAB[0] + x, 1.3, CAB[1] + z, w, 2.6, d, mat('#8a6f58', { roughness: .4 }), true);
  for (const s of [-1, 1]) B(CAB[0] + s * 1.42, 1, CAB[1], .06, .06, 2.8, brass);
  const floorC = document.createElement('canvas'); floorC.width = 64; floorC.height = 32; const floorT = new T.CanvasTexture(floorC); const showFloor = t => { const g = floorC.getContext('2d'); g.fillStyle = '#120a0a'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#ff7a3a'; g.font = '700 22px ui-monospace,monospace'; g.textAlign = 'center'; g.fillText(t, 32, 24); floorT.needsUpdate = true; }; showFloor('1');
  add(new T.PlaneGeometry(.5, .25), new T.MeshBasicMaterial({ map: floorT }), CAB[0], 2.3, CAB[1] - 1.44); const cabLight = new T.PointLight('#ffe2b8', 0, 6); cabLight.position.set(CAB[0], 2.3, CAB[1]); scene.add(cabLight);
  for (let i = 0; i < 4; i++) add(new T.CylinderGeometry(.045, .045, .02, 12), i === 3 ? dark : brass, CAB[0] + 1.43, 1.5 - i * .16, CAB[1] - .7).rotation.z = Math.PI / 2;

  // ---- the lower floor ----
  B(LX, -.12, LZ, 44, .24, 12, new T.MeshStandardMaterial({ map: carpet, roughness: 1 })); B(LX, 3.5, LZ, 44, .2, 12, mat('#3a2a20'));
  for (const s of [-1, 1]) { B(LX - 10.7, 1.75, LZ + s * 6, 22.6, 3.5, .2, wallM, true); B(LX + 13.2, 1.75, LZ + s * 6, 17.6, 3.5, .2, wallM, true); }   // a doorway each side, to the wings (dream-depths-mall.js)
  const mall = mountDepthsMall({ scene, world, LX, LZ }); B(LX - 22, 1.75, LZ, .2, 3.5, 12, wallM, true); B(LX + 22, 1.75, LZ, .2, 3.5, 12, wallM, true);
  const grille = tex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#b9bec6'; g.lineWidth = 2; for (let y = 4; y < 64; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.stroke(); } for (let x = 4; x < 64; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); } }, 5, 4);
  const grilleM = new T.MeshBasicMaterial({ map: grille, transparent: true, side: T.DoubleSide }), goods = ['#e0457f', '#3fc7c0', '#f3c56b', '#8a5fd0', '#ff8a5c', '#7fd66f'].map(c => mat(c, { roughness: .5 })), signCol = ['#ff5fa2', '#3fe0d0', '#ffd24a', '#b48cff', '#ff8a5c', '#7fd6ff'];
  DEPTHS_COPY.signs.forEach((name, i) => { const side = i % 2 ? 1 : -1, x = LX - 14 + Math.floor(i / 2) * 11, z = LZ + side * 5.85;
    B(x, 1.3, z + side * .9, 6, 2.6, 1.6, mat('#1f1a24'));                                                   // the dark shop behind the grille
    const gr = add(new T.PlaneGeometry(6, 2.6), grilleM, x, 1.3, z - side * .02); gr.rotation.y = side > 0 ? Math.PI : 0; sign(name, x, 3.0, z - side * .04, side > 0 ? Math.PI : 0, signCol[i]);
    for (let k = 0; k < 14; k++) add(new T.BoxGeometry(.22 + (k % 3) * .08, .2 + (k % 4) * .09, .2), goods[(k + i) % 6], x - 2.5 + (k % 7) * .8, .5 + Math.floor(k / 7) * .8, z + side * .22);            // still on the shelves
    for (let r = 0; r < 2; r++) add(new T.BoxGeometry(5.6, .04, .4), wood, x, .36 + r * .8, z + side * .25); });
  for (const s of [-1, 1]) { B(LX, .95, LZ + s * 1.6, 30, .07, .09, wood); B(LX, .5, LZ + s * 1.6, 30, .04, .05, brass); for (let i = 0; i <= 10; i++) B(LX - 15 + i * 3, .48, LZ + s * 1.6, .07, .96, .07, wood, i % 5 === 0); }   // wooden guardrails round a sunken court
  B(LX, .012, LZ, 30, .02, 3.1, mat('#3a2a44', { roughness: .4 })); add(new T.CylinderGeometry(1.2, 1.3, .35, 24), mat('#cfc6b8'), LX, .18, LZ); add(new T.CylinderGeometry(1.05, 1.05, .05, 24), mat('#1e2a33', { roughness: .2 }), LX, .33, LZ);
  for (let i = 0; i < 9; i++) add(new T.CylinderGeometry(.03, .03, .008, 8), brass, LX + Math.cos(i * 2.4) * (.2 + i * .09), .36, LZ + Math.sin(i * 2.4) * (.2 + i * .09));          // coins in a dry fountain
  for (const px of [-10, 10]) world.plant(LX + px, LZ);
  const lamps = [-14, 0, 14].map(dx => { const l = new T.PointLight(amber, 0, 22); l.position.set(LX + dx, 2.9, LZ); scene.add(l); add(new T.SphereGeometry(.28, 12, 8), mat('#fff0d8', { emissive: amber, emissiveIntensity: 1.6 }), LX + dx, 3.2, LZ); return l; });
  B(LX - 21.85, 1.15, LZ, .1, 2.3, 1.5, doorM); sign('▲', LX - 21.78, 2.6, LZ, Math.PI / 2, '#ff7a3a').scale.set(.25, .6, 1);                    // the elevator, from below
  // a 1990s wall payphone: steel face, keypad, coin slot, a lit sign, side panels. It has no cord (the script says so).
  const px = LX - 8, pz = LZ - 5.6, shellM = mat('#2c3a58', { roughness: .5 }), steel = mat('#aab0b8', { metalness: .75, roughness: .35 }), keyM = mat('#e9e4d8', { roughness: .5 });
  B(px, .45, pz, .34, .9, .3, shellM); B(px, 1.3, pz, .62, .86, .36, shellM, true); for (const s of [-1, 1]) B(px + s * .42, 1.42, pz + .12, .05, 1.2, .62, shellM); B(px, .82, pz + .14, .84, .05, .58, steel);   // post, body, side panels, shelf
  B(px + .06, 1.32, pz + .19, .44, .7, .02, steel); B(px + .14, 1.56, pz + .205, .2, .07, .01, dark); B(px + .2, 1.45, pz + .21, .05, .012, .012, dark); B(px + .14, 1.07, pz + .205, .12, .09, .012, dark);          // face plate, display, coin slot, coin return
  for (let i = 0; i < 12; i++) B(px + .07 + (i % 3) * .07, 1.38 - Math.floor(i / 3) * .062, pz + .21, .048, .042, .02, keyM);
  for (const y of [1.33, 1.08]) B(px - .17, y - .01, pz + .2, .13, .05, .05, dark);                                                                                                          // the cradle
  B(px, 2.1, pz + .1, .89, .2, .56, shellM); sign('TELEPHONE', px, 2.1, pz + .39, 0, '#ffd9a0').scale.set(.34, .28, 1);
  const handM = mat('#17151c', { roughness: .35 }), handset = add(new T.BoxGeometry(.055, .3, .05), handM, px - .17, 1.2, LZ - 5.33);
  for (const s of [-1, 1]) { const cup = new T.Mesh(new T.CylinderGeometry(.05, .058, .07, 16), handM); cup.rotation.x = Math.PI / 2; cup.position.set(0, s * .14, -.012); handset.add(cup); }
  const bellM = mat('#5a3a1a', { emissive: amber, emissiveIntensity: 0 }); add(new T.SphereGeometry(.06, 14, 10), bellM, px, 1.88, LZ - 5.36); const bellL = new T.PointLight(amber, 0, 7); bellL.position.set(LX - 8, 1.9, LZ - 4.9); scene.add(bellL);   // the ringer lamp: lit only while it rings                     // a payphone
  // the escalator at the far end: too steep, and its top keeps its distance
  const esc = new T.Group(); esc.position.set(LX + 17.5, 0, LZ); scene.add(esc); const stepM = mat('#5c5f66', { metalness: .6, roughness: .4 });
  const steps = Array.from({ length: 46 }, (_, i) => { const s = new T.Mesh(new T.BoxGeometry(.5, .08, 1.4), stepM); esc.add(s); return s; });
  for (const s of [-1, 1]) { const rail = new T.Mesh(new T.BoxGeometry(31.2, .1, .12), mat('#1b1620', { roughness: .3 })); rail.position.set(9.5 - .7, 12.35 + .55, s * .78); const skirt = new T.Mesh(new T.BoxGeometry(31.2, .9, .05), mat('#8f949c', { metalness: .6, roughness: .35 })); skirt.position.set(9.5 - .35, 12.35 + .28, s * .76); skirt.rotation.z = Math.atan(1.3); esc.add(skirt); rail.rotation.z = Math.atan(1.3); esc.add(rail); }
  const shaft = add(new T.PlaneGeometry(4.2, 1.7), new T.MeshBasicMaterial({ color: '#050308' }), LX + 19.8, 3.39, LZ); shaft.rotation.x = Math.PI / 2;   // it goes up into the dark
  const glow = add(new T.PlaneGeometry(2, 3), new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: .8 }), LX + 21.7, 3.2, LZ); glow.rotation.y = -Math.PI / 2;
  // the exit hall
  B(TOP[0], -.1, TOP[1], 8, .2, 6, surf(mat('#cfc6b8', { roughness: .4 }), 'marble_01', { size: 2.6 })); B(TOP[0], 3.1, TOP[1], 8, .2, 6, mat('#efe6da')); B(TOP[0], 1.5, TOP[1] - 3, 8, 3, .2, wallM, true); B(TOP[0], 1.5, TOP[1] + 3, 8, 3, .2, wallM, true); B(TOP[0] - 4, 1.5, TOP[1], .2, 3, 6, wallM, true);
  const exitGlass = add(new T.PlaneGeometry(3.2, 2.5), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92 }), TOP[0] + 3.95, 1.25, TOP[1]); exitGlass.rotation.y = -Math.PI / 2; sign('EXIT', TOP[0] + 3.9, 2.78, TOP[1], -Math.PI / 2, '#5cff8a').scale.set(.5, .7, 1);
  const exitLight = new T.PointLight('#ffffff', 0, 12); exitLight.position.set(TOP[0] + 2.5, 2, TOP[1]); scene.add(exitLight);

  const flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;z-index:8;pointer-events:none;background:#fff;opacity:0;transition:opacity .5s'; document.body.append(flashEl);
  const flash = (col = '#fff') => { flashEl.style.background = col; flashEl.style.transition = 'none'; flashEl.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { flashEl.style.transition = 'opacity 1.1s'; flashEl.style.opacity = 0; })); };
  const go = (x, z, yaw) => { player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = 0; };
  const where = () => Math.abs(player.pos.x - CAB[0]) < 1.6 && Math.abs(player.pos.z - CAB[1]) < 1.6 ? 'cab' : (Math.abs(player.pos.x - LX) < 22.5 && Math.abs(player.pos.z - LZ) < 6.5) || inWings(player.pos.x - LX, player.pos.z - LZ) ? 'lower' : Math.abs(player.pos.x - TOP[0]) < 4.5 && Math.abs(player.pos.z - TOP[1]) < 3.5 ? 'top' : '';

  // ---- sound (layers and rules by Astra, 2 Dec 2026): quiet enough that you wonder whether you are hearing anything.
  // Electrical hum 60 + 120 Hz · ventilation, filtered noise 180–650 Hz · forgotten mall music 220 / 277 / 330 / 415 Hz ·
  // elevator motor 110 Hz sliding toward 55 · escalator 85 Hz and pulses that lose their rhythm · payphone 350 + 440 Hz then a breath.
  // Silence is an event: everything stops just before the cabin goes down, and the music breaks mid-note at the exit.
  let A = null;
  const sound = () => { if (A) return A; const ac = morning.sound.ctx; if (!ac) return null;
    const out = ac.createGain(); out.connect(ac.destination); const bus = () => { const g = ac.createGain(); g.gain.value = 0; g.connect(out); return g; };
    const floor = bus(), cab = bus(), esc = bus(), buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const osc = (hz, type, vol, to) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz; g.gain.value = vol; o.connect(g).connect(to); o.start(); return { o, g }; };
    const noise = (lo, hi, vol, to, loop = true) => { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = buf; n.loop = loop; f.type = 'bandpass'; f.frequency.value = Math.sqrt(lo * hi); f.Q.value = Math.sqrt(lo * hi) / (hi - lo); g.gain.value = vol; n.connect(f).connect(g).connect(to); n.start(); return { n, f, g }; };
    osc(60, 'sine', .05, floor); osc(120, 'sine', .016, floor); const vent = noise(180, 650, .05, floor), motor = osc(110, 'triangle', .05, cab), motor8 = osc(110, 'square', 0, cab); osc(60, 'sine', .03, cab); osc(85, 'sine', .06, esc);
    return A = { ac, out, floor, cab, esc, vent, motor, motor8, noise, music: bus() }; };
  const NOTES = [220, 277, 330, 415, 330, 277, 220, 415, 277, 330], LEN = 6.5;
  const env = t => t < .5 ? t / .5 : Math.exp(-(t - .5) * .75);                            // one soft note: half a second in, a long way out
  let noteI = 0, noteAt = -99, nextNote = 0, cur = null, heldAt = -1, ventT = 0, pulse = [0, 0], musicStop = 0, musicActive = false; const musicVoices = new Set();
  const playNote = (from = 0) => { const s = sound(); if (!s) return; const t0 = s.ac.currentTime, g = s.ac.createGain(), hz = NOTES[noteI % NOTES.length]; g.gain.setValueAtTime(.0001, t0);
    for (let t = from; t <= LEN; t += .25) g.gain.linearRampToValueAtTime(Math.max(.0001, env(t) * .05), t0 + (t - from) + .02); g.connect(s.music);
    const os = [0, -9].map(c => { const o = s.ac.createOscillator(); o.type = 'sine'; o.frequency.value = hz; o.detune.value = c; o.connect(g); o.start(t0); o.stop(t0 + LEN - from + .1); return o; }); cur = { g, os }; const v = cur; musicVoices.add(v); os[0].onended = () => { musicVoices.delete(v); g.disconnect(); }; noteAt = t0 - from; };
  const cutMusic = () => { if (!A) return; const t = A.ac.currentTime - noteAt; if (cur && t < LEN) heldAt = Math.max(0,t); for (const v of musicVoices) { v.g.disconnect(); for (const o of v.os) try { o.stop(); } catch {} } musicVoices.clear(); cur = null; A.music.gain.cancelScheduledValues(A.ac.currentTime); A.music.gain.setValueAtTime(0,A.ac.currentTime); };
  const setMusicActive = on => { if (musicActive === on) return; musicActive = on; if (!on) cutMusic(); };
  const tick = t => { const s = sound(); if (!s) return; const n = s.ac.createBufferSource(), f = s.ac.createBiquadFilter(), g = s.ac.createGain(); n.buffer = s.vent.n.buffer; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.09, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .07); n.connect(f).connect(g).connect(s.esc); n.start(t, Math.random()); n.stop(t + .1); };
  const breath = () => { const s = sound(); if (!s) return; const t = s.ac.currentTime; for (const hz of [350, 440]) tone(hz, t, 1.5, .03, 'sine');
    const n = s.ac.createBufferSource(), f = s.ac.createBiquadFilter(), g = s.ac.createGain(); n.buffer = s.vent.n.buffer; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t + 1.5); f.frequency.exponentialRampToValueAtTime(1800, t + 2.9); g.gain.setValueAtTime(.0001, t + 1.5); g.gain.linearRampToValueAtTime(.05, t + 2.7); g.gain.linearRampToValueAtTime(.0001, t + 2.95); n.connect(f).connect(g).connect(s.out); n.start(t + 1.5); n.stop(t + 3.1); };

  let lastW = '', stillT = 0, riding = 0, cabFrom = 'atrium', chose = false, falling = 0, hush = 0, ducked = false;
  const ding = () => { tone(1320, now() + .02, .5, .04, 'sine'); };   // Astra (3 Dec 2026): the ordinary lift's two-note chime, with the second note missing
  const descend = () => { st.arrived = true; save(); falling = 0; if (A) { const t = A.ac.currentTime; A.motor8.g.gain.cancelScheduledValues(t); A.motor8.g.gain.setValueAtTime(0, t); A.motor.g.gain.cancelScheduledValues(t); A.motor.g.gain.setValueAtTime(.05, t); } ducked = false; flash('#ffb65c'); go(LX - 20, LZ, -Math.PI / 2); morning.say(DEPTHS_COPY.arrive, 9); hush = (A ? A.ac.currentTime : 0) + 10; morning.sound.duck(1, 3); };
  const surface = () => { if (st.origin === 'street') go(HOME[0], HOME[1] + 1.6, Math.PI); else go(AT[0], AT[1] - 1.6, 0); };   // back to the door you came down by
  // ---- the ending (Astra, 2 Dec 2026): after the third time the exit returns you inside, the payphone rings. One sentence. The Book opens. ----
  const ringing = () => st.exits >= 3 && !st.ended;
  const endEl = document.createElement('div'); endEl.id = 'chapter-end'; endEl.hidden = true; endEl.setAttribute('role', 'dialog'); endEl.setAttribute('aria-label', 'End of chapter one');
  endEl.innerHTML = '<p class="entry"></p><p class="title"><b></b><span></span></p><p class="tease"></p><p class="pick"><button type="button" class="go"></button><button type="button" class="stay"></button></p><p class="keep"><a href="./keepsake.html" target="_blank" rel="noopener"></a></p>';
  const endCss = document.createElement('style'); endCss.textContent = `#chapter-end{position:fixed;inset:0;z-index:40;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:28px;opacity:0;transition:opacity 2.4s}#chapter-end.on{opacity:1}#chapter-end[hidden]{display:none}
  #chapter-end p{margin:0;text-align:center;opacity:0;transition:opacity 1.8s}#chapter-end p.on{opacity:1}
  #chapter-end .entry{max-width:440px;padding:26px 28px;background:#f3ead8;color:#2a2219;font:italic 22px/1.55 "Snell Roundhand","Segoe Script","Bradley Hand","Apple Chancery",cursive;border-radius:3px;box-shadow:0 0 60px #f3ead822;transform:rotate(-1.2deg)}
  #chapter-end .title b{display:block;font:500 13px ui-monospace,Menlo,monospace;letter-spacing:.42em;color:#fff6eecc}#chapter-end .title span{display:block;margin-top:10px;font:italic 26px Georgia,serif;color:#fff6ee;letter-spacing:.06em}
  #chapter-end .tease{max-width:420px;font:12px/1.6 ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#fff6ee99}#chapter-end .pick{display:flex;gap:14px}#chapter-end button{min-height:44px;padding:10px 20px;border-radius:99px;border:1px solid #fff6;background:none;color:#fff6ee;font:14px Georgia,serif;cursor:pointer}#chapter-end button.go{background:#fff6ee;color:#17121f}
  #chapter-end .keep{margin-top:-14px}#chapter-end .keep a{display:inline-block;padding:12px;color:#fff6eecc;font:14px Georgia,serif;text-underline-offset:.25em}#chapter-end p:not(.on){pointer-events:none;visibility:hidden}
  @media (prefers-reduced-motion:reduce){#chapter-end,#chapter-end p{transition:none}}`; document.head.append(endCss); document.body.append(endEl);
  endEl.querySelector('.entry').textContent = DEPTHS_COPY.entry; endEl.querySelector('.title b').textContent = DEPTHS_COPY.chapter[0]; endEl.querySelector('.title span').textContent = DEPTHS_COPY.chapter[1]; endEl.querySelector('.tease').textContent = DEPTHS_COPY.tease; endEl.querySelector('.go').textContent = DEPTHS_COPY.go; endEl.querySelector('.stay').textContent = DEPTHS_COPY.stay; endEl.querySelector('.keep a').textContent = DEPTHS_COPY.keep;
  let endTimers = [];
  const closeEnd = next => { for (const t of endTimers) clearTimeout(t); endTimers = []; if (next) st.next = true; save(); musicStop = 0; endEl.classList.remove('on'); setTimeout(() => { endEl.hidden = true; for (const q of endEl.querySelectorAll('p')) q.classList.remove('on'); }, 900); morning.sound.duck(1, 2); player.frozen = false; enter(); };
  endEl.querySelector('.go').onclick = () => closeEnd(true); endEl.querySelector('.stay').onclick = () => closeEnd(false);
  const chapterEnd = again => { calling = false; st.ended = true; save(); player.frozen = true; pause(); const intro = document.getElementById('intro'); if (intro) intro.hidden = true; endEl.hidden = false; requestAnimationFrame(() => endEl.classList.add('on')); morning.sound.duck(0, 1.2); cutMusic();
    const show = (sel, ms) => endTimers.push(setTimeout(() => endEl.querySelector(sel).classList.add('on'), ms)); show('.entry', again ? 400 : 2600); show('.title', again ? 1200 : 8200); show('.tease', again ? 1400 : 9600); show('.pick', again ? 1600 : 11000); show('.keep', again ? 1600 : 11000); };
  let calling = false;   // between answering and the chapter card the phone offers nothing
  const answer = () => { calling = true; const s = sound(); if (s) { const t = s.ac.currentTime; tone(480, t, .09, .03, 'square'); } cutMusic(); musicStop = (A ? A.ac.currentTime : 0) + 60; morning.say('“' + DEPTHS_COPY.call + '”', 6);
    setTimeout(() => { tone(350, now(), .5, .02, 'sine'); }, 5200); setTimeout(() => chapterEnd(false), 6400); st.ended = true; save(); };
  let ringT = 0, rings = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ring = dt => { ringT -= dt; if (ringT > 0) return; ringT = 4.2; if (rings < 2 || rings % 4 === 0) morning.say(DEPTHS_COPY.ringing, 4); rings++; const s = sound(); if (!s) return; const d = Math.hypot(player.pos.x - (LX - 8), player.pos.z - (LZ - 5.6)), v = Math.max(.012, .07 * (1 - d / 40)), t0 = s.ac.currentTime + .05;
    for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const t = t0 + k * 1.1 + i * .045; tone(i % 2 ? 1320 : 1100, t, .05, v, 'sine'); } };
  morning.hooks.push(({ dist }) => { if (morning.phase !== 'limbo' || riding || falling) return null; const w = where();
    const up = !w && dist(AT[0], AT[1] - .8) < 1.8 ? 'atrium' : !w && homeDoor.visible && dist(HOME[0], HOME[1] + 1.1) < 1.7 ? 'street' : '';
    if (up) return { label: 'Call the elevator', chapterGate: up === 'street', run: () => { cabFrom = up; st.origin = up; save(); stillT = 0; chose = false; showFloor('1'); ding(); go(CAB[0], CAB[1] + .4, 0); } };
    if (w === 'cab' && dist(CAB[0] + 1, CAB[1] - .7) < 1.1) return { label: 'Use elevator controls', run: () => { chose = true; stillT = 0; st.loops++; save(); const n = ['3', '2', '1', '1', '1', '1 ', 'l'][Math.min(6, st.loops)]; showFloor(n);
      setTimeout(() => { chose = false; if (where() !== 'cab') return; ding(); morning.say(DEPTHS_COPY.loop[Math.min(2, st.loops - 1)], 6); if (cabFrom === 'lower') go(LX - 20, LZ, -Math.PI / 2); else surface(); }, 2300); } };
    if (w === 'lower') { if (dist(LX - 21, LZ) < 1.7 && !ringing() && !calling) return { label: 'Call the elevator', run: () => { ding(); flash('#fff0d8'); surface(); } };
      if (dist(LX - 8, LZ - 4.9) < 1.4) { if (calling) return null; if (ringing()) return { label: 'Answer the phone', run: answer }; if (st.ended && !st.next) return { label: 'Pick up the phone', run: () => chapterEnd(true) };
        return { label: 'Pick up the phone', run: () => { st.phone = true; save(); breath(); setTimeout(() => morning.say(DEPTHS_COPY.phone[0], 5), 1500); setTimeout(() => morning.say(DEPTHS_COPY.phone[1], 5), 7000); } }; }
      if (dist(LX + 17, LZ) < 1.8) return { label: 'Ride the escalator', run: () => { riding = .001; pulse = [0, 0]; setTimeout(() => morning.say(DEPTHS_COPY.ride, 6), 4500); } }; }
    if (w === 'top' && dist(TOP[0] + 3, TOP[1]) < 1.8) return { label: 'Push through the exit', run: () => { st.exits++; if (st.exits === 3) { ringT = 7.2; rings = 0; } save(); cutMusic(); musicStop = (A ? A.ac.currentTime : 0) + 2.2; flash('#fff'); go(LX - 12, LZ + 3.4, -Math.PI / 2); morning.say(DEPTHS_COPY.out[Math.min(2, st.exits - 1)], 7); } };
    return null; });

  // Spots where the story is the only thing to do: the stencil kit stays in the bag here (release gate item 4).
  const storySpot = () => { if (morning.phase !== 'limbo') return false; const w = where(), p = player.pos, near = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
    return w === 'cab' || (w === 'lower' && near(LX - 8, LZ - 4.9, 2.6)) || (!w && (near(HOME[0], HOME[1] + 1.1, 2.4) || near(866, 6.1, 2.4))); };

  return { storySpot, setMusicActive, state: st, get arrived() { return st.arrived; }, get exits() { return st.exits; }, get ended() { return st.ended; }, get next() { return st.next; }, get ringing() { return ringing(); }, get handsetTilt() { return handset.rotation.z; }, get heard() { return rings > 0 && ringing(); }, get doorShown() { return homeDoor.visible; }, get falling() { return falling; }, get riding() { return riding; }, get still() { return stillT; }, where, descend, get sound() { return A && { floor: A.floor.gain.value, cab: A.cab.gain.value, esc: A.esc.gain.value, note: noteI, held: heldAt, falling }; },
    update(dt, time, quiet) { const w = where(), limbo = morning.phase === 'limbo';
      cabLight.visible = w === 'cab'; cabLight.intensity = falling ? 6 * Math.max(.15, 1 - falling / 3) : 6; for (const l of lamps) { l.visible = w === 'lower'; l.intensity = quiet ? 16 : 16 + Math.sin(time * 9 + l.position.x) * .5; } exitLight.visible = w === 'top'; exitLight.intensity = 14; mall.update(w === 'lower', time, quiet);
      { const z = document.getElementById('zone'); if (z && w) { z.textContent = w === 'cab' ? 'ELEVATOR' : w === 'lower' ? 'LOWER LEVEL · NOT LISTED' : 'EXIT'; z.dataset.over = '1'; } else if (z && z.dataset.over === '1' && lastW) z.dataset.over = '0'; lastW = w; }
      homeDoor.visible = limbo && (st.arrived || (bloom?.healed ?? 0) >= 1);
      if (w === 'lower' && ringing() && !riding) ring(dt);
      { const rattle = w === 'lower' && ringing() && rings > 0 && !riding && ringT > 2.0, amp = calm.matches ? .04 : .12;   // the handset shakes for the 2.2 s burst
        if (rattle) { handset.rotation.z = Math.sin(time * 60) * amp; handset.position.y = 1.2 + Math.abs(Math.sin(time * 60)) * .015; } else { handset.rotation.z = 0; handset.position.y = 1.2; }
        const lit = rattle && (calm.matches || Math.sin(time * 18) > -.2); bellM.emissiveIntensity = lit ? 2.4 : 0; bellL.intensity = lit ? 5 : 0; }
      // the elevator only goes down when you stop asking: stand still, press nothing. First everything goes silent, then it moves.
      if (w === 'cab' && limbo && !chose && !falling) { const speed = Math.hypot(player.vel.x, player.vel.z); stillT = speed < .3 ? stillT + dt : 0;
        if (stillT > 2 && !ducked) { ducked = true; morning.sound.duck(0, .5); }                         // silence falls
        if (stillT > 4.5) { stillT = 0; falling = .001; showFloor('·'); morning.say(DEPTHS_COPY.still, 6); dispatchEvent(new Event('mallworld:descent')); const s = sound(); if (s) { const t = s.ac.currentTime; for (const m of [s.motor, s.motor8]) { m.o.frequency.cancelScheduledValues(t); m.o.frequency.setValueAtTime(110, t); m.o.frequency.exponentialRampToValueAtTime(55, t + 6); }
          s.motor.g.gain.setValueAtTime(.05, t); s.motor.g.gain.linearRampToValueAtTime(0, t + 5); s.motor8.g.gain.setValueAtTime(0, t); s.motor8.g.gain.linearRampToValueAtTime(.018, t + 5); } } }   // the motor becomes an 8-bit copy of itself, same pitch
      else if (w !== 'cab' || chose) stillT = 0;
      if (ducked && stillT <= 2 && !falling && w !== 'lower') { ducked = false; morning.sound.duck(1, .6); }
      if (falling) { falling += dt; player.vel.set(0, 0, 0); if (falling > 6.5) { cabFrom = 'lower'; descend(); } }
      // buses: what you can hear depends on where you are; nothing at all while the silence holds
      const s = (w || A) && limbo ? sound() : A; if (s) { const t = s.ac.currentTime, silent = w === 'cab' && stillT > 2 && !falling; const hushing = t < hush, musicOff = t < musicStop;
        s.cab.gain.setTargetAtTime(w === 'cab' && !silent ? (falling || chose ? 1 : .25) : 0, t, silent ? .15 : .5);
        s.floor.gain.setTargetAtTime(w === 'lower' && !riding ? (musicOff ? 0 : 1) : w === 'top' || riding ? .45 : 0, t, musicOff ? .02 : hushing ? 4 : 1.2);
        s.esc.gain.setTargetAtTime(riding ? 1 : w === 'lower' ? Math.max(0, 1 - Math.abs(player.pos.x - (LX + 17.5)) / 14) * .5 : 0, t, .6);
        ventT -= dt; if (ventT <= 0) { ventT = 3 + Math.random() * 6; s.vent.g.gain.setTargetAtTime(.02 + Math.random() * .06, t, 2.5); }                 // slow, irregular
        // forgotten mall music: sparse, distant; denser by the exit so there is always a note to break
        s.music.gain.setTargetAtTime(musicActive && !musicOff ? (w === 'lower' && !riding ? 1 : w === 'top' || riding ? .45 : 0) : 0,t,.06);
        if (musicActive && (w === 'lower' || w === 'top' || riding) && !musicOff) { if (heldAt >= 0) { playNote(heldAt); heldAt = -1; nextNote = t + 4; }            // it resumes exactly where it stopped
          else if (t >= nextNote) { noteI++; playNote(); nextNote = t + (w === 'top' ? 2.4 : 4.5 + ((noteI * 7) % 5)); } }
        // the escalator: two mechanical pulses that slowly stop agreeing
        if (riding || (w === 'lower' && Math.abs(player.pos.x - (LX + 17.5)) < 12)) { const drift = 1 + Math.min(.09, riding * .008); for (let k = 0; k < 2; k++) { if (pulse[k] < t) pulse[k] = t + .1 + k * .26; while (pulse[k] < t + .2) { tick(pulse[k]); pulse[k] += .52 * (k ? drift : 1); } } } }
      // the escalator: you climb, and the steps keep coming
      steps.forEach((s, i) => { const u = ((i / 46) + (quiet ? 0 : time * .05)) % 1; s.position.set(u * 19, u * 24.7, 0); });
      if (riding) { riding += dt; const u = Math.min(1, riding / 11), e = 1 - Math.pow(1 - u, 1.6); player.pos.set(LX + 17.5 + e * 3.2, EYE + e * 4.2, LZ); player.vel.set(0, 0, 0); camera.position.copy(player.pos); player.yaw = -Math.PI / 2; camera.rotation.set(.5 - e * .2, -Math.PI / 2, 0, 'YXZ');
        glow.material.opacity = .5 + e * .5; if (riding > 11) { riding = 0; flash('#fff3d6'); go(TOP[0] - 2.6, TOP[1], -Math.PI / 2); morning.say(DEPTHS_COPY.top, 5); } } },
  };
}
