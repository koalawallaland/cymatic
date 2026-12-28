// Flowers on the Poolrooms water. They drift, you can scoop one up and put it back, and you can
// stir a basin into a slow whirlpool. A flower that goes down the middle comes back up at the edge.
// The flower-pool post was the reference; the rooms stay Poolrooms: tile, fluorescent hum, no sky.
import * as T from 'three';

import { BASINS, inPools } from './dream-poolhall.js?v=look8';   // x, z, width, depth, flowers

const WATER = .06;
const KINDS = {
  plumeria: { petals: 5, color: '#fff4e2', center: '#ffd25a', len: .15, wid: .085 },
  hibiscus: { petals: 5, color: '#ff6fa5', center: '#b3123f', len: .2, wid: .12 },
  lily: { petals: 12, color: '#cdb0f2', center: '#ffe27a', len: .14, wid: .045, pad: true },
};
const NAMES = Object.keys(KINDS);

function flower(kind) {
  const k = KINDS[kind], g = new T.Group();
  const petal = new T.MeshStandardMaterial({ color: k.color, roughness: .6, emissive: k.color, emissiveIntensity: .12, side: T.DoubleSide });
  for (let i = 0; i < k.petals; i++) {
    const p = new T.Mesh(new T.SphereGeometry(1, 10, 6), petal);
    const a = i / k.petals * Math.PI * 2 + (i % 2) * (k.petals > 6 ? .26 : 0);
    p.scale.set(k.wid, .014, k.len); p.position.set(Math.sin(a) * k.len * .8, .012 + (i % 2) * .008, Math.cos(a) * k.len * .8); p.rotation.y = a;
    if (k.petals > 6) p.rotation.x = -.25;
    g.add(p);
  }
  const c = new T.Mesh(new T.SphereGeometry(k.len * .22, 10, 8), new T.MeshStandardMaterial({ color: k.center, emissive: k.center, emissiveIntensity: .2 }));
  c.scale.y = .5; c.position.y = .02; g.add(c);
  if (k.pad) { const pad = new T.Mesh(new T.CircleGeometry(.3, 18, .3, Math.PI * 2 - .6), new T.MeshStandardMaterial({ color: '#5f8f6a', roughness: .8, side: T.DoubleSide })); pad.rotation.x = -Math.PI / 2; pad.position.y = -.004; g.add(pad); }
  return g;
}

