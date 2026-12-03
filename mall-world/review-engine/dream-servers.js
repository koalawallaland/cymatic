// dream-servers.js — the Server Hall (Chamber 019-B): the first place the player can fight the people who hold the sky shut.
// REAL: in 2008 Sun engineer Brendan Gregg showed that shouting at a rack of spinning hard drives raised disk latency, because
// vibration disturbs the drive heads; later work on data-center vibration found anti-vibration racks sped random reads by
// 56 to 246 percent. It slows drives, only up close, and it breaks nothing. STORY: every rack hums one pad's pitch (a whole
// multiple of 7.83 Hz). Play that pitch near that rack and it stalls; stall all four at once and the Watcher's picture of
// the hall tears. It is symbolic and in-game only. Wording is [ph] for Astra. The Grid Barons are invented composites.
import * as T from 'three';
import { EYE } from '@mall/world';
import { PADS } from '@mall/dream-keys';

export const SERVER_COPY = {
  enter: 'A hall of racks. Every one hums a single note, and every note is slightly wrong.',                      // [ph]
  hint: 'They are drives. Each one has a pitch it cannot hold. Play it near the rack and the rack will stall.',   // [ph]
  stall: 'The rack stutters. The drive heads cannot hold their line.',                                           // [ph]
  struck: 'Four racks, one breath. The picture of this hall tears. For a moment nobody is watching you.',       // [ph]
  plate: 'PLATE 03 · THE SHOUTING DEMO', source: 'REAL · Brendan Gregg, Sun Microsystems, December 2008',
  plateBody: 'Shouting at a rack of hard drives raised disk latency. The vibration disturbs the drive heads. It slows them, only close up, and breaks nothing.',
  story: 'STORY MODE · what the pitches mean, and who is watching, is fiction',
};
const QX = 1040, QZ = 0, SX = 1120, SZ = 0, RACK_PADS = [1, 3, 0, 4], STALL = 14, RANGE = 6;

