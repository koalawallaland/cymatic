// dream-catalina.js — Avalon: the green pier, a glass bottom boat over kelp and garibaldi,
// flying fish alongside, and reported sightings replayed from the public record.
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';
import { EYE } from '@mall/world';

const CX = 780, PIER_END = 14, DOCK_Z = PIER_END + 5.5;

export const catalinaDestinations = {
  catalina: ['Catalina · Avalon', CX, 0],
  catalinabay: ['Catalina · Glass Bottom Boat', CX, 36],
};

// Reports, not explanations. Dates and descriptions follow public records and press coverage of them.
const SIGHTINGS = [
  { when: '28 APR 1949 · CATALINA ISLAND', what: 'A sighting is logged in Air Force project records.', color: '#f4f1ff', kind: 'hover' },
  { when: 'NOV 1953 · OVER THE ISLAND', what: 'A round, purplish-white object.', color: '#d9b8ff', kind: 'drift' },
  { when: '15 MAR 1955 · AVALON', what: 'A bright orange object descends toward the island. One assessment: probable meteor.', color: '#ff9a3d', kind: 'fall' },
  { when: '15 APR 1966 · MORNING', what: 'The sighting that began the island\'s reputation.', color: '#fff3c9', kind: 'hover' },
  { when: '15 JUN 1982 · THE CHANNEL', what: 'A family sailing to Catalina reports an object at the water.', color: '#8ff0ff', kind: 'sea' },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function mountCatalina({ scene, world, player, mobile }) {
  const B = world.box;
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const glow = (c, i = .9) => mat(c, { emissive: c, emissiveIntensity: i });
  const walk = surf(mat('#e9dccb'), 'concrete_pavement', { size: 3.6 }), green = mat('#3f8f6a'), white = mat('#f6f1ea'), tile = mat('#b6503c'), sandM = mat('#d9c59c');

  // ---- Shore: promenade, pastel fronts, the round Casino ----
  B(CX, -.12, -13, 46, .24, 14, walk);
  const fronts = ['#f2c6b8', '#bfe0d6', '#f3e2a8', '#d8c6ee', '#f7d3dd'];
  for (let i = 0; i < 5; i++) { B(CX - 18 + i * 7, 2, -18.5, 6.4, 4 + (i % 2), 3, surf(mat(fronts[i]), 'white_plaster_02', { size: 3 }), true); B(CX - 18 + i * 7, 4.3 + (i % 2), -18.5, 6.8, .3, 3.4, tile); }
  world.sign('AVALON', CX - 4, 3.2, -16.9, 0, 6);
  const casino = new T.Mesh(new T.CylinderGeometry(6, 6, 8, 32), white); casino.position.set(CX + 16, 4, -12); scene.add(casino);
  const cap = new T.Mesh(new T.ConeGeometry(6.6, 2.6, 32), tile); cap.position.set(CX + 16, 9.3, -12); scene.add(cap);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; B(CX + 16 + Math.cos(a) * 6.05, 2.4, -12 + Math.sin(a) * 6.05, .5, 3.2, .5, mat('#2b2c3a')); }
  world.colliders.push({ minX: CX + 10, maxX: CX + 22, minZ: -18, maxZ: -6 });
  world.sign('CASINO', CX + 16, 6.6, -5.9, 0, 5);
  // ---- The green Pleasure Pier ----
  B(CX, -.1, 4, 4.4, .24, 20, green);
  world.batch(() => { for (let z = -4; z <= 14; z += 3) for (const sx of [-1, 1]) B(CX + sx * 2.1, .55, z, .12, 1.1, .12, white); }, { touch: false });
  for (const sx of [-1, 1]) B(CX + sx * 2.1, 1.05, 4, .1, .1, 20, white);
  B(CX - 1.2, 1.5, 10.5, 1.6, 3, 2.4, green, true); B(CX - 1.2, 3.1, 10.5, 2.1, .25, 2.9, white);
  world.sign('GLASS BOTTOM BOAT', CX - .35, 2.4, 10.5, Math.PI / 2, 2.3);
  const wall = (minX, maxX, minZ, maxZ) => world.colliders.push({ minX, maxX, minZ, maxZ });
  wall(CX - 23, CX - 2.2, -6, -5.4); wall(CX + 2.2, CX + 23, -6, -5.4); wall(CX - 2.6, CX - 2.2, -6, PIER_END); wall(CX + 2.2, CX + 2.6, -6, PIER_END);
  wall(CX - 2.6, CX + 2.6, PIER_END, PIER_END + .4); wall(CX - 23.6, CX - 23, -21, -5); wall(CX + 23, CX + 23.6, -21, -5); wall(CX - 23, CX + 23, -21, -20.4);

  // ---- Sea, seabed, kelp, garibaldi ----
  const sea = B(CX, -.55, 26, 90, .02, 96, mat('#2c8ea3', { roughness: .12, metalness: .3, transparent: true, opacity: .5, depthWrite: false }));
  B(CX, -6.2, 26, 90, .2, 96, mat('#1f5a68'));
  for (let i = 0; i < 16; i++) { const r = new T.Mesh(new T.DodecahedronGeometry(.6 + (i % 4) * .35), mat('#5d5a6b')); r.position.set(CX - 20 + (i * 37 % 40), -5.8, 18 + (i * 53 % 34)); scene.add(r); }
  const kelp = [];
  for (let i = 0; i < 46; i++) {
    const h = 3 + (i * 7 % 5) * .6, k = new T.Mesh(new T.BoxGeometry(.16, h, .05), mat('#6f8f2e', { emissive: '#27400f', emissiveIntensity: .6 }));
    k.geometry.translate(0, h / 2, 0); k.position.set(CX - 19 + (i * 29 % 38), -6.1, 17 + (i * 41 % 36)); scene.add(k); kelp.push(k);
  }
  const fishG = new T.SphereGeometry(.34, 12, 8), tailG = new T.ConeGeometry(.2, .36, 6), orange = glow('#ff6a00', 1.8);
  const garibaldi = [];
  for (let i = 0; i < 16; i++) {
    const f = new T.Group(), b = new T.Mesh(fishG, orange); b.scale.set(1, .68, .34); f.add(b);
    const t = new T.Mesh(tailG, orange); t.rotation.z = -Math.PI / 2; t.position.x = -.42; t.scale.z = .3; f.add(t);
    scene.add(f); garibaldi.push({ f, cx: CX - 14 + (i * 31 % 28), cz: 20 + (i * 17 % 26), r: 1.4 + (i % 4) * .7, y: -2.2 - (i % 5) * .55, w: .25 + (i % 3) * .09, p: i * 1.7, follow: i < 5 });
  }
  const below = new T.PointLight('#9fe9ff', 26, 16); scene.add(below);

  // ---- The boat ----
  const boat = new T.Group(); scene.add(boat);
  const hullM = surf(mat('#f4efe6', { roughness: .5 }), 'herringbone_parquet', { size: 2.4, picture: .55, relief: .4 }), teakM = surf(mat('#9a6448', { roughness: .5 }), 'herringbone_parquet', { size: 1.4 }), lampM = glow('#ffd9a8', 1.6), trimM = mat('#2f6f86', { roughness: .4 }), put = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); boat.add(o); return o; };
  put(1.5, .24, 9, hullM, -1.75, -.12, 0); put(1.5, .24, 9, hullM, 1.75, -.12, 0); put(2, .24, 2, hullM, 0, -.12, -3.5); put(2, .24, 2, hullM, 0, -.12, 3.5);
  put(2, .05, 5, mat('#bfeaf2', { transparent: true, opacity: .16, roughness: .05, depthWrite: false }), 0, -.02, 0);       // the glass bottom
  for (const [x, z] of [[-1.1, -2.6], [1.1, -2.6], [-1.1, 2.6], [1.1, 2.6]]) put(.08, .5, .08, green, x, .25, z);             // rail round the glass
  for (const sx of [-1, 1]) put(.06, .06, 5.2, green, sx * 1.1, .5, 0);
  put(5.2, .7, .3, hullM, 0, .1, -4.6); put(5.2, .7, .3, hullM, 0, .1, 4.6); put(.3, .7, 9.4, hullM, -2.55, .1, 0); put(.3, .7, 9.4, hullM, 2.55, .1, 0);
  for (const [x, z] of [[-2.3, -4.2], [2.3, -4.2], [-2.3, 4.2], [2.3, 4.2]]) put(.1, 2.6, .1, white, x, 1.3, z);
  put(5.4, .12, 9.6, green, 0, 2.65, 0);
  // benches down both sides, a painted rail, lamps under the canopy and a wooden rim round the glass
  for (const sx of [-1, 1]) { put(.5, .07, 7.2, teakM, sx * 2.12, .46, 0); put(.07, .4, 7.2, teakM, sx * 2.36, .72, 0); for (const z of [-3, 0, 3]) put(.4, .42, .08, trimM, sx * 2.12, .22, z); put(.36, .09, 9.5, trimM, sx * 2.55, .48, 0); put(.09, .05, 8.6, lampM, sx * 1.9, 2.57, 0); put(.12, .05, 5.2, teakM, sx * 1.02, .03, 0); put(5.4, .22, .1, white, 0, 2.52, sx * 4.8); put(5.2, .09, .36, trimM, 0, .48, sx * 4.6); put(2.1, .05, .12, teakM, 0, .03, sx * 2.52); }
  const pos = { x: CX, z: DOCK_Z }; let tau = 0, rest = 0, aboard = false, wantToggle = false;
  boat.position.set(pos.x, 0, pos.z);

  // ---- Flying fish ----
  const flyers = [];
  for (let i = 0; i < 7; i++) {
    const f = new T.Group(), b = new T.Mesh(new T.ConeGeometry(.09, .7, 6), mat('#cfe3f2', { metalness: .7, roughness: .25 })); b.rotation.x = Math.PI / 2; f.add(b);
    for (const sx of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(.5, .2), mat('#e9f6ff', { transparent: true, opacity: .7, side: T.DoubleSide })); w.position.set(sx * .28, .03, -.05); w.rotation.set(-Math.PI / 2, 0, sx * .5); f.add(w); }
    scene.add(f); f.visible = false; flyers.push({ f, p: i * .9, side: i % 2 ? 1 : -1, off: 4 + i * 1.3 });
  }

  // ---- Sightings ----
  const orb = new T.Mesh(new T.SphereGeometry(1.7, 20, 14), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, fog: false })); scene.add(orb);
  const orbLight = new T.PointLight('#fff', 0, 60); orb.add(orbLight);
  const card = document.createElement('div');
  card.style.cssText = 'position:fixed;z-index:4;left:12px;bottom:max(64px,env(safe-area-inset-bottom));max-width:min(78vw,340px);font:11px/1.6 monospace;letter-spacing:.06em;background:#17161fd9;border:1px solid #6c5a74;border-radius:10px;color:#e8dfee;padding:10px 12px;pointer-events:none';
  card.hidden = true; card.setAttribute('role', 'status'); document.body.append(card);
  let next = 14, showing = -1, age = 0, count = 0;

  const ui = document.createElement('button');
  ui.style.cssText = 'position:fixed;z-index:6;left:50%;bottom:max(64px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:12px 18px;border-radius:22px;border:1px solid #9e8c9a;background:#24232de8;color:#eee3df;font:13px system-ui';
  ui.hidden = true; ui.onclick = () => { wantToggle = true; }; document.body.append(ui);
  addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat) wantToggle = true; });

  const docked = () => tau === 0;
  function board() { aboard = true; rest = 3; player.pos.set(pos.x - 1.7, EYE, pos.z); player.vel.set(0, 0, 0); player.yaw = -Math.PI / 2; player.pitch = -.7; }   // beside the glass, looking down into it
  function leave() { aboard = false; player.pos.set(CX, EYE, PIER_END - 1.5); player.vel.set(0, 0, 0); player.yaw = 0; }

  return {
    get aboard() { return aboard; }, stepOff() { aboard = false; tau = 0; }, get pier() { return [CX, PIER_END]; }, get sightings() { return count; },
    update(dt, time, amount, active, quiet) {
      const here = Math.abs(player.pos.x - CX) < 30 && player.pos.z > -26 && player.pos.z < 62;
      if (!here) { ui.hidden = card.hidden = true; if (aboard) { aboard = false; tau = 0; } wantToggle = false; return; }
      if (!aboard && player.pos.z > PIER_END + .5) board();                 // arriving by map lands you on deck
      const nearDock = !aboard && Math.abs(player.pos.x - CX) < 2.4 && player.pos.z > PIER_END - 3.2;
      if (wantToggle) { wantToggle = false; if (active) { if (aboard && docked()) leave(); else if (nearDock && docked()) board(); } }

      // The tour: one slow loop out over the kelp and back to the pier.
      const before = { x: pos.x, z: pos.z };
      if (aboard && active && tau > 0) { tau += dt * Math.PI * 2 / 80; if (tau >= Math.PI * 2) { tau = 0; rest = 9; } }
      pos.x = CX + 15 * Math.sin(tau); pos.z = DOCK_Z + 11 * (1 - Math.cos(tau));
      boat.position.set(pos.x, quiet ? 0 : Math.sin(time * .9) * .04, pos.z);
      if (aboard) {
        player.pos.x = clamp(player.pos.x + pos.x - before.x, pos.x - 2.2, pos.x + 2.2);
        player.pos.z = clamp(player.pos.z + pos.z - before.z, pos.z - 4.2, pos.z + 4.2);
      }
      below.position.set(pos.x, -1.6, pos.z);

      const t = quiet ? 0 : time;
      for (const [i, k] of kelp.entries()) k.rotation.z = Math.sin(t * .6 + i) * .12;
      for (const g of garibaldi) {
        const a = t * g.w + g.p, cx = g.follow ? pos.x : g.cx, cz = g.follow ? pos.z : g.cz;
        g.f.position.set(cx + Math.cos(a) * g.r, g.y + Math.sin(a * 1.7) * .25, cz + Math.sin(a) * g.r); g.f.rotation.y = -a - Math.PI / 2;
      }
      const under = aboard && tau > 0;
      for (const fl of flyers) {
        fl.f.visible = under && !quiet; if (!fl.f.visible) continue;
        const ph = (time * .55 + fl.p) % 2.4, x = pos.x + fl.side * fl.off, z = pos.z - 6 + ph * 6, y = -.6 + Math.sin(Math.min(1, ph / 1.6) * Math.PI) * 1.7;
        fl.f.position.set(x, y, z); fl.f.rotation.x = -Math.cos(Math.min(1, ph / 1.6) * Math.PI) * .5; fl.f.visible = ph < 1.6;
      }

      // Sightings arrive on a slow clock; tension brings them sooner.
      if (active) next -= dt * (1 + amount * 2);
      if (showing < 0 && next <= 0) { showing = count % SIGHTINGS.length; count++; age = 0; const s = SIGHTINGS[showing]; orb.material.color.set(s.color); orbLight.color.set(s.color);
        card.innerHTML = '<b style="color:#cfe3b0">' + s.when + '</b><br>' + s.what + '<br><span style="opacity:.7">REPORTED. NOT IDENTIFIED.</span>'; card.hidden = false; }
      if (showing >= 0) {
        age += dt; const s = SIGHTINGS[showing], k = clamp(age / 13, 0, 1), fade = Math.sin(k * Math.PI);
        let x = CX - 8, y = 12, z = 62;
        if (s.kind === 'drift') { x = CX - 22 + k * 40; y = 13; z = 60; } else if (s.kind === 'fall') { x = CX + 18 - k * 14; y = 34 - k * 30; z = -30 + k * 8; }
        else if (s.kind === 'sea') { x = pos.x + 9; y = k < .6 ? .4 : .4 - (k - .6) * 9; z = pos.z + 12; } else { y = 12 + (quiet ? 0 : Math.sin(time * 3) * .3); }
        orb.position.set(x, y, z); orb.material.opacity = quiet ? .8 * (k < 1 ? 1 : 0) : fade; orbLight.intensity = fade * 40;
        if (age > 13) { showing = -1; next = 34; orb.material.opacity = 0; orbLight.intensity = 0; card.hidden = true; }
      }
      ui.hidden = !(active && ((aboard && docked()) || nearDock));
      if (!ui.hidden) ui.textContent = aboard ? (mobile ? 'Step off' : 'E · step off   ·   stay aboard to tour') : (mobile ? 'Board the boat' : 'E · board the glass bottom boat');
      if (aboard && docked() && active) { rest -= dt; if (rest <= 0) tau = 1e-4; }   // the tour leaves a few seconds after you board
    }
  };
}