function spiral() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 4, 128, 128, 128); grad.addColorStop(0, '#0d1a24ff'); grad.addColorStop(.35, '#2c6f8a99'); grad.addColorStop(1, '#bfefff00');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#e9fbff88'; g.lineWidth = 3;
  for (let arm = 0; arm < 4; arm++) { g.beginPath(); for (let i = 0; i < 90; i++) { const r = 6 + i * 1.32, a = arm * Math.PI / 2 + i * .09; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function mountPoolFlowers({ scene, camera, player, morning }) {
  const flowers = [];
  let seed = 61;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const swirl = BASINS.map(([x, z, w, d]) => {
    const m = new T.Mesh(new T.CircleGeometry(Math.min(w, d) * .42, 40), new T.MeshBasicMaterial({ map: spiral(), transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, WATER - .008, z); scene.add(m);
    return { m, s: 0 };
  });
  BASINS.forEach(([x, z, w, d, n], b) => {
    for (let i = 0; i < n; i++) {
      const kind = NAMES[i % NAMES.length], g = flower(kind);
      g.position.set(x + (rnd() - .5) * (w - 1.4), WATER, z + (rnd() - .5) * (d - 1.4)); g.rotation.y = rnd() * 6.28;
      scene.add(g);
      flowers.push({ g, kind, b, vx: (rnd() - .5) * .08, vz: (rnd() - .5) * .08, spin: (rnd() - .5) * .3, phase: rnd() * 6, state: 'water' });
    }
  });
  let held = null, firstScoop = true, firstSwirl = true, t = 0, hum = null;
  const hand = new T.Vector3(), at = new T.Vector3();
  const inBasin = (x, z, pad = 0) => BASINS.findIndex(([bx, bz, w, d]) => Math.abs(x - bx) < w / 2 + pad && Math.abs(z - bz) < d / 2 + pad);
  const startHum = () => {
    const ac = morning.sound.ctx; if (!ac || hum) return;
    const g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination);
    for (const [hz, v] of [[100, .5], [200, .2]]) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = hz; og.gain.value = v; o.connect(og).connect(g); o.start(); }
    hum = { g, ac };
  };

  morning.hooks.push(({ active, dt }) => {
    t += dt;
    const px = player.pos.x, pz = player.pos.z, here = inPools(px, pz);
    if (hum) hum.g.gain.setTargetAtTime(here && active ? .008 : 0, hum.ac.currentTime, .6);
    const close = Math.hypot(px - 721, pz + 340) < 60; for (const f of flowers) if (f.state === 'water') f.g.visible = close; for (const sw of swirl) sw.m.visible = close;
    if (!close && !held) return null;
    if (here && active) startHum();
    swirl.forEach((sw, b) => { sw.s = Math.max(0, sw.s - dt / 10); sw.m.material.opacity = Math.min(.85, sw.s * 1.4); sw.m.rotation.z -= dt * (.6 + sw.s * 3); });
    for (const f of flowers) {
      if (f.state !== 'water') continue;
      const [bx, bz, w, d] = BASINS[f.b], s = swirl[f.b].s, p = f.g.position;
      let ax = Math.sin(t * .13 + f.phase) * .004, az = Math.cos(t * .11 + f.phase * 1.3) * .004;   // a draft nobody can find
      if (s > 0) {
        const dx = p.x - bx, dz = p.z - bz, r = Math.hypot(dx, dz) || .001;
        ax += (-dz / r * .55 - dx / r * .12) * s; az += (dx / r * .55 - dz / r * .12) * s;
        if (r < .35) { p.y -= dt * .25; if (p.y < WATER - .25) { const a = Math.random() * 6.28; p.set(bx + Math.cos(a) * (w / 2 - .6), WATER, bz + Math.sin(a) * (d / 2 - .6)); } }
      }
      f.vx += ax * dt * 8; f.vz += az * dt * 8; f.vx *= 1 - dt * .4; f.vz *= 1 - dt * .4;
      p.x += f.vx * dt; p.z += f.vz * dt;
      const lx = w / 2 - .45, lz = d / 2 - .45;
      if (Math.abs(p.x - bx) > lx) { p.x = bx + Math.sign(p.x - bx) * lx; f.vx *= -.5; }
      if (Math.abs(p.z - bz) > lz) { p.z = bz + Math.sign(p.z - bz) * lz; f.vz *= -.5; }
      if (p.y < WATER && Math.hypot(p.x - bx, p.z - bz) > .4) p.y = Math.min(WATER, p.y + dt * .2);
      if (p.y >= WATER - .001) p.y = WATER + Math.sin(t * 1.7 + f.phase) * .004;
      f.g.rotation.y += (f.spin + s * 1.2) * dt;
    }
    if (held) {
      hand.set(.24, -.28, -.62); camera.localToWorld(hand); held.g.position.copy(hand);
      held.g.rotation.set(-.5, held.g.rotation.y + dt * .4, 0);
    }
    if (!active || player.seat) return null;
    if (held) {
      at.set(0, 0, -1.4).applyQuaternion(camera.quaternion).add(player.pos);
      const b = inBasin(at.x, at.z, .4);
      return {
        label: b >= 0 ? 'Float the ' + held.kind + ' on the water' : 'Set the ' + held.kind + ' down',
        run: () => {
          const f = held; held = null; f.g.rotation.set(0, f.g.rotation.y, 0);
          if (b >= 0) { const [bx, bz, w, d] = BASINS[b]; f.b = b; f.state = 'water'; f.vx = f.vz = 0; f.g.position.set(Math.max(bx - w / 2 + .5, Math.min(bx + w / 2 - .5, at.x)), WATER, Math.max(bz - d / 2 + .5, Math.min(bz + d / 2 - .5, at.z))); }
          else { f.state = 'floor'; f.g.position.set(at.x, .015, at.z); }
          if (morning.sound.ctx) morning.sound.tone(b >= 0 ? 520 : 300, morning.sound.now, .25, .02, 'sine');
        },
      };
    }
    let best = null, bd = 3.1;   // you stand on the edge now, so she can lean out for one
    for (const f of flowers) { const dd = Math.hypot(f.g.position.x - px, f.g.position.z - pz); if (dd < bd && f.g.position.y > WATER - .05) { bd = dd; best = f; } }
    if (best) return {
      label: 'Scoop up the ' + best.kind,
      run: () => {
        held = best; best.state = 'held';
        if (morning.sound.ctx) morning.sound.tone(780, morning.sound.now, .18, .015, 'sine');
        if (firstScoop) { firstScoop = false; morning.say('It comes up dry. The water here does not make anything wet.', 6); }
      },
    };
    const b = inBasin(px, pz, 1.4);
    if (b >= 0 && swirl[b].s < .3) return {
      label: 'Stir the water', low: true,
      run: () => {
        swirl[b].s = 1;
        if (morning.sound.ctx) { const n = morning.sound.now; for (let i = 0; i < 8; i++) morning.sound.tone(330 - i * 24, n + i * .12, .4, .012, 'sine'); }
        if (firstSwirl) { firstSwirl = false; morning.say('The water turns. What goes down the middle comes back up at the edge, like it never left.', 7); }
      },
    };
    return null;
  });
  return { get held() { return held?.kind ?? null; }, flowers };
}
