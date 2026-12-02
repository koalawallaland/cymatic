// Main mission: rebuild a countertop atmospheric water generator ("Dew Engine").
// The design follows how desiccant-wheel countertop units are publicly described:
// a rotating honeycomb wheel soaks up humidity, a heated section releases it, the vapour
// condenses, then the water is filtered, sterilised and re-mineralised.
import * as THREE from 'three';

const PARTS = [
  { id: 'wheel', label: 'Desiccant wheel', color: '#e6c27a', at: [-37, 12],
    note: ['Desiccant wheel: a honeycomb rotor coated in a moisture-grabbing material such as silica gel or zeolite.', 'One half soaks up water vapour from room air while the other half is being dried out.'] },
  { id: 'motor', label: 'Gear motor', color: '#9aa7b8', at: [-13, -18],
    note: ['Gear motor: turns the wheel slowly so every section keeps swapping between soaking up and giving back water.', 'It barely draws power; the heat is what costs energy.'] },
  { id: 'heater', label: 'Regeneration heater', color: '#ff9a5b', at: [36, 6],
    note: ['Regeneration heater: warms the wet half of the wheel so it lets go of its water as vapour.', 'Lab desiccants release water at roughly 60 °C. This is the hungry part of the machine.'] },
  { id: 'fans', label: 'Twin fans', color: '#b7e3ff', at: [13, 20],
    note: ['Two airstreams: one fan pulls room air through the cold side of the wheel, one pushes hot air through the wet side.', 'Moving air is how the machine finds the water.'] },
  { id: 'condenser', label: 'Condenser plate', color: '#d9d4e8', at: [-8, -52],
    note: ['Condenser plate: the hot, humid air meets a cooler surface and drops below its dew point.', 'Same physics as a cold glass sweating on a summer day.'] },
  { id: 'carbon', label: 'Carbon filter', color: '#4b4458', at: [-20, -8],
    note: ['Carbon filter: catches odours and many chemicals. Water from the air is not automatically clean, because it picks up whatever is in that air.', 'Filters need replacing on schedule.'] },
  { id: 'uv', label: 'UV-C LED', color: '#a98bff', at: [21, -40],
    note: ['UV-C LED: lights the tank to knock back germs. Some countertop units use it for sterilising the water.', 'Light only works on water it can reach, so the tank still needs cleaning.'] },
  { id: 'tank', label: 'Tank + remineralizer', color: '#9fe3ff', at: [24, -3],
    note: ['Tank + remineralizer: condensed water is nearly distilled and tastes flat, so cartridges add minerals back.', 'Check any real unit’s water before drinking it. Air water is only as clean as its filters.'] },
];
const STORE = 'mall-mission-v1';
const TANK_MAX = 5;
const BENCH = { x: 3, z: 20 };
const zoneOf = (x, z) => (z < -24 ? 'Tokyo' : x > 16 ? 'Toilet World' : x < -16 ? 'the Hotel' : 'the Atrium');

