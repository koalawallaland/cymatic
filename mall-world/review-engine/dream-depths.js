// dream-depths.js — the places people recognise from the shared dream (r/TheMallWorld and its coverage, Dec 2026):
// an elevator that loops, a lower floor that is not listed — amber light, wooden guardrails, a pristine 1990s concourse
// with the stores closed and the merchandise still there — an escalator that goes on too long, and an exit that
// lets you back in. None of it is on the atlas. Wording marked [ph] is Claude's placeholder for Astra.
import * as T from 'three';
import { EYE } from '@mall/world';

export const DEPTHS_COPY = {
  loop: ['The doors open on the floor you left.', 'Same floor. The number says otherwise.', 'It has stopped pretending to move.'],      // [ph]
  still: 'It goes down when you stop choosing.',                                                                                   // [ph]
  arrive: 'Amber light. Wooden rails. The stores are closed and everything is still on the shelves. It smells like a classroom.', // after a dreamer's description
  ride: 'The escalator is steeper than it looked. The top does not get closer.',                                                   // [ph]
  top: 'There is an exit.', out: ['You went out. You are inside.', 'Outside is the same concourse.', 'The exit is honest. It only goes one place.'],   // [ph]
  phone: 'A dial tone, then somebody breathing in, about to say your name. The line was never connected.',                        // [ph]
  signs: ['CASSETTES', 'PHOTO · 1 HR', 'SOFT WARES', 'PRETZEL TIME?', 'SHOES SHOES', 'THE GLOBE ROOM'],
};
const AT = [-3, 23.3], CAB = [1120, 40], LX = 1120, LZ = 0, TOP = [1180, 0];

