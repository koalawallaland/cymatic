// Drones for Mall World: a patrol drone that is the nightmare, and stray drones you can befriend.
// Befriended drones follow you and unlock a skill, more pack space and relay (map) access.
import * as THREE from 'three';

const KINDS = {
  scout: {
    label: 'scout drone', body: '#f2c6e0', glow: '#ff8fd0', zone: 'atrium', home: [10.5, 1.5, 17.5], cap: 2, follow: [-1.1, 0.7, 1.0],
    lines: ['bzz? you can see me! ( ◜ᴗ◝ )', 'i can show you the mall from other angles. press C, or tap CAM.'],
  },
  hauler: {
    label: 'hauler drone', body: '#bfe6d3', glow: '#7cf0c0', zone: 'hotel', home: [-33, 1.5, 2], cap: 3, follow: [1.1, 0.5, 1.2],
    lines: ['bzzt. i carry things. i like carrying things.', 'your pack is bigger now, and i’ll pull in parts that are close.'],
  },
  jammer: {
    label: 'jammer drone', body: '#cdbdf2', glow: '#a98bff', zone: 'toilets', home: [29, 1.5, -3], cap: 2, follow: [0, 0.9, 2.1],
    lines: ['...it’s loud out there. i can make it quiet.', 'press J, or tap JAM, to jam any drone that is hunting you.'],
  },
};
const ORDER = ['scout', 'hauler', 'jammer'];
const RELAY_NEED = { atrium: 0, hotel: 1, toilets: 2, tokyo: 3 };
const BASE_PACK = 3;
const PART_KINDS = {
  scrap: { color: '#cfc6dc', emissive: '#7e6c9a', needs: 0, label: 'scrap' },
  resin: { color: '#9fe3ff', emissive: '#3aa0c8', needs: 2, label: 'resin' },
  keycap: { color: '#f6b1d8', emissive: '#c0508f', needs: 3, label: 'keycap blank' },
};
const PARTS = [
  ['scrap', -12, 16], ['scrap', 12, -4], ['scrap', -4, -16], ['scrap', 23, 5], ['scrap', -24, 6], ['scrap', -38, 2],
  ['resin', -30, -3], ['resin', 35, -3], ['resin', -20, -40],
  ['keycap', 20, -48], ['keycap', -38, -9], ['keycap', 39, 10],
];
const PATROL = [
  [0, -40], [0, -20], [0, 2], [-22, 2], [-30, -2], [-22, 2], [0, 2], [22, 2], [30, -3], [22, 2], [0, 2], [0, 16], [0, 2], [0, -20], [-14, -45], [14, -45],
];
const CCTV = { atrium: [-14, 4.3, 22], hotel: [-40, 4, 14], toilets: [40, 4, 14], tokyo: [-22, 5.5, -26] };
const ZONE_LABEL = { atrium: 'Atrium', hotel: 'Hotel', toilets: 'Toilet World', tokyo: 'Tokyo' };
const STORE = 'mall-drones-v1';