export function mountServers({ scene, world, player, morning, dentition, field = null }) {
  const st = { struck: false }; try { Object.assign(st, JSON.parse(localStorage.getItem('mw-servers') ?? '{}')); } catch {}
  const save = () => { try { localStorage.setItem('mw-servers', JSON.stringify(st)); } catch {} };
  const mat = (c, e = {}) => new T.MeshStandardMaterial({ color: c, roughness: .6, metalness: .3, ...e });
  const tone = (...a) => morning.sound.tone(...a), now = () => morning.sound.now;
  const hall = new T.Group(); scene.add(hall);
  const slab = mat('#15151d'), rackM = mat('#23232e');
  world.box(SX, -.1, SZ, 11, .2, 11, slab); world.box(SX, 3.2, SZ, 11, .2, 11, slab);
  world.box(SX - 5.5, 1.6, SZ, .3, 3.2, 11, slab, true); world.box(SX + 5.5, 1.6, SZ, .3, 3.2, 11, slab, true);
  world.box(SX, 1.6, SZ - 5.5, 11, 3.2, .3, slab, true); world.box(SX, 1.6, SZ + 5.5, 11, 3.2, .3, slab, true);
  const racks = RACK_PADS.map((pad, i) => {
    const x = SX - 3.6 + i * 2.4, z = SZ - 2.2, g = new T.Group(); g.position.set(x, 0, z); hall.add(g);
    world.box(x, 1.1, z, 1.3, 2.2, .9, rackM, true);
    const leds = []; for (let r = 0; r < 8; r++) { const m = new T.MeshBasicMaterial({ color: r % 2 ? '#56ffb0' : '#ff2d6f' }); const l = new T.Mesh(new T.BoxGeometry(.9, .05, .02), m); l.position.set(x, .35 + r * .24, z + .46); hall.add(l); leds.push(m); }
    return { pad, x, z, stall: 0, leds, humAt: i * .8 };
  });
  const lamp = new T.PointLight('#ff2d6f', 0, 12); lamp.position.set(SX, 2.6, SZ); hall.add(lamp);
  const eyeM = mat('#fff0f4', { emissive: '#ff2d6f', emissiveIntensity: 1.2 }); const eye = new T.Mesh(new T.SphereGeometry(.7, 20, 14), eyeM); eye.position.set(SX, 2.1, SZ + 5.2); hall.add(eye);   // the Watcher's picture of the hall
  const pupil = new T.Mesh(new T.SphereGeometry(.28, 14, 10), new T.MeshBasicMaterial({ color: '#12060c' })); pupil.position.set(0, 0, .55); eye.add(pupil);
  hall.visible = false;

  const go = (x, z, yaw) => { player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = 0; };
  const inHall = () => Math.abs(player.pos.x - SX) < 5.2 && Math.abs(player.pos.z - SZ) < 5.2;
  const nearest = () => { let best = null; for (const r of racks) { const d = Math.hypot(player.pos.x - r.x, player.pos.z - r.z); if (!best || d < best.d) best = { r, d }; } return best; };
  addEventListener('mallworld:note', e => {
    if (!inHall() || st.struck) return; const { r, d } = nearest(); const idx = e.detail?.index;
    if (idx === r.pad && d < RANGE && r.stall <= 0) { r.stall = STALL; morning.say(SERVER_COPY.stall, 4); tone(PADS[r.pad].hz * .5, now() + .05, .5, .05, 'sawtooth'); }
  });
  morning.hooks.push(({ dist }) => {
    if (morning.phase !== 'limbo') return null;
    if (dentition.heard && !inHall() && dist(QX + 3.9, QZ + 3.3) < 1.6) return { label: 'Follow the hum', run: () => { go(SX, SZ + 4.4, Math.PI); morning.say(SERVER_COPY.enter, 7); setTimeout(() => morning.say(SERVER_COPY.hint, 9), 7500); } };
    if (inHall() && dist(SX, SZ + 4.6) < 1.4) return { label: 'Back to Chamber 019', run: () => go(QX + 3.9, QZ + 2.2, 0) };
    return null;
  });
  const hz = n => PADS[n].hz;
  return {
    get struck() { return st.struck; }, inHall, state: st, racks,
    // the deck calls this: which rack, if any, answers this frequency near you
    probe(f) { if (!inHall()) return null; const { r, d } = nearest(); return d < RANGE && Math.abs(f - hz(r.pad)) < 1.5 ? { pad: r.pad, rack: racks.indexOf(r) + 1 } : { near: racks.indexOf(r) + 1, d }; },
    update(dt, time, quiet) {
      const limbo = morning.phase === 'limbo', here = limbo && inHall(); hall.visible = limbo && (here || Math.abs(player.pos.x - SX) < 40);
      lamp.intensity = here ? (st.struck ? 1.5 : 7) : 0;
      let all = true;
      for (const r of racks) {
        if (r.stall > 0) r.stall -= dt; const live = !st.struck && r.stall <= 0; if (!live && !st.struck && r.stall > 0) { /* stalled */ } else if (r.stall <= 0 && !st.struck) all = false;
        r.leds.forEach((m, k) => m.color.set(st.struck ? '#2a2a33' : r.stall > 0 ? (Math.sin(time * 18 + k) > .5 ? '#ff2d6f' : '#2a2a33') : (k % 2 ? '#56ffb0' : '#ff2d6f')));
        if (here && live && !quiet && (r.humAt -= dt) < 0) { const d = Math.hypot(player.pos.x - r.x, player.pos.z - r.z); r.humAt = 3.2; tone(hz(r.pad) * (1 + (Math.random() - .5) * .012), now() + .02, 1.4, Math.max(.004, .03 * (1 - d / 14)), 'sine'); }
      }
      if (here && !st.struck && all === false) { /* wait */ }
      if (here && !st.struck && racks.every(r => r.stall > 0)) { st.struck = true; save(); morning.say(SERVER_COPY.struck, 9); field?.calm(); field?.post('h.', 'they could not see the hall for four seconds. count them'); }
      eyeM.emissiveIntensity += ((st.struck ? .05 : 1.2 + (quiet ? 0 : Math.sin(time * 2) * .2)) - eyeM.emissiveIntensity) * Math.min(1, dt * 2); if (!quiet) pupil.position.x = Math.sin(time * .8) * (st.struck ? 0 : .12);
      { const z = document.getElementById('zone'); if (z && here) { z.textContent = 'SERVER HALL 019-B'; z.dataset.over = '1'; this._was = true; } else if (z && this._was) { z.dataset.over = '0'; this._was = false; } }
    },
  };
}
