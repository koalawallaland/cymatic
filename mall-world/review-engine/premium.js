import { keyLabel } from './key-label.js?v=1';
import * as THREE from 'three';
import { surf } from './dream-surfaces.js?v=look8';

export const PREMIUM_LABEL = 'Mall World Premium™';
export const PREMIUM_ENTRY = [0, 307];

const CENTER_Z = 300;
const ARRIVAL_Z = PREMIUM_ENTRY[1];
const NORTH = CENTER_Z - 9;
const SOUTH = CENTER_Z + 9;
const tiers = [
  {seconds: 0, risk: .35, notice: 'Complimentary trial active. Full privacy included.'},
  {seconds: 16, risk: 1.2, notice: 'Privacy allowance low. Selected doors are now frosted.'},
  {seconds: 32, risk: 2.2, notice: 'Your latch trial has ended. Selected stalls now face the concourse.'},
  {seconds: 48, risk: 3.25, notice: 'Privacy subscription expired. Your audience has been upgraded. Flushing remains complimentary.'},
];

export function mountPremium({world, player, travel}) {
  const {scene, box, colliders} = world;
  const finish = (color, roughness = .37) => new THREE.MeshStandardMaterial({color, roughness});
  const porcelain = surf(finish('#fff5ff'), 'marble_01', { size: 2.6, picture: .5, relief: .2 });
  const grout = finish('#bab1d9');
  const tile = ['#fff1fc', '#dcfff6'].map(c => surf(finish(c), 'marble_01', { size: 1.7, picture: .6, relief: .3 }));
  const chrome = finish('#9b90b3', .18);
  const lavender = finish('#dec0f4');
  const frosted = new THREE.MeshStandardMaterial({
    color: '#c4fff5', transparent: true, opacity: .36, roughness: .35,
  });
  const light = new THREE.MeshBasicMaterial({color: '#fff1fc'});
  const cyan = new THREE.MeshBasicMaterial({color: '#a2ffed'});
  const pink = new THREE.MeshBasicMaterial({color: '#ffa5e7'});

  // Walk-through entrance in the existing Toilet World aisle.
  for (const x of [17.2, 18.8]) box(x, 1.25, -3.2, .08, 2.5, .12, cyan);
  box(18, 2.5, -3.2, 1.68, .09, .12, cyan);
  world.sign('PREMIUM™ / FREE TRIAL', 18, 2.75, -3.12, 0, 2.2);

  box(0, -.18, CENTER_Z, 16, .30, 20, grout);
  world.batch(() => { for (let x = -7; x <= 7; x += 2) {
    for (let z = -9; z <= 9; z += 2) {
      box(x, -.07, CENTER_Z + z, 1.96, .14, 1.96, tile[((x + z) / 2 + 8) % 2]);
    }
  } }, { touch: false });
  box(0, 3.8, CENTER_Z, 16, .2, 20, porcelain);
  for (const side of [-1, 1]) {
    box(side * 8, 1.85, CENTER_Z, .28, 3.7, 20, porcelain, true);
    box(side * 7.83, 2.6, CENTER_Z, .08, .08, 20, side < 0 ? cyan : pink);
    box(side * 5, 1.85, SOUTH, 6, 3.7, .3, lavender, true);
    box(side * 6.5, 1.85, NORTH, 3, 3.7, .3, lavender, true);
    box(side * 3.15, 2.85, NORTH, 3.65, 1.45, .3, lavender);
    box(side * 3.15, 3.55, CENTER_Z, .18, .08, 18, light);
    world.sign(side < 0 ? '‹  AMENITIES' : 'MORE PRIVACY  ›', side * 3.15, 2.7, NORTH + .18, 0, 3.25);
    const lamp = new THREE.PointLight(side < 0 ? '#c0fff7' : '#ffe1f7', 48, 17);
    lamp.position.set(side * 4, 3.35, CENTER_Z);
    scene.add(lamp);
  }
  // A short tiled return beyond each portal keeps a lit interior in view.
  for (const end of [NORTH - 1.4, SOUTH + 1.4]) {
    box(0, 1.85, end, 16, 3.7, .16, porcelain);
    box(0, 2.6, end + (end < CENTER_Z ? .1 : -.1), 16, .07, .05, end < CENTER_Z ? pink : cyan);
    box(0, -.08, end + (end < CENTER_Z ? .9 : -.9), 16, .16, 1.9, tile[0]);
  }
  box(0, 1.85, NORTH, 2.7, 3.7, .3, lavender, true);
  box(0, 2.85, SOUTH, 4, 1.45, .3, lavender);
  world.sign('RETURN TO TOILET WORLD', 0, 2.65, SOUTH - .17, Math.PI, 3.9);
  world.sign('MALL WORLD PREMIUM™', 0, 2.65, NORTH + .17, 0, 2.65);

  // Two routes return through the same entrance into a different corridor.
  // Reuse the shell, geometry and collision volumes for every traversal.
  const baffles = [-2.3, 0, 2.3].map((x, i) => {
    const mesh = box(x, 1.63, CENTER_Z + (i === 1 ? 2 : -1.6), 4.6, 3.25, .32, lavender, true);
    return {mesh, bounds: colliders.pop()};
  });
  let baffle;
  function selectBaffle(index) {
    if (baffle) {
      baffle.mesh.visible = false;
      colliders.splice(colliders.indexOf(baffle.bounds), 1);
    }
    baffle = baffles[index];
    baffle.mesh.visible = true;
    colliders.push(baffle.bounds);
  }
  baffles.forEach(({mesh}) => { mesh.visible = false; });
  selectBaffle(0);

  const stalls = [];
  for (const side of [-1, 1]) {
    for (const offset of [-5, 2.5]) {
      const x = side * 6.3, z = CENTER_Z + offset;
      for (const edge of [-1, 1]) box(side * 5.9, 1.18, z + edge * 2, 3.9, 2.35, .17, porcelain, true);
      // The screen covers the fixture from the aisle. A gap at its near end is the stall entrance.
      const screen = box(side * 4, 1.18, z + .6, .16, 2.35, 2.7, lavender, true);
      const bounds = colliders.at(-1);
      const pull = new THREE.Mesh(new THREE.BoxGeometry(.14, .08, .29), chrome);
      pull.position.set(-side * .14, -.13, -1.03);
      screen.add(pull);
      world.toilet(x, z);
      const water = new THREE.Mesh(new THREE.CircleGeometry(.28, 24), cyan);
      water.rotation.x = -Math.PI / 2;
      water.position.set(x, .58, z);
      water.scale.y = 1.25;
      scene.add(water);
      stalls.push({x, z, screen, bounds, water, flushAge: null});
    }
  }

  const hud = document.createElement('section');
  hud.id = 'premium-hud';
  hud.hidden = true;
  hud.setAttribute('aria-label', PREMIUM_LABEL);
  hud.innerHTML = '<p role="status"></p><div><button type="button" hidden' + keyLabel('>Flush · E</button>') + '<button type="button">Exit Premium</button></div>';
  document.body.append(hud);
  const notice = hud.querySelector('p');
  const [flushButton, exitButton] = hud.querySelectorAll('button');
  exitButton.onclick = () => travel('toilets');

  let elapsed = 0, stage = 0, wing = 1;
  let nearby, inRoom = false, lastNotice = '';
  function applyPrivacy() {
    stalls.forEach(({screen, bounds}, i) => {
      const removed = stage === 3 || (stage === 2 && i % 2 === 0);
      screen.visible = !removed;
      screen.material = stage >= 1 && (i % 2 === 0 || stage >= 2) ? frosted : lavender;
      const index = colliders.indexOf(bounds);
      if (removed && index !== -1) colliders.splice(index, 1);
    });
  }
  function flush() {
    if (!inRoom || hud.hidden || !nearby || nearby.flushAge !== null) return;
    nearby.flushAge = 0;
    flushButton.disabled = true;
  }
  flushButton.onclick = flush;
  document.addEventListener('keydown', event => {
    if (event.code === 'KeyE' && !event.repeat && !event.target.matches?.('input,textarea,select,button')) flush();
  });

  return {
    atEntrance({x, z}) { return x > 17.2 && x < 18.8 && Math.abs(z + 3.2) < .45; },
    contains({x, z}) { return Math.abs(x) < 8 && z > NORTH - 1 && z < SOUTH + 1; },
    update(dt, inside, active, quiet) {
      inRoom = inside;
      hud.hidden = !inside || !active;
      if (!inside) return 0;
      if (active) {
        elapsed += dt;
        if (stage < tiers.length - 1 && elapsed >= tiers[stage + 1].seconds) {
          stage++;
          applyPrivacy();
        }
        if (player.pos.z > SOUTH + .05) {
          travel('toilets');
          player.camera.position.copy(player.pos);
          player.camera.rotation.set(0, 0, 0);
          inRoom = false;
          hud.hidden = true;
          return 0;
        }
        if (player.pos.z < NORTH - .05) {
          const side = Math.sign(player.pos.x);
          wing++;
          selectBaffle((baffles.indexOf(baffle) + (side < 0 ? 1 : 2)) % baffles.length);
          player.pos.set(0, player.pos.y, ARRIVAL_Z);
          player.yaw = player.pitch = 0;
          player.vel.set(0, 0, 0);
          player.camera.position.copy(player.pos);
          player.camera.rotation.set(0, 0, 0);
        }
        for (const stall of stalls) {
          if (stall.flushAge === null) continue;
          stall.flushAge += dt;
          if (stall.flushAge >= 1.55) stall.flushAge = null;
          // The bowl drains and refills. Reduced effects keep the water still.
          const level = quiet || stall.flushAge === null ? 1 : .21 + .79 * Math.abs(2 * stall.flushAge / 1.55 - 1);
          stall.water.scale.set(level, level * 1.25, 1);
        }
      }
      nearby = stalls.find(({x, z}) => Math.abs(player.pos.x - x) < 1.8 && Math.abs(player.pos.z - z) < 1.8);
      flushButton.hidden = !nearby;
      flushButton.disabled = Boolean(nearby && nearby.flushAge !== null);
      const plumbing = nearby?.flushAge != null ? ' Water draining and refilling.' : '';
      const message = 'Wing ' + wing + ' · ' + tiers[stage].notice + plumbing;
      if (message !== lastNotice) {
        notice.textContent = message;
        lastNotice = message;
      }
      return tiers[stage].risk;
    },
  };
}