function makeDrone({ body = '#cfc6dc', glow = '#ff8fd0', beam = false } = {}) {
  const group = new THREE.Group();
  const std = (color, emissive) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, emissive: emissive || '#000', emissiveIntensity: emissive ? 1.4 : 0 });
  const mat = std(body);
  group.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.7), mat));
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.2), std('#2a2233'));
  nose.position.set(0, 0, -0.42); group.add(nose);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), std('#111', glow));
  lens.position.set(0, 0, -0.53); group.add(lens);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.1), std('#111', glow));
  led.position.set(0, 0.13, 0.2); group.add(led);
  const rotors = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.07), std('#2a2233'));
    arm.position.set(sx * 0.4, 0.02, sz * 0.4); arm.rotation.y = sx * sz * Math.PI / 4; group.add(arm);
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 12),
      new THREE.MeshBasicMaterial({ color: '#f4ecfb', transparent: true, opacity: 0.5, depthWrite: false }));
    rotor.position.set(sx * 0.56, 0.14, sz * 0.56); group.add(rotor); rotors.push(rotor);
  }
  let cone = null;
  if (beam) {
    const geometry = new THREE.ConeGeometry(3, 9, 18, 1, true); geometry.translate(0, -4.5, 0);
    cone = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: '#ffe3a8', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
    const pivot = new THREE.Group(); pivot.position.set(0, -0.05, -0.5); pivot.rotation.x = 0.9; pivot.add(cone); group.add(pivot);
  }
  group.userData = { rotors, lens, led, cone, hull: mat };
  return group;
}
function setGlow(drone, color) { drone.userData.lens.material.emissive.set(color); drone.userData.led.material.emissive.set(color); }
function turnToward(from, to, rate) {
  let d = ((to - from + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return from + d * rate;
}
function segHitsBox(ax, az, bx, bz, c) {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
  for (const [a, d, mn, mx] of [[ax, dx, c.minX, c.maxX], [az, dz, c.minZ, c.maxZ]]) {
    if (Math.abs(d) < 1e-6) { if (a < mn || a > mx) return false; continue; }
    let ta = (mn - a) / d, tb = (mx - a) / d; if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return false;
  }
  return true;
}

export function mountDrones({ scene, world, player, camera, room, speak, travel, onEvent = () => {} }) {
  const $ = (id) => document.getElementById(id);
  const owned = new Set(); const taken = new Set(); const parts = { scrap: 0, resin: 0, keycap: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    (saved.owned || []).forEach((k) => KINDS[k] && owned.add(k));
    (saved.taken || []).forEach((i) => taken.add(i));
    for (const k of Object.keys(parts)) parts[k] = Number(saved.parts?.[k]) || 0;
  } catch (e) { /* storage is optional */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ owned: [...owned], taken: [...taken], parts })); } catch (e) { /* optional */ } };

  let warned = false, enemiesOn = true, camMode = 0, hits = 0, calmFor = 0, playTime = 0, tokyoTime = 0, jamCool = 0, toastTimer = 0;
  const capacity = () => BASE_PACK + [...owned].reduce((n, k) => n + KINDS[k].cap, 0);
  const carried = () => parts.scrap + parts.resin + parts.keycap;

  // --- strays and followers
  const drones = {};
  for (const key of ORDER) {
    const kind = KINDS[key];
    const mesh = makeDrone({ body: kind.body, glow: kind.glow });
    mesh.position.set(...kind.home); mesh.scale.setScalar(0.9);
    scene.add(mesh);
    drones[key] = { key, kind, mesh, phase: Math.random() * 6 };
  }
  const near = () => {
    for (const key of ORDER) {
      if (owned.has(key)) continue;
      const d = drones[key];
      if (Math.hypot(d.mesh.position.x - player.pos.x, d.mesh.position.z - player.pos.z) < 3.2) return d;
    }
    return null;
  };

  // --- enemy
  const enemy = { mesh: makeDrone({ body: '#2b2433', glow: '#ff3b6b', beam: true }), state: 'off', t: 0, wp: 0, alert: 0, stun: 0, yaw: 0 };
  enemy.mesh.visible = false; enemy.mesh.scale.setScalar(1.25); scene.add(enemy.mesh);
  const BEAM = { calm: '#ffe3a8', warn: '#ff9aa8' };

  // --- parts
  const pickups = PARTS.map(([kind, x, z], i) => {
    const info = PART_KINDS[kind];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.MeshStandardMaterial({ color: info.color, emissive: info.emissive, emissiveIntensity: 1.2, roughness: 0.4 }));
    mesh.position.set(x, 0.5, z); scene.add(mesh);
    return { id: i, kind, mesh, home: new THREE.Vector3(x, 0.5, z) };
  });

  // --- the player's stand-in when the camera leaves their eyes
  const you = new THREE.Group();
  const youMat = new THREE.MeshStandardMaterial({ color: '#cfc6dc', roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 1.0, 10), youMat); body.position.y = 0.55; you.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 10), youMat); head.position.y = 1.3; you.add(head);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshStandardMaterial({ color: '#eba9d0' }));
    ear.position.set(s * 0.3, 1.58, 0); you.add(ear);
  }
  you.visible = false; scene.add(you);

  // --- UI
  const toast = $('drone-toast');
  function say(text) {
    toast.textContent = text; toast.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
  }
  function refreshUI() {
    $('pack-n').textContent = carried() + '/' + capacity();
    $('dock-cam').hidden = !owned.has('scout');
    $('dock-jam').hidden = !owned.has('jammer');
    $('vn-pack').title = Object.entries(parts).map(([k, n]) => PART_KINDS[k].label + ' ' + n).join(' · ');
    $('vn-pack').setAttribute('aria-label', 'Pack ' + carried() + ' of ' + capacity() + '. ' + $('vn-pack').title);
    for (const p of pickups) p.mesh.visible = !taken.has(p.id) && owned.size >= PART_KINDS[p.kind].needs;
  }
  const CAM_NAMES = ['', 'Chase cam', 'High cam', 'Security cam'];
  function setCam(mode) {
    camMode = mode;
    const tag = $('cam-tag');
    tag.hidden = !mode; tag.textContent = mode ? 'DRONE CAM · ' + CAM_NAMES[mode].toUpperCase() : '';
    document.body.classList.toggle('cam-cctv', mode === 3);
    $('dock-cam').setAttribute('aria-pressed', String(mode > 0));
  }
  function cycleCam() { if (owned.has('scout')) setCam((camMode + 1) % 4); }
  function befriend() {
    const d = near(); if (!d) return false;
    owned.add(d.key); save(); refreshUI();
    speak(d.kind.label, d.kind.lines);
    say(d.kind.label + ' joined you · pack ' + capacity());
    return true;
  }
  function jam() {
    if (!owned.has('jammer')) return;
    if (jamCool > 0) { say('jammer cooling down · ' + Math.ceil(jamCool) + 's'); return; }
    jamCool = 10;
    document.body.classList.remove('jam'); void document.body.offsetWidth; document.body.classList.add('jam');
    const dist = Math.hypot(enemy.mesh.position.x - player.pos.x, enemy.mesh.position.z - player.pos.z);
    if (enemy.mesh.visible && dist < 16 && enemy.state !== 'window') { enemy.stun = 8; enemy.alert = 0; say('signal jammed · it’s dazed'); }
    else say('signal pulse · nothing in range');
  }
  $('drone-prompt').addEventListener('click', befriend);
  $('dock-cam').addEventListener('click', cycleCam);
  $('dock-jam').addEventListener('click', jam);
  document.addEventListener('keydown', (event) => {
    if (document.body.classList.contains('mw-refuge')||event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.('input,select,textarea,button,a')) return;
    if (event.code === 'KeyF') befriend();
    else if (event.code === 'KeyX') cycleCam();   // C and J already mean Characters and Field notes in this engine
    else if (event.code === 'KeyG') jam();
  });
  refreshUI();

  // --- enemy logic
  function startScare() {
    enemy.state = 'window'; enemy.t = 0; enemy.mesh.visible = true; enemy.alert = 0; enemy.stun = 0;
    enemy.mesh.position.set(0, 3.4, -56.2); enemy.yaw = Math.PI; enemy.mesh.rotation.y = Math.PI;
    setGlow(enemy.mesh, '#ff3b6b'); onEvent('scare-start');
    speak('viewer_01', ['do you hear that? something is humming at the glass.', 'it’s looking at you. it was always going to look at you.']);
  }
  function spawnPatrol(speakLine) {
    enemy.state = 'patrol'; enemy.mesh.visible = true; enemy.wp = 1; enemy.mesh.position.set(0, 3.1, -40);
    if (speakLine) speak('viewer_01', ['something followed you in.']);
  }
  function seesPlayer() {
    const p = enemy.mesh.position, e = player.pos;
    const dx = e.x - p.x, dz = e.z - p.z, dy = e.y - p.y, dist = Math.hypot(dx, dz, dy);
    if (dist > 10.5) return false;
    const fx = -Math.sin(enemy.yaw), fz = -Math.cos(enemy.yaw), s = Math.sin(0.9), c = Math.cos(0.9);
    const ax = fx * s, ay = -c, az = fz * s;
    const cos = (dx * ax + dy * ay + dz * az) / dist;
    if (cos < Math.cos(0.5)) return false;
    return !world.colliders.some((box) => segHitsBox(p.x, p.z, e.x, e.z, box));
  }
  function caught() {
    hits = 1; enemy.alert = 0; enemy.stun = 4;
    const lose = Math.floor(carried() / 2);
    for (let i = 0; i < lose; i++) { const k = Object.keys(parts).find((name) => parts[name] > 0); if (k) parts[k] -= 1; }
    save(); refreshUI(); travel('atrium');
    speak('pocketkoala', ['you’re back in the atrium. i found you. it dropped some of your parts.', 'jam it, hide behind things, or just run.']);
  }
  function updateEnemy(active, dt) {
    const m = enemy.mesh;
    if (!enemiesOn) { m.visible = false; enemy.state = enemy.state === 'off' ? 'off' : 'hold'; return; }
    if (enemy.state === 'hold') { enemy.state = 'patrol'; m.visible = true; }
    if (enemy.state === 'off') {
      if (active && room() === 'tokyo') tokyoTime += dt;
      if (tokyoTime > 1.5 && !warned) { warned = true; onEvent('scare-soon'); }
      if (tokyoTime > 5) startScare(); else if (playTime > 180) { spawnPatrol(true); }
      return;
    }
    enemy.t += dt;
    if (enemy.state === 'window') {
      m.position.y = 3.4 + Math.sin(enemy.t * 2) * 0.12; enemy.yaw = Math.PI + Math.sin(enemy.t * 1.1) * 0.55; m.rotation.y = enemy.yaw;
      setGlow(m, '#ff3b6b');
      if (enemy.t > 9) { document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); enemy.state = 'entering'; enemy.t = 0; }
      return;
    }
    if (enemy.state === 'entering') {
      const target = new THREE.Vector3(0, 3.1, -40);
      m.position.lerp(target, 1 - Math.exp(-1.6 * dt));
      enemy.yaw = turnToward(enemy.yaw, Math.PI, 0.1); m.rotation.y = enemy.yaw;
      if (m.position.distanceTo(target) < 1) { enemy.state = 'patrol'; enemy.wp = 1; }
      return;
    }
    // patrol / stunned
    const stunned = enemy.stun > 0;
    if (stunned) {
      enemy.stun -= dt; m.position.y += (2.0 - m.position.y) * Math.min(1, dt * 2); setGlow(m, '#8a7f99');
      m.userData.cone.visible = false;
      m.rotation.z = Math.sin(enemy.t * 9) * 0.08;
      return;
    }
    m.rotation.z = 0; m.userData.cone.visible = true; m.position.y += (3.1 - m.position.y) * Math.min(1, dt * 2);
    const seen = active && seesPlayer();
    enemy.alert = Math.max(0, Math.min(1, enemy.alert + (seen ? dt / 1.3 : -dt / 2.2)));
    const warn = enemy.alert > 0.05;
    m.userData.cone.material.color.set(warn ? BEAM.warn : BEAM.calm);
    m.userData.cone.material.opacity = 0.16 + enemy.alert * 0.2;
    setGlow(m, warn ? '#ff3b6b' : '#ffb86b');
    // steer: toward the player when suspicious, otherwise along the patrol loop
    let tx, tz, speed = 2.3;
    if (enemy.alert > 0.25) { tx = player.pos.x; tz = player.pos.z; speed = 1.1; }
    else { [tx, tz] = PATROL[enemy.wp % PATROL.length]; }
    const dx = tx - m.position.x, dz = tz - m.position.z, dist = Math.hypot(dx, dz);
    if (dist < 1.4 && enemy.alert <= 0.25) enemy.wp += 1;
    if (dist > 0.05) {
      enemy.yaw = turnToward(enemy.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 3));
      const step = Math.min(dist, speed * dt); m.position.x += dx / dist * step; m.position.z += dz / dist * step;
    }
    m.rotation.y = enemy.yaw;
    if (enemy.alert >= 1) {
      hits += 1; enemy.alert = 0; enemy.stun = 3; calmFor = 0;
      say('it saw you · ' + Math.max(0, 3 - hits) + ' hearts left');
      if (hits >= 3) caught();
    }
  }

  // --- per-frame
  const tmp = new THREE.Vector3();
  function updateCompanions(dt, t) {
    const yaw = player.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    for (const key of ORDER) {
      const d = drones[key], m = d.mesh;
      m.userData.rotors.forEach((r) => { r.rotation.y += dt * 40; });
      if (owned.has(key)) {
        const [side, up, back] = d.kind.follow;
        tmp.set(player.pos.x + rx * side - fx * back, player.pos.y + up + Math.sin(t * 2 + d.phase) * 0.08, player.pos.z + rz * side - fz * back);
        if (m.position.distanceTo(tmp) > 25) m.position.copy(tmp); else m.position.lerp(tmp, 1 - Math.exp(-4 * dt));
        m.rotation.y = turnToward(m.rotation.y, yaw, 0.1);
      } else {
        m.position.y = d.kind.home[1] + Math.sin(t * 1.6 + d.phase) * 0.12;
        const dx = player.pos.x - m.position.x, dz = player.pos.z - m.position.z;
        if (Math.hypot(dx, dz) < 8) m.rotation.y = turnToward(m.rotation.y, Math.atan2(-dx, -dz), 0.08);
      }
    }
  }
  function updatePickups(dt, t) {
    const hauler = owned.has('hauler');
    for (const p of pickups) {
      if (!p.mesh.visible) continue;
      p.mesh.rotation.y += dt * 1.6; p.mesh.position.y = 0.5 + Math.sin(t * 2 + p.id) * 0.08;
      const dx = player.pos.x - p.mesh.position.x, dz = player.pos.z - p.mesh.position.z, dist = Math.hypot(dx, dz);
      if (hauler && dist < 5 && carried() < capacity()) { p.mesh.position.x += dx * Math.min(1, dt * 3); p.mesh.position.z += dz * Math.min(1, dt * 3); }
      if (dist < 1.1) {
        if (carried() >= capacity()) { if (!toast.hidden) continue; say('pack full · befriend drones to carry more'); continue; }
        parts[p.kind] += 1; taken.add(p.id); p.mesh.visible = false; save(); refreshUI(); say('+1 ' + PART_KINDS[p.kind].label);
      }
    }
  }
  function applyCamera() {
    you.visible = camMode > 0;
    if (!camMode) return;
    you.position.set(player.pos.x, 0, player.pos.z); you.rotation.y = player.yaw;
    const yaw = player.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (camMode === 1) camera.position.set(player.pos.x - fx * 3.2, 3.0, player.pos.z - fz * 3.2);
    else if (camMode === 2) camera.position.set(player.pos.x - fx * 1.6, 4.2, player.pos.z - fz * 1.6);
    else { const [x, y, z] = CCTV[room()] || CCTV.atrium; camera.position.set(x, y, z); }
    if (camMode === 3) camera.lookAt(player.pos.x, 1.1, player.pos.z);
    else camera.lookAt(player.pos.x, 1.2, player.pos.z);
    const fov = camMode === 3 ? 96 : 76;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  return {
    get hits() { return hits; },
    get enemy() { return { visible: enemy.mesh.visible && enemy.state !== 'off', x: enemy.mesh.position.x, z: enemy.mesh.position.z, state: enemy.state }; },
    stun(secs) { if (!enemy.mesh.visible || enemy.state !== 'patrol') return false; enemy.stun = Math.max(enemy.stun, secs); enemy.alert = 0; return true; },
    heal() { if (hits > 0 && hits < 3) { hits -= 1; calmFor = 0; return true; } return false; },
    say,
    get count() { return owned.size; },
    setEnemies(value) { enemiesOn = Boolean(value); },
    relayNeed: (zone) => RELAY_NEED[zone] ?? 0,
    relayOpen: (zone) => owned.size >= (RELAY_NEED[zone] ?? 0),
    zoneLabel: (zone) => ZONE_LABEL[zone] || zone,
    applyCamera, resetCamera(){if(camMode)setCam(0);you.visible=false;},
    update(active, dt, t) {
      updateCompanions(dt, t);
      if (!active) return;
      playTime += dt; jamCool = Math.max(0, jamCool - dt);
      updatePickups(dt, t);
      updateEnemy(active, dt);
      calmFor = enemy.alert > 0 ? 0 : calmFor + dt;
      if (hits > 0 && hits < 3 && calmFor > 25) { hits -= 1; calmFor = 0; }
      const stray = near();
      $('drone-prompt').hidden = !stray;
      if (stray) $('drone-prompt').textContent = 'Befriend ' + stray.kind.label + (matchMedia('(pointer:fine)').matches ? ' · F' : '');
      document.getElementById('alert-vig').style.opacity = String(enemy.state === 'patrol' ? enemy.alert * 0.9 : 0);
    },
  };
}
