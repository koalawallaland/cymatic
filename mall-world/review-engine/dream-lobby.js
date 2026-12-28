// dream-lobby.js — the lobby of KT's building, from her own footage (3 Dec 2026): glass front doors with chrome sills,
// polished beige tile laid on the diagonal inside a brown border, cream panelled walls, a potted bamboo with pinecones
// in the soil, and a brushed-steel lift with a small screen over the doors. The front door of the flat now goes down
// in the lift to here, and the glass doors go out to the street; coming home is the same in reverse.
// Everything is generated in code. Prompt words are Astra's (3 Dec 2026).
import * as T from 'three';
import { surf } from './dream-surfaces.js?v=look8';
import { EYE } from '@mall/world';

const LB = [1300, 40], W = 9, D = 12, H = 3.3;                 // centre of the room; the glass doors are on +z, the lift on -z
const FRONT = LB[1] + D / 2, BACK = LB[1] - D / 2;
export const LOBBY = { x: LB[0], back: BACK };                     // dream-roof.js hangs its door on the back wall

export function mountLobby({ scene, world, player, morning }) {
  const root = new T.Group(); scene.add(root);
  const tex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o });
  const box = (w, h, d, m, x, y, z, parent = root) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o; };

  // ---- floor: beige tiles on the diagonal, each a little different, with a row of darker brown tiles round the edge ----
  const tile = tex(512, 512, (g, w) => {
    g.fillStyle = '#7d6a55'; g.fillRect(0, 0, w, w); g.save(); g.translate(w / 2, w / 2); g.rotate(Math.PI / 4);
    const n = 6, s = w * 1.42 / n;
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const k = ((i * 31 + j * 17) % 7) / 7; g.fillStyle = `hsl(38, ${30 + k * 8}%, ${72 + k * 6}%)`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      g.globalAlpha = .12; g.fillStyle = '#fff'; g.fillRect(i * s + 6, j * s + 6, s * .5, s * .12); g.globalAlpha = 1;   // a soft sheen on each
    }
    g.restore();
  }, W / 3, (D - 1.2) / 3);
  const floor = new T.Mesh(new T.PlaneGeometry(W - 1.2, D - 1.2), M('#ffffff', { map: tile, roughness: .22 })); floor.rotation.x = -Math.PI / 2; floor.position.set(LB[0], .01, LB[1]); root.add(floor);
  world.box(LB[0], -.1, LB[1], W, .2, D, M('#6f5340', { roughness: .3 }));                            // the brown border shows round the edge
  box(W, .2, D, M('#efe7d6', { emissive: '#efe7d6', emissiveIntensity: .35 }), LB[0], H + .1, LB[1]);                                                  // ceiling
  for (const z of [LB[1] - 2.5, LB[1] + 2.5]) box(2.4, .03, 1.2, new T.MeshBasicMaterial({ color: '#fff6e6' }), LB[0], H - .02, z);   // recessed panels

  // ---- walls: cream, panelled, with a dado rail ----
  const cream = surf(M('#ece3cf'), 'white_plaster_02', { size: 2.4, picture: .4, relief: .35 }), trim = M('#f6f0e2'), wall = (w, x, z, ry) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
    box(w, H, .12, cream, 0, H / 2, 0, g); box(w, .08, .05, trim, 0, 1.05, .07, g); box(w, .18, .05, trim, 0, .09, .07, g);
    for (let px = -w / 2 + .9; px < w / 2 - .5; px += 1.6) { for (const [py, ph] of [[.55, .7], [2.1, 1.6]]) { box(1.2, .04, .03, trim, px + .6, py - ph / 2, .07, g); box(1.2, .04, .03, trim, px + .6, py + ph / 2, .07, g); box(.04, ph, .03, trim, px, py, .07, g); box(.04, ph, .03, trim, px + 1.2, py, .07, g); } }
    return g;
  };
  wall(D, LB[0] - W / 2, LB[1], Math.PI / 2); wall(D, LB[0] + W / 2, LB[1], -Math.PI / 2);
  world.colliders.push({ minX: LB[0] - W / 2 - .3, maxX: LB[0] - W / 2 + .2, minZ: BACK, maxZ: FRONT }, { minX: LB[0] + W / 2 - .2, maxX: LB[0] + W / 2 + .3, minZ: BACK, maxZ: FRONT });

  // ---- the back wall and the lift ----
  wall(W, LB[0], BACK, 0); world.colliders.push({ minX: LB[0] - W / 2, maxX: LB[0] + W / 2, minZ: BACK - .3, maxZ: BACK + .2 });
  const steel = M('#b9bdc2', { metalness: .85, roughness: .32 }), steelD = M('#8c9096', { metalness: .85, roughness: .4 });
  box(1.9, 2.55, .14, steelD, LB[0], 1.28, BACK + .1);                                                  // frame
  const leaves = [-1, 1].map(sx => box(.62, 2.2, .05, steel, LB[0] + sx * .31, 1.12, BACK + .19));
  for (const l of leaves) box(.015, 2.2, .055, M('#d8dce0', { metalness: .9, roughness: .2 }), 0, 0, 0, l);   // brushed lines catch the light
  const screen = new T.Mesh(new T.PlaneGeometry(.36, .22), new T.MeshBasicMaterial({ map: tex(72, 44, (g) => { g.fillStyle = '#0d1116'; g.fillRect(0, 0, 72, 44); g.fillStyle = '#9fd8ff'; g.font = '700 28px ui-monospace,monospace'; g.textAlign = 'center'; g.fillText('L', 36, 32); }) }));
  screen.position.set(LB[0], 2.72, BACK + .19); root.add(screen);
  box(.2, .5, .03, steel, LB[0] + 1.2, 1.25, BACK + .08);                                               // call panel with round buttons
  const btn = new T.MeshStandardMaterial({ color: '#d7dde3', emissive: '#7cc4ff', emissiveIntensity: .0, metalness: .6, roughness: .3 });
  const calls = [1.36, 1.16].map(y => { const b = new T.Mesh(new T.CylinderGeometry(.045, .045, .03, 16), btn.clone()); b.rotation.x = Math.PI / 2; b.position.set(LB[0] + 1.2, y, BACK + .1); root.add(b); return b; });
  box(1.9, 2.4, 1.6, M('#3d4146', { metalness: .7, roughness: .45 }), LB[0], 1.2, BACK - .7);          // the car behind the doors

  // ---- the front: glass doors with chrome frames and sills, the day outside ----
  const chrome = M('#d9dde2', { metalness: 1, roughness: .15 }), glass = new T.MeshStandardMaterial({ color: '#cfe3e6', transparent: true, opacity: .22, roughness: .05, metalness: .2, depthWrite: false });
  for (let x = -W / 2 + .1; x <= W / 2; x += W / 4) box(.07, H, .1, chrome, LB[0] + x, H / 2, FRONT);
  box(W, .08, .14, chrome, LB[0], .04, FRONT); box(W, .08, .1, chrome, LB[0], H - .05, FRONT); box(W, .06, .1, chrome, LB[0], 2.3, FRONT);
  box(W, H, .02, glass, LB[0], H / 2, FRONT);
  world.colliders.push({ minX: LB[0] - W / 2, maxX: LB[0] + W / 2, minZ: FRONT - .15, maxZ: FRONT + .3 });
  const outsideTex = tex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e9eaec'); gr.addColorStop(.62, '#f3f2ee'); gr.addColorStop(.63, '#7f9a63'); gr.addColorStop(1, '#a9a69c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(80,90,70,.55)'; for (let i = 0; i < 7; i++) { const x = 30 + i * 72; g.fillRect(x, 20, 5, 150); g.beginPath(); g.arc(x + 2, 22, 16, 0, 7); g.fill(); }   // palms past the hedge
  });
  const view = new T.Mesh(new T.PlaneGeometry(W + 6, 6), new T.MeshBasicMaterial({ map: outsideTex, fog: false })); view.position.set(LB[0], 2.6, FRONT + 3.5); view.rotation.y = Math.PI; root.add(view);
  box(W + 6, .2, 3.4, M('#b9b3aa'), LB[0], -.1, FRONT + 1.8);                                           // the step outside

  // ---- bamboo in a dark pot, pinecones on the soil; a cream panelled column ----
  { const px = LB[0] - W / 2 + 1, pz = FRONT - 1.2, pot = new T.Mesh(new T.CylinderGeometry(.38, .28, .7, 18), M('#3a3537', { roughness: .4 })); pot.position.set(px, .35, pz); root.add(pot);
    world.colliders.push({ minX: px - .4, maxX: px + .4, minZ: pz - .4, maxZ: pz + .4 });
    for (let i = 0; i < 9; i++) { const c = new T.Mesh(new T.SphereGeometry(.07, 7, 5), M('#6b4a2c')); c.scale.y = 1.4; c.position.set(px + Math.cos(i * 2.4) * .22, .72, pz + Math.sin(i * 2.4) * .22); root.add(c); }
    const stem = M('#6f8f3f', { roughness: .6 }), leaf = M('#4f7a34', { side: T.DoubleSide }), lg = new T.PlaneGeometry(.06, .34);
    for (let i = 0; i < 7; i++) { const h = 1.7 + (i % 3) * .3, a = i * .9, s = new T.Mesh(new T.CylinderGeometry(.018, .022, h, 6), stem); s.position.set(px + Math.cos(a) * .12, .7 + h / 2, pz + Math.sin(a) * .12); s.rotation.set(Math.sin(a) * .08, 0, Math.cos(a) * .08); root.add(s);
      for (let k = 0; k < 9; k++) { const l = new T.Mesh(lg, leaf); l.position.set(s.position.x + Math.cos(k * 1.7) * .18, .9 + (k / 9) * h, s.position.z + Math.sin(k * 1.7) * .18); l.rotation.set(.9, k * 1.7, .5); root.add(l); } } }
  box(.7, H, .7, cream, LB[0] + W / 2 - 1.3, H / 2, LB[1] + 1.5); world.colliders.push({ minX: LB[0] + W / 2 - 1.7, maxX: LB[0] + W / 2 - .9, minZ: LB[1] + 1.1, maxZ: LB[1] + 1.9 });

  const light = new T.PointLight('#fff1dc', 0, 14, 1.4); light.position.set(LB[0], H - .4, LB[1]); light.visible = false; scene.add(light);

  // ---- moving through it ----
  const inLobby = () => Math.abs(player.pos.x - LB[0]) < W / 2 + .5 && Math.abs(player.pos.z - LB[1]) < D / 2 + .5;
  const place = (x, z, yaw) => { player.stand?.(); player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = 0; };
  let doorT = 0, doorTarget = 0, riding = false, lastIn = false;
  const ding = () => { morning.sound.tone(1320, morning.sound.now + .02, .5, .04, 'sine'); morning.sound.tone(990, morning.sound.now + .3, .8, .04, 'sine'); };   // the familiar chime; the impossible lift (dream-depths) plays only its first note
  const lobby = {
    down() { place(LB[0], BACK + 2.7, Math.PI); doorT = 1; doorTarget = 0; ding(); },                 // out of the lift, facing the glass doors
    up() { place(LB[0], FRONT - 1.4, 0); doorTarget = 0; },                                            // in through the glass, facing the lift
    get inside() { return inLobby(); }, get riding() { return riding; },
  };
  morning.lobby = lobby;
  morning.hooks.push(() => {
    if (!inLobby() || riding) return null;
    const dx = player.pos.x - LB[0];
    if (player.pos.z > FRONT - 2 && Math.abs(dx) < 3.5) return { label: 'Out to the street', run: () => morning.outside() };
    if (player.pos.z < BACK + 2.4 && Math.abs(dx) < 1.6) return { label: 'Upstairs to my place', run: () => {
      riding = true; for (const b of calls) b.material.emissiveIntensity = 1.2; morning.sound.tone(196, morning.sound.now, 2.2, .025, 'triangle');
      doorTarget = 1; setTimeout(() => { doorTarget = 0; }, 900);
      setTimeout(() => { riding = false; for (const b of calls) b.material.emissiveIntensity = 0; morning.inside(); }, 2000);
    } };
    return null;
  });

  return Object.assign(lobby, {
    update(dt) {
      const here = inLobby(); light.visible = here; light.intensity = 9;
      doorT += (doorTarget - doorT) * Math.min(1, dt * 4); if (!here && !riding) doorT = doorTarget = 0;
      leaves[0].position.x = LB[0] - .31 - doorT * .6; leaves[1].position.x = LB[0] + .31 + doorT * .6;
      const z = document.getElementById('zone');
      if (z && here) { if (z.textContent !== 'LOBBY') z.textContent = 'LOBBY'; z.dataset.over = '1'; } else if (z && lastIn && z.dataset.over === '1') z.dataset.over = '0';
      lastIn = here;
    }
  });
}