export function mountDepths({ scene, world, player, camera, morning, field = null }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); scene.add(o); return o; }, B = (...a) => world.box(...a);
  const st = { loops: 0, arrived: false, exits: 0, phone: false }; try { Object.assign(st, JSON.parse(localStorage.getItem('mw-depths') ?? '{}')); } catch {}
  const save = () => { try { localStorage.setItem('mw-depths', JSON.stringify(st)); } catch {} };
  const tone = (...a) => morning.sound.tone(...a), now = () => morning.sound.now;
  const tex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  const carpet = tex(128, 128, g => { g.fillStyle = '#2f3f52'; g.fillRect(0, 0, 128, 128); const c = ['#e0457f', '#3fc7c0', '#f3c56b', '#8a5fd0']; for (let i = 0; i < 26; i++) { g.fillStyle = c[i % 4]; g.save(); g.translate((i * 53) % 128, (i * 89) % 128); g.rotate(i); if (i % 3 === 0) g.fillRect(-7, -1.5, 14, 3); else if (i % 3 === 1) { g.beginPath(); g.moveTo(0, -6); g.lineTo(6, 5); g.lineTo(-6, 5); g.fill(); } else { g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); } g.restore(); } }, 10, 3);
  const wood = mat('#7a4a2a', { roughness: .45 }), brass = mat('#c9a45a', { metalness: .7, roughness: .3 }), wallM = mat('#e7d3b3'), dark = mat('#2a2230'), amber = '#ffb65c';
  const sign = (text, x, y, z, ry, col) => { const t = tex(256, 64, g => { g.fillStyle = '#1b1620'; g.fillRect(0, 0, 256, 64); g.fillStyle = col; g.font = '700 30px Georgia,serif'; g.textAlign = 'center'; g.shadowColor = col; g.shadowBlur = 12; g.fillText(text, 128, 42, 240); }); const m = add(new T.PlaneGeometry(2.6, .65), new T.MeshBasicMaterial({ map: t }), x, y, z); m.rotation.y = ry; return m; };

  // ---- the elevator door in the atrium, and the cabin ----
  const doorM = mat('#b9bec6', { metalness: .8, roughness: .3 }); add(new T.BoxGeometry(1.5, 2.3, .08), doorM, AT[0], 1.15, AT[1] + .4); add(new T.BoxGeometry(.03, 2.3, .09), dark, AT[0], 1.15, AT[1] + .39);
  const ind = tex(64, 32, g => { g.fillStyle = '#120a0a'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#ff7a3a'; g.font = '700 22px ui-monospace,monospace'; g.textAlign = 'center'; g.fillText('▼ 1', 32, 24); }); add(new T.PlaneGeometry(.4, .2), new T.MeshBasicMaterial({ map: ind }), AT[0], 2.5, AT[1] + .35).rotation.y = Math.PI;
  B(CAB[0], -.1, CAB[1], 3, .2, 3, dark); B(CAB[0], 2.7, CAB[1], 3, .2, 3, mat('#d8cfc2'));
  for (const [x, z, w, d] of [[0, -1.5, 3, .1], [0, 1.5, 3, .1], [-1.5, 0, .1, 3], [1.5, 0, .1, 3]]) B(CAB[0] + x, 1.3, CAB[1] + z, w, 2.6, d, mat('#8a6f58', { roughness: .4 }), true);
  for (const s of [-1, 1]) B(CAB[0] + s * 1.42, 1, CAB[1], .06, .06, 2.8, brass);
  const floorC = document.createElement('canvas'); floorC.width = 64; floorC.height = 32; const floorT = new T.CanvasTexture(floorC); const showFloor = t => { const g = floorC.getContext('2d'); g.fillStyle = '#120a0a'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#ff7a3a'; g.font = '700 22px ui-monospace,monospace'; g.textAlign = 'center'; g.fillText(t, 32, 24); floorT.needsUpdate = true; }; showFloor('1');
  add(new T.PlaneGeometry(.5, .25), new T.MeshBasicMaterial({ map: floorT }), CAB[0], 2.3, CAB[1] - 1.44); const cabLight = new T.PointLight('#ffe2b8', 0, 6); cabLight.position.set(CAB[0], 2.3, CAB[1]); scene.add(cabLight);
  for (let i = 0; i < 4; i++) add(new T.CylinderGeometry(.045, .045, .02, 12), i === 3 ? dark : brass, CAB[0] + 1.43, 1.5 - i * .16, CAB[1] - .7).rotation.z = Math.PI / 2;

  // ---- the lower floor ----
  B(LX, -.12, LZ, 44, .24, 12, new T.MeshStandardMaterial({ map: carpet, roughness: 1 })); B(LX, 3.5, LZ, 44, .2, 12, mat('#3a2a20'));
  B(LX, 1.75, LZ - 6, 44, 3.5, .2, wallM, true); B(LX, 1.75, LZ + 6, 44, 3.5, .2, wallM, true); B(LX - 22, 1.75, LZ, .2, 3.5, 12, wallM, true); B(LX + 22, 1.75, LZ, .2, 3.5, 12, wallM, true);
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
  B(LX - 8, .9, LZ - 5.6, .5, 1.8, .4, mat('#3a4a6a'), true); add(new T.BoxGeometry(.12, .3, .1), dark, LX - 8, 1.2, LZ - 5.36);                     // a payphone
  // the escalator at the far end: too steep, and its top keeps its distance
  const esc = new T.Group(); esc.position.set(LX + 17.5, 0, LZ); scene.add(esc); const stepM = mat('#5c5f66', { metalness: .6, roughness: .4 });
  const steps = Array.from({ length: 46 }, (_, i) => { const s = new T.Mesh(new T.BoxGeometry(.5, .08, 1.4), stepM); esc.add(s); return s; });
  for (const s of [-1, 1]) { const rail = new T.Mesh(new T.BoxGeometry(31.2, .1, .12), mat('#1b1620', { roughness: .3 })); rail.position.set(9.5 - .7, 12.35 + .55, s * .78); const skirt = new T.Mesh(new T.BoxGeometry(31.2, .9, .05), mat('#8f949c', { metalness: .6, roughness: .35 })); skirt.position.set(9.5 - .35, 12.35 + .28, s * .76); skirt.rotation.z = Math.atan(1.3); esc.add(skirt); rail.rotation.z = Math.atan(1.3); esc.add(rail); }
  const shaft = add(new T.PlaneGeometry(4.2, 1.7), new T.MeshBasicMaterial({ color: '#050308' }), LX + 19.8, 3.39, LZ); shaft.rotation.x = Math.PI / 2;   // it goes up into the dark
  const glow = add(new T.PlaneGeometry(2, 3), new T.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: .8 }), LX + 21.7, 3.2, LZ); glow.rotation.y = -Math.PI / 2;
  // the exit hall
  B(TOP[0], -.1, TOP[1], 8, .2, 6, mat('#cfc6b8')); B(TOP[0], 3.1, TOP[1], 8, .2, 6, mat('#efe6da')); B(TOP[0], 1.5, TOP[1] - 3, 8, 3, .2, wallM, true); B(TOP[0], 1.5, TOP[1] + 3, 8, 3, .2, wallM, true); B(TOP[0] - 4, 1.5, TOP[1], .2, 3, 6, wallM, true);
  const exitGlass = add(new T.PlaneGeometry(3.2, 2.5), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92 }), TOP[0] + 3.95, 1.25, TOP[1]); exitGlass.rotation.y = -Math.PI / 2; sign('EXIT', TOP[0] + 3.9, 2.78, TOP[1], -Math.PI / 2, '#5cff8a').scale.set(.5, .7, 1);
  const exitLight = new T.PointLight('#ffffff', 0, 12); exitLight.position.set(TOP[0] + 2.5, 2, TOP[1]); scene.add(exitLight);

  const flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;z-index:8;pointer-events:none;background:#fff;opacity:0;transition:opacity .5s'; document.body.append(flashEl);
  const flash = (col = '#fff') => { flashEl.style.background = col; flashEl.style.transition = 'none'; flashEl.style.opacity = 1; requestAnimationFrame(() => requestAnimationFrame(() => { flashEl.style.transition = 'opacity 1.1s'; flashEl.style.opacity = 0; })); };
  const go = (x, z, yaw) => { player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = 0; };
  const where = () => Math.abs(player.pos.x - CAB[0]) < 1.6 && Math.abs(player.pos.z - CAB[1]) < 1.6 ? 'cab' : Math.abs(player.pos.x - LX) < 22.5 && Math.abs(player.pos.z - LZ) < 6.5 ? 'lower' : Math.abs(player.pos.x - TOP[0]) < 4.5 && Math.abs(player.pos.z - TOP[1]) < 3.5 ? 'top' : '';
  let lastW = '', stillT = 0, riding = 0, cabFrom = 'atrium', chose = false;
  const ding = () => { tone(1320, now() + .02, .5, .04, 'sine'); tone(990, now() + .3, .8, .04, 'sine'); };
  const descend = () => { st.arrived = true; save(); flash('#ffb65c'); ding(); go(LX - 20, LZ, -Math.PI / 2); morning.say(DEPTHS_COPY.arrive, 9); field?.post('░░░', 'you found the floor that is not listed'); };
  morning.hooks.push(({ dist }) => { if (morning.phase !== 'limbo' || riding) return null; const w = where();
    if (!w && dist(AT[0], AT[1] - .8) < 1.8) return { label: 'Call the elevator', run: () => { cabFrom = 'atrium'; stillT = 0; chose = false; showFloor('1'); ding(); go(CAB[0], CAB[1] + .4, 0); } };
    if (w === 'cab' && dist(CAB[0] + 1, CAB[1] - .7) < 1.1) return { label: 'Press a floor', run: () => { chose = true; stillT = 0; st.loops++; save(); const n = ['3', '2', '1', '1', '1', '1 ', 'l'][Math.min(6, st.loops)]; showFloor(n); tone(70, now(), 2.2, .06, 'sine');
      setTimeout(() => { if (where() !== 'cab') return; ding(); morning.say(DEPTHS_COPY.loop[Math.min(2, st.loops - 1)], 6); if (cabFrom === 'lower') go(LX - 20, LZ, -Math.PI / 2); else go(AT[0], AT[1] - 1.6, 0); }, 2300); } };
    if (w === 'lower') { if (dist(LX - 21, LZ) < 1.7) return { label: 'Call the elevator', run: () => { ding(); flash('#fff0d8'); go(AT[0], AT[1] - 1.6, 0); } };
      if (dist(LX - 8, LZ - 4.9) < 1.4) return { label: 'Pick up the phone', run: () => { st.phone = true; save(); tone(350, now(), 1.6, .04, 'sine'); tone(440, now(), 1.6, .04, 'sine'); morning.say(DEPTHS_COPY.phone, 8); } };
      if (dist(LX + 17, LZ) < 1.8) return { label: 'Ride the escalator', run: () => { riding = .001; morning.say(DEPTHS_COPY.ride, 7); } }; }
    if (w === 'top' && dist(TOP[0] + 3, TOP[1]) < 1.8) return { label: 'Push through the exit', run: () => { st.exits++; save(); flash('#fff'); tone(200, now(), 1.4, .05, 'sine'); go(LX - 12, LZ + 3.4, -Math.PI / 2); morning.say(DEPTHS_COPY.out[Math.min(2, st.exits - 1)], 7); } };
    return null; });

  return { state: st, get arrived() { return st.arrived; }, get exits() { return st.exits; }, where, descend,
    update(dt, time, quiet) { const w = where(), limbo = morning.phase === 'limbo';
      cabLight.visible = w === 'cab'; cabLight.intensity = 6; for (const l of lamps) { l.visible = w === 'lower'; l.intensity = quiet ? 16 : 16 + Math.sin(time * 9 + l.position.x) * .5; } exitLight.visible = w === 'top'; exitLight.intensity = 14;
      { const z = document.getElementById('zone'); if (z && w) { z.textContent = w === 'cab' ? 'ELEVATOR' : w === 'lower' ? 'LOWER LEVEL · NOT LISTED' : 'EXIT'; z.dataset.over = '1'; } else if (z && z.dataset.over === '1' && lastW) z.dataset.over = '0'; lastW = w; }
      // the elevator only goes down when you stop choosing: stand still, press nothing
      if (w === 'cab' && limbo && !chose) { const speed = Math.hypot(player.vel.x, player.vel.z); stillT = speed < .3 ? stillT + dt : 0; if (stillT > 2 && stillT - dt <= 2) { tone(55, now(), 5, .05, 'sine'); showFloor('·'); } if (stillT > 6.5) { stillT = 0; morning.say(DEPTHS_COPY.still, 6); cabFrom = 'lower'; descend(); } }
      else if (w === 'cab' && chose) { /* a ride is under way */ } else stillT = 0;
      // the escalator: you climb, and the steps keep coming
      steps.forEach((s, i) => { const u = ((i / 46) + (quiet ? 0 : time * .05)) % 1; s.position.set(u * 19, u * 24.7, 0); });
      if (riding) { riding += dt; const u = Math.min(1, riding / 11), e = 1 - Math.pow(1 - u, 1.6); player.pos.set(LX + 17.5 + e * 3.2, EYE + e * 4.2, LZ); player.vel.set(0, 0, 0); camera.position.copy(player.pos); player.yaw = -Math.PI / 2; camera.rotation.set(.5 - e * .2, -Math.PI / 2, 0, 'YXZ');
        glow.material.opacity = .5 + e * .5; if (riding > 11) { riding = 0; flash('#fff3d6'); go(TOP[0] - 2.6, TOP[1], -Math.PI / 2); morning.say(DEPTHS_COPY.top, 5); } } },
  };
}