export function mountMission({ scene, world, player, speak, say }) {
  const $ = (id) => document.getElementById(id);
  const found = new Set(); const installed = new Set(); let water = 0, done = false, lastBucket = -1;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    (saved.found || []).forEach((i) => found.add(i)); (saved.installed || []).forEach((i) => installed.add(i));
    water = Number(saved.water) || 0; done = installed.size >= PARTS.length;
  } catch (e) { /* optional */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ found: [...found], installed: [...installed], water })); } catch (e) { /* optional */ } };

  // --- bench and the machine on it
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
  world.box(BENCH.x, 0.45, BENCH.z, 2.6, 0.9, 1.3, mat('#503b32'), true);
  const machine = new THREE.Group(); machine.position.set(BENCH.x, 0.9, BENCH.z); scene.add(machine);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.3, 0.7),
    new THREE.MeshStandardMaterial({ color: '#cfc6dc', transparent: true, opacity: 0.18, roughness: 0.2, depthWrite: false }));
  shell.position.y = 0.65; machine.add(shell);
  const ghost = () => new THREE.MeshBasicMaterial({ color: '#eba9d0', wireframe: true, transparent: true, opacity: 0.55 });
  const solids = {
    wheel: [new THREE.CylinderGeometry(0.32, 0.32, 0.12, 24), mat('#e6c27a'), [-0.2, 0.82, 0], [Math.PI / 2, 0, 0]],
    motor: [new THREE.BoxGeometry(0.16, 0.16, 0.2), mat('#9aa7b8', { metalness: 0.6 }), [-0.2, 0.42, 0], [0, 0, 0]],
    heater: [new THREE.TorusGeometry(0.12, 0.025, 8, 18), mat('#ff9a5b', { emissive: '#ff6a2b', emissiveIntensity: 1.2 }), [0.22, 0.88, 0.05], [0, 0, 0]],
    fans: [new THREE.CylinderGeometry(0.13, 0.13, 0.03, 14), mat('#b7e3ff'), [-0.32, 0.22, -0.22], [Math.PI / 2, 0, 0]],
    condenser: [new THREE.BoxGeometry(0.42, 0.03, 0.3), mat('#d9d4e8', { metalness: 0.7 }), [0.2, 0.6, 0.0], [0.15, 0, 0]],
    carbon: [new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12), mat('#2d2838'), [0.36, 0.22, 0.15], [0, 0, 0]],
    uv: [new THREE.BoxGeometry(0.08, 0.05, 0.08), mat('#a98bff', { emissive: '#8a5cff', emissiveIntensity: 1.6 }), [0.15, 0.34, 0.0], [0, 0, 0]],
    tank: [new THREE.CylinderGeometry(0.17, 0.17, 0.34, 16), new THREE.MeshStandardMaterial({ color: '#9fe3ff', transparent: true, opacity: 0.45, roughness: 0.1 }), [-0.05, 0.2, 0.18], [0, 0, 0]],
  };
  const slot = {};
  for (const [id, [geometry, material, pos, rot]] of Object.entries(solids)) {
    const mesh = new THREE.Mesh(geometry, ghost()); mesh.position.set(...pos); mesh.rotation.set(...rot);
    machine.add(mesh); slot[id] = { mesh, material };
  }
  const fans2 = new THREE.Mesh(solids.fans[0], ghost()); fans2.position.set(0.32, 0.22, -0.22); fans2.rotation.x = Math.PI / 2; machine.add(fans2);
  const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 16), mat('#6fd0ff', { emissive: '#2a90c0', emissiveIntensity: 0.7 }));
  waterMesh.position.set(-0.05, 0.05, 0.18); waterMesh.visible = false; machine.add(waterMesh);
  const applyInstalled = () => {
    for (const [id, s] of Object.entries(slot)) s.mesh.material = installed.has(id) ? s.material : ghost();
    fans2.material = installed.has('fans') ? slot.fans.material : ghost();
  };
  applyInstalled();

  // --- pickups
  const pickups = PARTS.map((part) => {
    const group = new THREE.Group(); group.position.set(part.at[0], 0.9, part.at[1]);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28),
      new THREE.MeshStandardMaterial({ color: part.color, emissive: part.color, emissiveIntensity: 0.9, roughness: 0.3 }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6),
      new THREE.MeshBasicMaterial({ color: part.color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.y = 1.4; group.add(gem, beam); group.userData.gem = gem; scene.add(group);
    group.visible = !found.has(part.id) && !installed.has(part.id);
    return { part, group };
  });

  // --- HUD
  const card = $('mission'), list = $('mission-list');
  function nextPart() { return PARTS.find((p) => !found.has(p.id) && !installed.has(p.id)); }
  function refresh() {
    const n = installed.size;
    $('mission-sub').textContent = done
      ? 'The Dew Engine is running · ' + water.toFixed(1) + ' L'
      : n + '/' + PARTS.length + ' installed · ' + (found.size ? found.size + ' carried' : 'find the parts');
    $('mission-bar').style.width = (n / PARTS.length * 100) + '%';
    list.replaceChildren(...PARTS.map((p) => {
      const li = document.createElement('li');
      const state = installed.has(p.id) ? '✓ installed' : found.has(p.id) ? '● carried' : '○ ' + zoneOf(p.at[0], p.at[1]);
      li.textContent = p.label + ' · ' + state; return li;
    }));
    waterMesh.visible = done;
    waterMesh.scale.y = Math.max(0.05, water / TANK_MAX); waterMesh.position.y = 0.05 + 0.15 * waterMesh.scale.y;
  }
  card.addEventListener('click', () => { list.hidden = !list.hidden; card.setAttribute('aria-expanded', String(!list.hidden)); });
  refresh();

  function install() {
    const fresh = [...found].filter((id) => !installed.has(id));
    if (!fresh.length) return;
    fresh.forEach((id) => { installed.add(id); found.delete(id); });
    applyInstalled(); save();
    if (installed.size >= PARTS.length) {
      done = true; refresh();
      speak('pocketkoala', ['it’s humming. that sound is water, coming out of the air.', 'the roots feel it too. something under the floor wants a drink.']);
    } else {
      refresh(); say('installed ' + fresh.length + ' part' + (fresh.length > 1 ? 's' : '') + ' · ' + installed.size + '/' + PARTS.length);
    }
  }

  return {
    get done() { return done; },
    get water() { return water; },
    benchPos: BENCH,
    hint() {
      if (done) return 'the Dew Engine is running. next the roots need seeds.';
      const next = nextPart();
      if (!next) return 'you’re carrying everything. take it to the bench in the Atrium.';
      return 'something is waiting in ' + zoneOf(next.at[0], next.at[1]) + ': the ' + next.label.toLowerCase() + '.';
    },
    update(active, dt, t) {
      if (!active) return;
      for (const { part, group } of pickups) {
        if (!group.visible) continue;
        group.userData.gem.rotation.y += dt * 1.8; group.position.y = 0.9 + Math.sin(t * 2 + part.at[0]) * 0.1;
        if (Math.hypot(player.pos.x - part.at[0], player.pos.z - part.at[1]) < 1.4) {
          group.visible = false; found.add(part.id); save(); refresh();
          speak('field notes', part.note); say('found: ' + part.label.toLowerCase());
        }
      }
      if (Math.hypot(player.pos.x - BENCH.x, player.pos.z - BENCH.z) < 3.6) install();
      if (done) {
        slot.wheel.mesh.rotation.y += dt * 0.6;
        slot.fans.mesh.rotation.y += dt * 12; fans2.rotation.y += dt * 12;
        if (water < TANK_MAX) { water = Math.min(TANK_MAX, water + dt * 0.05); const bucket = Math.floor(t / 4); if (bucket !== lastBucket) { lastBucket = bucket; refresh(); save(); } }
      }
    },
  };
}
